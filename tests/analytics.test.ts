import { it, expect } from "vitest";
import {
  defaultScenario,
  assess,
  budget,
  inventory,
  operations,
} from "@/lib/operations";
import { compute, initial } from "@/lib/optimize";
import { snapshot } from "@/lib/demo";
import { properties, periods } from "@/lib/model";
import { mayApprove, useStore } from "@/lib/store";
it("reconciles department expenses and room inventory across all properties", () => {
  for (const p of properties)
    for (const m of periods) {
      const s = snapshot(p, m);
      expect(budget(s).reduce((sum, r) => sum + r.actual, 0)).toBe(s.expenses);
      expect(new Set(inventory(p).map((r) => r.id)).size).toBe(p.rooms);
      for (let day = 2; day <= s.days.length; day++) {
        const d = operations(p, m, s, day);
        expect(
          s.days[day - 2].occupied + d.arrivals.length - d.departures.length,
        ).toBe(d.occupied);
      }
    }
});
it("returns zero baseline effect and a positive shortage after a floor closure", () => {
  const p = properties[0],
    s = snapshot(p, periods[0]);
  expect(assess(s, p, defaultScenario).net).toBe(0);
  expect(assess(s, p, { ...defaultScenario, closed: 2 }).unmet).toBeGreaterThan(
    0,
  );
});
it("computes an optimal feasible plan, gap and infeasibility using finite search", () => {
  const r = compute(initial);
  expect(r.status).toBe("Optimal");
  expect(r.gap).toBe(0);
  expect(r.best.cost).toBeLessThanOrEqual(initial.budget);
  expect(
    compute({ ...initial, teams: 0, budget: 0, staging: false }).status,
  ).toBe("Infeasible");
});
it("does not claim optimality after termination at the time limit", () => {
  let t = 0;
  const r = compute({ ...initial, hours: 0.001 }, () => ++t);
  expect(r.status).toBe("Timed out");
  expect(r.gap).toBeNull();
});
it("enforces demo approval roles and prevents repeat approvals", () => {
  expect(mayApprove("Analyst")).toBe(false);
  useStore.setState({ role: "Analyst", reviews: {} });
  expect(useStore.getState().record("test", "Approved", 0, "")).toBe(false);
  useStore.setState({ role: "General Manager" });
  expect(useStore.getState().record("test", "Approved", 0, "")).toBe(true);
  expect(useStore.getState().record("test", "Approved", 0, "")).toBe(false);
  expect(useStore.getState().reviews.test.history).toHaveLength(1);
});
