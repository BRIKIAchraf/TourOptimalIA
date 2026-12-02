import { it, expect } from "vitest";
import { snapshot, sumLedger, conflicts } from "@/lib/demo";
import { properties, periods } from "@/lib/model";
import { parseCsv } from "@/lib/csv";
it("reconciles the daily financial and room ledger for each property and period", () => {
  for (const p of properties)
    for (const m of periods) {
      const s = snapshot(p, m);
      expect(s.days.reduce((a, d) => a + d.revenue, 0)).toBe(s.revenue);
      expect(s.profit).toBe(s.revenue - s.expenses);
      expect(s.days.every((d) => d.occupied <= p.rooms)).toBeTruthy();
      expect(sumLedger([...s.ledger, s.ledger[0]], "Verified")).toBe(s.savings);
      expect(
        conflicts(p, m).reduce(
          (a, c) => a + c.options[0].gain - c.options[0].cost,
          0,
        ),
      ).toBe(s.potential);
    }
});
it("reads quoted and escaped CSV fields", () => {
  expect(parseCsv('id;value\n"A;""B";4')[1]).toEqual(['A;"B', "4"]);
});
