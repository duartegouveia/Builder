export function parseCSV(text, forceSep) {
  const lines = text.split(/\r?\n/).filter(l => l.trim());
  if (lines.length === 0) return [];

  const sep = forceSep || detectCSVSeparator(lines[0]);
  const headers = parseCSVLine(lines[0], sep);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const parsed = parseCSVLine(lines[i], sep);
    if (parsed.length > 0) rows.push(parsed);
  }
  return [{ name: 'CSV', headers, rows }];
}

export function detectCSVSeparator(line) {
  const counts = { ';': 0, ',': 0, '\t': 0, '|': 0 };
  for (const ch of line) { if (counts[ch] !== undefined) counts[ch]++; }
  let best = ',', bestCount = 0;
  for (const [sep, count] of Object.entries(counts)) {
    if (count > bestCount) { best = sep; bestCount = count; }
  }
  return best;
}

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
