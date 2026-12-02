import { z } from "zod";
import { snapshot, conflicts } from "./demo";
import {
  properties,
  type Property,
  type Period,
  type Snapshot,
  type Conflict,
  type Review,
  type Role,
} from "./model";
export const base =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") ?? "";
export const demo = !base;
export class HttpError extends Error {
  constructor(public status: number) {
    super("HTTP " + status);
  }
}
export async function api<T>(
  path: string,
  context: { property?: string; tenant?: string },
  schema: z.ZodType<T>,
  init: RequestInit = {},
) {
  if (!base) throw new Error("Backend disconnected");
  const r = await fetch(base + path, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(context.property ? { "X-Property-Id": context.property } : {}),
      ...(context.tenant ? { "X-Tenant-Id": context.tenant } : {}),
      ...init.headers,
    },
  });
  if (!r.ok) throw new HttpError(r.status);
  return schema.parse(await r.json());
}
const numeric = z.number().finite(),
  role = z.enum(["General Manager", "Department Manager", "Analyst"]);
const status = z.enum(["Pending", "Approved", "Rejected", "Changes requested"]);
const hotel = z.object({
  id: z.string(),
  name: z.string(),
  city: z.string(),
  group: z.string(),
  rooms: numeric.int().positive(),
  factor: numeric.positive(),
});
const entry = z.object({
  id: z.string(),
  title: z.string(),
  department: z.string(),
  value: numeric,
  state: z.enum(["Estimated", "Verified"]),
});
const day = z.object({
  day: numeric,
  revenue: numeric,
  expenses: numeric,
  optimized: numeric,
  baseline: numeric,
  roomRevenue: numeric,
  occupied: numeric,
});
const financial = z.object({
  days: z.array(day).min(1),
  revenue: numeric,
  expenses: numeric,
  profit: numeric,
  roomNights: numeric,
  occupancy: numeric,
  revpar: numeric,
  goppar: numeric,
  savings: numeric,
  potential: numeric,
  ledger: z.array(entry),
});
const conflict = z.object({
  id: z.string(),
  title: z.string(),
  severity: z.enum(["High", "Medium"]),
  teams: z.tuple([z.string(), z.string()]),
  objectives: z.tuple([z.string(), z.string()]),
  cause: z.string(),
  constraint: z.string(),
  resource: z.string(),
  gap: numeric,
  unit: z.string(),
  owner: z.string(),
  deadline: z.string(),
  options: z
    .array(
      z.object({
        title: z.string(),
        cost: numeric,
        gain: numeric,
        quality: z.string(),
        risk: z.string(),
        feasible: z.boolean(),
      }),
    )
    .min(1),
});
export const review = z.object({
  status,
  alternative: numeric.int().nonnegative(),
  history: z.array(
    z.object({
      id: z.string(),
      action: z.enum([
        "Pending",
        "Approved",
        "Rejected",
        "Changes requested",
        "Comment",
      ]),
      date: z.string(),
      note: z.string(),
      role,
    }),
  ),
});
export interface Portfolio {
  properties: Property[];
  tenant: string;
  role: Role;
}
export const demoPortfolio: Portfolio = {
  properties,
  tenant: "demonstration",
  role: "General Manager",
};
export const loadPortfolio = (signal: AbortSignal) =>
  api(
    "/workspace",
    {},
    z.object({ properties: z.array(hotel), tenant: z.string(), role }),
    { signal },
  );
export interface Bundle {
  data: Snapshot;
  previous: Snapshot | null;
  conflicts: Conflict[];
  reviews: Record<string, Review>;
}
export const demoBundle = (p: Property, m: Period): Bundle => ({
  data: snapshot(p, m),
  previous:
    m === "2026-08"
      ? null
      : snapshot(p, m === "2026-10" ? "2026-09" : "2026-08"),
  conflicts: conflicts(p, m),
  reviews: {},
});
export const loadBundle = (
  p: Property,
  m: Period,
  tenant: string,
  signal: AbortSignal,
) =>
  api(
    "/overview?period=" + encodeURIComponent(m),
    { property: p.id, tenant },
    z.object({
      data: financial,
      previous: financial.nullable(),
      conflicts: z.array(conflict),
      reviews: z.record(review),
    }),
    { signal },
  );
export function subscribe(
  job: string,
  onProgress: (v: number) => void,
  onError: () => void,
) {
  const stream = new EventSource(
    base + "/optimization/jobs/" + encodeURIComponent(job) + "/events",
    { withCredentials: true },
  );
  stream.onmessage = (e) => {
    try {
      onProgress(
        z
          .object({ progress: numeric.min(0).max(100) })
          .parse(JSON.parse(e.data)).progress,
      );
    } catch {
      onError();
    }
  };
  stream.onerror = onError;
  return () => stream.close();
}
