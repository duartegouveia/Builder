// ─── Export to File ─────────────────────────────────────────────────────
function _rb(name) { return window._rb && window._rb[name]; }


export function getExportItems(st, scope) {
  const columnNames = Object.keys(st.relation.columns);
  const columnKinds = Object.values(st.relation.columns);
  let items = [];
  if (scope === 'all') {
    items = st.relation.items;
  } else if (scope === 'checked') {
    const checked = [..._rb('getSelectedRows')(st)].sort((a, b) => a - b);
    items = checked.map(i => st.relation.items[i]);
  } else if (scope === 'selected') {
    const idx = _rb('getHighlightedRow')(st);
    if (idx >= 0 && idx < st.relation.items.length) items = [st.relation.items[idx]];
  }
  return { items, columnNames, columnKinds };
}

export function exportToCSV(items, columnNames) {
  const escape = v => {
    const s = v == null ? '' : String(v);
    if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes(';')) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
  const header = columnNames.map(escape).join(';');
  const rows = items.map(row => row.map((cell, i) => {
    if (cell && typeof cell === 'object' && cell.pot === 'relation') return escape('[Relation]');
    return escape(cell);
  }).join(';'));
  return header + '\n' + rows.join('\n');
}

export function exportToExcelXML(items, columnNames, columnKinds, relationName) {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += '<?mso-application progid="Excel.Sheet"?>\n';
  xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n';
  xml += '  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n';
  xml += `  <Worksheet ss:Name="${relationName || 'Data'}">\n    <Table>\n`;
  xml += '      <Row>\n';
  columnNames.forEach(col => {
    xml += `        <Cell><Data ss:Type="String">${escapeXML(col)}</Data></Cell>\n`;
  });
  xml += '      </Row>\n';
  items.forEach(row => {
    xml += '      <Row>\n';
    row.forEach((cell, i) => {
      let type = 'String';
      let val = cell == null ? '' : cell;
      if (cell && typeof cell === 'object' && cell.pot === 'relation') {
        val = '[Relation]';
      } else if (columnKinds[i] === 'int' || columnKinds[i] === 'float' || columnKinds[i] === 'range') {
        type = 'Number';
        val = cell == null ? '' : cell;
      }
      xml += `        <Cell><Data ss:Type="${type}">${escapeXML(String(val))}</Data></Cell>\n`;
    });
    xml += '      </Row>\n';
  });
  xml += '    </Table>\n  </Worksheet>\n</Workbook>';
  return xml;
}

export function exportToXML(items, columnNames, relationName) {
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xml += `<${relationName || 'relation'}>\n`;
  items.forEach((row, idx) => {
    xml += '  <record>\n';
    row.forEach((cell, i) => {
      let val = cell;
      if (cell && typeof cell === 'object' && cell.pot === 'relation') val = '[Relation]';
      xml += `    <${columnNames[i]}>${escapeXML(String(val == null ? '' : val))}</${columnNames[i]}>\n`;
    });
    xml += '  </record>\n';
  });
  xml += `</${relationName || 'relation'}>`;
  return xml;
}

