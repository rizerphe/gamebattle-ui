export type CsvCell = string | number | boolean | null | undefined;

function encodeCell(value: CsvCell): string {
  if (value == null) return "";
  if (typeof value !== "string") return String(value);

  // Spreadsheet apps can evaluate formulas even in quoted CSV fields.
  const text =
    /^[\t\r\n]/.test(value) || /^[=+\-@＝＋－＠]/.test(value.trimStart())
      ? `'${value}`
      : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly CsvCell[])[],
): string {
  return [headers, ...rows]
    .map((row) => row.map(encodeCell).join(","))
    .join("\r\n") + "\r\n";
}

export function csvTimestamp(seconds: number | null | undefined): string {
  if (seconds == null) return "";
  const date = new Date(seconds * 1000);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function downloadCsv(
  filename: string,
  headers: readonly string[],
  rows: readonly (readonly CsvCell[])[],
) {
  // The BOM lets spreadsheet apps recognize UTF-8 names and comments.
  const blob = new Blob(["\uFEFF", serializeCsv(headers, rows)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.hidden = true;
  link.href = url;
  link.download = filename;
  document.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
