/** Bounded CSV/TSV parsing, serialization and profiling, independent of the browser. */
export const MAX_ROWS = 100000;
export const MAX_COLUMNS = 80;

export function csvText(columns, rows, { spreadsheetSafe = false } = {}) {
  const cell = (value) => {
    let text = String(value ?? '');
    if (spreadsheetSafe && /^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return [columns, ...rows].map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function parseDelimited(text, delimiter = ',') {
  if (text.length > 25 * 1024 * 1024) throw new Error('File exceeds 25 MB limit');
  const records = [];
  let row = [], cell = '', quoted = false, closed = false, started = false;
  const pushRow = () => {
    row.push(cell);
    if (row.length > MAX_COLUMNS) throw new Error('File exceeds 80 columns');
    // Ignore empty physical lines, but preserve explicit missing-value records (,"" etc.).
    if (started) records.push(row);
    row = []; cell = ''; closed = false; started = false;
    if (records.length > MAX_ROWS + 1) throw new Error('File exceeds 100,000 rows');
  };
  text = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else { quoted = false; closed = true; } }
      else cell += c;
    } else if (c === '"') {
      if (cell || closed) throw new Error('Unexpected quote in an unquoted CSV field');
      quoted = true; started = true;
    }
    else if (c === delimiter) { row.push(cell); cell = ''; closed = false; started = true; if (row.length >= MAX_COLUMNS) throw new Error('File exceeds 80 columns'); }
    else if (c === '\r' || c === '\n') { if (c === '\r' && text[i + 1] === '\n') i++; pushRow(); }
    else if (closed && !/\s/.test(c)) throw new Error('Unexpected text after a quoted CSV field');
    else { cell += c; started = true; }
  }
  if (quoted) throw new Error('Unclosed quoted CSV field');
  if (started) pushRow();
  if (!records.length) throw new Error('File is empty');
  const columns = records.shift();
  if (columns.length > MAX_COLUMNS || columns.some((c) => !c.trim()) || new Set(columns).size !== columns.length) throw new Error('Use unique, nonempty column headings (up to 80)');
  const rows = records.map((r) => {
    if (r.length > columns.length) throw new Error('A row has more fields than the header');
    return [...r, ...Array(columns.length - r.length).fill('')];
  });
  return { columns, rows };
}
/** Render DuckDB/Parquet cell values as readable table text. */
export function formatParquetValue(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'bigint') return value.toString();
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Number.isInteger(value) ? String(value) : String(Number(value.toPrecision(8)));
  }
  if (typeof ArrayBuffer !== 'undefined' && (value instanceof ArrayBuffer || ArrayBuffer.isView(value))) {
    const bytes = value instanceof ArrayBuffer ? new Uint8Array(value) : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
    catch { return [...bytes].join(' '); }
  }
  return String(value);
}

export function numericValue(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const n = Number(value); return Number.isFinite(n) ? n : null;
}
export function profileTable(table) {
  return table.columns.map((name, i) => {
    let missing = 0, numeric = 0, min = Infinity, max = -Infinity;
    for (const row of table.rows) {
      if (row[i] === null || row[i] === undefined || String(row[i]).trim() === '') missing++;
      else { const n = numericValue(row[i]); if (n !== null) { numeric++; min = Math.min(min, n); max = Math.max(max, n); } }
    }
    return { name, missing, numeric, min: numeric ? min : null, max: numeric ? max : null };
  });
}
export function filterRows(table, { text = '', column = -1, min = null, max = null } = {}) {
  const q = text.toLowerCase();
  return table.rows.filter((r) => {
    if (q && !(column >= 0 ? String(r[column] ?? '') : r.join(' ')).toLowerCase().includes(q)) return false;
    if (min !== null || max !== null) {
      const n = numericValue(r[column]); if (n === null || (min !== null && n < min) || (max !== null && n > max)) return false;
    }
    return true;
  });
}
export const tableCsv = (table, rows = table.rows) => csvText(table.columns, rows);
