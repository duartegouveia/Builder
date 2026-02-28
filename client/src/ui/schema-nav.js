import { SCHEMA_HIERARCHY, getSchemaEntity } from '../schema/schema-registry.js';

var META_ONLY_KEYS = ['id', 'is_a', 'can_be'];

var LEVEL1_ORDER = [
  'Person', 'Organization', 'Place', 'Action', 'Event',
  'Product', 'CreativeWork', 'Intangible', 'MedicalEntity', 'BioChemEntity', 'Taxon'
];

var _docClickHandler = null;
var _docKeyHandler = null;

function isVirtualEntity(name) {
  var entity = getSchemaEntity(name);
  if (!entity || !entity.columns) return true;
  var cols = Object.keys(entity.columns);
  var realCols = cols.filter(function(c) { return META_ONLY_KEYS.indexOf(c) < 0; });
  return realCols.length === 0;
}

function getChildren(name) {
  var h = SCHEMA_HIERARCHY[name];
  return h ? h.children : [];
}

function isLeaf(name) {
  return getChildren(name).length === 0;
}

function getLabel(name, deps) {
  var entity = getSchemaEntity(name);
  if (entity && entity.title) {
    var lang = (deps && deps.getLang) ? deps.getLang() : 'en';
    return entity.title[lang] || entity.title['en'] || name;
  }
  return name;
}

function closeAllPanels(container) {
  container.querySelectorAll('.schema-nav-dropdown').forEach(function(d) {
    d.style.display = 'none';
  });
  container.querySelectorAll('.schema-nav-sub-panel').forEach(function(d) {
    d.style.display = 'none';
  });
  container.querySelectorAll('.schema-nav-item.active').forEach(function(d) {
    d.classList.remove('active');
  });
  container.querySelectorAll('.schema-nav-accordion-body.open').forEach(function(d) {
    d.classList.remove('open');
  });
  container.querySelectorAll('.schema-nav-chevron.open').forEach(function(d) {
    d.classList.remove('open');
  });
}

function loadEntity(name, deps, container) {
  var entity = getSchemaEntity(name);
  if (entity) {
    closeAllPanels(container);
    deps.loadRelation(entity);
  }
}

function buildAccordionEntries(children, deps, container, level) {
  var frag = document.createDocumentFragment();
  children.forEach(function(childName) {
    var virtual = isVirtualEntity(childName);
    var leaf = isLeaf(childName);
    if (virtual && leaf) return;

    var entry = document.createElement('div');
    entry.className = 'schema-nav-entry' + (virtual ? ' is-virtual' : ' is-real');
    entry.setAttribute('data-entity', childName);

    var hasKids = !leaf;
    var visibleChildren = hasKids ? getChildren(childName).filter(function(gc) {
      return !(isVirtualEntity(gc) && isLeaf(gc));
    }) : [];
    hasKids = visibleChildren.length > 0;

    if (virtual && hasKids) {
      var folderRow = document.createElement('div');
      folderRow.className = 'schema-nav-folder-row';
      var chevron = document.createElement('span');
      chevron.className = 'schema-nav-chevron';
      chevron.textContent = '▸';
      var label = document.createElement('span');
      label.className = 'schema-nav-folder-label';
      label.textContent = getLabel(childName, deps);
      folderRow.appendChild(chevron);
      folderRow.appendChild(label);
      entry.appendChild(folderRow);

      var body = document.createElement('div');
      body.className = 'schema-nav-accordion-body';
      body.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
      entry.appendChild(body);

      folderRow.addEventListener('click', function(e) {
        e.stopPropagation();
        body.classList.toggle('open');
        chevron.classList.toggle('open');
      });
    } else if (!virtual && hasKids) {
      var row = document.createElement('div');
      row.className = 'schema-nav-real-row';
      var nameBtn = document.createElement('button');
      nameBtn.className = 'schema-nav-entity-btn';
      nameBtn.textContent = getLabel(childName, deps);
      nameBtn.title = childName;
      nameBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(childName, deps, container);
      });
      var chevron2 = document.createElement('span');
      chevron2.className = 'schema-nav-chevron';
      chevron2.textContent = '▸';
      row.appendChild(nameBtn);
      row.appendChild(chevron2);
      entry.appendChild(row);

      if (level < 2) {
        var body2 = document.createElement('div');
        body2.className = 'schema-nav-accordion-body';
        body2.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
        entry.appendChild(body2);

        chevron2.addEventListener('click', function(e) {
          e.stopPropagation();
          body2.classList.toggle('open');
          chevron2.classList.toggle('open');
        });
      } else {
        var subPanel = document.createElement('div');
        subPanel.className = 'schema-nav-sub-panel';
        subPanel.appendChild(buildAccordionEntries(visibleChildren, deps, container, level + 1));
        entry.appendChild(subPanel);

        chevron2.addEventListener('click', function(e) {
          e.stopPropagation();
          var showing = subPanel.style.display === 'block';
          var parentPanel = entry.closest('.schema-nav-dropdown, .schema-nav-sub-panel');
          if (parentPanel) {
            parentPanel.querySelectorAll('.schema-nav-sub-panel').forEach(function(sp) {
              sp.style.display = 'none';
            });
          }
          if (!showing) {
            subPanel.style.display = 'block';
          }
        });
      }
    } else if (!virtual && leaf) {
      var leafBtn = document.createElement('button');
      leafBtn.className = 'schema-nav-leaf-btn';
      leafBtn.textContent = getLabel(childName, deps);
      leafBtn.title = childName;
      leafBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(childName, deps, container);
      });
      entry.appendChild(leafBtn);
    }

    frag.appendChild(entry);
  });
  return frag;
}

