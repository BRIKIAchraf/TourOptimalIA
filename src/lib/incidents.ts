import type { Conflict, Property } from "./model";
import { inventory } from "./operations";
import { flowMetrics } from "./flow";
export interface ActionStep {
  title: string;
  owner: string;
  minutes: number;
  instruction: string;
}
export interface IncidentDetail {
  floor: number;
  zone: string;
  rooms: string[];
  consequences: string[];
  steps: ActionStep[];
  evidence: [string, number, string][];
}
const roomPlans = [
  [
    [
      "Approve staggered arrivals",
      "Revenue Management",
      "Agree phased arrivals and obtain executive approval.",
    ],
    [
      "Schedule room release batches",
      "Housekeeping",
      "Assign attendants and prioritize the rooms needed for the arrival wave.",
    ],
    [
      "Inspect and notify reception",
      "Front Office",
      "Inspect prepared rooms, release approved inventory and update arrival communications.",
    ],
  ],
  [
    [
      "Authorize agency coverage",
      "General Manager",
      "Review the agency quote and approve the additional staffing budget.",
    ],
    [
      "Assign a qualified team",
      "Housekeeping",
      "Confirm availability, assign the cleaning workload and brief the agency supervisor.",
    ],
    [
      "Inspect and release capacity",
      "Front Office",
      "Confirm the inspection checklist before releasing the additional rooms.",
    ],
  ],
  [
    [
      "Retain the published roster",
      "Housekeeping",
      "Keep the original staffing plan while the capacity deficit remains unresolved.",
    ],
    [
      "Monitor the arrival queue",
      "Front Office",
      "Track waiting guests and communicate the expected delay.",
    ],
    [
      "Escalate the capacity breach",
      "General Manager",
      "Review the remaining deficit and request a feasible alternative.",
    ],
  ],
];
const energyPlans = [
  [
    [
      "Approve a revised laundry window",
      "General Manager",
      "Approve the proposed operating window and check the service deadline.",
    ],
    [
      "Reschedule laundry cycles",
      "Maintenance",
      "Move overlapping cycles away from the planned HVAC restart.",
    ],
    [
      "Check the projected peak",
      "Energy Management",
      "Compare the revised load with the contracted peak and verify service readiness.",
    ],
  ],
  [
    [
      "Approve staged HVAC restart",
      "General Manager",
      "Review comfort requirements and authorize the revised restart sequence.",
    ],
    [
      "Restart by operational zone",
      "Maintenance",
      "Apply the approved sequence while monitoring the affected guest zones.",
    ],
    [
      "Check comfort and peak demand",
      "Energy Management",
      "Review load and comfort measurements before closing the intervention.",
    ],
  ],
];
const staffingPlans = [
  [
    [
      "Validate skills and rest coverage",
      "Human Resources",
      "Check employee qualifications, availability and minimum rest before approving changes.",
    ],
    [
      "Exchange qualified shifts",
      "Human Resources",
      "Coordinate the agreed shift exchange with the affected employees.",
    ],
    [
      "Publish approved arrival coverage",
      "Front Office",
      "Brief the front desk and confirm coverage during the arrival wave.",
    ],
  ],
  [
    [
      "Authorize the agency budget",
      "General Manager",
      "Approve the quotation and confirm the staffing requirement.",
    ],
    [
      "Verify temporary staff qualifications",
      "Human Resources",
      "Check training and assign a qualified supervisor before the shift.",
    ],
    [
      "Deploy arrival support",
      "Front Office",
      "Confirm the approved coverage and monitor the guest waiting queue.",
    ],
  ],
];
export function incidentDetail(
  c: Conflict,
  p: Property,
  alternative = 0,
): IncidentDetail {
  const baseline = flowMetrics(c, p, alternative, false),
    roomIssue = c.id === "CF-028",
    energy = c.id === "CF-027";
  const catalog = roomIssue ? roomPlans : energy ? energyPlans : staffingPlans;
  const plan = catalog[Math.max(0, Math.min(alternative, catalog.length - 1))];
  const floor = roomIssue ? 1 : energy ? 2 : 1;
  const rooms = roomIssue
    ? inventory(p)
        .filter((r) => r.floor === floor)
        .slice(0, c.gap)
        .map((r) => r.id)
    : [];
  return {
    floor,
    zone: roomIssue
      ? "Arrival room allocation"
      : energy
        ? "Laundry and HVAC zones"
        : "Reception and arrival lobby",
    rooms,
    consequences: roomIssue
      ? [
          "Guests may wait for room release.",
          "The arrival wave exceeds the inspection capacity.",
          "Revenue can be lost if the room inventory is restricted.",
        ]
      : energy
        ? [
            "Laundry and HVAC compete for peak power.",
            "The contracted demand limit may be exceeded.",
            "Changing the restart window can affect service readiness.",
          ]
        : [
            "Guest waiting time can increase.",
            "Unplanned overtime can raise labor cost.",
            "Shift changes require skills and rest checks.",
          ],
    steps: plan.map(([title, owner, instruction], i) => ({
      title,
      owner,
      instruction,
      minutes: [10, 30, 20][i],
    })),
    evidence: [
      ["Required units", baseline.required, c.teams[0]],
      ["Available units", baseline.capacity, c.teams[1]],
      ["Capacity gap", c.gap, "Constraint evaluation"],
    ],
  };
}
export function projectIncident(
  c: Conflict,
  p: Property,
  alternative: number,
  step: number,
) {
  const selected = Math.max(0, Math.min(alternative, c.options.length - 1)),
    option = c.options[selected],
    done = Math.max(0, Math.min(3, Math.floor(step))),
    base = flowMetrics(c, p, selected, false);
  const recovered = option.feasible
    ? Math.round(c.gap * [0, 0, 0.5, 1][done])
    : 0;
  const cost = option.feasible
    ? Math.round(option.cost * [0, 0, 0.6, 1][done])
    : 0;
  const benefit = option.feasible && done === 3 ? option.gain : 0;
  return {
    completed: done,
    required: base.required,
    capacity: base.capacity + recovered,
    gap: c.gap - recovered,
    recovered,
    cost,
    benefit,
    net: benefit - cost,
    feasible: option.feasible,
  };
}