export function escapeXML(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function exportToHTML(items, columnNames, columnKinds, relationName, forPdf) {
  const title = relationName || 'Exportação';
  let html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${title}</title>
<style>
body { font-family: Arial, sans-serif; margin: 20px; color: #333; }
h1 { font-size: 18px; margin-bottom: 12px; }
table { border-collapse: collapse; width: 100%; font-size: 12px; }
th { background: #4a5568; color: #fff; padding: 8px 10px; text-align: left; border: 1px solid #2d3748; }
td { padding: 6px 10px; border: 1px solid #ccc; }
tr:nth-child(even) { background: #f7fafc; }
.footer { margin-top: 16px; font-size: 11px; color: #888; }
${forPdf ? '@media print { body { margin: 0; } }' : ''}
</style></head><body>
<h1>${title}</h1>
<table><thead><tr>`;
  columnNames.forEach(col => { html += `<th>${col}</th>`; });
  html += '</tr></thead><tbody>';
  items.forEach(row => {
    html += '<tr>';
    row.forEach((cell, i) => {
      let val = cell;
      if (cell && typeof cell === 'object' && cell.pot === 'relation') val = '[Relation]';
      html += `<td>${val == null ? '' : val}</td>`;
    });
    html += '</tr>';
  });
  html += `</tbody></table>
<div class="footer">${items.length} registos exportados · ${new Date().toLocaleString('pt-PT')}</div>
</body></html>`;
  return html;
}

export function exportToTSV(items, columnNames) {
  const escape = v => {
    const s = v == null ? '' : String(v);
    return s.replace(/\t/g, ' ').replace(/\n/g, ' ');
  };
  const header = columnNames.map(escape).join('\t');
  const rows = items.map(row => row.map((cell, i) => {
    if (cell && typeof cell === 'object' && cell.pot === 'relation') return escape('[Relation]');
    if (cell && typeof cell === 'object') return escape(JSON.stringify(cell));
    return escape(cell);
  }).join('\t'));
  return header + '\n' + rows.join('\n');
}

export function exportToSQL(items, columnNames, columnKinds, relationName, dialect) {
  const tableName = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  dialect = dialect || 'postgresql';
  const sqlType = (kind) => {
    if (kind === 'int') return 'INTEGER';
    if (kind === 'float') return 'REAL';
    if (kind === 'boolean') return 'BOOLEAN';
    if (kind === 'date') return 'DATE';
    if (kind === 'datetime') return 'TIMESTAMP';
    if (kind === 'credit_card' || kind === 'bank_account' || kind === 'object' || kind === 'regular_expression' || kind === 'code') return dialect === 'postgresql' ? 'JSONB' : 'TEXT';
    if (kind === 'fid') return 'VARCHAR(100)';
    if (kind === 'relation') return dialect === 'postgresql' ? 'JSONB' : 'TEXT';
    return 'TEXT';
  };
  const escSQL = v => v == null ? 'NULL' : "'" + String(v).replace(/'/g, "''") + "'";
  let sql = `CREATE TABLE ${tableName} (\n`;
  sql += columnNames.map((n, i) => `  ${n.replace(/[^a-zA-Z0-9_]/g, '_')} ${sqlType(columnKinds[i])}`).join(',\n');
  sql += '\n);\n\n';
  items.forEach(row => {
    const vals = row.map((cell, i) => {
      if (cell == null) return 'NULL';
      if (typeof cell === 'object') return escSQL(JSON.stringify(cell));
      if (typeof cell === 'boolean') return cell ? 'TRUE' : 'FALSE';
      if (typeof cell === 'number') return String(cell);
      return escSQL(cell);
    });
    sql += `INSERT INTO ${tableName} (${columnNames.map(n => n.replace(/[^a-zA-Z0-9_]/g, '_')).join(', ')}) VALUES (${vals.join(', ')});\n`;
  });
  return sql;
}

export function exportToCassandraCQL(items, columnNames, columnKinds, relationName) {
  const tableName = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  const cqlType = (kind) => {
    if (kind === 'int') return 'int';
    if (kind === 'float') return 'double';
    if (kind === 'boolean') return 'boolean';
    if (kind === 'date' || kind === 'datetime') return 'timestamp';
    return 'text';
  };
  const escCQL = v => v == null ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
  let cql = `CREATE TABLE IF NOT EXISTS ${tableName} (\n`;
  cql += columnNames.map((n, i) => `  ${n.replace(/[^a-zA-Z0-9_]/g, '_')} ${cqlType(columnKinds[i])}`).join(',\n');
  const idCol = columnNames.find(n => n.toLowerCase() === 'id') || columnNames[0];
  cql += `,\n  PRIMARY KEY (${idCol.replace(/[^a-zA-Z0-9_]/g, '_')})\n);\n\n`;
  items.forEach(row => {
    const vals = row.map((cell, i) => {
      if (cell == null) return 'null';
      if (typeof cell === 'object') return escCQL(JSON.stringify(cell));
      if (typeof cell === 'boolean') return String(cell);
      if (typeof cell === 'number') return String(cell);
      return escCQL(cell);
    });
    cql += `INSERT INTO ${tableName} (${columnNames.map(n => n.replace(/[^a-zA-Z0-9_]/g, '_')).join(', ')}) VALUES (${vals.join(', ')});\n`;
  });
  return cql;
}

export function exportToFirebaseJSON(items, columnNames, relationName) {
  const collection = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  const result = {};
  items.forEach((row, idx) => {
    const doc = {};
    columnNames.forEach((name, i) => {
      let val = row[i];
      if (val && typeof val === 'object' && val.pot === 'relation') val = { _type: 'relation', items_count: val.items?.length || 0 };
      doc[name] = val;
    });
    const docId = row[0] != null ? String(row[0]) : `doc_${idx}`;
    result[docId] = doc;
  });
  return JSON.stringify({ [collection]: result }, null, 2);
}

export function exportToInfluxDBLineProtocol(items, columnNames, columnKinds, relationName) {
  const measurement = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  const dateColIdx = columnKinds.findIndex(k => k === 'datetime' || k === 'date');
  const lines = [];
  items.forEach(row => {
    const tags = [];
    const fields = [];
    let timestamp = '';
    columnNames.forEach((name, i) => {
      const val = row[i];
      if (val == null) return;
      if (i === dateColIdx) {
        const d = new Date(val);
        if (!isNaN(d.getTime())) timestamp = ' ' + d.getTime() + '000000';
        return;
      }
      const safeName = name.replace(/[ ,=]/g, '_');
      if (typeof val === 'string' && (columnKinds[i] === 'string' || columnKinds[i] === 'select')) {
        tags.push(`${safeName}=${String(val).replace(/[ ,=]/g, '_')}`);
      } else if (typeof val === 'number') {
        fields.push(`${safeName}=${val}`);
      } else if (typeof val === 'boolean') {
        fields.push(`${safeName}=${val}`);
      } else {
        fields.push(`${safeName}="${String(val).replace(/"/g, '\\"')}"`);
      }
    });
    if (fields.length === 0) fields.push('_count=1i');
    const tagStr = tags.length > 0 ? ',' + tags.join(',') : '';
    lines.push(`${measurement}${tagStr} ${fields.join(',')}${timestamp}`);
  });
  return lines.join('\n');
}

