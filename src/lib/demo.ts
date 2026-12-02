import {
  periods,
  type Period,
  type Property,
  type Day,
  type Ledger,
  type Snapshot,
  type Conflict,
} from "./model";
export function allocate(total: number, weights: number[]) {
  let sum = 0,
    last = 0;
  const denom = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => {
    sum += w;
    const acc = Math.round((total * sum) / denom),
      part = acc - last;
    last = acc;
    return part;
  });
}
export const entryTemplate: Ledger[] = [
  {
    id: "SV-104",
    title: "HVAC start-time adjustment",
    department: "Energy Management",
    value: 12400,
    state: "Verified",
  },
  {
    id: "SV-103",
    title: "Housekeeping shift rebalance",
    department: "Housekeeping",
    value: 8920,
    state: "Verified",
  },
  {
    id: "SV-102",
    title: "Breakfast production batches",
    department: "Food & Beverage",
    value: 6340,
    state: "Verified",
  },
  {
    id: "SV-101",
    title: "Linen order consolidation",
    department: "Procurement",
    value: 4820,
    state: "Verified",
  },
  {
    id: "CF-028",
    title: "Stagger room releases",
    department: "Revenue Management",
    value: 7200,
    state: "Estimated",
  },
  {
    id: "CF-027",
    title: "Shift laundry cycles",
    department: "Energy Management",
    value: 6500,
    state: "Estimated",
  },
  {
    id: "CF-026",
    title: "Exchange qualified shifts",
    department: "Human Resources",
    value: 5050,
    state: "Estimated",
  },
];
const weights = [
  29, 30.4, 29.9, 32.6, 33.4, 31.6, 33.1, 38.4, 37.3, 38.6, 43.2, 42.4, 38.1,
  38.4, 40.2, 39.1, 42.8, 47.2, 45.7, 46.2, 42.4, 42.8, 47.5, 49.4, 47.1, 49.6,
  52, 49.8, 51.6, 55.3, 54.2,
];
export const sumLedger = (items: Ledger[], state: Ledger["state"]) =>
  [...new Map(items.map((x) => [x.id, x])).values()]
    .filter((x) => x.state === state)
    .reduce((a, b) => a + b.value, 0);
export function snapshot(p: Property, period: Period): Snapshot {
  const i = periods.indexOf(period),
    count = new Date(Date.UTC(2026, Number(period.slice(-2)), 0)).getUTCDate();
  const w = weights.slice(0, count),
    scale = p.factor * [1, 1 / 1.124, 0.855][i],
    total = Math.round(1248600 * scale),
    cost = Math.round(819960 * p.factor * [1, 1 / 1.063, 0.88][i]),
    capacity = p.rooms * count,
    roomNights = Math.round(capacity * [0.864, 0.839, 0.809][i]);
  const revenue = allocate(total, w),
    expenses = allocate(
      cost,
      w.map((x, i) => 16 + x * 0.31 + Math.sin(i * 0.9) * 1.4),
    ),
    optimized = allocate(
      Math.round(total * 1.073),
      w.map((x, i) => x + Math.sin(i * 0.72)),
    ),
    baseline = allocate(
      Math.round(total / 1.124),
      w.map((x, i) => x * 0.8 + 7 + Math.cos(i * 0.4) * 2),
    ),
    roomRevenue = allocate(Math.round(1049040 * scale), w),
    occupied = allocate(
      roomNights,
      w.map((_, i) => 1 + 0.04 * Math.sin(i * 0.8) + i * 0.0006),
    );
  const days: Day[] = w.map((_, i) => ({
    day: i + 1,
    revenue: revenue[i],
    expenses: expenses[i],
    optimized: optimized[i],
    baseline: baseline[i],
    roomRevenue: roomRevenue[i],
    occupied: occupied[i],
  }));
  const ledger = entryTemplate.map((x) => ({
    ...x,
    value: Math.round(x.value * p.factor * [1, 0.91, 0.82][i]),
  }));
  return {
    days,
    revenue: total,
    expenses: cost,
    profit: total - cost,
    roomNights,
    occupancy: roomNights / capacity,
    revpar: roomRevenue.reduce((a, b) => a + b, 0) / capacity,
    goppar: (total - cost) / capacity,
    savings: sumLedger(ledger, "Verified"),
    potential: sumLedger(ledger, "Estimated"),
    ledger,
  };
}
export function conflicts(p: Property, period: Period): Conflict[] {
  const f = p.factor * [1, 0.91, 0.82][periods.indexOf(period)],
    n = (a: number) => Math.round((a * p.rooms) / 300),
    opt = (
      title: string,
      cost: number,
      gain: number,
      quality: string,
      risk: string,
      feasible = true,
    ) => ({
      title,
      cost: Math.round(cost * f),
      gain: Math.round((gain - cost) * f) + Math.round(cost * f),
      quality,
      risk,
      feasible,
    });
  return [
    {
      id: "CF-028",
      title: "Room readiness shortfall",
      severity: "High",
      teams: ["Revenue Management", "Housekeeping"],
      objectives: [
        "Release planned room sales",
        "Inspect every room before arrival",
      ],
      cause:
        "Planned sales exceed the number of rooms housekeeping can prepare before check-in.",
      constraint: "Released rooms must be inspected and guest-ready.",
      resource: "Room attendants and inspected rooms",
      gap: n(280) - n(240),
      unit: "rooms",
      owner: "Camille Laurent",
      deadline: "14:00",
      options: [
        opt("Stagger room releases", 800, 8000, "Staged check-in", "Low"),
        opt("Add an agency team", 1850, 8400, "On-time check-in", "Medium"),
        opt("Keep original plan", 0, 0, "Guests may wait", "High", false),
      ],
    },
    {
      id: "CF-027",
      title: "Peak energy load",
      severity: "Medium",
      teams: ["Energy Management", "Maintenance"],
      objectives: [
        "Cool rooms before arrivals",
        "Complete laundry in the service window",
      ],
      cause: "Laundry and HVAC restart coincide with the peak tariff.",
      constraint: "Demand must remain below contracted peak power.",
      resource: "Chillers and laundry equipment",
      gap: n(80),
      unit: "kW",
      owner: "Marc Dubois",
      deadline: "16:30",
      options: [
        opt("Shift laundry cycles", 250, 6750, "Service maintained", "Low"),
        opt("Stage HVAC restart", 480, 6120, "Slower cooling", "Medium"),
      ],
    },
    {
      id: "CF-026",
      title: "Weekend staffing gap",
      severity: "Medium",
      teams: ["Front Office", "Human Resources"],
      objectives: ["Reduce guest waiting time", "Respect weekly labor limits"],
      cause: "The planned arrival wave exceeds the published reception roster.",
      constraint: "Coverage and minimum rest must both be maintained.",
      resource: "Qualified reception employees",
      gap: 2,
      unit: "shifts",
      owner: "Inès Martin",
      deadline: "17:00",
      options: [
        opt("Exchange qualified shifts", 550, 5600, "Shorter queues", "Low"),
        opt("Book agency cover", 980, 5600, "Shorter queues", "Medium"),
      ],
    },
  ];
}
export const dateOf = (p: Period, day = 1) =>
  new Date(Date.UTC(2026, Number(p.slice(-2)) - 1, day, 12));
