'use strict';

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

// Parses CSV text into rows of string fields, handling quoted fields with
// embedded commas/newlines and escaped quotes ("") — no external dependency.
function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const src = stripBom(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < src.length; i++) {
    const char = src[i];
    if (inQuotes) {
      if (char === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

const REQUIRED_HEADERS = ['question', 'answer'];

// Parses question/answer CSV text into { items, errors }. Row-level problems
// are collected as readable errors (with 1-based row numbers) rather than
// aborting the whole import, so a few bad rows don't block the good ones.
function parseItems(text) {
  const rows = parseCsvRows(text);
  if (rows.length === 0) {
    return { items: [], errors: ['The file is empty.'] };
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const missingHeaders = REQUIRED_HEADERS.filter((h) => !header.includes(h));
  if (missingHeaders.length > 0) {
    return {
      items: [],
      errors: [
        `Missing required column(s): ${missingHeaders.join(', ')}. Expected header: ${REQUIRED_HEADERS.join(',')}`,
      ],
    };
  }

  const colIndex = Object.fromEntries(REQUIRED_HEADERS.map((h) => [h, header.indexOf(h)]));
  const items = [];
  const errors = [];

  for (let i = 1; i < rows.length; i++) {
    const rowNumber = i + 1; // 1-based, counting the header row
    const row = rows[i];
    const question = (row[colIndex.question] || '').trim();
    const answer = (row[colIndex.answer] || '').trim();

    if (!question || !answer) {
      errors.push(`Row ${rowNumber}: missing question text or answer.`);
      continue;
    }

    items.push({ question, answer });
  }

  return { items, errors };
}

module.exports = { parseCsvRows, parseItems, REQUIRED_HEADERS };