export function renderSchemaNav(container, deps) {
  if (!container) return;

  if (_docClickHandler) {
    document.removeEventListener('click', _docClickHandler);
    _docClickHandler = null;
  }
  if (_docKeyHandler) {
    document.removeEventListener('keydown', _docKeyHandler);
    _docKeyHandler = null;
  }

  container.innerHTML = '';

  LEVEL1_ORDER.forEach(function(name) {
    var item = document.createElement('div');
    item.className = 'schema-nav-item';
    item.setAttribute('data-testid', 'schema-nav-' + name.toLowerCase());

    var virtual = isVirtualEntity(name);
    var leaf = isLeaf(name);
    var hasKids = !leaf;

    var btn = document.createElement('button');
    btn.className = 'schema-nav-btn';

    if (virtual && leaf) {
      btn.textContent = getLabel(name, deps);
      btn.disabled = true;
      item.appendChild(btn);
    } else if (virtual && hasKids) {
      btn.textContent = getLabel(name, deps);
      var arrow = document.createElement('span');
      arrow.className = 'schema-nav-arrow';
      btn.appendChild(arrow);
      item.appendChild(btn);

      var dropdown = buildDropdown(name, deps, container);
      item.appendChild(dropdown);

      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleDropdown(item, dropdown, container);
      });
    } else if (!virtual && hasKids) {
      var labelSpan = document.createElement('span');
      labelSpan.className = 'schema-nav-btn-label';
      labelSpan.textContent = getLabel(name, deps);
      labelSpan.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(name, deps, container);
      });
      btn.appendChild(labelSpan);

      var dropdown2 = buildDropdown(name, deps, container);

      var arrow2 = document.createElement('span');
      arrow2.className = 'schema-nav-arrow';
      arrow2.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleDropdown(item, dropdown2, container);
      });
      btn.appendChild(arrow2);
      item.appendChild(btn);
      item.appendChild(dropdown2);
    } else if (!virtual && leaf) {
      btn.textContent = getLabel(name, deps);
      item.appendChild(btn);
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        loadEntity(name, deps, container);
      });
    }

    container.appendChild(item);
  });

  _docClickHandler = function(e) {
    if (!container.contains(e.target)) {
      closeAllPanels(container);
    }
  };
  _docKeyHandler = function(e) {
    if (e.key === 'Escape') {
      closeAllPanels(container);
    }
  };

  document.addEventListener('click', _docClickHandler);
  document.addEventListener('keydown', _docKeyHandler);
}

function buildDropdown(parentName, deps, rootContainer) {
  var dropdown = document.createElement('div');
  dropdown.className = 'schema-nav-dropdown';
  dropdown.style.display = 'none';

  var children = getChildren(parentName);
  var visibleChildren = children.filter(function(c) {
    return !(isVirtualEntity(c) && isLeaf(c));
  });

  dropdown.appendChild(buildAccordionEntries(visibleChildren, deps, rootContainer, 0));
  return dropdown;
}

function toggleDropdown(item, dropdown, container) {
  var isOpen = dropdown.style.display === 'block';
  closeAllPanels(container);
  if (!isOpen) {
    dropdown.style.display = 'block';
    item.classList.add('active');
  }
}
