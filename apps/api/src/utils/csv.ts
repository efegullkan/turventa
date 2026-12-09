/**
 * Minimal CSV writer with two safety properties that matter for
 * spreadsheet exports of user-influenced data (customer names, notes):
 *
 * 1. Standard CSV quoting — any cell containing a comma, quote or newline
 *    is wrapped in quotes, with embedded quotes doubled.
 * 2. CSV/formula-injection protection (OWASP) — a cell whose first
 *    character is one Excel/Sheets would treat as a formula trigger
 *    (`= + - @` and tab/CR) is prefixed with a leading apostrophe, which
 *    spreadsheet apps render as literal text instead of evaluating it.
 */

const FORMULA_TRIGGER_CHARS = new Set(["=", "+", "-", "@", "\t", "\r"]);

export function escapeCsvCell(value: unknown): string {
  let text = value === null || value === undefined ? "" : String(value);

  if (FORMULA_TRIGGER_CHARS.has(text[0])) {
    text = `'${text}`;
  }

  if (/[",\n\r]/.test(text)) {
    text = `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(escapeCsvCell).join(",")];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(","));
  }
  // CRLF is the CSV-spec line ending and what Excel expects.
  return lines.join("\r\n");
}
