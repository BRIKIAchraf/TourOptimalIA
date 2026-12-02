"use client";
import { useState } from "react";
import { useHotel, useDraft } from "@/components/context";
import {
  Facts,
  Header,
  PageHead,
  Table,
  Select,
  Notice,
} from "@/components/ui";
import { Bridge } from "./finance";
import {
  assess,
  defaultScenario,
  seasons,
  type Scenario,
} from "@/lib/operations";
import { download } from "@/lib/csv";
import { Save, Download, Undo2 } from "lucide-react";
const fields = [
  ["occupancy", "Occupancy change (%)", -50, 80],
  ["tariff", "Electricity price change (%)", -50, 150],
  ["absent", "Unavailable employees", 0, 30],
  ["down", "Rooms under maintenance", 0, 100],
  ["group", "Additional group rooms", 0, 120],
  ["closed", "Closed floors", 0, 6],
] as const;
const templates: Record<string, Partial<Scenario>> = {
  Baseline: {},
  "Peak occupancy": { occupancy: 20 },
  "Energy price shock": { tariff: 30 },
  "Staff shortage": { absent: 5 },
  "Maintenance block": { down: 20 },
  "Group arrival": { group: 45 },
  "Winter closure": { closed: 1 },
};
export default function ScenarioPage() {
  const { p, st } = useHotel();
  return <Simulation key={p.id + st.period} />;
}
function Simulation() {
  const { p, st, t, data, money, num } = useHotel(),
    [scenario, S] = useState<Scenario>(defaultScenario),
    [current, C] = useState("Baseline"),
    [msg, M] = useState("");
  const history = useDraft<{ id: string; name: string; params: Scenario }[]>(
    "tour.scenarios." + p.id + "/" + st.period,
    [],
  );
  const sim = assess(data, p, scenario),
    base = assess(data, p, defaultScenario);
  const pick = (n: string) => {
    C(n);
    S({ ...defaultScenario, ...templates[n] });
    M("");
  };
  const results = [
    ["Demand", base.demand, sim.demand],
    [
      "Service capacity",
      base.capacity,
      sim.capacity - scenario.absent * 7 < 0
        ? 0
        : sim.capacity - scenario.absent * 7,
    ],
    ["Rooms served", base.served, sim.served],
    ["Unserved rooms", base.unmet, sim.unmet],
  ] as const;
  return (
    <>
      <PageHead
        title="Scenario Simulator"
        sub="Compare a change in operations with the daily baseline."
        report={false}
      />
      <div className="grid2">
        <section className="panel">
          <Header title="Scenario parameters" />
          <div className="fields pad">
            <Select
              label="Scenario"
              options={[
                ...Object.keys(templates),
                ...(current === "Custom" ? ["Custom"] : []),
              ]}
              value={current}
              change={pick}
            />
            {fields.map(([k, label, min, max]) => (
              <label key={k}>
                {t(label)}
                <input
                  type="number"
                  value={scenario[k]}
                  min={min}
                  max={max}
                  onChange={(e) => {
                    S({
                      ...scenario,
                      [k]: Math.min(
                        max,
                        Math.max(min, Math.round(Number(e.target.value))),
                      ),
                    });
                    C("Custom");
                    M("");
                  }}
                />
              </label>
            ))}
            <button
              className="btn primary"
              onClick={() => {
                const id = crypto.randomUUID();
                history.save(
                  [
                    { id, name: current, params: { ...scenario } },
                    ...history.value,
                  ].slice(0, 30),
                );
                M("Scenario saved");
              }}
            >
              <Save size={14} />
              {t("Save scenario")}
            </button>
            {msg && <small role="status">{t(msg)}</small>}
          </div>
        </section>
        <div className="stack">
          <section className="panel">
            <Header title="Daily scenario comparison" />
            <Facts
              items={[
                ["Net financial impact", money(sim.net)],
                ["Rooms served", num(sim.served)],
                ["Unserved rooms", num(sim.unmet)],
              ]}
            />
            <Table
              cols={["Metric", "Baseline", "Scenario", "Variance"]}
              rows={results.map(([k, b, s]) => [
                t(k),
                num(b),
                num(s),
                num(s - b),
              ])}
            />
          </section>
          <section className="panel">
            <Header title="Financial impact" />
            <Bridge
              steps={[
                { label: "Room revenue change", value: sim.rev },
                { label: "Variable costs", value: -sim.variable },
                { label: "Additional energy cost", value: -sim.energy },
                { label: "Staff relief", value: -sim.relief },
                { label: "Net financial impact", value: sim.net, total: true },
              ]}
            />
          </section>
          <section className="panel">
            <Header title="Operational risks" />
            <div className="pad stack">
              <Notice tone={sim.unmet ? "warn" : "good"}>
                {t(
                  sim.unmet
                    ? "Demand exceeds service capacity. Review staged arrivals or coverage."
                    : "Capacity covers the simulated demand.",
                )}
              </Notice>
              <small className="muted">
                {t("Assumptions")} · {money(19)} / {t("occupied room")} · 7{" "}
                {t("rooms per absent employee")}
              </small>
              <button
                className="btn self-start"
                onClick={() =>
                  download(
                    "scenario-" + p.id,
                    [
                      "Source",
                      "Scenario",
                      "Property",
                      "Period",
                      ...fields.map((f) => f[0]),
                      "Net EUR",
                      "Unserved",
                    ],
                    [
                      [
                        "Demo model",
                        current,
                        p.name,
                        st.period,
                        ...fields.map((f) => scenario[f[0]]),
                        sim.net,
                        sim.unmet,
                      ],
                    ],
                  )
                }
              >
                <Download size={14} />
                {t("Export scenario")}
              </button>
            </div>
          </section>
        </div>
      </div>
      <section className="panel topgap">
        <Header title="Scenario history" />
        {history.value.length ? (
          <Table
            cols={["Scenario", "Net financial impact", "Action"]}
            rows={history.value.map((h, i) => [
              t(h.name) + " · " + num(history.value.length - i),
              money(assess(data, p, h.params).net),
              <button
                key={h.id}
                className="linkbtn"
                onClick={() => {
                  C(h.name);
                  S(h.params);
                  M("");
                }}
              >
                {t("Load scenario")}
              </button>,
            ])}
          />
        ) : (
          <p className="empty">{t("No saved scenarios")}</p>
        )}
      </section>
    </>
  );
}
const seasonalTasks = [
  "Staffing plan",
  "Preventive maintenance",
  "Supplier contracts",
  "Reopening preparation",
  "Capital investment",
];
export function Seasonal() {
  const { p, st } = useHotel();
  return <Annual key={p.id + st.period} />;
}
function Annual() {
  const { p, st, t, data, pct, num, money } = useHotel(),
    [selected, S] = useState(9);
  const plans = useDraft<Record<string, { floor: number; task: string }>>(
    "tour.annual." + p.id,
    {},
  );
  const [floor, F] = useState(1),
    [task, T] = useState(seasonalTasks[0]);
  const mon = (i: number) =>
    new Intl.DateTimeFormat(st.lang, {
      month: "short",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2026, i, 15)));
  const adr = data.revpar / data.occupancy;
  const projection = (i: number, f: number) => {
    const days = new Date(Date.UTC(2026, i + 1, 0)).getUTCDate(),
      rooms = Math.floor((p.rooms * (6 - f)) / 6),
      demand = Math.round(p.rooms * seasons[i]),
      lost = Math.max(0, demand - rooms);
    return {
      rooms,
      demand,
      lost,
      net: Math.round(days * (((f * p.rooms) / 6) * 3 - lost * (adr - 19))),
      staff: Math.ceil(Math.min(demand, rooms) / 13),
      cost: Math.round(((days * f * p.rooms) / 6) * 3),
    };
  };
  const select = (i: number) => {
      S(i);
      F(plans.value[i]?.floor ?? 1);
      T(plans.value[i]?.task ?? seasonalTasks[0]);
    },
    m = projection(selected, floor);
  return (
    <>
      <PageHead
        title="Seasonal Planning"
        sub="Plan staffing, closures and investment across the operating year."
        report={false}
      />
      <div className="stack">
        <section className="panel">
          <Header
            title="2026 occupancy outlook"
            sub="Select a month to model a partial closure."
          />
          <div className="annual">
            {seasons.map((s, i) => (
              <button
                key={i}
                aria-pressed={selected === i}
                onClick={() => select(i)}
              >
                <small>{pct(s, 0)}</small>
                <i style={{ height: s * 75 + "px" }} />
                <b>{mon(i)}</b>
              </button>
            ))}
          </div>
        </section>
        <div className="grid2">
          <section className="panel">
            <Header title={mon(selected) + " 2026"} />
            <div className="fields pad">
              <label>
                {t("Floors to close")}
                <input
                  type="number"
                  min="0"
                  max="6"
                  value={floor}
                  onChange={(e) =>
                    F(Math.max(0, Math.min(6, Math.round(+e.target.value))))
                  }
                />
              </label>
              <label>
                {t("Planning activity")}
                <Select
                  value={task}
                  change={T}
                  label="Planning activity"
                  options={seasonalTasks}
                />
              </label>
              <button
                className="btn primary"
                onClick={() =>
                  plans.save({ ...plans.value, [selected]: { floor, task } })
                }
              >
                <Save size={14} />
                {t("Save monthly plan")}
              </button>
              {plans.canUndo && (
                <button className="linkbtn" onClick={plans.undo}>
                  <Undo2 size={13} />
                  {t("Undo last edit")}
                </button>
              )}
            </div>
          </section>
          <section className="panel">
            <Header title="Closure comparison" />
            <Table
              cols={["Metric", "Full operation", "Closure scenario"]}
              rows={[
                [t("Available rooms"), num(p.rooms), num(m.rooms)],
                [t("Forecast rooms"), num(m.demand), num(m.demand)],
                [t("Unserved rooms"), "0", num(m.lost)],
                [
                  t("Required attendants"),
                  num(projection(selected, 0).staff),
                  num(m.staff),
                ],
                [t("Avoided operating cost"), money(0), money(m.cost)],
                [t("Net financial impact"), money(0), money(m.net)],
              ]}
            />
          </section>
        </div>
        <section className="panel">
          <Header title="Annual operating plan" />
          <Table
            cols={[
              "Period",
              "Activity",
              "Closed floors",
              "Net financial impact",
            ]}
            rows={seasons.map((_, i) => {
              const cfg = plans.value[i];
              return [
                mon(i),
                t(cfg?.task ?? "Normal operation"),
                num(cfg?.floor ?? 0),
                money(projection(i, cfg?.floor ?? 0).net),
              ];
            })}
          />
        </section>
      </div>
    </>
  );
}
