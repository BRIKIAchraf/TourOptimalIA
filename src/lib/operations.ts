import { allocate } from "./demo";
import type { Property, Snapshot, Period, RecordRow } from "./model";
const types = ["Classic", "Deluxe", "Suite"];
const leads = [
  "Sofia Martin",
  "Amel Ben Ali",
  "Paul Bernard",
  "Lina Haddad",
  "Inès Rossi",
  "Marc Dubois",
  "Sara Vidal",
  "Omar Hamdi",
];
export const teamNames = ["Équipe A", "Équipe B", "Équipe C", "Équipe D"];
export function inventory(p: Property) {
  return Array.from({ length: p.rooms }, (_, i) => ({
    id: String(
      (Math.floor(i / Math.ceil(p.rooms / 6)) + 1) * 100 +
        (i % Math.ceil(p.rooms / 6)) +
        1,
    ),
    floor: Math.floor(i / Math.ceil(p.rooms / 6)) + 1,
    type: types[i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0],
  }));
}
export function roomState(
  index: number,
  hour: number,
  closed: number,
  occupied: number,
) {
  if (index < closed) return "Maintenance";
  if (index >= closed && index < closed + occupied) return "Occupied";
  const readyFraction = Math.max(0, Math.min(1, (hour - 7) / 9));
  return ((index * 37) % 100) / 100 < readyFraction ? "Ready" : "Cleaning";
}
export function operations(
  p: Property,
  period: Period,
  s: Snapshot,
  day: number,
) {
  const n = p.rooms,
    r = inventory(p),
    at = s.days[day - 1] ?? s.days[0],
    prev = s.days[Math.max(0, day - 2)],
    depart = Math.min(
      prev.occupied,
      Math.round((0.23 + 0.035 * Math.sin(day)) * n),
    ),
    arrive = depart + at.occupied - prev.occupied;
  const bookings = (length: number, out: boolean): RecordRow[] =>
    Array.from({ length: Math.max(0, length) }, (_, i) => {
      const room = r[(i * 17 + day + (out ? 0 : depart)) % n];
      return {
        id:
          (out ? "DEP" : "ARR") +
          "-" +
          String(day).padStart(2, "0") +
          String(i + 1).padStart(3, "0"),
        room: room.id,
        type: room.type,
        time:
          String((out ? 7 : 13) + Math.floor((i * 6) / length)).padStart(
            2,
            "0",
          ) +
          ":" +
          String((i % 4) * 15).padStart(2, "0"),
        channel: ["Direct", "Corporate", "OTA"][i % 3],
        status: out
          ? i % 3
            ? "Checked out"
            : "Expected"
          : i % 4
            ? "Expected"
            : "Checked in",
      };
    });
  const teams = teamNames.map((team, i) => ({
    id: "HK-" + (i + 1),
    team,
    lead: leads[i],
    start: ["07:00", "07:30", "08:00", "09:00"][i],
    rooms: Math.floor(depart / 4) + (i < depart % 4 ? 1 : 0),
    capacity: Math.max(1, Math.round(n * 0.07)),
    minutes: 35 + i * 2,
  }));
  return {
    rooms: r,
    occupied: at.occupied,
    arrivals: bookings(arrive, false),
    departures: bookings(depart, true),
    teams,
    workers: leads.map((name, i) => ({
      id: "EMP-" + (100 + i),
      name,
      skill: ["Reception", "Inspection", "Electrical", "Kitchen"][i % 4],
      shift: ["07:00–15:00", "10:00–18:00", "14:00–22:00"][i % 3],
      hours: 32 + (i % 3) * 4,
      status: i === 6 ? "On leave" : "Available",
    })),
    jobs: Array.from({ length: 11 }, (_, i) => ({
      id: "WO-" + (321 + i),
      asset: ["Air handler", "Service lift", "Fan coil", "Water pump"][i % 4],
      room: r[(i * 19 + 7) % n].id,
      day: 1 + Math.floor((i * (s.days.length - 1)) / 10),
      owner: leads[(i + 2) % 8],
      kind: i % 3 ? "Preventive" : "Corrective",
      cost: Math.round((120 + i * 38) * p.factor),
      status: i % 4 === 1 ? "Completed" : "Scheduled",
    })),
    period,
  };
}
export const deptWeights = [
  ["front-office", "Front Office", 14],
  ["housekeeping", "Housekeeping", 25],
  ["maintenance", "Maintenance", 10],
  ["human-resources", "Human Resources", 9],
  ["revenue-management", "Revenue Management", 6],
  ["food-beverage", "Food & Beverage", 21],
  ["procurement", "Procurement", 5],
  ["energy-management", "Energy Management", 10],
] as const;
export function budget(s: Snapshot) {
  const actual = allocate(
    s.expenses,
    deptWeights.map((x) => x[2]),
  );
  return deptWeights.map(([id, name], i) => ({
    id,
    name,
    actual: actual[i],
    budget: Math.round(
      actual[i] * [1.02, 0.98, 1.04, 1.01, 1.02, 0.99, 1.03, 0.98][i],
    ),
  }));
}
export function assess(
  s: Snapshot,
  p: Property,
  inputs: {
    occupancy: number;
    tariff: number;
    absent: number;
    down: number;
    group: number;
    closed: number;
  },
) {
  const days = s.days.length,
    baseRooms = Math.round(s.roomNights / days),
    capacity = Math.max(
      0,
      p.rooms - inputs.down - Math.round((inputs.closed * p.rooms) / 6),
    ),
    demand = Math.max(
      0,
      Math.round(baseRooms * (1 + inputs.occupancy / 100)) + inputs.group,
    ),
    serviceCap = Math.max(0, capacity - inputs.absent * 7),
    served = Math.min(demand, serviceCap),
    adr = s.revpar / s.occupancy,
    delta = served - baseRooms,
    rev = Math.round(delta * adr),
    energy = Math.round((((s.expenses * 0.1) / days) * inputs.tariff) / 100),
    variable = Math.round(delta * 19),
    relief = Math.round(inputs.absent * 48),
    cost = energy + variable + relief;
  return {
    demand,
    capacity,
    served,
    baseRooms,
    unmet: demand - served,
    rev,
    energy,
    variable,
    relief,
    cost,
    net: rev - cost,
  };
}
export const seasons = [
  0.51, 0.56, 0.65, 0.74, 0.81, 0.89, 0.94, 0.91, 0.83, 0.864, 0.64, 0.59,
];
export const defaultScenario = {
  occupancy: 0,
  tariff: 0,
  absent: 0,
  down: 0,
  group: 0,
  closed: 0,
};
export type Scenario = typeof defaultScenario;
