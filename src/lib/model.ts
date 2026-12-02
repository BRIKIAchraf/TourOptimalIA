export type Locale = "en" | "fr" | "es" | "it" | "ar";
export type Period = "2026-10" | "2026-09" | "2026-08";
export type Role = "General Manager" | "Department Manager" | "Analyst";
export type Status = "Pending" | "Approved" | "Rejected" | "Changes requested";
export interface Property {
  id: string;
  name: string;
  city: string;
  group: string;
  rooms: number;
  factor: number;
}
export interface Day {
  day: number;
  revenue: number;
  expenses: number;
  optimized: number;
  baseline: number;
  roomRevenue: number;
  occupied: number;
}
export interface Ledger {
  id: string;
  title: string;
  department: string;
  value: number;
  state: "Verified" | "Estimated";
}
export interface Snapshot {
  days: Day[];
  revenue: number;
  expenses: number;
  profit: number;
  roomNights: number;
  occupancy: number;
  revpar: number;
  goppar: number;
  savings: number;
  potential: number;
  ledger: Ledger[];
}
export interface Alternative {
  title: string;
  cost: number;
  gain: number;
  quality: string;
  risk: string;
  feasible: boolean;
}
export interface Conflict {
  id: string;
  title: string;
  severity: "High" | "Medium";
  teams: [string, string];
  objectives: [string, string];
  cause: string;
  constraint: string;
  resource: string;
  gap: number;
  unit: string;
  owner: string;
  deadline: string;
  options: Alternative[];
}
export interface Event {
  id: string;
  action: Status | "Comment";
  date: string;
  note: string;
  role: Role;
}
export interface Review {
  status: Status;
  alternative: number;
  history: Event[];
}
export type RecordRow = { id: string; [key: string]: string | number };
export const periods: Period[] = ["2026-10", "2026-09", "2026-08"];
export const rates = {
  EUR: 1,
  USD: 1.08,
  TND: 3.36,
  MAD: 10.8,
  AED: 3.97,
  SAR: 4.05,
};
export type Currency = keyof typeof rates;
export const properties: Property[] = [
  {
    id: "lumiere",
    name: "Grand Hôtel Lumière",
    city: "Paris",
    group: "Lumière Collection",
    rooms: 300,
    factor: 1,
  },
  {
    id: "celestins",
    name: "Maison des Célestins",
    city: "Lyon",
    group: "Lumière Collection",
    rooms: 180,
    factor: 0.57,
  },
  {
    id: "azur",
    name: "Hôtel Côte d’Azur",
    city: "Nice",
    group: "Riviera Collection",
    rooms: 240,
    factor: 0.83,
  },
];
