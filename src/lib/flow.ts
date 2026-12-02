import type { Conflict, Property } from "./model";
export type FlowStage = "demand" | "capacity" | "gap" | "resolution" | "result";
export const flowStages: FlowStage[] = [
  "demand",
  "capacity",
  "gap",
  "resolution",
  "result",
];
export function flowMetrics(
  conflict: Conflict,
  property: Property,
  alternative: number,
  resolved: boolean,
) {
  const option =
    conflict.options[
      Math.max(0, Math.min(alternative, conflict.options.length - 1))
    ];
  const required =
    conflict.id === "CF-028"
      ? Math.round((280 * property.rooms) / 300)
      : conflict.id === "CF-027"
        ? Math.round((380 * property.rooms) / 300)
        : Math.round((18 * property.rooms) / 300);
  const capacity = Math.max(0, required - conflict.gap);
  const recoverable = resolved && option.feasible ? conflict.gap : 0;
  return {
    option,
    required,
    capacity,
    covered: capacity + recoverable,
    gap: conflict.gap - recoverable,
    recovered: recoverable,
    benefit: resolved && option.feasible ? option.gain : 0,
    cost: resolved && option.feasible ? option.cost : 0,
    net: resolved && option.feasible ? option.gain - option.cost : 0,
  };
}
