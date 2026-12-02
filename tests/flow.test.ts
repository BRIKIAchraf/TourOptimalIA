import { it, expect } from "vitest";
import { flowMetrics } from "@/lib/flow";
import { conflicts } from "@/lib/demo";
import { properties, periods } from "@/lib/model";
it("conserves room capacity and derives financial impact from the selected recommendation", () => {
  for (const p of properties) {
    const c = conflicts(p, periods[0])[0],
      base = flowMetrics(c, p, 0, false),
      after = flowMetrics(c, p, 0, true);
    expect(base.capacity + base.gap).toBe(base.required);
    expect(base.net).toBe(0);
    expect(after.gap).toBe(0);
    expect(after.covered).toBe(after.required);
    expect(after.net).toBe(c.options[0].gain - c.options[0].cost);
  }
});
it("keeps an infeasible alternative from recovering capacity or claiming a benefit", () => {
  const p = properties[0],
    c = conflicts(p, periods[0])[0],
    r = flowMetrics(c, p, 2, true);
  expect(r.gap).toBe(40);
  expect(r.net).toBe(0);
  expect(r.recovered).toBe(0);
});
