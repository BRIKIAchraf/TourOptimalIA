"use client";
import { useEffect, useState } from "react";
import { Play, Pause, DoorOpen } from "lucide-react";
import { useHotel } from "@/components/context";
import {
  Header,
  PageHead,
  Select,
  Facts,
  Badge,
  Notice,
} from "@/components/ui";
import { inventory, roomState, teamNames } from "@/lib/operations";
import dynamic from "next/dynamic";
import Link from "next/link";
import ImpactFlow from "./impact-flow";
const HotelScene = dynamic(() => import("./hotel-scene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading" role="status">
      3D…
    </div>
  ),
});
export default function Twin() {
  const { p, st } = useHotel();
  return <Floor key={p.id + st.period} />;
}
function Floor() {
  const { p, data, t, num, pct } = useHotel(),
    [floor, F] = useState(1),
    [hour, H] = useState(10),
    [play, P] = useState(false),
    [mode, M] = useState("Recorded snapshot"),
    [selected, S] = useState(0),
    [view, V] = useState("3D"),
    [explode, X] = useState(true),
    [flow, Fl] = useState("Guest flow"),
    [scenario, C] = useState("Normal operation");
  useEffect(() => {
    if (!play) return;
    const id = setInterval(() => H((h) => Math.min(22, h + 1)), 1000);
    return () => clearInterval(id);
  }, [play]);
  useEffect(() => {
    if (hour === 22) P(false);
  }, [hour]);
  const rooms = inventory(p),
    list = rooms.filter((r) => r.floor === floor),
    occupied = data.days[14].occupied,
    blocked =
      scenario === "Maintenance block" ? Math.min(p.rooms - occupied, 20) : 2;
  const state = (id: string) => {
    const ix = rooms.findIndex((r) => r.id === id);
    return roomState((ix * 19) % p.rooms, hour, blocked, occupied);
  };
  const color: Record<string, string> = {
    Maintenance: "repair",
    Occupied: "occ",
    Ready: "ready",
    Cleaning: "clean",
  };
  const selection = list[Math.min(selected, list.length - 1)];
  const count = (k: string) => list.filter((r) => state(r.id) === k).length;
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("floor");
    if (value && /^[1-6]$/.test(value)) {
      F(Number(value));
      S(0);
    }
  }, []);
  return (
    <>
      <PageHead
        title="Digital Twin"
        sub="Inspect rooms, guest flow and operational capacity by floor."
        report={false}
      />
      <div className="toolbar">
        <div className="row">
          <div className="tabs" aria-label={t("Visualization mode")}>
            {["3D", "2D"].map((v) => (
              <button key={v} aria-pressed={view === v} onClick={() => V(v)}>
                {v}
              </button>
            ))}
          </div>
          <Select
            label="Data mode"
            value={mode}
            options={["Recorded snapshot", "Simulation"]}
            change={(s) => {
              M(s);
              P(false);
              H(10);
              C("Normal operation");
            }}
          />
          <Select
            label="Floor"
            value={String(floor)}
            options={[1, 2, 3, 4, 5, 6].map((n) => [
              String(n),
              t("Floor") + " " + num(n),
            ])}
            change={(s) => {
              F(+s);
              S(0);
            }}
          />
        </div>
        <div className="row">
          <Link className="btn" href="/decision-center/">
            {t("Problems and solutions")} ↗
          </Link>
          <Badge tone="good">{t(mode)}</Badge>
        </div>
      </div>
      {view === "3D" && (
        <section className="panel twin-scene-panel">
          <Header title="Hotel 3D">
            <div className="row">
              <Select
                label="Visible flow"
                value={flow}
                options={[
                  "Guest flow",
                  "Housekeeping flow",
                  "Energy flow",
                  "No flow",
                ]}
                change={Fl}
              />
              <label className="radio">
                <input
                  type="checkbox"
                  checked={explode}
                  onChange={(e) => X(e.target.checked)}
                />
                {t("Separate floors")}
              </label>
            </div>
          </Header>
          <HotelScene
            rooms={rooms.map((r) => ({ ...r, status: state(r.id) }))}
            floor={floor}
            selected={selection.id}
            explode={explode}
            flow={flow}
            playing={play}
            onSelect={(r) => {
              F(r.floor);
              const same = rooms.filter((x) => x.floor === r.floor);
              S(same.findIndex((x) => x.id === r.id));
            }}
          />
          <div
            className="floor-tabs"
            role="group"
            aria-label={t("Select floor")}
          >
            {[1, 2, 3, 4, 5, 6].map((f) => (
              <button
                key={f}
                aria-pressed={f === floor}
                onClick={() => {
                  F(f);
                  S(0);
                }}
              >
                {t("Floor")} {num(f)}
                <small>
                  {num(
                    rooms.filter(
                      (r) => r.floor === f && state(r.id) === "Ready",
                    ).length,
                  )}{" "}
                  {t("Ready")}
                </small>
              </button>
            ))}
          </div>
          <div className="scene-foot">
            <span>
              {t(
                "Conceptual hotel geometry · room states from the demo inventory",
              )}
            </span>
            <Link href="/resource-graph/">{t("Explore dependencies")} ↗</Link>
          </div>
        </section>
      )}
      <div className="twin-layout">
        <section className="panel">
          <Header title="Floor plan">
            <span className="muted">
              {p.name} · {t("Floor")} {num(floor)}
            </span>
          </Header>
          <div className="roomlegend">
            {Object.keys(color).map((k) => (
              <span key={k}>
                <i className={color[k]} />
                {t(k)}
              </span>
            ))}
          </div>
          <div className="floorplan">
            {[
              list.slice(0, Math.ceil(list.length / 2)),
              list.slice(Math.ceil(list.length / 2)),
            ].map((part, w) => (
              <div key={w}>
                {w === 1 && (
                  <div className="corridor">
                    <DoorOpen size={12} />
                    {t("Guest corridor")}
                  </div>
                )}
                <div className="roomwing">
                  {part.map((r) => (
                    <button
                      key={r.id}
                      className={color[state(r.id)]}
                      aria-label={r.id + " · " + t(state(r.id))}
                      aria-pressed={r.id === selection.id}
                      onClick={() => S(list.indexOf(r))}
                    >
                      {r.id}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="fields pad">
            <label>
              {t("Simulation time")} · {num(hour)}:00
              <input
                type="range"
                min="6"
                max="22"
                disabled={mode !== "Simulation"}
                value={hour}
                onChange={(e) => H(+e.target.value)}
              />
            </label>
            <div className="row">
              {mode === "Simulation" && (
                <>
                  <button
                    className="btn"
                    onClick={() => {
                      if (hour >= 22) H(6);
                      P(!play);
                    }}
                  >
                    {play ? <Pause size={14} /> : <Play size={14} />}{" "}
                    {t(play ? "Pause" : "Play simulation")}
                  </button>
                  <Select
                    label="Scenario"
                    value={scenario}
                    options={["Normal operation", "Maintenance block"]}
                    change={C}
                  />
                </>
              )}
            </div>
          </div>
        </section>
        <div className="stack">
          <section className="panel">
            <Header title={t("Room") + " " + selection.id} />
            <div className="pad stack">
              <Badge
                tone={
                  state(selection.id) === "Maintenance" ? "warn" : "neutral"
                }
              >
                {t(state(selection.id))}
              </Badge>
              <dl className="kv">
                <div>
                  <dt>{t("Room type")}</dt>
                  <dd>{t(selection.type)}</dd>
                </div>
                <div>
                  <dt>{t("Assigned team")}</dt>
                  <dd>{teamNames[(floor - 1) % 4]}</dd>
                </div>
                <div>
                  <dt>{t("Floor occupancy")}</dt>
                  <dd>{pct(count("Occupied") / list.length)}</dd>
                </div>
                <div>
                  <dt>{t("Source")}</dt>
                  <dd>{t("Demo data")}</dd>
                </div>
              </dl>
              <Link className="btn" href="/decision-center/#CF-028">
                {t("Investigate room allocation")} ↗
              </Link>
              <Link
                className="linkbtn"
                href={
                  state(selection.id) === "Maintenance"
                    ? "/maintenance/"
                    : "/housekeeping/"
                }
              >
                {t("Open related workspace")} ↗
              </Link>
            </div>
          </section>
          <section className="panel">
            <Header title="Floor utilization" />
            <Facts
              items={[
                ["Occupied", num(count("Occupied"))],
                ["Ready", num(count("Ready"))],
                ["Blocked rooms", num(count("Maintenance"))],
              ]}
            />
          </section>
          <section className="panel">
            <Header title="Event stream" />
            <div className="pad stack">
              {[
                [7, "Morning shift starts"],
                [9, "Room inspections begin"],
                [12, "Cleaned rooms released"],
                [15, "Afternoon arrivals"],
                [20, "Evening energy setback"],
              ]
                .filter(([h]) => +h <= hour)
                .reverse()
                .map(([h, s]) => (
                  <div className="timeline" key={h}>
                    <b>{t(String(s))}</b>
                    <small>
                      {h}:00 · {t(mode)}
                    </small>
                  </div>
                ))}
              {hour < 7 && <Notice>{t("No events in this interval")}</Notice>}
            </div>
          </section>
        </div>
      </div>
      <div className="topgap">
        <ImpactFlow compact />
      </div>
    </>
  );
}
