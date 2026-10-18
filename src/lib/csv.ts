// A cell starting with = + - @ (or a tab/CR) is run as a formula by
// Excel/Sheets, so a title named "=HYPERLINK(...)" would execute when an
// admin opens an export. Prefixing an apostrophe makes it plain text.
export function csvCell(value: string | number): string {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function toCsv(header: string[], rows: (string | number)[][]): string {
  return [header, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
