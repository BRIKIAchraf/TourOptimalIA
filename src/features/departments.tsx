"use client";
import { useState } from "react";
import { useHotel, useDraft } from "@/components/context";
import {
  PageHead,
  Header,
  Tabs,
  Select,
  Facts,
  Table,
  Dialog,
  Notice,
} from "@/components/ui";
import { Grid } from "@/components/grid";
import { operations } from "@/lib/operations";
import { pages } from "@/lib/nav";
import { Undo2, CalendarDays, ClipboardList, ArrowUpRight } from "lucide-react";
import Link from "next/link";
const subtitles: Record<string, string> = {
  "front-office": "Coordinate arrivals, departures and room availability.",
  housekeeping: "Balance cleaning assignments against room release deadlines.",
  maintenance: "Schedule interventions and monitor equipment downtime.",
  "human-resources":
    "Align skills, shifts and minimum rest with staffing demand.",
  "revenue-management":
    "Compare pricing and align demand with available rooms.",
  "food-beverage": "Plan meal production and quantities for the next service.",
  procurement: "Compare suppliers, deliveries and purchasing costs.",
  "energy-management": "Monitor building load, water use and tariff exposure.",
};
export default function Department({ section }: { section: string }) {
  const { p, st } = useHotel();
  return <Workspace key={section + p.id + st.period} section={section} />;
}
function Workspace({ section }: { section: string }) {
  const { p, st, t, date, data, num, pct, money } = useHotel();
  const [day, D] = useState(15),
    [tab, T] = useState("Arrivals"),
    [edit, E] = useState(""),
    [value, V] = useState(""),
    [rate, R] = useState(0),
    [waste, W] = useState(8),
    [zone, Z] = useState("All zones");
  const offset = Math.min(day, data.days.length),
    d = operations(p, st.period, data, offset);
  const draft = useDraft<Record<string, string>>(
    "tour.work." + p.id + "/" + st.period + "/" + section,
    {},
  );
  const show = (key: string, initial: string) => {
    E(key);
    V(draft.value[key] ?? initial);
  };
  const entry = (id: string, v: string) => draft.value[id] ?? v;
  const title = pages.find((n) => n.id === section)!.title;
  let content;
  if (section === "front-office") {
    const bookings = tab === "Departures" ? d.departures : d.arrivals;
    content = (
      <>
        <Facts
          items={[
            ["Arrivals", num(d.arrivals.length)],
            ["Departures", num(d.departures.length)],
            ["Available rooms", num(p.rooms - d.occupied)],
            ["Check-in desks", num(Math.ceil(p.rooms / 75))],
          ]}
        />
        <section className="panel">
          <Header title="Front desk register">
            <Tabs
              value={tab}
              change={T}
              options={["Arrivals", "Departures", "Room inventory"]}
            />
          </Header>
          {tab === "Room inventory" ? (
            <Grid
              id="room-list"
              rows={d.rooms.map((r, i) => ({
                ...r,
                status: i < d.occupied ? "Occupied" : "Available",
              }))}
              cols={[
                { key: "id", title: "Room" },
                { key: "floor", title: "Floor" },
                { key: "type", title: "Room type" },
                { key: "status", title: "Status" },
              ]}
              filterKey="status"
            />
          ) : (
            <Grid
              id={tab}
              rows={bookings.map((b) => ({
                ...b,
                room: entry(b.id, String(b.room)),
              }))}
              cols={[
                { key: "id", title: "Reservation" },
                { key: "time", title: "Time" },
                { key: "room", title: "Room" },
                { key: "type", title: "Room type" },
                { key: "channel", title: "Channel" },
                { key: "status", title: "Status" },
              ]}
              filterKey="status"
              onOpen={(r) => show(r.id, String(r.room))}
            />
          )}
        </section>
      </>
    );
  } else if (section === "housekeeping") {
    content = (
      <>
        <section className="panel">
          <Header
            title="Cleaning schedule"
            sub="Room releases by team and shift"
          />
          <div className="schedule">
            {d.teams.map((g, i) => (
              <div className="shiftrow" key={g.id}>
                <b>{g.team}</b>
                <span>{entry(g.id, g.lead)}</span>
                <div className="shifttrack">
                  <i
                    style={{
                      marginInlineStart: i * 7 + "%",
                      width: Math.min(85, (g.rooms / g.capacity) * 72) + "%",
                    }}
                  >
                    {g.start}
                  </i>
                </div>
                <button className="linkbtn" onClick={() => show(g.id, g.lead)}>
                  {t("Assign")}
                </button>
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <Header title="Workload balance" />
          <Table
            cols={[
              "Team",
              "Rooms to clean",
              "Capacity",
              "Minutes per room",
              "Overtime hours",
            ]}
            rows={d.teams.map((x) => [
              x.team,
              num(x.rooms),
              num(x.capacity),
              num(x.minutes),
              num((Math.max(0, x.rooms - x.capacity) * x.minutes) / 60, 1),
            ])}
          />
        </section>
      </>
    );
  } else if (section === "maintenance") {
    content = (
      <>
        <section className="panel">
          <Header title="Maintenance calendar">
            <CalendarDays size={17} />
          </Header>
          <div className="calendar">
            {data.days.map((x) => (
              <button
                key={x.day}
                aria-pressed={day === x.day}
                onClick={() => D(x.day)}
              >
                <b>{num(x.day)}</b>
                {d.jobs.some((j) => j.day === x.day) && (
                  <span>{t("Service")}</span>
                )}
              </button>
            ))}
          </div>
        </section>
        <section className="panel">
          <Header title="Intervention schedule" sub={date(day)} />
          <Grid
            id="jobs"
            rows={d.jobs
              .filter((j) => j.day === day)
              .map((j) => ({ ...j, owner: entry(j.id, j.owner) }))}
            cols={[
              { key: "id", title: "Work order" },
              { key: "asset", title: "Asset" },
              { key: "room", title: "Room" },
              { key: "kind", title: "Type" },
              { key: "owner", title: "Technician" },
              { key: "cost", title: "Cost", money: true },
              { key: "status", title: "Status" },
            ]}
            onOpen={(r) => show(r.id, String(r.owner))}
          />
        </section>
      </>
    );
  } else if (section === "human-resources") {
    content = (
      <>
        <section className="panel">
          <Header title="Shift roster" sub="Qualified staff and weekly hours" />
          <Grid
            id="roster"
            rows={d.workers.map((x) => ({ ...x, shift: entry(x.id, x.shift) }))}
            cols={[
              { key: "name", title: "Employee" },
              { key: "skill", title: "Skill" },
              { key: "shift", title: "Shift" },
              { key: "hours", title: "Weekly hours" },
              { key: "status", title: "Availability" },
            ]}
            filterKey="skill"
            onOpen={(r) => show(r.id, String(r.shift))}
          />
        </section>
        <section className="panel">
          <Header title="Coverage constraints" />
          <Table
            cols={["Constraint", "Target", "Current plan"]}
            rows={[
              [
                t("Weekly hours"),
                "≤ 40 h",
                num(Math.max(...d.workers.map((x) => x.hours))) + " h",
              ],
              [t("Minimum rest"), "11 h", t("Review shift changes")],
              [
                t("Available staff"),
                num(d.workers.length),
                num(d.workers.filter((x) => x.status === "Available").length),
              ],
            ]}
          />
        </section>
      </>
    );
  } else if (section === "revenue-management") {
    const adr = data.revpar / data.occupancy,
      price = adr * (1 + rate / 100),
      demand = Math.min(
        p.rooms,
        Math.max(0, Math.round(d.occupied * (1 - rate * 0.008))),
      );
    content = (
      <>
        <section className="panel">
          <Header
            title="Pricing scenario"
            sub="Illustrative demand elasticity of −0.8"
          />
          <div className="fields pad">
            <label>
              {t("Rate adjustment")} {num(rate)}%
              <input
                type="range"
                min="-25"
                max="25"
                value={rate}
                onChange={(e) => R(+e.target.value)}
              />
            </label>
          </div>
          <Facts
            items={[
              ["Average daily rate", money(price, 2)],
              ["Forecast rooms", num(demand)],
              ["Expected room revenue", money(demand * price)],
              ["Occupancy rate", pct(demand / p.rooms)],
            ]}
          />
        </section>
        <section className="panel">
          <Header title="Channel economics" />
          <Table
            cols={["Booking channel", "Share", "Commission", "Net rate"]}
            rows={["Direct", "Corporate", "OTA"].map((x, i) => [
              t(x),
              [47, 19, 34][i] + "%",
              [0, 4, 17][i] + "%",
              money(price * (1 - [0, 0.04, 0.17][i]), 2),
            ])}
          />
        </section>
      </>
    );
  } else if (section === "food-beverage") {
    const covers = Math.round(d.occupied * 1.45 * 0.78),
      portions = Math.ceil(covers * (1 + waste / 100));
    content = (
      <>
        <section className="panel">
          <Header
            title="Breakfast production"
            sub="Expected covers and production buffer"
          />
          <div className="fields pad">
            <label>
              {t("Production buffer")} · {num(waste)}%
              <input
                type="range"
                min="0"
                max="25"
                value={waste}
                onChange={(e) => W(+e.target.value)}
              />
            </label>
          </div>
          <Facts
            items={[
              ["Expected covers", num(covers)],
              ["Portions", num(portions)],
              ["Menu cost", money(portions * 5.6)],
              ["Surplus portions", num(portions - covers)],
            ]}
          />
        </section>
        <section className="panel">
          <Header title="Kitchen inventory" />
          <Table
            cols={["Ingredient", "Required kg", "Stock kg", "Purchase kg"]}
            rows={["Fruit", "Bread", "Yogurt", "Eggs"].map((x, i) => {
              const target = portions * [0.13, 0.09, 0.12, 0.1][i],
                stock = [22, 19, 25, 20][i] * p.factor;
              return [
                t(x),
                num(target, 1),
                num(stock, 1),
                num(Math.max(0, target - stock), 1),
              ];
            })}
          />
        </section>
      </>
    );
  } else if (section === "procurement") {
    content = (
      <>
        <section className="panel">
          <Header
            title="Supplier comparison"
            sub="Quoted cost and delivery risk"
          />
          <Table
            cols={[
              "Supplier",
              "Supply",
              "Unit cost",
              "Lead time",
              "Risk",
              "Purchase order",
            ]}
            rows={["Maison Alizé", "Marché Rive Gauche", "Atelier du Lin"].map(
              (x, i) => [
                x,
                t(["Hotel amenities", "Fresh produce", "Clean linen"][i]),
                money([3.2, 2.8, 1.15][i], 2),
                num(i + 1) + " " + t("days"),
                t(["Low", "Medium", "Low"][i]),
                <button
                  className="linkbtn"
                  key={x}
                  onClick={() => show("PO-" + (541 + i), "100")}
                >
                  {t(
                    draft.value["PO-" + (541 + i)]
                      ? "Edit draft"
                      : "Draft order",
                  )}
                </button>,
              ],
            )}
          />
        </section>
        <section className="panel">
          <Header title="Purchase order drafts" />
          {Object.keys(draft.value).length ? (
            <Table
              cols={["Purchase order", "Quantity", "Status"]}
              rows={Object.entries(draft.value).map(([k, v]) => [
                k,
                v,
                "Draft",
              ])}
            />
          ) : (
            <p className="empty">{t("No purchase order drafts")}</p>
          )}
        </section>
      </>
    );
  } else {
    const zones = ["Guest floors", "Kitchen", "Laundry", "HVAC"];
    const peak = Math.round((d.occupied * 1.1 + 65) * p.factor);
    content = (
      <>
        <section className="panel">
          <Header title="Building load profile">
            <Select
              label="Zone"
              value={zone}
              change={Z}
              options={["All zones", ...zones]}
            />
          </Header>
          <div className="bars">
            {Array.from({ length: 24 }, (_, h) => {
              const load = Math.round(
                peak *
                  (0.35 +
                    0.48 * Math.abs(Math.sin((h - 3) * 0.14)) +
                    (h === 17 ? 0.15 : 0)) *
                  (zone === "All zones"
                    ? 1
                    : [0.34, 0.19, 0.13, 0.34][zones.indexOf(zone)]),
              );
              return (
                <div key={h} title={h + ":00 · " + load + " kW"}>
                  <i
                    style={{ height: Math.max(4, (load / peak) * 100) + "%" }}
                  />
                  <small>{h % 4 === 0 ? h + "h" : ""}</small>
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel">
          <Header title="Zone consumption" />
          <Table
            cols={["Zone", "Electricity (kWh)", "Water (m³)", "Energy cost"]}
            rows={zones
              .filter((z) => zone === "All zones" || z === zone)
              .map((z) => {
                const i = zones.indexOf(z),
                  k = Math.round(d.occupied * [3.2, 1.8, 1.4, 3.6][i]);
                return [
                  t(z),
                  num(k),
                  num(d.occupied * [0.21, 0.05, 0.065, 0.012][i], 1),
                  money(k * 0.26),
                ];
              })}
          />
        </section>
      </>
    );
  }
  const options =
    section === "front-office"
      ? d.rooms
          .filter(
            (r) =>
              !d.arrivals
                .concat(d.departures)
                .some(
                  (b) => b.id !== edit && entry(b.id, String(b.room)) === r.id,
                ),
          )
          .map((r) => r.id)
      : section === "maintenance" || section === "housekeeping"
        ? d.workers.filter((x) => x.status === "Available").map((x) => x.name)
        : section === "human-resources"
          ? ["07:00–15:00", "10:00–18:00", "14:00–22:00"]
          : [];
  return (
    <>
      <PageHead title={title} sub={subtitles[section]} report={false} />
      <div className="toolbar">
        <Select
          label="Operating day"
          value={String(day)}
          change={(s) => D(+s)}
          options={data.days.map((d) => [String(d.day), date(d.day)])}
        />
        <Link className="linkbtn" href="/conflict-resolution/">
          {t("Related conflicts")}
          <ArrowUpRight size={13} />
        </Link>
      </div>
      <div className="stack">
        {content}
        {draft.canUndo && (
          <button className="btn self-start" onClick={draft.undo}>
            <Undo2 size={14} />
            {t("Undo last edit")}
          </button>
        )}
      </div>
      <Dialog open={!!edit} close={() => E("")} title="Edit draft">
        <div className="fields">
          <Notice>
            <ClipboardList size={15} />
            {edit} · {t("Local planning draft")}
          </Notice>
          <label>
            {t(
              section === "procurement"
                ? "Quantity"
                : section === "front-office"
                  ? "Room"
                  : section === "human-resources"
                    ? "Shift"
                    : "Assigned employee",
            )}
            {section === "procurement" ? (
              <input
                type="number"
                min="1"
                max="100000"
                value={value}
                onChange={(e) => V(e.target.value)}
              />
            ) : (
              <Select
                label="Assignment"
                value={value}
                change={V}
                options={[...new Set([value, ...options])].filter(Boolean)}
              />
            )}
          </label>
        </div>
        <div className="dialog-foot">
          <button className="btn" onClick={() => E("")}>
            {t("Cancel")}
          </button>
          <button
            className="btn primary"
            disabled={
              !value ||
              (section === "procurement" &&
                (!Number.isInteger(+value) || +value < 1 || +value > 100000))
            }
            onClick={() => {
              draft.save({ ...draft.value, [edit]: value });
              E("");
            }}
          >
            {t("Save draft")}
          </button>
        </div>
      </Dialog>
    </>
  );
}
