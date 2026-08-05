function csvEscape(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function buildCsv(header: string[], rows: (string | number)[][]): string {
  const lines = [header.map((cell) => csvEscape(cell)).join(",")];
  for (const row of rows) {
    lines.push(row.map((cell) => csvEscape(String(cell))).join(","));
  }
  return lines.join("\n");
}
