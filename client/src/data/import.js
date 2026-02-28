// ─── Import from File ───────────────────────────────────────────────────
import { parseCSV, parseJSONFile, parseXMLFile, parseHTMLFile, parseExcelXML } from './parsers.js';
function _rb(name) { return window._rb && window._rb[name]; }


export function showImportDialog(st) {
  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'import-dialog';

  dialog.innerHTML = `
    <div class="import-dialog-header">
      <h3>${t('relation.import.title')}</h3>
      <button class="btn btn-outline import-close">✕</button>
    </div>
    <div class="import-dialog-body">
      <div class="import-step import-step-upload">
        <label class="import-label">${t('relation.import.select_file')}</label>
        <div class="import-dropzone" data-testid="import-dropzone">
          <span class="import-dropzone-text">${t('relation.import.dropzone_text')}</span>
          <input type="file" class="import-file-input" accept=".csv,.tsv,.txt,.xls,.xml,.html,.htm,.json" style="display:none">
        </div>
        <div class="import-file-info" style="display:none"></div>
      </div>
      <div class="import-step import-step-tables" style="display:none">
        <label class="import-label">${t('relation.import.tables_found')}</label>
        <select class="import-table-select"></select>
      </div>
      <div class="import-step import-step-preview" style="display:none">
        <label class="import-label">${t('relation.import.preview_label')}</label>
        <div class="import-preview-table-wrap"></div>
      </div>
      <div class="import-step import-step-mapping" style="display:none">
        <label class="import-label">${t('relation.import.column_mapping')}</label>
        <div class="import-mapping-body"></div>
      </div>
      <div class="import-step import-step-text" style="display:none">
        <label class="import-label">${t('relation.import.edit_data_text')}</label>
        <textarea class="import-text-area" rows="10" spellcheck="false"></textarea>
      </div>
    </div>
    <div class="import-dialog-footer">
      <button class="btn btn-outline import-cancel">${t('relation.common.cancel')}</button>
      <button class="btn btn-outline import-edit-text" style="display:none">${t('relation.import.edit_text_btn')}</button>
      <button class="btn btn-primary import-confirm" style="display:none">${t('relation.import.confirm_btn')}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const closeDialog = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.import-close').addEventListener('click', closeDialog);
  dialog.querySelector('.import-cancel').addEventListener('click', closeDialog);

  const dropzone = dialog.querySelector('.import-dropzone');
  const fileInput = dialog.querySelector('.import-file-input');
  const fileInfo = dialog.querySelector('.import-file-info');
  const stepTables = dialog.querySelector('.import-step-tables');
  const tableSelect = dialog.querySelector('.import-table-select');
  const stepPreview = dialog.querySelector('.import-step-preview');
  const previewWrap = dialog.querySelector('.import-preview-table-wrap');
  const stepMapping = dialog.querySelector('.import-step-mapping');
  const mappingBody = dialog.querySelector('.import-mapping-body');
  const stepText = dialog.querySelector('.import-step-text');
  const textArea = dialog.querySelector('.import-text-area');
  const editTextBtn = dialog.querySelector('.import-edit-text');
  const confirmBtn = dialog.querySelector('.import-confirm');

  let parsedTables = [];
  let currentTable = null;
  let columnMapping = [];

  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', e => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    if (e.dataTransfer.files.length > 0) processFile(e.dataTransfer.files[0]);
  });
  fileInput.addEventListener('change', () => { if (fileInput.files.length > 0) processFile(fileInput.files[0]); });

  async function processFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    fileInfo.style.display = '';
    fileInfo.textContent = tf('relation.import.file_info', {name: file.name, size: (file.size / 1024).toFixed(1)});
    dropzone.style.display = 'none';

    try {
      const text = await file.text();
      parsedTables = [];

      if (ext === 'csv' || ext === 'tsv' || ext === 'txt') {
        parsedTables = [parseCSV(text, ext === 'tsv' ? '\t' : null)];
      } else if (ext === 'json') {
        parsedTables = parseJSONFile(text);
      } else if (ext === 'xml') {
        parsedTables = parseXMLFile(text);
      } else if (ext === 'html' || ext === 'htm') {
        parsedTables = parseHTMLFile(text);
      } else if (ext === 'xlsx') {
        _rb('showToast')(t('relation.toast.xlsx_not_supported'), 'error');
        return;
      } else if (ext === 'xls') {
        parsedTables = parseExcelXML(text);
      } else {
        _rb('showToast')(tf('relation.toast.format_not_supported', {ext}), 'error');
        return;
      }

      if (parsedTables.length === 0) {
        _rb('showToast')(t('relation.toast.no_tables_found'), 'warning');
        return;
      }

      if (parsedTables.length > 1) {
        stepTables.style.display = '';
        tableSelect.innerHTML = '';
        parsedTables.forEach((t, i) => {
          const opt = document.createElement('option');
          opt.value = i;
          opt.textContent = t.name || `Tabela ${i + 1} (${t.rows.length} registos)`;
          tableSelect.appendChild(opt);
        });
        tableSelect.addEventListener('change', () => selectTable(parseInt(tableSelect.value)));
      }

      selectTable(0);
    } catch (err) {
      _rb('showToast')(tf('relation.toast.file_error', {msg: err.message}), 'error');
    }
  }

  function selectTable(idx) {
    currentTable = parsedTables[idx];
    if (!currentTable) return;

    showPreview(currentTable);
    buildMapping(currentTable);
    editTextBtn.style.display = '';
    confirmBtn.style.display = '';
  }

  function showPreview(table) {
    stepPreview.style.display = '';
    let html = '<table class="import-preview-table"><thead><tr>';
    table.headers.forEach(h => { html += `<th>${h}</th>`; });
    html += '</tr></thead><tbody>';
    const previewRows = table.rows.slice(0, 10);
    previewRows.forEach(row => {
      html += '<tr>';
      row.forEach(cell => { html += `<td>${cell == null ? '' : cell}</td>`; });
      html += '</tr>';
    });
    if (table.rows.length > 10) {
      html += `<tr><td colspan="${table.headers.length}" style="text-align:center;font-style:italic">... e mais ${table.rows.length - 10} registos</td></tr>`;
    }
    html += '</tbody></table>';
    previewWrap.innerHTML = html;
  }

  function buildMapping(table) {
    stepMapping.style.display = '';
    const destCols = Object.keys(st.relation.columns);
    const destKinds = Object.values(st.relation.columns);
    columnMapping = [];

    mappingBody.innerHTML = '';
    table.headers.forEach((srcCol, srcIdx) => {
      const bestMatch = findBestColumnMatch(srcCol, destCols);
      const mapRow = document.createElement('div');
      mapRow.className = 'import-mapping-row';

      const srcLabel = document.createElement('span');
      srcLabel.className = 'import-mapping-src';
      srcLabel.textContent = srcCol;

      const arrow = document.createElement('span');
      arrow.className = 'import-mapping-arrow';
      arrow.textContent = '→';

      const destSelect = document.createElement('select');
      destSelect.className = 'import-mapping-dest';
      destSelect.innerHTML = '<option value="">(ignorar)</option>';
      destCols.forEach((dc, di) => {
        const opt = document.createElement('option');
        opt.value = dc;
        opt.textContent = `${dc} (${destKinds[di]})`;
        if (dc === bestMatch) opt.selected = true;
        destSelect.appendChild(opt);
      });

      const convertLabel = document.createElement('span');
      convertLabel.className = 'import-mapping-convert';
      if (bestMatch) {
        const destKind = destKinds[destCols.indexOf(bestMatch)];
        convertLabel.textContent = `→ ${destKind}`;
      }

      destSelect.addEventListener('change', () => {
        const selectedDest = destSelect.value;
        if (selectedDest) {
          const destKind = destKinds[destCols.indexOf(selectedDest)];
          convertLabel.textContent = `→ ${destKind}`;
        } else {
          convertLabel.textContent = '';
        }
      });

      mapRow.appendChild(srcLabel);
      mapRow.appendChild(arrow);
      mapRow.appendChild(destSelect);
      mapRow.appendChild(convertLabel);
      mappingBody.appendChild(mapRow);

      columnMapping.push({ srcIdx, srcCol, destSelect });
    });
  }

  function findBestColumnMatch(srcCol, destCols) {
    const srcLower = srcCol.toLowerCase().replace(/[_\-\s]/g, '');
    let bestMatch = null;
    let bestScore = 0;
    destCols.forEach(dc => {
      const dcLower = dc.toLowerCase().replace(/[_\-\s]/g, '');
      if (srcLower === dcLower) { bestMatch = dc; bestScore = 100; return; }
      if (dcLower.includes(srcLower) || srcLower.includes(dcLower)) {
        const score = 50 + (Math.min(srcLower.length, dcLower.length) / Math.max(srcLower.length, dcLower.length)) * 30;
        if (score > bestScore) { bestMatch = dc; bestScore = score; }
      }
    });
    return bestScore >= 40 ? bestMatch : null;
  }

  editTextBtn.addEventListener('click', () => {
    if (stepText.style.display === 'none') {
      stepText.style.display = '';
      if (currentTable) {
        const lines = [currentTable.headers.join('\t')];
        currentTable.rows.forEach(row => lines.push(row.map(c => c == null ? '' : c).join('\t')));
        textArea.value = lines.join('\n');
      }
      editTextBtn.textContent = t('relation.assoc.update_from_edit');
    } else {
      const lines = textArea.value.split('\n').filter(l => l.trim());
      if (lines.length > 0) {
        const headers = lines[0].split('\t');
        const rows = lines.slice(1).map(l => l.split('\t'));
        currentTable = { name: currentTable?.name || 'Editado', headers, rows };
        showPreview(currentTable);
        buildMapping(currentTable);
      }
      stepText.style.display = 'none';
      editTextBtn.textContent = t('relation.assoc.edit_text');
    }
  });

  confirmBtn.addEventListener('click', () => {
    if (!currentTable) return;

    const destCols = Object.keys(st.relation.columns);
    const destKinds = Object.values(st.relation.columns);
    let newItemsCount = 0;

    const maxId = st.relation.items.reduce((max, row) => {
      const idColIdx = destCols.findIndex((_, i) => destKinds[i] === 'id');
      if (idColIdx >= 0) {
        const val = parseInt(row[idColIdx]);
        return isNaN(val) ? max : Math.max(max, val);
      }
      return max;
    }, 0);
    let nextId = maxId + 1;

    currentTable.rows.forEach(srcRow => {
      const newRow = new Array(destCols.length).fill('');
      const idColIdx = destCols.findIndex((_, i) => destKinds[i] === 'id');
      if (idColIdx >= 0) newRow[idColIdx] = String(nextId++);

      columnMapping.forEach(({ srcIdx, destSelect }) => {
        const destCol = destSelect.value;
        if (!destCol) return;
        const destIdx = destCols.indexOf(destCol);
        if (destIdx < 0 || destKinds[destIdx] === 'id') return;

        let val = srcIdx < srcRow.length ? srcRow[srcIdx] : '';
        val = _rb('convertValue')(val, destKinds[destIdx]);
        newRow[destIdx] = val;
      });

      st.relation.items.push(newRow);
      newItemsCount++;
    });

    const importedMapping = {};
    columnMapping.forEach(({ srcIdx, destSelect }) => {
      if (destSelect.value) importedMapping[currentTable.headers[srcIdx] || ('col_' + srcIdx)] = destSelect.value;
    });
    const importedRecords = st.relation.items.slice(-newItemsCount).map(row => _rb('buildRowRecord')(st, row));
    _rb('logOperation')(st, { op: 'import', count: newItemsCount, column_mapping: importedMapping, records: importedRecords });
    _rb('showToast')(tf('relation.toast.imported', {count: newItemsCount}), 'success');
    _rb('renderTable')(st);
    closeDialog();
  });
}
