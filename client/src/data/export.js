// ─── Export to File ─────────────────────────────────────────────────────

import { resolveDerivedCell, isDerivedColumn } from '../core/derived.js';
import { resolveColumnKind } from '../core/column-introspection.js';

/**
 * @private
 * Resolves a named function from the global `window._rb` registry.
 * Used to access relation-builder functions (e.g., `getSelectedRows`, `getHighlightedRow`, `showToast`)
 * without direct imports, decoupling export logic from the main builder module.
 *
 * @param {string} name - The function name to retrieve from `_rb`.
 * @returns {Function|undefined} The registered function, or undefined if not found.
 *
 * @issue No guard against missing `_rb[name]` — callers assume the function exists and will
 *        throw a TypeError if it's not registered. Consider adding a fallback or warning.
 */
function _rb(name) { return window._rb && window._rb[name]; }

/**
 * Resolves the user's preferred BCP-47 locale for date/number formatting.
 * Prefers the app's current language (`window.currentLang`), then the browser
 * language, falling back to `undefined` so `toLocaleString` uses the runtime
 * default rather than a hardcoded one.
 *
 * @returns {string|undefined} A locale tag (e.g. "pt", "en") or undefined.
 */
function getUserLocale() {
  if (typeof window !== 'undefined') {
    if (window.currentLang) return window.currentLang;
    if (window.navigator && window.navigator.language) return window.navigator.language;
  }
  return undefined;
}


/**
 * Retrieves the items (rows) to export based on the specified scope.
 * Supports three scopes: 'all' (every row), 'checked' (user-selected rows via checkboxes),
 * and 'selected' (the single currently highlighted row).
 *
 * Also extracts column names and column kinds (attribute types) from the relation definition.
 *
 * @param {Object} st - The relation state object containing `relation.columns` and `relation.items`.
 * @param {string} scope - One of 'all', 'checked', or 'selected'.
 * @returns {{ items: Array<Array>, columnNames: string[], columnKinds: Array }} The filtered rows, column names, and column kinds.
 *
 * @issue `columnKinds` uses `Object.values(st.relation.columns)` which returns the full column
 *        config objects, not just the kind strings. Downstream consumers (e.g., `exportToSQL`)
 *        compare these with `=== 'int'`, which works only if columns are stored as plain kind strings.
 *        If columns are objects with a `.kind` property, this would silently produce wrong type mappings.
 */
export function getExportItems(st, scope) {
  const columnNames = Object.keys(st.relation.columns);
  const columnValues = Object.values(st.relation.columns);
  const columnKinds = columnValues.map((colValue, ci) => resolveExportColumnKind(st, ci, colValue));
  let indices = [];
  if (scope === 'all') {
    indices = st.relation.items.map((_, i) => i);
  } else if (scope === 'checked') {
    indices = [..._rb('getSelectedRows')(st)].sort((a, b) => a - b);
  } else if (scope === 'selected') {
    const idx = _rb('getHighlightedRow')(st);
    if (idx >= 0 && idx < st.relation.items.length) indices = [idx];
  }
  const items = indices.map(i => materializeRow(st, i, columnNames.length));
  return { items, columnNames, columnKinds };
}

/**
 * @private
 * Resolves the plain kind string the exporters key off (Excel `ss:Type`,
 * SQL/CQL column types, InfluxDB tag/field classification).
 *
 * For a calculated (derived/lookup) column the value stored in
 * `relation.columns` is the full attribute-config OBJECT, not a kind string, so
 * comparing it with `=== 'int'` always fails and the column is mis-typed (e.g.
 * an int derived column exported as an Excel String / SQL TEXT). The correct
 * presentation type for a calculated column is the one its resolver returns
 * ({@link resolveDerivedCell}'s `type`), so we read that from the first row.
 * Non-calculated columns resolve through {@link resolveColumnKind}, which already
 * unwraps both plain string kinds and attribute objects.
 *
 * @param {Object} st - The relation state object.
 * @param {number} ci - The column index.
 * @param {string|Object} colValue - The raw column-config value for this column.
 * @returns {string} The plain kind string (e.g. 'int', 'float', 'string').
 */
function resolveExportColumnKind(st, ci, colValue) {
  if (isDerivedColumn(st, ci)) {
    const items = (st.relation && st.relation.items) || [];
    for (let r = 0; r < items.length; r++) {
      const resolved = resolveDerivedCell(st, r, ci);
      if (resolved && resolved.type) return resolved.type;
    }
  }
  return resolveColumnKind(colValue);
}

