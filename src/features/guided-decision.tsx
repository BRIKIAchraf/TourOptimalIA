"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  MapPin,
  AlertTriangle,
  Box,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { useHotel } from "@/components/context";
import { Badge, Select } from "@/components/ui";
import { incidentDetail, projectIncident } from "@/lib/incidents";
import { flowMetrics } from "@/lib/flow";
const IncidentMap = dynamic(() => import("./incident-map"), {
  ssr: false,
  loading: () => <p role="status">3D…</p>,
});
const stages = [
  "Understand the problem",
  "Compare solutions",
  "Plan the actions",
  "Review the result",
];
export default function GuidedDecision({ initialId }: { initialId?: string }) {
  const { p, st } = useHotel();
  return (
    <DecisionGuide
      key={p.id + "/" + st.period + "/" + initialId}
      initialId={initialId}
    />
  );
}
function DecisionGuide({ initialId }: { initialId?: string }) {
  const { conflicts, p, t, num, money, review } = useHotel();
  const [id, setId] = useState(initialId ?? conflicts[0]?.id ?? ""),
    [stage, setStage] = useState(0),
    [alternative, setAlternative] = useState(0),
    [preview, setPreview] = useState(0),
    [map, setMap] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const c = conflicts.find((c) => c.id === id) ?? conflicts[0];
  useEffect(() => {
    setPreview(stage === 3 ? 3 : 0);
    if (stage > 0) heading.current?.focus();
  }, [stage]);
  if (!c) return <p className="notice">{t("No pending decisions")}</p>;
  const detail = incidentDetail(c, p, alternative),
    option = c.options[alternative],
    baseline = flowMetrics(c, p, alternative, false),
    projection = projectIncident(c, p, alternative, preview),
    result = projectIncident(c, p, alternative, 3);
  function changeProblem(next: string) {
    setId(next);
    setStage(0);
    setAlternative(0);
    setPreview(0);
    setMap(false);
    window.location.hash = next;
  }
  return (
    <section className="decision-guide">
      <div className="guide-context">
        <Select
          label="Problem"
          value={c.id}
          options={conflicts.map((c) => [c.id, c.title])}
          change={changeProblem}
        />
        <Badge tone={review(c.id).status === "Approved" ? "good" : "neutral"}>
          {t(review(c.id).status)}
        </Badge>
        <span className="muted">
          {c.id} · {t("Demo data")}
        </span>
      </div>
      <nav className="guide-steps" aria-label={t("Decision journey")}>
        {stages.map((label, i) => (
          <button
            key={label}
            aria-current={stage === i ? "step" : undefined}
            onClick={() => setStage(i)}
          >
            <span>{i < stage ? <CheckCircle2 size={15} /> : num(i + 1)}</span>
            <b>{t(label)}</b>
          </button>
        ))}
      </nav>
      <div className="guide-body" aria-live="polite">
        <div className="guide-heading">
          <span className="eyeline">
            {t("Step")} {num(stage + 1)} / {num(4)}
          </span>
          <h2 ref={heading} tabIndex={-1}>
            {t(stages[stage])}
          </h2>
          <p>{t(c.title)}</p>
        </div>
        {stage === 0 && (
          <div className="guide-understand">
            <div>
              <div className="guide-explanation">
                <h3>{t("What is happening?")}</h3>
                <p>{t(c.cause)}</p>
              </div>
              <div className="guide-departments">
                <MapPin size={16} />
                <span>
                  {t(c.teams[0])} <ArrowRight size={13} /> {t(c.teams[1])}
                </span>
              </div>
              <div className="guide-capacity">
                <div>
                  <small>
                    {t(c.id === "CF-028" ? "Rooms needed" : "Required units")}
                  </small>
                  <strong>
                    {num(baseline.required)} <span>{t(c.unit)}</span>
                  </strong>
                </div>
                <div>
                  <small>
                    {t(
                      c.id === "CF-028" ? "Rooms ready" : "Available capacity",
                    )}
                  </small>
                  <strong>
                    {num(baseline.capacity)} <span>{t(c.unit)}</span>
                  </strong>
                </div>
                <div className="guide-gap">
                  <small>
                    {t(c.id === "CF-028" ? "Rooms missing" : "Capacity gap")}
                  </small>
                  <strong>
                    {num(c.gap)} <span>{t(c.unit)}</span>
                  </strong>
                </div>
              </div>
              <details className="guide-disclosure">
                <summary>
                  {t("Why this problem was flagged")}
                  <ChevronDown size={14} />
                </summary>
                <p>{t(c.constraint)}</p>
                <p className="muted">
                  {t("Demo rule evaluation")} ·{" "}
                  {t("Estimated results require operational verification.")}
                </p>
              </details>
            </div>
            <div className="guide-consequences">
              <AlertTriangle size={20} />
              <h3>{t("If no action is taken")}</h3>
              <ul>
                {detail.consequences.map((s) => (
                  <li key={s}>{t(s)}</li>
                ))}
              </ul>
              <p>
                <b>
                  {t("Decision by")} {c.deadline}
                </b>
                <br />
                {c.owner}
              </p>
            </div>
          </div>
        )}
        {stage === 1 && (
          <>
            <p className="guide-intro">
              {t(
                "Compare the cost, benefit and service impact. Choose one solution.",
              )}
            </p>
            <div className="guide-options">
              {c.options.map((o, i) => (
                <button
                  key={o.title}
                  aria-pressed={alternative === i}
                  className={
                    "guide-option " + (alternative === i ? "selected" : "")
                  }
                  onClick={() => {
                    setAlternative(i);
                    setPreview(0);
                  }}
                >
                  <div className="guide-option-top">
                    <Badge tone={o.feasible ? "good" : "red"}>
                      {t(
                        i === 0
                          ? "Recommended"
                          : o.feasible
                            ? "Alternative"
                            : "Infeasible",
                      )}
                    </Badge>
                    {alternative === i && <CheckCircle2 size={18} />}
                  </div>
                  <h3>{t(o.title)}</h3>
                  <strong>{money(o.gain - o.cost)}</strong>
                  <small>{t("Estimated net benefit")}</small>
                  <dl>
                    <div>
                      <dt>{t("Additional cost")}</dt>
                      <dd>{money(o.cost)}</dd>
                    </div>
                    <div>
                      <dt>{t("Expected benefit")}</dt>
                      <dd>{money(o.gain)}</dd>
                    </div>
                    <div>
                      <dt>{t("Service impact")}</dt>
                      <dd>{t(o.quality)}</dd>
                    </div>
                    <div>
                      <dt>{t("Risk")}</dt>
                      <dd>{t(o.risk)}</dd>
                    </div>
                  </dl>
                  {!o.feasible && (
                    <p className="guide-infeasible">
                      {t("The capacity gap remains unresolved.")}
                    </p>
                  )}
                </button>
              ))}
            </div>
          </>
        )}
        {stage === 2 && (
          <>
            <div className="guide-plan-summary">
              <div>
                <small>{t("Selected solution")}</small>
                <h3>{t(option.title)}</h3>
              </div>
              <span>
                {num(detail.steps.reduce((s, a) => s + a.minutes, 0))}{" "}
                {t("minutes estimated")}
              </span>
            </div>
            <ol className="guide-action-list">
              {detail.steps.map((a, i) => (
                <li key={a.title}>
                  <span>{num(i + 1)}</span>
                  <div>
                    <h3>{t(a.title)}</h3>
                    <p>{t(a.instruction)}</p>
                    <small>
                      {t(a.owner)} · {num(a.minutes)} {t("minutes estimated")}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
            <p className="guide-small-note">
              <ShieldCheck size={16} />
              {t("Human approval is required before execution.")}
            </p>
            {!option.feasible && (
              <p className="notice">
                {t("Choose a feasible solution before requesting approval.")}
              </p>
            )}
          </>
        )}
        {stage === 3 && (
          <>
            <div className="guide-result-heading">
              <div>
                <Badge tone={option.feasible ? "good" : "red"}>
                  {t(option.feasible ? "Projected outcome" : "Infeasible")}
                </Badge>
                <h3>{t(option.title)}</h3>
                <p>{t(option.quality)}</p>
              </div>
              <div>
                <strong>{money(result.net)}</strong>
                <small>{t("Estimated net benefit")}</small>
              </div>
            </div>
            <div className="guide-result-flow">
              <div>
                <small>{t("Before")}</small>
                <strong>
                  {num(c.gap)} {t(c.unit)}
                </strong>
                <span>{t("Uncovered units")}</span>
              </div>
              <ArrowRight size={24} />
              <div className={option.feasible ? "result-good" : ""}>
                <small>{t("After the action plan")}</small>
                <strong>
                  {num(result.gap)} {t(c.unit)}
                </strong>
                <span>{t("Remaining gap")}</span>
              </div>
            </div>
            <div className="guide-result-breakdown">
              <span>
                {t("Expected benefit")} <b>{money(result.benefit)}</b>
              </span>
              <span>
                {t("Additional cost")} <b>− {money(result.cost)}</b>
              </span>
              <span>
                {t("Net impact")} <b>{money(result.net)}</b>
              </span>
            </div>
            <p className="guide-small-note">
              <ShieldCheck size={17} />
              {t(
                "This is an estimate, not a completed action or verified saving.",
              )}
            </p>
            <details className="guide-disclosure">
              <summary>
                {t("Assumptions and service risks")}
                <ChevronDown size={14} />
              </summary>
              <p>{t(c.constraint)}</p>
              <p>
                {t("Service impact")}: {t(option.quality)} · {t("Risk")}:{" "}
                {t(option.risk)}
              </p>
              <p>
                {t(
                  "Demo analysis and illustrative room allocation. Real causes and outcomes require connected source data and verification.",
                )}
              </p>
            </details>
          </>
        )}
      </div>
      <div className="guide-footer">
        <button
          className="btn"
          disabled={stage === 0}
          onClick={() => setStage(stage - 1)}
        >
          <ArrowLeft size={15} />
          {t("Back")}
        </button>
        <span>
          {t("Decision owner")} · {c.owner}
        </span>
        {stage < 3 ? (
          <button className="btn primary" onClick={() => setStage(stage + 1)}>
            {t(
              stage === 0
                ? "See the solutions"
                : stage === 1
                  ? "View the action plan"
                  : "See the expected result",
            )}
            <ArrowRight size={15} />
          </button>
        ) : option.feasible ? (
          <Link
            className="btn primary"
            href={
              "/decision-approvals/?alternative=" + alternative + "#" + c.id
            }
          >
            {t("Review for approval")}
            <ArrowRight size={15} />
          </Link>
        ) : (
          <button className="btn primary" onClick={() => setStage(1)}>
            {t("Choose another solution")}
          </button>
        )}
      </div>
      <div className="guide-map-toggle">
        <button
          className="linkbtn"
          aria-expanded={map}
          aria-controls="problem-map"
          onClick={() => setMap(!map)}
        >
          <Box size={17} />
          {t(map ? "Hide the 3D explanation" : "Show the problem in 3D")}
          <ChevronDown size={14} />
        </button>
        <span>{t("Optional visual explanation")}</span>
      </div>
      {map && (
        <section className="panel guide-map" id="problem-map">
          <div className="pad">
            <h3>{t("Affected area in 3D")}</h3>
            <p>
              {t(detail.zone)} · {t("Illustrative affected area")}
            </p>
          </div>
          <IncidentMap
            conflict={c}
            recovered={projection.recovered}
            gap={projection.gap}
          />
          <div className="guide-map-preview">
            <label>
              {t("Preview only")}
              <select
                aria-label={t("Action plan progress")}
                value={preview}
                disabled={!option.feasible}
                onChange={(e) => setPreview(+e.target.value)}
              >
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t("Before") : t("Preview step") + " " + num(n)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {t("Remaining gap")}:{" "}
              <b>
                {num(projection.gap)} {t(c.unit)}
              </b>
            </p>
          </div>
        </section>
      )}
    </section>
  );
}
