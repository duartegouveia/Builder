export class UnclosedCSVFieldError extends Error {
  constructor(line) {
    super(`CSV: aspas por fechar no campo iniciado na linha ${line}.`);
    this.line = line;
  }
}

/**
 * @function parseCSV
 * @description Parses CSV text into a structured array of table objects. Detects the separator
 * automatically (or uses a forced one) and splits into headers + data rows.
 * @param {string} text - Raw CSV text content
 * @param {string} [forceSep] - Optional separator override; if omitted, auto-detected via detectCSVSeparator
 * @returns {Array<{name: string, headers: string[], rows: string[][]}>} Single-element array with parsed table
 *
 * Pattern: Returns array for consistency with multi-table parsers (HTML, ExcelXML).
 */
export function parseCSV(text, forceSep) {
  text = text.replace(/^\uFEFF/, '');
  let sep = forceSep;
  const records = [];
  let start = 0;
  let line = 1;
  let openingLine = null;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      // Leave both escaped quotes in the slice for parseCSVLine to decode.
      if (openingLine !== null && text[i + 1] === '"') i++;
      else openingLine = openingLine === null ? line : null;
    } else if (ch === '\r' || ch === '\n' || i === text.length) {
      const end = i;
      if (ch === '\r' && text[i + 1] === '\n') i++;
      if (openingLine === null) {
        const record = text.slice(start, end);
        if (record.trim() || (records.length && sep === '\t' && record.includes('\t'))) {
          sep ||= detectCSVSeparator(record);
          records.push(parseCSVLine(record, sep));
        }
        start = i + 1;
      }
      line++;
    }
  }
  if (openingLine !== null) throw new UnclosedCSVFieldError(openingLine);
  if (!records.length) return [];
  const [headers, ...rows] = records;
  return [{ name: 'CSV', headers, rows }];
}

/** Count delimiters only in the unquoted part of the first logical record. */
export function detectCSVSeparator(line) {
  const counts = { ';': 0, ',': 0, '\t': 0, '|': 0 };
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    if (quoted) continue;
    if (ch === '\r' || ch === '\n') break;
    if (counts[ch] !== undefined) counts[ch]++;
  }
  let best = ',', bestCount = 0;
  for (const [sep, count] of Object.entries(counts)) {
    if (count > bestCount) { best = sep; bestCount = count; }
  }
  return best;
}

/**
 * @function parseCSVLine
 * @description Parses a single CSV line into an array of cell values, respecting double-quote
 * escaping (RFC 4180). Handles escaped quotes (`""`) inside quoted fields.
 * @param {string} line - A single line of CSV text
 * @param {string} sep - The separator character
 * @returns {string[]} Array of cell values
 *
 * Edge cases:
 *  - Unclosed quotes: if a field starts with `"` but never closes, the rest of the line
 *    is consumed as a single field value — no error is raised.
 *  - The caller supplies a complete logical record, including embedded newlines.
 *  - A quote character appearing mid-field (not at start) is treated as literal text.
 */
export function parseCSVLine(line, sep) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') inQuotes = true;
      else if (ch === sep) { result.push(current); current = ''; }
      else current += ch;
    }
  }
  result.push(current);
  return result;
}

/**
 * @function parseJSONFile
 * @description Parses a JSON string into structured table data. Supports two formats:
 *  1. **Relation format** — object with `pot: 'relation'`, `columns` (keyed by name),
 *     and `items` (array of arrays indexed by column position). Column names become headers;
 *     nested objects are serialized via JSON.stringify.
 *  2. **Array-of-objects format** — a flat JSON array where each element is an object.
 *     Union of all keys becomes headers; missing keys produce empty strings.
 * @param {string} text - Raw JSON text
 * @returns {Array<{name: string, headers: string[], rows: string[][]}>} Parsed tables, or [] on failure
 *
 * Edge cases:
 *  - Silently catches all JSON parse errors and returns [].
 *  - Relation format uses numeric column indices for item access — if columns were reordered
 *    after items were stored, data misalignment can occur silently.
 *  - Does not handle nested array-of-arrays or deeply nested JSON structures.
 */
export function parseJSONFile(text) {
  try {
    const data = JSON.parse(text);
    if (data.pot === 'relation' && data.columns && data.items) {
      const headers = Object.keys(data.columns);
      const rows = data.items.map(item => {
        return headers.map((_, ci) => {
          const val = item[ci];
          if (val && typeof val === 'object') return JSON.stringify(val);
          return val == null ? '' : val;
        });
      });
      return [{ name: data.name || 'Relation', headers, rows }];
    }
    if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object') {
      const headers = [...new Set(data.flatMap(Object.keys))];
      const rows = data.map(obj => headers.map(h => {
        const v = obj[h];
        if (v && typeof v === 'object') return JSON.stringify(v);
        return v == null ? '' : v;
      }));
      return [{ name: 'JSON Array', headers, rows }];
    }
  } catch (_) {}
  return [];
}

/**
 * @function parseXMLFile
 * @description Parses an XML document into structured table data. Supports two layouts:
 *  1. **`<record>` elements** — collects all `<record>` children, extracts unique child tag names
 *     as headers, and maps each record's child text content to cells.
 *  2. **Generic children** — if no `<record>` elements exist, uses the root's direct children
 *     as rows and their child tags as headers.
 * @param {string} text - Raw XML text
 * @returns {Array<{name: string, headers: string[], rows: string[][]}>} Parsed tables, or [] on failure
 *
 * Edge cases:
 *  - Uses DOMParser; parser errors produce an error document rather than throwing — the function
 *    will return [] but won't report the parse error to the caller.
 *  - `querySelector(h)` for header lookup finds the first matching element, so duplicate child
 *    tags within a single record will only capture the first occurrence.
 *  - Nested XML structures (grandchildren) are not traversed; only direct children of each
 *    row element contribute to cell values via `textContent` (which flattens all descendants).
 *  - Namespaced elements may not match correctly with simple tag-name queries.
 */