/**
 * @private
 * Builds a plain, positional row array suitable for serialization by every
 * export format. Calculated (derived/lookup) columns store NO raw value in
 * `relation.items` — their slot is `undefined`. Reading the raw row array
 * directly would therefore export a blank/garbage value for those columns. This
 * helper resolves each calculated column at read time through the SAME unified
 * entry point the views use ({@link resolveDerivedCell}), so the exported file
 * carries the displayed value. Non-derived cells are passed through untouched.
 *
 * @param {Object} st - The relation state object.
 * @param {number} srcIdx - The index of the source row in `st.relation.items`.
 * @param {number} columnCount - The number of columns to materialize.
 * @returns {Array} A positional row array with derived columns resolved.
 */
function materializeRow(st, srcIdx, columnCount) {
  const raw = (st.relation.items && st.relation.items[srcIdx]) || [];
  const out = new Array(columnCount);
  for (let ci = 0; ci < columnCount; ci++) {
    if (isDerivedColumn(st, ci)) {
      const r = resolveDerivedCell(st, srcIdx, ci);
      out[ci] = r ? r.value : null;
    } else {
      out[ci] = raw[ci];
    }
  }
  return out;
}

/**
 * Exports items to CSV format using semicolon (`;`) as the delimiter.
 * Values containing quotes, commas, newlines, or semicolons are double-quoted with
 * internal quotes escaped by doubling (`""`).
 *
 * @param {Array<Array>} items - The rows to export, each row being an array of cell values.
 * @param {string[]} columnNames - The header column names.
 * @returns {string} The CSV-formatted string.
 *
 * @issue Uses `;` as delimiter (European convention) but the escape function also checks for `,`.
 *        This is correct (ensures interoperability if pasted into comma-delimited contexts),
 *        but the delimiter choice is hardcoded — no option for comma-delimited output.
 * @issue Nested relation objects (`pot === 'relation'`) are replaced with `[Relation]` placeholder,
 *        but other complex objects (arrays, plain objects) are silently coerced via `String()`,
 *        which produces `[object Object]`. Consider using `JSON.stringify` for non-relation objects.
 */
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

/**
 * Exports items to Microsoft Excel XML Spreadsheet format (SpreadsheetML).
 * Produces a well-formed XML document that Excel can open directly via the `.xls` extension
 * and the `mso-application` processing instruction.
 *
 * Numeric columns (int, float, range) use `ss:Type="Number"`, all others use `ss:Type="String"`.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The header column names.
 * @param {Array} columnKinds - The kind/type of each column (e.g., 'int', 'float', 'string').
 * @param {string} [relationName] - The worksheet name; defaults to 'Data'.
 * @returns {string} The Excel XML string.
 *
 * @issue `relationName` is inserted directly into the `ss:Name` attribute without XML-escaping.
 *        If the name contains `"` or `&`, it will produce malformed XML. Should use `escapeXML()`.
 * @issue Boolean values are exported as `ss:Type="String"` with value "true"/"false" rather than
 *        using Excel's Boolean type. Date/datetime columns are also exported as strings.
 */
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

/**
 * Exports items to a generic XML format with `<record>` elements.
 * Each row becomes a `<record>` element, with child elements named after columns.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names used as XML element tag names.
 * @param {string} [relationName] - The root element name; defaults to 'relation'.
 * @returns {string} The XML string.
 *
 * @issue Column names are used directly as XML tag names without sanitization. Names containing
 *        spaces, special characters, or starting with digits will produce invalid XML.
 *        Should sanitize column names (e.g., replace spaces/special chars with `_`).
 * @issue `relationName` is used as the root tag name without sanitization — same issue.
 * @issue Non-relation objects are stringified via `String()` producing `[object Object]`.
 */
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

/**
 * Escapes special XML characters in a string: `&`, `<`, `>`, `"`, `'`.
 * Used by all XML-producing export functions.
 *
 * @param {string} s - The string to escape.
 * @returns {string} The XML-safe escaped string.
 *
 * @note Order of replacements is correct — `&` is replaced first to avoid double-escaping.
 */
