import { getSelectSupplementaryOptions, updateRecentlyUsed } from '../core/options.js';

let _deps = {};

export function setAccordionDeps(deps) {
  _deps = deps;
}

function t(k) { return (window.t || function(x) { return x; })(k); }

export function buildAccordionSelectWidget(st, colIdx, currentValue) {
  const colName = st.columnNames[colIdx];
  const suppl = getSelectSupplementaryOptions(st, colName);
  const allOptions = suppl.mainOptions;

  const wrapper = document.createElement('div');
  wrapper.className = 'accordion-select-widget';
  wrapper.setAttribute('data-testid', 'accordion-select-' + colName);

  const hiddenInput = document.createElement('input');
  hiddenInput.type = 'hidden';
  hiddenInput.setAttribute('data-col', colIdx);
  hiddenInput.value = currentValue || '';
  wrapper.appendChild(hiddenInput);

  const display = document.createElement('div');
  display.className = 'accordion-select-display';
  display.setAttribute('data-testid', 'accordion-select-display-' + colName);
  const currentLabel = (currentValue && allOptions[currentValue]) ? allOptions[currentValue] : '';
  display.textContent = currentLabel || t('relation.common.select_placeholder');
  if (!currentLabel) display.classList.add('placeholder');
  wrapper.appendChild(display);

  const dropdown = document.createElement('div');
  dropdown.className = 'accordion-select-dropdown';
  dropdown.style.display = 'none';

  function selectOption(key) {
    hiddenInput.value = key;
    const label = allOptions[key] || key;
    display.textContent = label;
    display.classList.remove('placeholder');
    dropdown.style.display = 'none';
    updateRecentlyUsed(st, colName, String(key));
    hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function buildSection(titleKey, keys, isAllSection) {
    if (!keys || keys.length === 0) return null;
    const section = document.createElement('div');
    section.className = 'accordion-select-section';

    const header = document.createElement('div');
    header.className = 'accordion-select-header';
    const arrow = document.createElement('span');
    arrow.className = 'accordion-select-arrow';
    arrow.textContent = '▶';
    header.appendChild(arrow);
    const titleSpan = document.createElement('span');
    titleSpan.textContent = t(titleKey);
    header.appendChild(titleSpan);

    if (isAllSection) {
      const sortToggle = document.createElement('span');
      sortToggle.className = 'accordion-select-sort-toggle';
      sortToggle.setAttribute('data-testid', 'accordion-sort-toggle-' + colName);
      sortToggle.textContent = t('relation.select.sort_defined');
      sortToggle.dataset.sort = 'defined';
      sortToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        const currentSort = sortToggle.dataset.sort;
        if (currentSort === 'defined') {
          sortToggle.dataset.sort = 'alphabetical';
          sortToggle.textContent = t('relation.select.sort_alphabetical');
          renderAllOptions(body, true);
        } else {
          sortToggle.dataset.sort = 'defined';
          sortToggle.textContent = t('relation.select.sort_defined');
          renderAllOptions(body, false);
        }
      });
      header.appendChild(sortToggle);
    }

    const body = document.createElement('div');
    body.className = 'accordion-select-body';
    body.style.display = 'none';

    header.addEventListener('click', () => {
      const isOpen = body.style.display !== 'none';
      body.style.display = isOpen ? 'none' : 'block';
      arrow.textContent = isOpen ? '▶' : '▼';
    });

    if (isAllSection) {
      renderAllOptions(body, false);
    } else {
      keys.forEach(key => {
        const opt = document.createElement('div');
        opt.className = 'accordion-select-option';
        opt.setAttribute('data-testid', 'accordion-option-' + key);
        opt.textContent = allOptions[key] || key;
        if (key === currentValue) opt.classList.add('selected');
        opt.addEventListener('click', () => selectOption(key));
        body.appendChild(opt);
      });
    }

    section.appendChild(header);
    section.appendChild(body);
    return section;
  }

  function renderAllOptions(container, alphabetical) {
    container.innerHTML = '';
    let entries = Object.entries(allOptions);
    if (alphabetical) {
      entries = entries.filter(([k]) => !k.startsWith('---')).slice().sort((a, b) => String(a[1]).localeCompare(String(b[1])));
    }
    entries.forEach(([key, label]) => {
      if (key.startsWith('---')) {
        if (!alphabetical) {
          const sep = document.createElement('div');
          sep.className = 'accordion-select-separator';
          sep.textContent = label || '';
          container.appendChild(sep);
        }
        return;
      }
      const opt = document.createElement('div');
      opt.className = 'accordion-select-option';
      opt.setAttribute('data-testid', 'accordion-option-' + key);
      opt.textContent = label || key;
      if (key === currentValue) opt.classList.add('selected');
      opt.addEventListener('click', () => selectOption(key));
      container.appendChild(opt);
    });
  }

  if (suppl.fixed.length > 0) {
    const sec = buildSection('relation.select.section_fixed', suppl.fixed, false);
    if (sec) dropdown.appendChild(sec);
  }
  if (suppl.recentlyUsed.length > 0) {
    const sec = buildSection('relation.select.section_recently_used', suppl.recentlyUsed, false);
    if (sec) dropdown.appendChild(sec);
  }
  if (suppl.mostUsed.length > 0) {
    const sec = buildSection('relation.select.section_most_used', suppl.mostUsed, false);
    if (sec) dropdown.appendChild(sec);
  }
  const allKeys = Object.keys(allOptions);
  const allSec = buildSection('relation.select.section_all', allKeys, true);
  if (allSec) dropdown.appendChild(allSec);

  wrapper.appendChild(dropdown);

  display.addEventListener('click', () => {
    const isOpen = dropdown.style.display !== 'none';
    dropdown.style.display = isOpen ? 'none' : 'block';
  });

  const closeOnOutsideClick = (e) => {
    if (!wrapper.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  };
  document.addEventListener('click', closeOnOutsideClick);

  wrapper._cleanupAccordion = () => {
    document.removeEventListener('click', closeOnOutsideClick);
  };

  return wrapper;
}

export function initAccordionSelectsInContainer(container, st) {
  container.querySelectorAll('.accordion-select-placeholder').forEach(placeholder => {
    const colIdx = parseInt(placeholder.dataset.col);
    const currentValue = placeholder.dataset.value || '';
    const widget = buildAccordionSelectWidget(st, colIdx, currentValue);
    placeholder.replaceWith(widget);
  });
}
