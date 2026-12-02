"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  LocateFixed,
  ShieldCheck,
  RotateCcw,
} from "lucide-react";
import { useHotel } from "@/components/context";
import { Header, Select, Badge, Facts, Table, Notice } from "@/components/ui";
import { incidentDetail, projectIncident } from "@/lib/incidents";
import { inventory, roomState } from "@/lib/operations";
const HotelScene = dynamic(() => import("./hotel-scene"), {
  ssr: false,
  loading: () => (
    <div className="scene-loading" role="status">
      3D…
    </div>
  ),
});
export default function IncidentAnalysis({
  initialId,
}: {
  initialId?: string;
}) {
  const { p, st } = useHotel();
  return <Analysis key={p.id + st.period} initialId={initialId} />;
}
function Analysis({ initialId }: { initialId?: string }) {
  const { p, data, conflicts, t, num, money, pct, review } = useHotel(),
    [id, I] = useState(initialId ?? conflicts[0]?.id ?? ""),
    [alternative, A] = useState(0),
    [step, S] = useState(0),
    [selected, R] = useState(""),
    [floor, F] = useState(1),
    [explode, X] = useState(true);
  const c = conflicts.find((c) => c.id === id) ?? conflicts[0];
  useEffect(() => {
    if (initialId) {
      I(initialId);
      A(0);
      S(0);
      R("");
    }
  }, [initialId]);
  useEffect(() => {
    F(id === "CF-027" ? 2 : 1);
    R("");
    A(0);
    S(0);
  }, [id]);
  if (!c) return <Notice>{t("No pending decisions")}</Notice>;
  const detail = incidentDetail(c, p, alternative),
    projection = projectIncident(c, p, alternative, step),
    option = c.options[Math.min(alternative, c.options.length - 1)],
    all = inventory(p),
    affected = new Set(detail.rooms),
    recovered = new Set(detail.rooms.slice(0, projection.recovered)),
    selectedRoom =
      all.find((r) => r.id === selected && r.floor === floor)?.id ??
      all.find((r) => r.floor === floor && affected.has(r.id))?.id ??
      all.find((r) => r.floor === floor)!.id,
    reviewState = review(c.id);
  const rooms = all.map((r, i) => ({
    ...r,
    status: recovered.has(r.id)
      ? "Ready"
      : roomState((i * 19) % p.rooms, 10, 2, data.days[14].occupied),
    issue: affected.has(r.id) && !recovered.has(r.id) ? c.id : undefined,
  }));
  const change = (next: string) => {
    I(next);
    window.history.replaceState(null, "", "#" + next);
  };
  return (
    <div className="incident-workspace">
      <section className="panel incident-heading">
        <div>
          <div className="eyeline">
            <AlertTriangle size={14} />
            {t("Problem investigation")} · {c.id}
          </div>
          <h2>{t(c.title)}</h2>
          <p>
            {t(c.teams[0])} ↔ {t(c.teams[1])}
          </p>
        </div>
        <Select
          label="Problem"
          value={c.id}
          change={change}
          options={conflicts.map((c) => [c.id, c.title])}
        />
        <Badge tone={c.severity === "High" ? "red" : "warn"}>
          {t(c.severity + " priority")}
        </Badge>
      </section>
      <div className="incident-top">
        <section className="panel">
          <Header title="Affected area in 3D">
            <label className="radio">
              <input
                type="checkbox"
                checked={explode}
                onChange={(e) => X(e.target.checked)}
              />
              {t("Separate floors")}
            </label>
          </Header>
          <div className="incident-zone">
            <LocateFixed size={15} />
            <b>{t(detail.zone)}</b>
            <span>{t("Illustrative affected area")}</span>
          </div>
          <HotelScene
            rooms={rooms}
            floor={floor}
            selected={selectedRoom}
            issueFloor={projection.gap > 0 ? detail.floor : undefined}
            issueZone={projection.gap > 0 ? detail.zone : undefined}
            explode={explode}
            flow={
              c.id === "CF-027"
                ? "Energy flow"
                : c.id === "CF-026"
                  ? "Guest flow"
                  : "Housekeeping flow"
            }
            playing={false}
            onSelect={(r) => {
              F(r.floor);
              R(r.id);
            }}
          />
          <div className="incident-map-legend">
            <span className="incident-swatch problem" />
            {t("Affected rooms")}
            <span className="incident-swatch recovered" />
            {t("Recovered in preview")}
            <span className="muted">
              {t("Selected room")} {selectedRoom}
            </span>
          </div>
          <div className="incident-map-controls">
            <Select
              label="Floor"
              value={String(floor)}
              options={[1, 2, 3, 4, 5, 6].map((f) => [
                String(f),
                t("Floor") + " " + num(f),
              ])}
              change={(v) => F(+v)}
            />
            <Select
              label="Inspect room"
              value={selectedRoom}
              options={all
                .filter((r) => r.floor === floor)
                .map((r) => [
                  r.id,
                  r.id + (affected.has(r.id) ? " · " + t("Affected") : ""),
                ])}
              change={R}
            />
            <Link className="linkbtn" href={"/digital-twin/?floor=" + floor}>
              {t("Open digital twin")}
              <ArrowUpRight size={13} />
            </Link>
          </div>
          {detail.rooms.length > 0 && (
            <div
              className="incident-room-list"
              role="group"
              aria-label={t("Affected rooms")}
            >
              {detail.rooms.map((id) => (
                <button
                  key={id}
                  aria-label={t("Inspect affected room") + " " + id}
                  aria-pressed={selectedRoom === id}
                  className={recovered.has(id) ? "recovered" : ""}
                  onClick={() => {
                    R(id);
                    F(detail.floor);
                  }}
                >
                  {id}
                  {recovered.has(id) && <CheckCircle2 size={10} />}
                </button>
              ))}
            </div>
          )}
        </section>
        <div className="stack">
          <section className="panel">
            <Header title="Cause and evidence">
              <Badge tone="neutral">{t("Demo rule evaluation")}</Badge>
            </Header>
            <div className="pad stack">
              <p className="incident-cause">{t(c.cause)}</p>
              <Table
                cols={["Evidence", "Value", "Source"]}
                rows={detail.evidence.map(([label, value, source]) => [
                  t(label),
                  num(value) + " " + t(c.unit),
                  t(source),
                ])}
              />
              <h3>{t("Constraint violation")}</h3>
              <p>{t(c.constraint)}</p>
              <div className="incident-owner">
                <span>
                  {t("Decision owner")}
                  <b>{c.owner}</b>
                </span>
                <span>
                  {t("Approval deadline")}
                  <b>{c.deadline}</b>
                </span>
              </div>
            </div>
          </section>
          <section className="panel">
            <Header title="Consequences without intervention" />
            <ul className="consequence-list">
              {detail.consequences.map((s) => (
                <li key={s}>
                  <AlertTriangle size={13} />
                  {t(s)}
                </li>
              ))}
            </ul>
            <Facts
              items={[
                ["Uncovered units", num(c.gap) + " " + t(c.unit)],
                ["Potential benefit at stake", money(c.options[0].gain)],
              ]}
            />
          </section>
        </div>
      </div>
      <section className="panel">
        <Header
          title="Compare solutions and outcomes"
          sub="Select a solution to inspect its action plan and projected result."
        />
        <div className="solution-cards">
          {c.options.map((o, i) => (
            <button
              key={o.title}
              aria-pressed={alternative === i}
              onClick={() => {
                A(i);
                S(0);
              }}
              className={
                "solution-choice " + (alternative === i ? "selected" : "")
              }
            >
              <span>
                {t(o.title)}
                {i === 0 && <ShieldCheck size={14} />}
              </span>
              <strong>{money(o.gain - o.cost)}</strong>
              <small>{t("Expected net impact")}</small>
              <span className={"dot-status " + (o.feasible ? "good" : "warn")}>
                <i />
                {t(o.feasible ? "Feasible" : "Infeasible")}
              </span>
            </button>
          ))}
        </div>
        <Table
          cols={[
            "Alternative",
            "Additional cost",
            "Expected benefit",
            "Net impact",
            "Service impact",
            "Risk",
            "Feasibility",
          ]}
          rows={c.options.map((o) => [
            t(o.title),
            money(o.cost),
            money(o.gain),
            money(o.gain - o.cost),
            t(o.quality),
            t(o.risk),
            t(o.feasible ? "Feasible" : "Infeasible"),
          ])}
        />
      </section>
      <div className="incident-bottom">
        <section className="panel">
          <Header title="Action plan">
            <Badge tone="warn">{t("Preview only")}</Badge>
          </Header>
          <div className="incident-plan-heading">
            <ClipboardList size={17} />
            <div>
              <h3>{t(option.title)}</h3>
              <small>
                {t("Estimated plan duration")} ·{" "}
                {num(detail.steps.reduce((s, a) => s + a.minutes, 0))}{" "}
                {t("minutes")}
              </small>
            </div>
            <button
              className="ico"
              aria-label={t("Reset preview")}
              onClick={() => S(0)}
            >
              <RotateCcw size={15} />
            </button>
          </div>
          <ol className="action-plan">
            {detail.steps.map((action, index) => (
              <li key={action.title} data-active={step === index + 1}>
                <button
                  disabled={!option.feasible}
                  className="action-marker"
                  aria-label={t("Preview step") + " " + num(index + 1)}
                  aria-pressed={step === index + 1}
                  onClick={() => S(index + 1)}
                >
                  {step >= index + 1 ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    num(index + 1)
                  )}
                </button>
                <div>
                  <h3>{t(action.title)}</h3>
                  <p>{t(action.instruction)}</p>
                  <small>
                    {t(action.owner)} · {num(action.minutes)}{" "}
                    {t("minutes estimated")}
                  </small>
                  <div className="action-outcome">
                    {t(
                      index === 0
                        ? "Approval prerequisite"
                        : index === 1
                          ? "Resources allocated in preview"
                          : "Projected outcome available",
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="pad">
            <Notice>
              {t(
                "Previewing a step changes the model only. Execution requires an approved operational workflow.",
              )}
            </Notice>
          </div>
        </section>
        <section className="panel">
          <Header title="Projected result">
            <Badge tone={step === 0 ? "neutral" : "warn"}>
              {t(step === 0 ? "Baseline" : "Simulated resolution")}
            </Badge>
          </Header>
          <Facts
            items={[
              ["Remaining gap", num(projection.gap) + " " + t(c.unit)],
              ["Net financial impact", money(projection.net)],
            ]}
          />
          <Table
            cols={["Metric", "Baseline", "Selected preview"]}
            rows={[
              [
                t("Available capacity"),
                num(projection.required - c.gap) + " " + t(c.unit),
                num(projection.capacity) + " " + t(c.unit),
              ],
              [t("Additional cost"), money(0), money(projection.cost)],
              [t("Expected benefit"), money(0), money(projection.benefit)],
              [
                t("Service impact"),
                t(
                  c.options.find((o) => !o.feasible)?.quality ??
                    "Original plan",
                ),
                t(step === 3 ? option.quality : "Original plan"),
              ],
              [
                t("Constraint feasibility"),
                t("Infeasible"),
                t(projection.gap === 0 ? "Feasible" : "Infeasible"),
              ],
            ]}
          />
          <div className="pad stack topgap">
            <label className="fields">
              {t("Action plan progress")}
              <progress
                aria-label={t("Action plan progress")}
                max={3}
                value={step}
              />
              <small>
                {num(step)} / {num(3)} · {pct(step / 3, 0)}
              </small>
            </label>
            <div className="incident-status">
              <b>
                {t("Decision status")} · {t(reviewState.status)}
              </b>
              <span>
                {t("Estimated results require operational verification.")}
              </span>
            </div>
            <Link
              className="btn primary"
              href={
                "/decision-approvals/?alternative=" + alternative + "#" + c.id
              }
            >
              {t("Review for approval")}
              <ArrowUpRight size={14} />
            </Link>
            <Link className="linkbtn" href={"/global-optimization/#" + c.id}>
              {t("Rerun optimization")}
              <ArrowUpRight size={13} />
            </Link>
          </div>
        </section>
      </div>
      <p className="incident-footnote">
        {t(
          "Demo analysis and illustrative room allocation. Real causes and outcomes require connected source data and verification.",
        )}
      </p>
    </div>
  );
}
