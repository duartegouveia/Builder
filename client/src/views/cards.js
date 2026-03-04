import { state, getSortedIndices, getFilteredIndices, setFilteredIndices, setSortedIndices,
  getCurrentView, getCardsPageSize, setCardsPageSize, getCardsCurrentPage, setCardsCurrentPage,
  getSelectedRows, getHighlightedRow, setHighlightedRow, setCurrentHierarchyValue, setCurrentPage,
  getShowAllDescendants, setShowAllDescendants } from '../core/state.js';
import { buildHierarchyPath, countDirectChildren, countAllDescendants } from '../core/hierarchy.js';
import { isAuditAtt, getAuditColumnIndices, hasAnyAuditColumns, formatAuditDisplay } from '../core/audit.js';
import { isLookupAtt, getLookupConfig, resolveLookupPath } from '../core/lookups.js';

let _deps = {};
let cardsResizeObserver = null;

export function setCardsDeps(deps) {
  _deps = deps;
}

function t(key) { return _deps.t ? _deps.t(key) : key; }
function el(selector) { return _deps.el ? _deps.el(selector) : document.querySelector(selector); }
function escapeHtml(s) { return _deps.escapeHtml ? _deps.escapeHtml(s) : s; }
function getAtt(st, colIdx) { return _deps.getAtt ? _deps.getAtt(st, colIdx) : null; }
function getAttDisplayName(st, colIdx) { return _deps.getAttDisplayName ? _deps.getAttDisplayName(st, colIdx) : (st.columnNames?.[colIdx] || ''); }
function formatCellValue(value, type, colName, st) { return _deps.formatCellValue ? _deps.formatCellValue(value, type, colName, st) : String(value ?? ''); }
function getColumnOptions(st, colName) { return _deps.getColumnOptions ? _deps.getColumnOptions(st, colName) : {}; }
function buildMultiOptionsMenuHtml(st, selectedCount, filteredCount) { return _deps.buildMultiOptionsMenuHtml ? _deps.buildMultiOptionsMenuHtml(st, selectedCount, filteredCount) : ''; }
function handleMultiAction(st, action, opts) { return _deps.handleMultiAction ? _deps.handleMultiAction(st, action, opts) : undefined; }
function shouldShowHierarchy(st) { return _deps.shouldShowHierarchy ? _deps.shouldShowHierarchy(st) : false; }
function showNestedRelationDialog(rowIdx, colIdx, st) { return _deps.showNestedRelationDialog ? _deps.showNestedRelationDialog(rowIdx, colIdx, st) : undefined; }
function closeAllMenus() { return _deps.closeAllMenus ? _deps.closeAllMenus() : undefined; }
function showGenericDialog(title, contentHtml) { return _deps.showGenericDialog ? _deps.showGenericDialog(title, contentHtml) : undefined; }
function renderQrToCanvas(canvas, data, size) { return _deps.renderQrToCanvas ? _deps.renderQrToCanvas(canvas, data, size) : undefined; }
function handleLineAction(st, action, rowIdx) { return _deps.handleLineAction ? _deps.handleLineAction(st, action, rowIdx) : undefined; }

