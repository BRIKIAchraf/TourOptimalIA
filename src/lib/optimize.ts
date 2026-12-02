export const modelNames = [
  "MILP",
  "CP-SAT",
  "Linear Programming",
  "Multi-Objective",
  "Robust",
  "Stochastic",
] as const;
export interface Model {
  demand: number;
  capacity: number;
  budget: number;
  teams: number;
  weight: number;
  hours: number;
  days: number;
  staging: boolean;
  target: number;
  kind: string;
  problem: string;
}
export interface Plan {
  teams: number;
  staged: number;
  cost: number;
  gain: number;
  quality: number;
  score: number;
}
export const initial: Model = {
  demand: 280,
  capacity: 240,
  budget: 2100,
  teams: 8,
  weight: 65,
  hours: 5,
  days: 1,
  staging: true,
  target: 98,
  kind: "Multi-Objective",
  problem: "Room readiness",
};
export function compute(m: Model, now = () => performance.now()) {
  const start = now(),
    out: Plan[] = [];
  let evaluated = 0,
    timeout = false;
  const block =
      m.problem === "Weekend staffing"
        ? 1
        : m.problem === "Peak energy load"
          ? 10
          : 5,
    unit =
      m.problem === "Weekend staffing"
        ? 520
        : m.problem === "Peak energy load"
          ? 32
          : 200,
    teamCost =
      m.problem === "Weekend staffing"
        ? 170
        : m.problem === "Peak energy load"
          ? 80
          : 140,
    gap = Math.max(0, m.demand - m.capacity),
    limit = m.staging ? gap : 0;
  outer: for (let teams = 0; teams <= m.teams; teams++) {
    for (let staged = 0; staged <= limit; staged++) {
      if (now() - start > m.hours * 1000) {
        timeout = true;
        break outer;
      }
      evaluated++;
      const cap = Math.floor(
        (m.capacity + teams * block * m.days) *
          (m.kind === "Robust" ? 0.95 : 1),
      );
      const cost =
        teams * teamCost * m.days +
        staged * Math.ceil((teamCost / block) * 0.65);
      if (cap + staged < m.demand || cost > m.budget) continue;
      const gain = gap * unit * (m.kind === "Stochastic" ? 0.92 : 1) - cost,
        quality = 100 * (1 - (0.28 * staged) / Math.max(1, m.demand)),
        score =
          (gain * m.weight) / 100 +
          (quality - 80) * 75 * (1 - m.weight / 100) -
          Math.max(0, m.target - quality) * 20;
      out.push({ teams, staged, cost, gain, quality, score });
    }
  }
  const sorted = [...out].sort(
    (a, b) => b.gain - a.gain || b.quality - a.quality,
  );
  let bestQuality = -Infinity;
  const frontier = sorted.filter((x) => {
    if (x.quality <= bestQuality) return false;
    bestQuality = x.quality;
    return true;
  });
  const best = out.sort((a, b) => b.score - a.score)[0];
  return {
    best,
    frontier,
    evaluated,
    elapsed: now() - start,
    gap: !timeout && best ? 0 : null,
    status: timeout
      ? best
        ? "Approximate"
        : "Timed out"
      : best
        ? "Optimal"
        : "Infeasible",
    reason: timeout ? "Time limit reached" : "Finite search exhausted",
  };
}
