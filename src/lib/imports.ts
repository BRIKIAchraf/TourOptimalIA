export const mapKeys = ["identifier", "date", "amount"] as const;
export type Mapping = Record<(typeof mapKeys)[number], number>;
export function validateImport(rows: string[][], mapping: Mapping) {
  const seen = new Set<string>();
  return rows.map((r, i) => {
    const id = r[mapping.identifier]?.trim() ?? "",
      date = r[mapping.date]?.trim() ?? "",
      s = r[mapping.amount]?.trim() ?? "",
      amount = Number(s.replace(",", ".")),
      dt = new Date(date + "T00:00:00Z");
    const issue = !id
      ? "Missing identifier"
      : seen.has(id)
        ? "Duplicate identifier"
        : !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            !Number.isFinite(dt.getTime()) ||
            dt.toISOString().slice(0, 10) !== date
          ? "Invalid date"
          : !s || !Number.isFinite(amount)
            ? "Invalid numeric value"
            : "Valid";
    seen.add(id);
    return { id: "row-" + i, key: id, date, amount, row: i + 2, status: issue };
  });
}