export function parseXMLFile(text) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'application/xml');
    const records = doc.querySelectorAll('record');
    if (records.length === 0) {
      const root = doc.documentElement;
      const children = [...root.children];
      if (children.length > 0) {
        const headers = [...new Set(children.flatMap(c => [...c.children].map(e => e.tagName)))];
        const rows = children.map(c => headers.map(h => {
          const el = c.querySelector(h);
          return el ? el.textContent : '';
        }));
        return [{ name: root.tagName, headers, rows }];
      }
    } else {
      const headers = [...new Set([...records].flatMap(r => [...r.children].map(e => e.tagName)))];
      const rows = [...records].map(r => headers.map(h => {
        const el = r.querySelector(h);
        return el ? el.textContent : '';
      }));
      return [{ name: 'XML', headers, rows }];
    }
  } catch (_) {}
  return [];
}

/**
 * @function parseHTMLFile
 * @description Parses an HTML document and extracts all `<table>` elements into structured data.
 * For each table:
 *  - Headers are taken from the first `<thead><tr>` or falling back to the first `<tr>`.
 *  - Data rows come from `<tbody><tr>` elements, or all `<tr>` elements if no `<tbody>` exists
 *    (skipping the first row used as header).
 * @param {string} text - Raw HTML text
 * @returns {Array<{name: string, headers: string[], rows: string[][]}>} Array of parsed tables
 *
 * Edge cases:
 *  - Tables without any `<tr>` are silently skipped.
 *  - If a table has `<thead>` but `<tbody>` rows are queried separately, the header row won't
 *    be duplicated. However, if there's no `<thead>`, the first `<tr>` is used as header and
 *    skipped via `rIdx === 0` check — this assumes the first row is always the header.
 *  - `colspan`/`rowspan` attributes are ignored, which can cause misaligned columns.
 *  - Cell content is extracted via `textContent.trim()`, stripping all inner HTML formatting.
 *  - Table names use 1-based Portuguese label "Tabela N".
 */
export function parseHTMLFile(text) {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/html');
    const tables = doc.querySelectorAll('table');
    const results = [];
    tables.forEach((table, tIdx) => {
      const headerRow = table.querySelector('thead tr') || table.querySelector('tr');
      if (!headerRow) return;
      const headers = [...headerRow.querySelectorAll('th, td')].map(c => c.textContent.trim());
      const bodyRows = table.querySelectorAll('tbody tr');
      const rowEls = bodyRows.length > 0 ? bodyRows : table.querySelectorAll('tr');
      const rows = [];
      rowEls.forEach((tr, rIdx) => {
        if (rIdx === 0 && !table.querySelector('thead')) return;
        const cells = [...tr.querySelectorAll('td, th')].map(c => c.textContent.trim());
        if (cells.length > 0) rows.push(cells);
      });
      results.push({ name: `Tabela ${tIdx + 1}`, headers, rows });
    });
    return results;
  } catch (_) {}
  return [];
}

/**
 * @function parseExcelXML
 * @description Parses Microsoft Excel XML Spreadsheet (SpreadsheetML) format. Detects the format
 * by checking for the `urn:schemas-microsoft-com:office:spreadsheet` namespace. If found, extracts
 * each `<Worksheet>` as a separate table with headers from the first `<Row>` and data from
 * subsequent rows. If the namespace is not detected, falls back to `parseHTMLFile` (since
 * Excel sometimes exports as HTML tables).
 * @param {string} text - Raw Excel XML or HTML text
 * @returns {Array<{name: string, headers: string[], rows: string[][]}>} Parsed worksheets/tables
 *
 * Edge cases:
 *  - The CSS selector `'Cell Data, Cell > Data'` targets `<Data>` elements inside `<Cell>`.
 *    This may fail if the namespace prefix `ss:` is used (e.g., `<ss:Data>`), as DOMParser
 *    with `application/xml` requires namespace-aware queries.
 *  - Merged cells and `ss:Index` attributes (used for sparse rows) are not handled, which
 *    can cause column misalignment in worksheets with gaps.
 *  - Worksheet name falls back to `'Sheet'` if the `ss:Name` attribute is missing.
 *  - The HTML fallback path means non-Excel HTML files will also be parsed successfully,
 *    which could be unexpected.
 */
export function parseExcelXML(text) {
  try {
    if (text.includes('urn:schemas-microsoft-com:office:spreadsheet')) {
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'application/xml');
      const worksheets = doc.querySelectorAll('Worksheet');
      const results = [];
      worksheets.forEach(ws => {
        const name = ws.getAttribute('ss:Name') || ws.getAttribute('Name') || 'Sheet';
        const tableEl = ws.querySelector('Table');
        if (!tableEl) return;
        const rowEls = tableEl.querySelectorAll('Row');
        if (rowEls.length === 0) return;
        const headers = [...rowEls[0].querySelectorAll('Cell Data, Cell > Data')].map(d => d.textContent);
        const rows = [];
        for (let i = 1; i < rowEls.length; i++) {
          const cells = [...rowEls[i].querySelectorAll('Cell Data, Cell > Data')].map(d => d.textContent);
          rows.push(cells);
        }
        results.push({ name, headers, rows });
      });
      return results;
    }
    return parseHTMLFile(text);
  } catch (_) {}
  return [];
}
