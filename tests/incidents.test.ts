import { it, expect } from "vitest";
import { incidentDetail, projectIncident } from "@/lib/incidents";
import { conflicts } from "@/lib/demo";
import { properties, periods } from "@/lib/model";
import { inventory } from "@/lib/operations";
it("gives each solution an owned action plan and valid illustrative room references", () => {
  for (const p of properties) {
    const roomIds = new Set(inventory(p).map((r) => r.id));
    for (const c of conflicts(p, periods[0]))
      for (let a = 0; a < c.options.length; a++) {
        const d = incidentDetail(c, p, a);
        expect(d.steps).toHaveLength(3);
        expect(
          d.steps.every((s) => s.owner && s.instruction && s.minutes > 0),
        ).toBeTruthy();
        expect(d.rooms.every((r) => roomIds.has(r))).toBeTruthy();
        expect(d.evidence[0][1] - d.evidence[1][1]).toBe(c.gap);
      }
  }
});
it("preserves baseline, advances partial capacity, and derives the final financial projection", () => {
  const p = properties[0],
    c = conflicts(p, periods[0])[0];
  expect(projectIncident(c, p, 0, 0).net).toBe(0);
  expect(projectIncident(c, p, 0, 2).gap).toBe(20);
  const r = projectIncident(c, p, 0, 3);
  expect(r.gap).toBe(0);
  expect(r.net).toBe(7200);
  expect(r.cost).toBe(800);
});
it("does not recover capacity or invent a result for an infeasible solution", () => {
  const p = properties[0],
    c = conflicts(p, periods[0])[0],
    r = projectIncident(c, p, 2, 3);
  expect(r.gap).toBe(40);
  expect(r.cost).toBe(0);
  expect(r.net).toBe(0);
  expect(r.feasible).toBe(false);
});