export function renderCardsView(st = state) {
  if (!st.relation) return;
  
  const wrapper = st.container ? st.container.querySelector('.cards-view-wrapper') : el('.cards-view-wrapper');
  const cardsContent = st.container ? st.container.querySelector('.cards-content') : el('.cards-content');
  const cardsNavigation = st.container ? st.container.querySelector('.cards-navigation') : el('.cards-navigation');
  
  if (!wrapper || !cardsContent || !cardsNavigation) return;
  
  if (!st.relation.items || st.relation.items.length === 0) {
    cardsContent.innerHTML = '<p class="text-muted-foreground text-center py-8">' + t('relation.cards.no_data') + '</p>';
    cardsNavigation.innerHTML = '';
    return;
  }
  
  if (getSortedIndices(st).length === 0 && getFilteredIndices(st).length === 0) {
    setFilteredIndices(st, [...Array(st.relation.items.length).keys()]);
    setSortedIndices(st, [...getFilteredIndices(st)]);
  }
  
  const indices = getSortedIndices(st);
  
  if (!st.container && !cardsResizeObserver) {
    cardsResizeObserver = new ResizeObserver(() => {
      if (getCurrentView(st) === 'cards') {
        renderCardsView(st);
      }
    });
    cardsResizeObserver.observe(wrapper);
  }
  
  const containerWidth = wrapper.offsetWidth || 900;
  const cardMinWidth = 200;
  const cardsPerRow = Math.max(2, Math.floor(containerWidth / cardMinWidth));
  
  const pageSizeOptions = [3, 6, 9, 12].map(rows => rows * cardsPerRow);
  setCardsPageSize(st, pageSizeOptions.find(s => s >= getCardsPageSize(st)) || pageSizeOptions[0]);
  
  const totalItems = indices.length;
  const totalPages = Math.ceil(totalItems / getCardsPageSize(st));
  const startIdx = (getCardsCurrentPage(st) - 1) * getCardsPageSize(st);
  const endIdx = Math.min(startIdx + getCardsPageSize(st), totalItems);
  const pageIndices = indices.slice(startIdx, endIdx);
  
  const existingBcPrev = wrapper.querySelector('.cards-breadcrumb-bar');
  if (existingBcPrev) existingBcPrev.remove();
  const showHierarchy = shouldShowHierarchy(st);
  if (showHierarchy) {
    let breadcrumbHtml = '<div class="cards-breadcrumb-bar hierarchy-breadcrumb-bar" data-testid="cards-hierarchy-breadcrumb">';
    const hierPath = buildHierarchyPath(st);
    hierPath.forEach((segment, segIdx) => {
      if (segIdx > 0) breadcrumbHtml += '<span class="hierarchy-breadcrumb-sep"> > </span>';
      const direct = countDirectChildren(st, segment.value);
      const total = countAllDescendants(st, segment.value);
      breadcrumbHtml += '<span class="hierarchy-breadcrumb-segment' + (segIdx === hierPath.length - 1 ? ' active' : '') + '" data-testid="cards-breadcrumb-' + segIdx + '" data-hier-value="' + escapeHtml(String(segment.value)) + '">';
      breadcrumbHtml += escapeHtml(segment.label) + ' ' + direct + '>' + total;
      breadcrumbHtml += '</span>';
    });
    const showAllChecked = getShowAllDescendants(st) ? ' checked' : '';
    breadcrumbHtml += '<label class="hierarchy-show-all-label"><input type="checkbox" class="hierarchy-show-all-checkbox cards-show-all-descendants"' + showAllChecked + '> <span>' + t('relation.hierarchy.show_all_descendants') + '</span></label>';
    breadcrumbHtml += '</div>';
    cardsContent.insertAdjacentHTML('beforebegin', breadcrumbHtml);
    const bcBar = wrapper.querySelector('.cards-breadcrumb-bar');
    if (bcBar) {
      bcBar.querySelectorAll('.hierarchy-breadcrumb-segment').forEach(seg => {
        seg.style.cursor = 'pointer';
        seg.addEventListener('click', () => {
          const val = seg.dataset.hierValue;
          setCurrentHierarchyValue(st, val === 'undefined' ? '' : val);
          setCurrentPage(st, 1);
          renderCardsView(st);
        });
      });
      const showAllCb = bcBar.querySelector('.cards-show-all-descendants');
      if (showAllCb) {
        showAllCb.addEventListener('change', () => {
          setShowAllDescendants(st, showAllCb.checked);
          setCurrentPage(st, 1);
          renderCardsView(st);
        });
      }
    }
  } else {
    const existingBc = wrapper.querySelector('.cards-breadcrumb-bar');
    if (existingBc) existingBc.remove();
  }

  let cardsHtml = '<div class="cards-grid" style="display: grid; grid-template-columns: repeat(' + cardsPerRow + ', 1fr); gap: 16px;">';
  
  const numCols = st.columnNames.length;
  const gridCols = Math.min(numCols, 4);
  
  pageIndices.forEach((rowIdx, i) => {
    const row = st.relation.items[rowIdx];
    const isSelected = getSelectedRows(st).has(rowIdx);
    const isHighlighted = getHighlightedRow(st) === rowIdx;
    
    cardsHtml += '<div class="data-card' + (isSelected ? ' selected' : '') + (isHighlighted ? ' highlighted' : '') + '" data-row-idx="' + rowIdx + '" style="--card-grid-cols: ' + gridCols + ';">';
    cardsHtml += '<div class="data-card-header">';
    cardsHtml += '<input type="checkbox" class="data-card-checkbox" ' + (isSelected ? 'checked' : '') + ' data-row-idx="' + rowIdx + '">';
    cardsHtml += '<span class="data-card-id">#' + (rowIdx + 1) + '</span>';
    cardsHtml += '</div>';
    cardsHtml += '<div class="data-card-body">';
    
    st.columnNames.forEach((colName, colIdx) => {
      const colAtt = getAtt(st, colIdx);
      if (isAuditAtt(colAtt)) return;
      if (colAtt && Array.isArray(colAtt.attribute_kind)) {
        const activeKind = colAtt._active_kind || colAtt.attribute_kind[0];
        if (activeKind === 'group') return;
      }
      let value = row[colIdx];
      let type = st.columnTypes[colIdx];
      if (type === 'lookup' && isLookupAtt(colAtt)) {
        const lookupCfg = getLookupConfig(colAtt);
        const resolved = resolveLookupPath(st, rowIdx, lookupCfg.path);
        value = resolved.value;
        type = resolved.targetType || 'string';
      }
      let displayValue = formatCellValue(value, type, colName, st);
      
      let tooltipValue = '';
      if (value !== null && value !== undefined) {
        if (type === 'select') {
          const colOptions = getColumnOptions(st, colName);
          tooltipValue = (colOptions && colOptions[value] !== undefined) ? colOptions[value] : String(value);
        } else if (type === 'relation') {
          tooltipValue = (value?.items?.length || 0) + ' rows';
        } else {
          tooltipValue = String(value);
        }
      }
      
      const isWide = type === 'textarea' || type === 'relation' || type === 'string';
      const fieldClass = 'data-card-field data-card-col-' + colIdx + (isWide ? ' data-card-field-wide' : '');
      
      const dataAttrs = type === 'relation' ? ' data-row-idx="' + rowIdx + '" data-col-idx="' + colIdx + '" data-type="relation"' : '';
      
      const displayColName = getAttDisplayName(st, colIdx);
      cardsHtml += '<div class="' + fieldClass + '" title="' + escapeHtml(displayColName) + ': ' + escapeHtml(tooltipValue) + '"' + dataAttrs + '>';
      cardsHtml += '<span class="data-card-value">' + displayValue + '</span>';
      cardsHtml += '</div>';
    });
    
    if (hasAnyAuditColumns(st)) {
      const auditIdx = getAuditColumnIndices(st);
      const lines = formatAuditDisplay(row, auditIdx);
      if (lines.length > 0) {
        cardsHtml += '<div class="data-card-audit">';
        cardsHtml += lines.map(l => '<div class="audit-line">' + l + '</div>').join('');
        cardsHtml += '</div>';
      }
    }
    
    cardsHtml += '</div>';
    cardsHtml += '</div>';
  });
  
  cardsHtml += '</div>';
  cardsContent.innerHTML = cardsHtml;

  cardsContent.querySelectorAll('.gps-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const coords = el.dataset.coords || '';
      const parts = coords.split(',').map(s => s.trim());
      const lat = parts[0] || '';
      const lng = parts[1] || '';
      const mapsUrl = lat && lng ? `https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=15/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}` : '';
      let html = '<div class="gps-dialog-content">';
      html += '<p><b>' + t('relation.cards.gps_coordinates') + ':</b> ' + escapeHtml(coords) + '</p>';
      if (mapsUrl) {
        html += '<p><a href="' + escapeHtml(mapsUrl) + '" target="_blank" rel="noopener">' + t('relation.cards.open_in_maps') + ' ↗</a></p>';
      }
      html += '</div>';
      showGenericDialog(t('relation.cards.gps_coordinates'), html);
    });
  });
  cardsContent.querySelectorAll('.html-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const rawHtml = el.dataset.html || '';
      let html = '<div class="html-dialog-content" style="max-height:400px;overflow:auto;border:1px solid var(--border);padding:8px;border-radius:4px;">';
      html += rawHtml;
      html += '</div>';
      showGenericDialog(t('relation.cards.html_content'), html);
    });
  });
  cardsContent.querySelectorAll('.button-card-icon').forEach(el => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = el.closest('.data-card');
      if (!card) return;
      const rowIdx = parseInt(card.dataset.rowIdx);
      if (isNaN(rowIdx)) return;
      const lineOpts = st.rel_options.general_line_options || [];
      if (lineOpts.length === 0) return;
      let html = '<div class="button-dialog-actions">';
      lineOpts.forEach(action => {
        html += '<button class="btn btn-outline button-dialog-action" data-action="' + escapeHtml(action) + '" style="display:block;width:100%;margin-bottom:6px;padding:8px;text-align:left;">' + escapeHtml(t('relation.rowops.' + action.toLowerCase().replace(/\s+/g, '_')) || action) + '</button>';
      });
      html += '</div>';
      const dialogTitle = t('relation.cards.actions');
      showGenericDialog(dialogTitle, html);
      const overlay = document.querySelector('.generic-dialog-overlay:last-of-type');
      if (overlay) {
        overlay.querySelectorAll('.button-dialog-action').forEach(btn => {
          btn.addEventListener('click', () => {
            overlay.remove();
            handleLineAction(st, btn.dataset.action, rowIdx);
          });
        });
      }
    });
  });
  cardsContent.querySelectorAll('.qr-card-icon').forEach(el => {
    const data = el.dataset.qr || '';
    const canvas = el.querySelector('.qr-card-canvas');
    if (canvas && data) renderQrToCanvas(canvas, data, 64);
  });
  
  const totalRecords = st.relation.items.length;
  const filteredRecords = getFilteredIndices(st).length;
  const selectedRecords = getSelectedRows(st).size;
  const hasFilter = filteredRecords !== totalRecords;
  
  const selectedCount = getSelectedRows(st).size;
  const filteredCount = getSortedIndices(st).length;
  const showMulticheck = st.rel_options.show_multicheck;

  let navHtml = '<div class="cards-left">';
  navHtml += '<div class="cards-info">';
  navHtml += '<span class="cards-info-total" data-i18n="relation.pagination.total">' + totalRecords + ' ' + t('relation.pagination.total') + '</span>';
  if (hasFilter) {
    navHtml += '<span class="cards-info-filtered" data-i18n="relation.pagination.filtered">' + filteredRecords + ' ' + t('relation.pagination.filtered') + '</span>';
  }
  navHtml += '<span class="cards-info-selected' + (showMulticheck ? '' : ' hidden') + '" data-i18n="relation.pagination.checked">' + selectedRecords + ' ' + t('relation.pagination.checked') + '</span>';
  navHtml += '</div>';
  const hasMultiOpts = (st.rel_options.general_multi_options || []).length > 0;
  navHtml += '<div class="cards-actions' + (showMulticheck && hasMultiOpts ? '' : ' hidden') + '">';
  navHtml += buildMultiOptionsMenuHtml(st, selectedCount, filteredCount);
  navHtml += '</div>';
  navHtml += '</div>';

  navHtml += '<div class="cards-right">';
  navHtml += '<select class="cards-page-size">';
  pageSizeOptions.forEach(size => {
    navHtml += '<option value="' + size + '" ' + (getCardsPageSize(st) === size ? 'selected' : '') + '>' + size + ' ' + t('relation.pagination.per_card') + '</option>';
  });
  navHtml += '</select>';
  navHtml += '<div class="cards-pagination">';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-first" ' + (getCardsCurrentPage(st) <= 1 ? 'disabled' : '') + '>⟨⟨</button>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-prev" ' + (getCardsCurrentPage(st) <= 1 ? 'disabled' : '') + '>⟨</button>';
  navHtml += '<span data-i18n="relation.pagination.page">' + t('relation.pagination.page') + ' ' + getCardsCurrentPage(st) + ' ' + t('relation.pagination.of') + ' ' + totalPages + '</span>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-next" ' + (getCardsCurrentPage(st) >= totalPages ? 'disabled' : '') + '>⟩</button>';
  navHtml += '<button class="btn btn-outline btn-sm" data-action="cards-last" ' + (getCardsCurrentPage(st) >= totalPages ? 'disabled' : '') + '>⟩⟩</button>';
  navHtml += '</div>';
  navHtml += '</div>';
  
  cardsNavigation.innerHTML = navHtml;
  
  cardsContent.querySelectorAll('.data-card-checkbox').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const idx = parseInt(e.target.dataset.rowIdx);
      if (e.target.checked) {
        getSelectedRows(st).add(idx);
      } else {
        getSelectedRows(st).delete(idx);
      }
      e.target.closest('.data-card').classList.toggle('selected', e.target.checked);
    });
  });
  
  cardsContent.querySelectorAll('.data-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('input, [data-type="relation"]')) return;
      
      const rowIdx = parseInt(card.dataset.rowIdx);
      const currentHighlight = getHighlightedRow(st);
      if (currentHighlight === rowIdx) {
        setHighlightedRow(st, null);
        card.classList.remove('highlighted');
      } else {
        cardsContent.querySelectorAll('.data-card.highlighted').forEach(c => {
          c.classList.remove('highlighted');
        });
        setHighlightedRow(st, rowIdx);
        card.classList.add('highlighted');
      }
    });
  });
  
  cardsContent.querySelectorAll('[data-type="relation"]').forEach(field => {
    field.style.cursor = 'pointer';
    field.addEventListener('click', (e) => {
      const rowIdx = parseInt(field.dataset.rowIdx);
      const colIdx = parseInt(field.dataset.colIdx);
      showNestedRelationDialog(rowIdx, colIdx, st);
    });
  });
  
  cardsNavigation.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const action = e.target.dataset.action;
      if (action === 'cards-first') setCardsCurrentPage(st, 1);
      else if (action === 'cards-prev') setCardsCurrentPage(st, Math.max(1, getCardsCurrentPage(st) - 1));
      else if (action === 'cards-next') setCardsCurrentPage(st, Math.min(totalPages, getCardsCurrentPage(st) + 1));
      else if (action === 'cards-last') setCardsCurrentPage(st, totalPages);
      renderCardsView(st);
    });
  });
  
  cardsNavigation.querySelector('.cards-page-size')?.addEventListener('change', (e) => {
    setCardsPageSize(st, parseInt(e.target.value));
    setCardsCurrentPage(st, 1);
    renderCardsView(st);
  });
  
  const cardsCheckedTrigger = cardsNavigation.querySelector('.checked-actions-trigger');
  const cardsCheckedMenu = cardsNavigation.querySelector('.checked-actions-menu');
  if (cardsCheckedTrigger && cardsCheckedMenu) {
    cardsCheckedTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = cardsCheckedMenu.classList.contains('open');
      closeAllMenus();
      if (!isOpen) {
        const rect = cardsCheckedTrigger.getBoundingClientRect();
        const vpW = window.innerWidth;
        const vpH = window.innerHeight;
        cardsCheckedMenu.style.position = 'fixed';
        cardsCheckedMenu.style.maxWidth = (vpW - 8) + 'px';
        cardsCheckedMenu.classList.add('open');
        const menuW = cardsCheckedMenu.offsetWidth;
        const menuH = cardsCheckedMenu.offsetHeight;
        cardsCheckedMenu.style.left = Math.max(4, Math.min(rect.left, vpW - menuW - 4)) + 'px';
        if (rect.bottom + menuH > vpH - 4) {
          cardsCheckedMenu.style.top = Math.max(4, rect.top - menuH) + 'px';
        } else {
          cardsCheckedMenu.style.top = rect.bottom + 'px';
        }
      }
    });
    cardsCheckedMenu.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (btn && !btn.disabled) {
        cardsCheckedMenu.classList.remove('open');
        handleMultiAction(st, btn.dataset.action, { pageIndices, allIndices: indices, renderFn: () => renderCardsView(st) });
      }
    });
  }
}
