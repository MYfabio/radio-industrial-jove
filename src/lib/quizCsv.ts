/**
 * CSV que obre bé l'Excel en català/castellà (BOM + «;»). Els textos que
 * començarien com una fórmula es neutralitzen: els noms els tria l'usuari.
 */
export function resultsCsv(rows: (string | number)[][]): string {
  const cell = (value: string | number) => {
    let text = String(value);
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}
