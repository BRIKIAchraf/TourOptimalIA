import { expect, it } from "vitest";
import { validateImport } from "@/lib/imports";
it("identifies duplicate keys, impossible calendar dates and invalid numeric values", () => {
  const rows = validateImport(
    [
      ["a", "2026-10-01", "15,5"],
      ["a", "2026-10-01", "12"],
      ["b", "2026-02-30", "4"],
      ["c", "2026-10-02", "NaN"],
      ["", "2026-10-02", "3"],
    ],
    { identifier: 0, date: 1, amount: 2 },
  );
  expect(rows.map((x) => x.status)).toEqual([
    "Valid",
    "Duplicate identifier",
    "Invalid date",
    "Invalid numeric value",
    "Missing identifier",
  ]);
  expect(rows[0].amount).toBe(15.5);
});
