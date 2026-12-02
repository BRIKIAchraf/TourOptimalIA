"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowDown,
  Play,
  Pause,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  TriangleAlert,
  Wallet,
  Users,
  DoorOpen,
} from "lucide-react";
import { useHotel } from "@/components/context";
import { Header, Select, Badge, Table } from "@/components/ui";
import { flowMetrics, flowStages, type FlowStage } from "@/lib/flow";
const labels: Record<FlowStage, string> = {
  demand: "Operational demand",
  capacity: "Available capacity",
  gap: "Capacity gap",
  resolution: "Recommended resolution",
  result: "Net financial impact",
};
const descriptions: Record<FlowStage, string> = {
  demand: "The department objective creates the required resource demand.",
  capacity:
    "Available staff and equipment determine the feasible service capacity.",
  gap: "The difference identifies the constraint that needs a management decision.",
  resolution:
    "Additional resources or staged delivery recover the missing capacity.",
  result:
    "Expected benefit minus additional cost gives the estimated net contribution.",
};
const icons = {
  demand: DoorOpen,
  capacity: Users,
  gap: TriangleAlert,
  resolution: GitBranch,
  result: Wallet,
};
export default function ImpactFlow({ compact = false }: { compact?: boolean }) {
  const { conflicts, p, review, t, num, money } = useHotel();
  const [id, Id] = useState(conflicts[0]?.id ?? ""),
    [alt, A] = useState(0),
    [resolved, R] = useState(false),
    [stage, S] = useState<FlowStage>("gap"),
    [playing, P] = useState(false);
  useEffect(() => {
    const apply = () => {
      const hash = location.hash.slice(1);
      if (conflicts.some((c) => c.id === hash)) {
        Id(hash);
        A(0);
        R(false);
        S("gap");
      }
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, [conflicts]);
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(
      () =>
        S((s) => {
          const index = flowStages.indexOf(s);
          return flowStages[(index + 1) % flowStages.length];
        }),
      1800,
    );
    return () => clearInterval(id);
  }, [playing]);
  const conflict = conflicts.find((c) => c.id === id) ?? conflicts[0];
  if (!conflict) return null;
  const m = flowMetrics(conflict, p, alt, resolved),
    approval = review(conflict.id);
  const val: Record<FlowStage, string> = {
    demand: num(m.required) + " " + t(conflict.unit),
    capacity: num(resolved ? m.covered : m.capacity) + " " + t(conflict.unit),
    gap: num(m.gap) + " " + t(conflict.unit),
    resolution: resolved ? money(m.cost) : money(m.option.cost),
    result: money(m.net),
  };
  const description: Record<FlowStage, string> = {
    demand: conflict.objectives[0],
    capacity: conflict.objectives[1],
    gap: conflict.constraint,
    resolution: m.option.title,
    result: resolved ? "Estimated contribution" : "Baseline",
  };
  const destinations: Record<FlowStage, string> = {
    demand: "/revenue-management/",
    capacity: "/housekeeping/",
    gap: "/conflict-resolution/#" + conflict.id,
    resolution: "/decision-approvals/#" + conflict.id,
    result: "/roi-savings/",
  };
  if (conflict.id === "CF-027") {
    destinations.demand = "/energy-management/";
    destinations.capacity = "/maintenance/";
  }
  if (conflict.id === "CF-026") {
    destinations.demand = "/front-office/";
    destinations.capacity = "/human-resources/";
  }
  return (
    <section
      className={"panel impact-workspace " + (compact ? "compact" : "")}
      aria-label={t("Decision impact flow")}
    >
      <Header
        title="Decision impact flow"
        sub="Follow the resource constraint through to its financial result."
      >
        <Badge tone="warn">
          {t(resolved ? "Simulated resolution" : "Baseline")}
        </Badge>
      </Header>
      <div className="flow-toolbar">
        <Select
          label="Conflict"
          value={conflict.id}
          options={conflicts.map((c) => [c.id, c.title])}
          change={(v) => {
            Id(v);
            A(0);
            R(false);
            S("gap");
            P(false);
          }}
        />
        <div className="row">
          <button
            className="btn"
            aria-pressed={!resolved}
            onClick={() => {
              R(false);
              P(false);
            }}
          >
            {t("Baseline")}
          </button>
          <button
            className={"btn " + (resolved ? "primary" : "")}
            aria-pressed={resolved}
            disabled={!m.option.feasible}
            onClick={() => R(true)}
          >
            {t("Preview resolution")}
          </button>
          <button
            className="ico"
            aria-label={t(playing ? "Pause flow" : "Play flow")}
            onClick={() => {
              S("demand");
              P(!playing);
            }}
          >
            {playing ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
      </div>
      <div
        className={"impact-chain " + (playing ? "playing" : "")}
        role="group"
        aria-label={t("Operational decision chain")}
      >
        {flowStages.map((key, i) => {
          const Icon = icons[key],
            isGap = key === "gap" && m.gap > 0;
          return (
            <div className="flow-segment" key={key}>
              <button
                className={
                  "flow-node " +
                  (stage === key ? "selected " : "") +
                  (isGap ? "blocked" : "")
                }
                aria-pressed={stage === key}
                onClick={() => {
                  S(key);
                  P(false);
                }}
              >
                <span className="flow-label">
                  <Icon size={15} />
                  {t(labels[key])}
                </span>
                <strong>{val[key]}</strong>
                <small>
                  {key === "resolution"
                    ? t("Additional cost")
                    : t(description[key])}
                </small>
                {key === "gap" && m.gap === 0 && (
                  <span className="flow-fulfilled">
                    <CheckCircle2 size={12} />
                    {t("Feasible")}
                  </span>
                )}
              </button>
              {i < flowStages.length - 1 && (
                <span
                  className={
                    "flow-connector " + (i === 1 && m.gap ? "interrupted" : "")
                  }
                  aria-hidden="true"
                >
                  <ArrowRight size={15} />
                  <ArrowDown size={15} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className="flow-inspector">
        <div>
          <div className="eyeline">
            {conflict.id} · {t(labels[stage])}
          </div>
          <h3>{t(description[stage])}</h3>
          <p>{t(descriptions[stage])}</p>
        </div>
        <Link className="btn" href={destinations[stage]}>
          {t("Open related workspace")}
          <ArrowUpRight size={14} />
        </Link>
      </div>
      {!compact && (
        <div className="flow-comparison">
          <div className="fields">
            <label>
              {t("Alternative")}
              <Select
                label="Alternative resolution"
                value={String(alt)}
                options={conflict.options.map((o, i) => [String(i), o.title])}
                change={(v) => {
                  A(+v);
                  R(false);
                  P(false);
                }}
              />
            </label>
            <small className="muted">
              {t("Decision status")} · {t(approval.status)} ·{" "}
              {t("Decision owner")} · {conflict.owner}
            </small>
            <p className="flow-source">
              {t("Source")} · {conflict.id} · {p.name} · {t("Demo data")}
            </p>
          </div>
          <Table
            cols={["Metric", "Baseline", "Simulated resolution"]}
            rows={[
              [
                t("Available capacity"),
                num(m.capacity) + " " + t(conflict.unit),
                num(m.option.feasible ? m.required : m.capacity) +
                  " " +
                  t(conflict.unit),
              ],
              [
                t("Expected benefit"),
                money(0),
                money(m.option.feasible ? m.option.gain : 0),
              ],
              [
                t("Additional cost"),
                money(0),
                money(m.option.feasible ? m.option.cost : 0),
              ],
              [
                t("Net financial impact"),
                money(0),
                money(m.option.feasible ? m.option.gain - m.option.cost : 0),
              ],
            ]}
          />
        </div>
      )}
      <div className="flow-disclosure">
        <span>
          {t(
            "Preview uses the selected recommendation and its stated assumptions.",
          )}
        </span>
        <Link href={"/conflict-resolution/#" + conflict.id}>
          {t("Review recommendation")}
          <ArrowUpRight size={12} />
        </Link>
      </div>
    </section>
  );
}