export function exportToDBUnitXML(items, columnNames, relationName) {
  const tableName = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n<dataset>\n';
  items.forEach(row => {
    const attrs = [];
    columnNames.forEach((name, i) => {
      const val = row[i];
      if (val != null && val !== '') {
        const strVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
        attrs.push(`${name.replace(/[^a-zA-Z0-9_]/g, '_')}="${escapeXML(strVal)}"`);
      }
    });
    xml += `  <${tableName} ${attrs.join(' ')} />\n`;
  });
  xml += '</dataset>';
  return xml;
}

export function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function openInNewTab(content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}

export function showExportDialog(st) {
  const hasChecked = _rb('getSelectedRows')(st).size > 0;
  const hasHighlighted = _rb('getHighlightedRow')(st) !== null && _rb('getHighlightedRow')(st) >= 0;
  const totalItems = st.relation.items.length;
  const relationName = st.relation.name || 'relation';

  const overlay = document.createElement('div');
  overlay.className = 'confirm-dialog-overlay';
  overlay.style.zIndex = '100001';

  const dialog = document.createElement('div');
  dialog.className = 'export-dialog';

  dialog.innerHTML = `
    <div class="export-dialog-header">
      <h3>${t('relation.export.title')}</h3>
      <button class="btn btn-outline export-close">✕</button>
    </div>
    <div class="export-dialog-body">
      <div class="export-section">
        <label class="export-label">${t('relation.export.scope')}</label>
        <div class="export-radios">
          <label><input type="radio" name="export-scope" value="all" checked> ${t('relation.export.scope_all')} (${totalItems})</label>
          ${hasChecked ? `<label><input type="radio" name="export-scope" value="checked"> ${t('relation.export.scope_checked')} (${_rb('getSelectedRows')(st).size})</label>` : ''}
          ${hasHighlighted ? `<label><input type="radio" name="export-scope" value="selected"> ${t('relation.export.scope_selected_row')}</label>` : ''}
        </div>
      </div>
      <div class="export-section">
        <label class="export-label">${t('relation.export.format')}</label>
        <div class="export-radios">
          <label><input type="radio" name="export-format" value="csv" checked> CSV</label>
          <label><input type="radio" name="export-format" value="tsv"> TSV</label>
          <label><input type="radio" name="export-format" value="excel"> Excel</label>
          <label><input type="radio" name="export-format" value="xml"> XML</label>
          <label><input type="radio" name="export-format" value="word"> Word / HTML</label>
          <label><input type="radio" name="export-format" value="pdf"> PDF</label>
          <label><input type="radio" name="export-format" value="sql"> SQL</label>
          <label><input type="radio" name="export-format" value="cassandra"> Cassandra CQL</label>
          <label><input type="radio" name="export-format" value="firebase"> Firebase JSON</label>
          <label><input type="radio" name="export-format" value="influxdb"> InfluxDB</label>
          <label><input type="radio" name="export-format" value="dbunit"> DBUnit XML</label>
        </div>
      </div>
      <div class="export-section export-template-section" style="display:none">
        <label class="export-label">${t('relation.export.template')}</label>
        <select class="export-template-select">
          <option value="">${t('relation.export.template_default')}</option>
        </select>
      </div>
      <div class="export-section">
        <label class="export-label">${t('relation.export.action')}</label>
        <div class="export-radios">
          <label><input type="radio" name="export-action" value="download" checked> ${t('relation.export.action_download')}</label>
          <label><input type="radio" name="export-action" value="newtab"> ${t('relation.export.action_newtab')}</label>
        </div>
      </div>
    </div>
    <div class="export-dialog-footer">
      <button class="btn btn-outline export-cancel">${t('relation.common.cancel')}</button>
      <button class="btn btn-primary export-confirm">${t('relation.export.confirm_btn')}</button>
    </div>
  `;

  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  const closeDialog = () => overlay.remove();
  overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });
  dialog.querySelector('.export-close').addEventListener('click', closeDialog);
  dialog.querySelector('.export-cancel').addEventListener('click', closeDialog);

  const formatRadios = dialog.querySelectorAll('input[name="export-format"]');
  const templateSection = dialog.querySelector('.export-template-section');
  const templateSelect = dialog.querySelector('.export-template-select');

  const loadTemplates = async (format) => {
    templateSelect.innerHTML = `<option value="">${t('relation.export.template_default')}</option>`;
    try {
      const resp = await fetch(`/api/export/templates?name=${encodeURIComponent(relationName)}&format=${encodeURIComponent(format)}`);
      const data = await resp.json();
      if (data.templates && data.templates.length > 0) {
        data.templates.forEach(t => {
          const opt = document.createElement('option');
          opt.value = t.path;
          opt.textContent = `${t.name} (${t.source})`;
          templateSelect.appendChild(opt);
        });
        templateSection.style.display = '';
      } else {
        templateSection.style.display = 'none';
      }
    } catch (_) {
      templateSection.style.display = 'none';
    }
  };

  formatRadios.forEach(r => r.addEventListener('change', () => loadTemplates(r.value)));
  loadTemplates('csv');

  dialog.querySelector('.export-confirm').addEventListener('click', async () => {
    const scope = dialog.querySelector('input[name="export-scope"]:checked').value;
    const format = dialog.querySelector('input[name="export-format"]:checked').value;
    const actionType = dialog.querySelector('input[name="export-action"]:checked').value;
    const templatePath = templateSelect.value;

    const { items, columnNames, columnKinds } = getExportItems(st, scope);

    if (items.length === 0) {
      _rb('showToast')(t('relation.toast.no_records_export'), 'warning');
      return;
    }

    let content, filename, mimeType;

    if (templatePath) {
      try {
        const resp = await fetch(`/api/export/template/${templatePath}`);
        const tmplData = await resp.json();
        content = interpolateTemplate(tmplData.content, items, columnNames, columnKinds, relationName);
        const ext = format === 'excel' ? 'xls' : format === 'word' ? 'html' : format;
        filename = `${relationName}.${ext}`;
        mimeType = getMimeType(format);
      } catch (_) {
        _rb('showToast')(t('relation.toast.template_error'), 'error');
        return;
      }
    } else {
      if (format === 'csv') {
        content = exportToCSV(items, columnNames);
        filename = `${relationName}.csv`;
        mimeType = 'text/csv;charset=utf-8';
      } else if (format === 'excel') {
        content = exportToExcelXML(items, columnNames, columnKinds, relationName);
        filename = `${relationName}.xls`;
        mimeType = 'application/vnd.ms-excel';
      } else if (format === 'xml') {
        content = exportToXML(items, columnNames, relationName);
        filename = `${relationName}.xml`;
        mimeType = 'application/xml';
      } else if (format === 'word') {
        content = exportToHTML(items, columnNames, columnKinds, relationName, false);
        filename = `${relationName}.html`;
        mimeType = 'text/html;charset=utf-8';
      } else if (format === 'pdf') {
        content = exportToHTML(items, columnNames, columnKinds, relationName, true);
        filename = `${relationName}.html`;
        mimeType = 'text/html;charset=utf-8';
      } else if (format === 'tsv') {
        content = exportToTSV(items, columnNames);
        filename = `${relationName}.tsv`;
        mimeType = 'text/tab-separated-values;charset=utf-8';
      } else if (format === 'sql') {
        content = exportToSQL(items, columnNames, columnKinds, relationName, 'postgresql');
        filename = `${relationName}.sql`;
        mimeType = 'application/sql;charset=utf-8';
      } else if (format === 'cassandra') {
        content = exportToCassandraCQL(items, columnNames, columnKinds, relationName);
        filename = `${relationName}.cql`;
        mimeType = 'text/plain;charset=utf-8';
      } else if (format === 'firebase') {
        content = exportToFirebaseJSON(items, columnNames, relationName);
        filename = `${relationName}_firebase.json`;
        mimeType = 'application/json;charset=utf-8';
      } else if (format === 'influxdb') {
        content = exportToInfluxDBLineProtocol(items, columnNames, columnKinds, relationName);
        filename = `${relationName}.lp`;
        mimeType = 'text/plain;charset=utf-8';
      } else if (format === 'dbunit') {
        content = exportToDBUnitXML(items, columnNames, relationName);
        filename = `${relationName}_dbunit.xml`;
        mimeType = 'application/xml;charset=utf-8';
      }
    }

    if (actionType === 'download') {
      downloadFile(content, filename, mimeType);
    } else {
      openInNewTab(content, mimeType);
    }

    _rb('showToast')(tf('relation.toast.exported', {count: items.length, format: format.toUpperCase()}), 'success');
    closeDialog();
  });
}

