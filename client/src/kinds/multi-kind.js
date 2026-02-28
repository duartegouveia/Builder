import { ATT_KIND_MAP } from '../core/constants.js';
import { escapeHtml } from '../core/utils.js';

export function isMultiKind(att) {
  return att && Array.isArray(att.attribute_kind) && att.attribute_kind.length >= 2;
}

export function getMultiKindOptions(att) {
  if (!isMultiKind(att)) return [];
  return att.attribute_kind.map(k => ATT_KIND_MAP[k] || k);
}

export function setActiveKind(att, kindName) {
  if (att) att._active_kind = kindName;
}

export function getMultiKindActiveValue(cellValue, activeKind) {
  if (!cellValue || typeof cellValue !== 'object') return cellValue;
  return cellValue[activeKind] !== undefined ? cellValue[activeKind] : null;
}

export function setMultiKindValue(cellValue, kind, value) {
  if (!cellValue || typeof cellValue !== 'object') cellValue = {};
  cellValue[kind] = value;
  return cellValue;
}

export function cleanMultiKindForSave(cellValue, activeKind) {
  if (!cellValue || typeof cellValue !== 'object') return cellValue;
  const result = {};
  if (activeKind && cellValue[activeKind] !== undefined) {
    result[activeKind] = cellValue[activeKind];
  }
  return result;
}

export function initMultiKindConfig(att) {
  if (!att || att.multikind || !isMultiKind(att)) return;
  att.multikind = { original: {} };
  const skip = new Set(['multikind', '_active_kind', 'attribute_kind', 'name']);
  for (const key in att) {
    if (!skip.has(key) && att.hasOwnProperty(key)) {
      try { att.multikind.original[key] = JSON.parse(JSON.stringify(att[key])); } catch(e) { att.multikind.original[key] = att[key]; }
    }
  }
}

export function switchMultiKind(att, newKind, st, colIdx) {
  if (!att || !att.multikind) return;
  const preserve = new Set(['multikind', '_active_kind', 'attribute_kind', 'name']);
  for (const key in att) {
    if (!preserve.has(key) && att.hasOwnProperty(key)) {
      delete att[key];
    }
  }
  if (att.multikind.original) {
    for (const key in att.multikind.original) {
      try { att[key] = JSON.parse(JSON.stringify(att.multikind.original[key])); } catch(e) { att[key] = att.multikind.original[key]; }
    }
  }
  if (att.multikind[newKind]) {
    for (const key in att.multikind[newKind]) {
      att[key] = att.multikind[newKind][key];
    }
  }
  att._active_kind = newKind;
}

export function buildMultiKindSelectorHtml(att, colIdx) {
  if (!isMultiKind(att)) return '';
  const kinds = att.attribute_kind;
  const activeKind = att._active_kind || kinds[0];
  const kindLabel = ATT_KIND_MAP[activeKind] || activeKind;
  const translatedLabel = window.t ? window.t('relation.kind.' + activeKind) || kindLabel : kindLabel;
  let html = '<div class="multikind-selector-bar" data-col="' + colIdx + '" data-testid="multikind-bar-' + colIdx + '">';
  html += '<span class="multikind-active-label">' + escapeHtml(translatedLabel) + '</span>';
  html += '<button class="multikind-dropdown-btn" data-testid="multikind-dropdown-' + colIdx + '" title="Switch kind">&#9660;</button>';
  html += '<div class="multikind-dropdown-menu" style="display:none;">';
  kinds.forEach(function(k) {
    const kLabel = ATT_KIND_MAP[k] || k;
    const kTranslated = window.t ? window.t('relation.kind.' + k) || kLabel : kLabel;
    const isActive = k === activeKind ? ' active' : '';
    html += '<div class="multikind-option' + isActive + '" data-kind="' + escapeHtml(k) + '" data-testid="multikind-opt-' + k + '">' + escapeHtml(kTranslated) + '</div>';
  });
  html += '</div></div>';
  return html;
}

export function initMultiKindSelectors(container, st, row, deps) {
  const { getAtt, createEditInputHtml, initRelationFieldsInContainer } = deps;
  container.querySelectorAll('.multikind-selector-bar').forEach(function(bar) {
    const colIdx = parseInt(bar.dataset.col);
    const att = getAtt(st, colIdx);
    if (!att || !isMultiKind(att)) return;
    const dropdownBtn = bar.querySelector('.multikind-dropdown-btn');
    const menu = bar.querySelector('.multikind-dropdown-menu');
    if (dropdownBtn && menu) {
      dropdownBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
      });
      menu.querySelectorAll('.multikind-option').forEach(function(opt) {
        opt.addEventListener('click', function(e) {
          e.stopPropagation();
          const newKind = opt.dataset.kind;
          switchMultiKind(att, newKind, st, colIdx);
          menu.style.display = 'none';
          const fieldWrapper = bar.closest('.row-field');
          if (fieldWrapper) {
            const inputArea = fieldWrapper.querySelector('.multikind-input-area');
            if (inputArea) {
              const val = row[colIdx];
              const activeVal = getMultiKindActiveValue(val, newKind);
              inputArea.innerHTML = createEditInputHtml(newKind, activeVal, colIdx, st);
              initRelationFieldsInContainer(inputArea, st, row, 'edit');
            }
          }
          bar.querySelector('.multikind-active-label').textContent = window.t ? window.t('relation.kind.' + newKind) || newKind : newKind;
          bar.querySelectorAll('.multikind-option').forEach(function(o) { o.classList.toggle('active', o.dataset.kind === newKind); });
        });
      });
    }
  });
}

