import { getSelectSupplementaryOptions, updateRecentlyUsed } from '../core/options.js';

let _deps = {};

/**
 * Sets external dependencies for the accordion module.
 * Uses the shared dependency-injection pattern (_deps object) consistent with other UI modules.
 * @param {Object} deps - Dependencies object (currently unused but reserved for future needs).
 */
export function setAccordionDeps(deps) {
  _deps = deps;
}

/**
 * Translation helper with fallback.
 * Delegates to the global `window.t` if available; otherwise returns the key unchanged.
 * @param {string} k - Translation key.
 * @returns {string} Translated string or the key itself.
 */
function t(k) { return (window.t || function(x) { return x; })(k); }

/**
 * Builds a fully interactive accordion-based select widget for a given column.
 *
 * The widget replaces a standard `<select>` element with a custom dropdown that groups
 * options into collapsible accordion sections: fixed, recently used, most used, and all.
 * The "all" section supports toggling between defined order and alphabetical sort.
 *
 * Structure:
 *   - Hidden `<input>` stores the selected value (fires `input` event on change for form integration).
 *   - Display `<div>` shows the currently selected label or a placeholder.
 *   - Dropdown `<div>` contains accordion sections built from `getSelectSupplementaryOptions`.
 *
 * Pattern: DOM construction via `document.createElement` (no innerHTML for XSS safety).
 * Cleanup: Exposes `wrapper._cleanupAccordion()` to remove the outside-click listener
 *          when the widget is removed from the DOM. Callers should invoke this to prevent
 *          memory leaks — currently there is no automatic teardown.
 *
 * @param {Object} st - Relation state object containing column definitions, options, etc.
 * @param {number} colIdx - Zero-based column index identifying which column this widget is for.
 * @param {string} currentValue - The currently selected option key, or empty string for none.
 * @returns {HTMLDivElement} The accordion select widget DOM element.
 */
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

  /**
   * Selects an option: updates the hidden input value, refreshes the display label,
   * closes the dropdown, records the choice in recently-used tracking, and dispatches
   * an `input` event so form-level listeners can react.
   * @param {string} key - The option key to select.
   */
  function selectOption(key) {
    hiddenInput.value = key;
    const label = allOptions[key] || key;
    display.textContent = label;
    display.classList.remove('placeholder');
    dropdown.style.display = 'none';
    updateRecentlyUsed(st, colName, String(key));
    hiddenInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /**
   * Builds a collapsible accordion section containing a list of option items.
   *
   * Each section has a clickable header (with arrow indicator) that toggles the body's
   * visibility. The "all" section (`isAllSection=true`) additionally receives a sort
   * toggle button that lets the user switch between defined order and alphabetical order.
   *
   * Separator entries (keys starting with `'---'`) are rendered as visual dividers in
   * defined-order mode and omitted in alphabetical mode.
   *
   * @param {string} titleKey - Translation key for the section title.
   * @param {string[]} keys - Array of option keys to display in this section.
   * @param {boolean} isAllSection - If true, adds sort toggle and uses `renderAllOptions`
   *                                 for rendering (supports separators and re-sorting).
   * @returns {HTMLDivElement|null} The section DOM element, or null if `keys` is empty.
   */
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

  /**
   * Renders all options into a container, optionally sorted alphabetically.
   *
   * Clears the container first (`innerHTML = ''`), then iterates over `allOptions` entries.
   * In defined-order mode, separator keys (starting with `'---'`) are rendered as visual
   * dividers. In alphabetical mode, separators are filtered out and entries are sorted
   * by their display label using locale-aware comparison.
   *
   * Note: Uses `innerHTML = ''` for clearing — safe here since the container is freshly
   * built and only contains our own elements.
   *
   * @param {HTMLDivElement} container - The body element of the "all" accordion section.
   * @param {boolean} alphabetical - If true, sort entries alphabetically and hide separators.
   */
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

/**
 * Scans a container for `.accordion-select-placeholder` elements and replaces each
 * with a fully built accordion select widget.
 *
 * Placeholder elements must have `data-col` (column index) and optionally `data-value`
 * (current selected value) attributes. This is used during form rendering to defer
 * widget construction until the DOM is ready.
 *
 * @param {HTMLElement} container - Parent DOM element to scan for placeholders.
 * @param {Object} st - Relation state object passed through to `buildAccordionSelectWidget`.
 */
export function initAccordionSelectsInContainer(container, st) {
  container.querySelectorAll('.accordion-select-placeholder').forEach(placeholder => {
    const colIdx = parseInt(placeholder.dataset.col);
    const currentValue = placeholder.dataset.value || '';
    const widget = buildAccordionSelectWidget(st, colIdx, currentValue);
    placeholder.replaceWith(widget);
  });
}