export function escapeXML(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

/**
 * Exports items to an HTML table document, optionally optimized for PDF printing.
 * Generates a self-contained HTML document with inline styles for consistent rendering.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The header column names.
 * @param {Array} columnKinds - The kind/type of each column (currently unused in rendering).
 * @param {string} [relationName] - The document title; defaults to 'Exportação'.
 * @param {boolean} [forPdf=false] - If true, adds `@media print` CSS for PDF optimization.
 * @returns {string} The complete HTML document as a string.
 *
 * @issue Cell values are inserted raw into `<td>` elements without HTML escaping. If cell values
 *        contain HTML tags or `<script>` elements, they will be rendered/executed. This is an
 *        XSS vulnerability when opening the exported file in a browser. Should escape `<`, `>`, `&`.
 * @issue The footer text "registos exportados" is still hardcoded Portuguese; the date now
 *        formats with the user's locale via `getUserLocale()`. The label should still use `t()`.
 * @issue `columnKinds` parameter is accepted but never used — could be leveraged for
 *        type-specific cell formatting (e.g., right-aligning numbers).
 */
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
<div class="footer">${items.length} registos exportados · ${new Date().toLocaleString(getUserLocale())}</div>
</body></html>`;
  return html;
}

/**
 * Exports items to TSV (Tab-Separated Values) format.
 * Tabs and newlines in cell values are replaced with spaces to maintain row integrity.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The header column names.
 * @returns {string} The TSV-formatted string.
 *
 * @note Unlike CSV, TSV does not use quoting — tabs/newlines are simply stripped.
 *        This means data containing tabs is silently modified (lossy).
 * @note Complex objects (non-relation) are serialized with `JSON.stringify`, which is
 *        better than the CSV exporter's `String()` coercion. This inconsistency could
 *        be unified across exporters.
 */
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

/**
 * Exports items as SQL DDL + INSERT statements for a relational database.
 * Generates a `CREATE TABLE` statement followed by one `INSERT INTO` per row.
 *
 * Supports dialect selection (currently only affects JSON column types: `JSONB` for PostgreSQL,
 * `TEXT` for others).
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names (sanitized to `[a-zA-Z0-9_]`).
 * @param {Array} columnKinds - The kind/type of each column for SQL type mapping.
 * @param {string} [relationName] - The table name; defaults to 'data'.
 * @param {string} [dialect='postgresql'] - The SQL dialect ('postgresql' or other).
 * @returns {string} The SQL DDL + DML statements.
 *
 * @issue No PRIMARY KEY is defined in the CREATE TABLE. Most databases require at least one.
 * @issue String values are escaped by doubling single quotes, which is correct for SQL, but
 *        there is no protection against SQL injection in column/table names beyond `[a-zA-Z0-9_]`
 *        sanitization. This is acceptable for file export but worth noting.
 * @issue The `number` kind (used for the new unified number type) is not mapped — falls through
 *        to TEXT. Should map to NUMERIC or REAL.
 * @issue `time` kind is not mapped — falls through to TEXT.
 */
export function exportToSQL(items, columnNames, columnKinds, relationName, dialect) {
  const tableName = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  dialect = dialect || 'postgresql';
  const sqlType = (kind) => {
    if (kind === 'int') return 'INTEGER';
    if (kind === 'float') return 'REAL';
    if (kind === 'number') return dialect === 'postgresql' ? 'NUMERIC' : 'REAL';
    if (kind === 'boolean') return 'BOOLEAN';
    if (kind === 'date') return 'DATE';
    if (kind === 'datetime') return 'TIMESTAMP';
    if (kind === 'time') return 'TIME';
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

/**
 * Exports items as Apache Cassandra CQL (CREATE TABLE + INSERT statements).
 * Similar to `exportToSQL` but with Cassandra-specific type mappings and a mandatory PRIMARY KEY.
 *
 * The PRIMARY KEY is inferred as the first column named 'id' (case-insensitive),
 * falling back to the first column if no 'id' column exists.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names.
 * @param {Array} columnKinds - The kind/type of each column for CQL type mapping.
 * @param {string} [relationName] - The table name; defaults to 'data'.
 * @returns {string} The CQL statements.
 *
 * @issue Date/datetime columns are both mapped to `timestamp` — Cassandra has a `date` type
 *        for date-only values. Using `timestamp` for pure dates works but loses semantic clarity.
 * @issue Complex objects (non-relation) are serialized with `JSON.stringify` and inserted as
 *        text strings. Cassandra has native map/list/set types that could be leveraged.
 * @issue No `IF NOT EXISTS` on INSERT statements — re-running the script may produce duplicate errors.
 */
export function exportToCassandraCQL(items, columnNames, columnKinds, relationName) {
  const tableName = (relationName || 'data').replace(/[^a-zA-Z0-9_]/g, '_');
  const cqlType = (kind) => {
    if (kind === 'int') return 'int';
    if (kind === 'float') return 'double';
    if (kind === 'number') return 'double';
    if (kind === 'boolean') return 'boolean';
    if (kind === 'date' || kind === 'datetime') return 'timestamp';
    if (kind === 'time') return 'time';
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

/**
 * Exports items as a Firebase Realtime Database-style JSON structure.
 * Each row becomes a document keyed by its first column value (or `doc_${idx}` if null),
 * nested under a collection named after the relation.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names used as document field names.
 * @param {string} [relationName] - The collection name; defaults to 'data'.
 * @returns {string} The JSON string (pretty-printed with 2-space indentation).
 *
 * @issue If multiple rows share the same first-column value, later rows silently overwrite
 *        earlier ones in the result object. No warning or de-duplication is performed.
 * @issue Relation-type cells are replaced with a summary object `{ _type: 'relation', items_count }`,
 *        which is a reasonable lossy representation but the `items_count` access uses optional
 *        chaining (`val.items?.length`) — safe against null but could be 0 for empty relations.
 */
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

/**
 * Exports items in InfluxDB Line Protocol format.
 * Each row becomes one line with measurement name, tags, fields, and optional timestamp.
 *
 * String columns mapped as 'string' or 'select' kinds become tags; numeric/boolean columns
 * become fields. The first datetime/date column found is used as the timestamp.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names (spaces/commas/equals replaced with `_`).
 * @param {Array} columnKinds - The kind/type of each column for tag/field classification.
 * @param {string} [relationName] - The measurement name; defaults to 'data'.
 * @returns {string} The InfluxDB Line Protocol string.
 *
 * @issue Timestamp is computed as `d.getTime() + '000000'` (string concatenation) to produce
 *        nanosecond precision. This is correct for InfluxDB v1/v2 default precision, but the
 *        string concatenation approach could produce floating-point artifacts for very large
 *        timestamps. Using `BigInt` or explicit multiplication would be safer.
 * @issue Only the first date/datetime column is used as timestamp. If a relation has multiple
 *        date columns, subsequent ones are silently treated as fields/tags.
 * @issue If no fields are produced for a row (all values null or only tags), a synthetic
 *        `_count=1i` field is added. The `i` suffix marks it as an integer in InfluxDB, which
 *        is correct line protocol syntax.
 * @issue Tag values containing spaces are replaced with `_`, which is lossy. InfluxDB supports
 *        escaped spaces in tags, but the simpler replacement avoids protocol-level escaping complexity.
 */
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

/**
 * Exports items in DBUnit XML flat dataset format.
 * Each row becomes a self-closing XML element named after the relation, with column values
 * as XML attributes.
 *
 * Only non-null, non-empty values are included as attributes.
 *
 * @param {Array<Array>} items - The rows to export.
 * @param {string[]} columnNames - The column names (sanitized to `[a-zA-Z0-9_]` for attribute names).
 * @param {string} [relationName] - The element name for each row; defaults to 'data'.
 * @returns {string} The DBUnit XML dataset string.
 *
 * @note Values are XML-escaped via `escapeXML`, which correctly handles `&`, `<`, `>`, `"`, `'`.
 * @issue Object values are serialized with `JSON.stringify`, which may produce very long attribute
 *        values. DBUnit typically expects simple scalar values in attributes.
 */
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

/**
 * Triggers a browser file download by creating a temporary `<a>` element with a Blob URL.
 * The element is appended to the DOM, clicked programmatically, then immediately removed.
 *
 * @param {string} content - The file content to download.
 * @param {string} filename - The suggested filename for the download.
 * @param {string} mimeType - The MIME type for the Blob (e.g., 'text/csv;charset=utf-8').
 *
 * @note The Blob URL is revoked immediately after clicking, which is correct for memory cleanup.
 * @issue No BOM (Byte Order Mark) is prepended for UTF-8 CSV files. Some spreadsheet applications
 *        (notably older Excel versions) require a UTF-8 BOM (`\uFEFF`) to correctly detect encoding.
 *        Consider adding it for CSV/TSV formats.
 */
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

/**
 * Opens the exported content in a new browser tab using a Blob URL.
 *
 * @param {string} content - The file content to display.
 * @param {string} mimeType - The MIME type for the Blob.
 *
 * @issue The Blob URL is never revoked, causing a minor memory leak. Unlike `downloadFile`,
 *        there is no cleanup because the URL must remain valid for the new tab. However,
 *        the URL will be invalidated when the originating page is closed.
 * @issue Pop-up blockers may prevent `window.open` from working. No fallback is provided.
 */
export function openInNewTab(content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
}

/**
 * Renders and displays the full export dialog UI.
 * Provides scope selection (all/checked/selected), format selection (CSV, TSV, Excel, XML, HTML,
 * PDF, SQL, Cassandra CQL, Firebase JSON, InfluxDB, DBUnit), template support (fetched from
 * server via `/api/export/templates`), and action selection (download or open in new tab).
 *
 * The dialog is rendered as a modal overlay appended to `document.body`.
 *
 * Pattern: Imperative DOM construction with event listeners. The dialog is self-contained
 * and removes itself on close.
 *
 * @param {Object} st - The relation state object.
 *
 * @issue The `loadTemplates` function shadows the global `t` (translation) function inside
 *        its `forEach` callback: `data.templates.forEach(t => ...)`. This causes the translation
 *        function `t()` to be inaccessible within that callback scope. The parameter should be
 *        renamed (e.g., `tmpl`) to avoid shadowing.
 * @issue Error handling in template loading silently swallows errors with `catch (_)`. The user
 *        receives no feedback if the template API fails — the section simply hides.
 * @issue The `loadTemplates` listener uses `r.value` from the closure, but all radio buttons
 *        share the same listener setup in `forEach`. Each listener captures its own `r`, so
 *        the format value is correctly bound. However, `loadTemplates` is called on change of
 *        any format radio, which is the intended behavior.
 * @issue No keyboard accessibility — Escape key does not close the dialog, no focus trapping.
 */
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

/**
 * Returns the MIME type string for a given export format identifier.
 *
 * @param {string} format - The format key (e.g., 'csv', 'excel', 'xml', 'word', 'pdf').
 * @returns {string} The corresponding MIME type string, or 'text/plain' for unknown formats.
 *
 * @issue The map is incomplete — does not include 'tsv', 'sql', 'cassandra', 'firebase',
 *        'influxdb', or 'dbunit' formats. These all fall through to 'text/plain', which
 *        is acceptable but inconsistent with the MIME types used in `showExportDialog`
 *        (e.g., 'application/json;charset=utf-8' for Firebase, 'application/xml' for DBUnit).
 *        This function is only called from the template code path, so it may not matter in
 *        practice, but should be kept in sync for correctness.
 */
export function getMimeType(format) {
  const map = { csv: 'text/csv;charset=utf-8', excel: 'application/vnd.ms-excel', xml: 'application/xml', word: 'text/html;charset=utf-8', pdf: 'text/html;charset=utf-8' };
  return map[format] || 'text/plain';
}

/**
 * Interpolates a Mustache-like template with export data.
 * Supports the following template variables and block constructs:
 *
 * - `{{relation_name}}` — replaced with the relation name
 * - `{{date}}` — replaced with the current date/time in the user's locale
 * - `{{count}}` — replaced with the number of items
 * - `{{columns_json}}` — replaced with JSON array of column names
 * - `{{#header}}...{{/header}}` — repeated for each column; `{{column_name}}` available inside
 * - `{{#rows}}...{{/rows}}` — repeated for each row; supports:
 *   - `{{row_index}}` — 1-based row index
 *   - `{{#cells}}...{{/cells}}` — repeated for each cell; `{{value}}`, `{{column_name}}`, `{{column_kind}}` available
 *   - `{{column_name_literal}}` — direct column name reference (e.g., `{{Name}}`) replaced with cell value
 *
 * @param {string} template - The template string with Mustache-like placeholders.
 * @param {Array<Array>} items - The data rows.
 * @param {string[]} columnNames - The column names.
 * @param {Array} columnKinds - The column kinds/types.
 * @param {string} [relationName] - The relation name for `{{relation_name}}`.
 * @returns {string} The interpolated result.
 *
 * @issue Uses `new RegExp(...)` with user-provided column names without escaping regex special
 *        characters. Column names containing `.`, `*`, `+`, `(`, `)`, `[`, `]`, etc. will cause
 *        regex errors or incorrect matches. Should use a regex-escape utility.
 * @issue The `{{date}}` placeholder is hardcoded to `pt-PT` locale, same as `exportToHTML`.
 * @issue Nested `{{#rows}}` / `{{#cells}}` blocks are matched with non-greedy `[\s\S]*?`, which
 *        is correct for single occurrences but would fail if the template contained multiple
 *        independent `{{#rows}}` blocks (unlikely but possible).
 * @issue Relation-type cells inside `{{#cells}}` are replaced with `[Relation]`, consistent
 *        with other exporters, but within direct column references (the `forEach` at the end),
 *        the same replacement is applied — good consistency.
 */
export function interpolateTemplate(template, items, columnNames, columnKinds, relationName) {
  let result = template;
  result = result.replace(/\{\{relation_name\}\}/g, relationName || 'Relation');
  result = result.replace(/\{\{date\}\}/g, new Date().toLocaleString(getUserLocale()));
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