export function formatCollectionForDisplay(value, type) {
  if (value === null || value === undefined) return '';
  if (type === 'tuple') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) { return value[k] != null ? String(value[k]) : 'null'; });
      return '(' + items.join(', ') + ')';
    }
    if (Array.isArray(value)) return '(' + value.join(', ') + ')';
    return String(value);
  }
  if (type === 'set') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) { return value[k] != null ? String(value[k]) : 'null'; });
      return '{' + items.join(', ') + '}';
    }
    if (Array.isArray(value)) return '{' + value.join(', ') + '}';
    return String(value);
  }
  if (type === 'bag') {
    if (typeof value === 'object' && !Array.isArray(value)) {
      const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
      const items = keys.map(function(k) {
        const entry = value[k];
        if (entry && typeof entry === 'object' && entry.value !== undefined) {
          return String(entry.value) + ' ×' + (entry.count || 1);
        }
        return String(entry);
      });
      return '⟅' + items.join(', ') + '⟆';
    }
    return String(value);
  }
  return String(value);
}

export function buildCollectionEditor(value, type, colIdx, att) {
  const editorId = 'collection-editor-' + colIdx + '-' + Date.now();
  let html = '<div class="collection-editor" data-col="' + colIdx + '" data-type="' + type + '" id="' + editorId + '">';
  const items = [];
  if (Array.isArray(value)) {
    value.forEach(function(v) { items.push(v); });
  } else if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort(function(a, b) { return parseInt(a) - parseInt(b); });
    keys.forEach(function(k) { items.push(value[k]); });
  }
  const elementKind = (att && att.element_kind) || 'string';
  items.forEach(function(item, idx) {
    let displayVal = '';
    if (type === 'bag' && item && typeof item === 'object' && item.value !== undefined) {
      displayVal = String(item.value);
      html += '<div class="collection-item" data-idx="' + idx + '">';
      html += '<input type="text" class="collection-item-value" value="' + escapeHtml(displayVal) + '" data-testid="collection-val-' + colIdx + '-' + idx + '" />';
      html += ' ×<input type="number" class="collection-item-count" value="' + (item.count || 1) + '" min="0" style="width:50px" data-testid="collection-count-' + colIdx + '-' + idx + '" />';
      html += '<button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + idx + '">✕</button>';
      html += '</div>';
    } else {
      displayVal = item != null ? String(item) : '';
      html += '<div class="collection-item" data-idx="' + idx + '">';
      html += '<input type="text" class="collection-item-value" value="' + escapeHtml(displayVal) + '" data-testid="collection-val-' + colIdx + '-' + idx + '" />';
      html += '<button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + idx + '">✕</button>';
      html += '</div>';
    }
  });
  html += '<button class="btn btn-sm btn-outline btn-collection-add" data-testid="collection-add-' + colIdx + '">+ Add</button>';
  html += '</div>';
  return html;
}

export function gatherCollectionValue(editor, row, colIdx, type) {
  const result = {};
  const items = editor.querySelectorAll('.collection-item');
  items.forEach(function(item, idx) {
    const valInput = item.querySelector('.collection-item-value');
    const val = valInput ? valInput.value : '';
    if (type === 'bag') {
      const countInput = item.querySelector('.collection-item-count');
      const count = countInput ? parseInt(countInput.value) || 0 : 1;
      result[String(idx)] = { value: val, count: count };
    } else if (type === 'set') {
      const existingVals = Object.values(result);
      if (!existingVals.includes(val)) {
        result[String(idx)] = val;
      }
    } else {
      result[String(idx)] = val;
    }
  });
  row[colIdx] = result;
}

export function initCollectionEditors(container, st, row) {
  container.querySelectorAll('.collection-editor').forEach(function(editor) {
    const colIdx = parseInt(editor.dataset.col);
    const type = editor.dataset.type;
    editor.querySelectorAll('.btn-collection-remove').forEach(function(btn) {
      btn.addEventListener('click', function() {
        const item = btn.closest('.collection-item');
        if (item) item.remove();
        gatherCollectionValue(editor, row, colIdx, type);
      });
    });
    const addBtn = editor.querySelector('.btn-collection-add');
    if (addBtn) {
      addBtn.addEventListener('click', function() {
        const items = editor.querySelectorAll('.collection-item');
        const newIdx = items.length;
        const newItem = document.createElement('div');
        newItem.className = 'collection-item';
        newItem.dataset.idx = newIdx;
        if (type === 'bag') {
          newItem.innerHTML = '<input type="text" class="collection-item-value" value="" data-testid="collection-val-' + colIdx + '-' + newIdx + '" /> ×<input type="number" class="collection-item-count" value="1" min="0" style="width:50px" data-testid="collection-count-' + colIdx + '-' + newIdx + '" /><button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + newIdx + '">✕</button>';
        } else {
          newItem.innerHTML = '<input type="text" class="collection-item-value" value="" data-testid="collection-val-' + colIdx + '-' + newIdx + '" /><button class="btn-collection-remove" data-testid="collection-remove-' + colIdx + '-' + newIdx + '">✕</button>';
        }
        addBtn.parentNode.insertBefore(newItem, addBtn);
        newItem.querySelector('.btn-collection-remove').addEventListener('click', function() {
          newItem.remove();
          gatherCollectionValue(editor, row, colIdx, type);
        });
        const valInput = newItem.querySelector('.collection-item-value');
        if (valInput) valInput.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
        const countInput = newItem.querySelector('.collection-item-count');
        if (countInput) countInput.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
      });
    }
    editor.querySelectorAll('.collection-item-value, .collection-item-count').forEach(function(inp) {
      inp.addEventListener('change', function() { gatherCollectionValue(editor, row, colIdx, type); });
    });
  });
}