export function getMimeType(format) {
  const map = { csv: 'text/csv;charset=utf-8', excel: 'application/vnd.ms-excel', xml: 'application/xml', word: 'text/html;charset=utf-8', pdf: 'text/html;charset=utf-8' };
  return map[format] || 'text/plain';
}

export function interpolateTemplate(template, items, columnNames, columnKinds, relationName) {
  let result = template;
  result = result.replace(/\{\{relation_name\}\}/g, relationName || 'Relation');
  result = result.replace(/\{\{date\}\}/g, new Date().toLocaleString('pt-PT'));
  result = result.replace(/\{\{count\}\}/g, String(items.length));
  result = result.replace(/\{\{columns_json\}\}/g, JSON.stringify(columnNames));

  const headerMatch = result.match(/\{\{#header\}\}([\s\S]*?)\{\{\/header\}\}/);
  if (headerMatch) {
    const headerTpl = headerMatch[1];
    const headers = columnNames.map(col => headerTpl.replace(/\{\{column_name\}\}/g, col)).join('');
    result = result.replace(/\{\{#header\}\}[\s\S]*?\{\{\/header\}\}/, headers);
  }

  const rowMatch = result.match(/\{\{#rows\}\}([\s\S]*?)\{\{\/rows\}\}/);
  if (rowMatch) {
    const rowTpl = rowMatch[1];
    const cellMatch = rowTpl.match(/\{\{#cells\}\}([\s\S]*?)\{\{\/cells\}\}/);
    let rows = '';
    items.forEach((row, rowIdx) => {
      let rowStr = rowTpl.replace(/\{\{row_index\}\}/g, String(rowIdx + 1));
      if (cellMatch) {
        const cellTpl = cellMatch[1];
        const cells = row.map((cell, ci) => {
          let val = cell;
          if (cell && typeof cell === 'object' && cell.pot === 'relation') val = '[Relation]';
          return cellTpl.replace(/\{\{value\}\}/g, val == null ? '' : String(val))
            .replace(/\{\{column_name\}\}/g, columnNames[ci] || '')
            .replace(/\{\{column_kind\}\}/g, columnKinds[ci] || '');
        }).join('');
        rowStr = rowStr.replace(/\{\{#cells\}\}[\s\S]*?\{\{\/cells\}\}/, cells);
      }
      columnNames.forEach((col, ci) => {
        let val = row[ci];
        if (val && typeof val === 'object' && val.pot === 'relation') val = '[Relation]';
        rowStr = rowStr.replace(new RegExp(`\\{\\{${col}\\}\\}`, 'g'), val == null ? '' : String(val));
      });
      rows += rowStr;
    });
    result = result.replace(/\{\{#rows\}\}[\s\S]*?\{\{\/rows\}\}/, rows);
  }

  return result;
}

