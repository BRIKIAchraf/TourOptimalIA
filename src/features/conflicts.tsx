"use client";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
  GitPullRequestArrow,
  ArrowRight,
  ShieldCheck,
  Check,
  X,
  MessageSquare,
  RotateCcw,
} from "lucide-react";
import { useHotel } from "@/components/context";
import {
  PageHead,
  Header,
  Notice,
  Table,
  Select,
  Dialog,
  Badge,
  Facts,
  Tabs,
} from "@/components/ui";
import { Grid } from "@/components/grid";
import { api, demo, review as reviewSchema } from "@/lib/api";
import { mayApprove } from "@/lib/store";
import { incidentDetail } from "@/lib/incidents";
import type { Conflict, Status } from "@/lib/model";
import dynamic from "next/dynamic";
function DecisionLoading() {
  const { t } = useHotel();
  return (
    <div className="workspace-loading" aria-busy="true">
      <p role="status">{t("Loading workspace")}</p>
      <div className="skeleton" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
const IncidentAnalysis = dynamic(() => import("./incident-analysis"), {
  loading: DecisionLoading,
});
const GuidedDecision = dynamic(() => import("./guided-decision"), {
  loading: DecisionLoading,
});
const statuses: Status[] = [
  "Pending",
  "Approved",
  "Changes requested",
  "Rejected",
];
export default function Decisions({ section }: { section: string }) {
  const { t, conflicts, review, money, p, st } = useHotel();
  const [id, setId] = useState(""),
    [workspace, setWorkspace] = useState("Guided decision"),
    [sev, Sev] = useState(""),
    [dept, Dept] = useState(""),
    [min, Min] = useState("");
  useEffect(() => {
    const fn = () => setId(decodeURIComponent(window.location.hash.slice(1)));
    fn();
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  const c = conflicts.find((c) => c.id === id) ?? conflicts[0],
    board = section === "decision-center",
    approval = section === "decision-approvals";
  const rows = conflicts
    .filter(
      (c) =>
        (!sev || c.severity === sev) &&
        (!dept || c.teams.includes(dept)) &&
        c.options[0].gain - c.options[0].cost >= Number(min),
    )
    .map((c) => ({
      id: c.id,
      title: c.title,
      severity: c.severity,
      owner: c.owner,
      status: review(c.id).status,
      impact: c.options[0].gain - c.options[0].cost,
    }));
  return (
    <>
      <PageHead
        title={
          board
            ? "Decision Center"
            : approval
              ? "Decision Approvals"
              : "Conflict Resolution"
        }
        sub={
          board
            ? "From a problem to a clear action plan, one step at a time."
            : approval
              ? "Review recommendations and track executive decisions."
              : "Resolve competing department objectives within hotel capacity."
        }
        report={false}
      />
      {board && demo && (
        <div className="spaced">
          <Tabs
            options={["Guided decision", "Incident analysis", "Decision board"]}
            value={workspace}
            change={setWorkspace}
          />
        </div>
      )}
      {board && demo && workspace === "Guided decision" ? (
        <GuidedDecision initialId={c?.id} />
      ) : board && demo && workspace === "Incident analysis" ? (
        <IncidentAnalysis initialId={c?.id} />
      ) : board ? (
        <div className="kanban">
          {statuses.map((s) => (
            <section className="panel" key={s}>
              <Header title={s} />
              {conflicts
                .filter((c) => review(c.id).status === s)
                .map((c) => (
                  <button
                    className="ticket"
                    key={c.id}
                    onClick={() => setId(c.id)}
                  >
                    <small>{c.id}</small>
                    <b>{t(c.title)}</b>
                    <span>{c.owner}</span>
                  </button>
                ))}
              {!conflicts.some((c) => review(c.id).status === s) && (
                <p className="empty">{t("No decisions")}</p>
              )}
            </section>
          ))}
        </div>
      ) : approval ? (
        <div className="approval-shortlist" aria-label={t("Approval queue")}>
          {conflicts.map((item) => (
            <button
              key={item.id}
              className={c?.id === item.id ? "selected" : ""}
              aria-pressed={c?.id === item.id}
              onClick={() => {
                setId(item.id);
                window.history.replaceState(null, "", "#" + item.id);
              }}
            >
              <b>{t(item.title)}</b>
              <span>
                {t(review(item.id).status)} · {item.owner}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <section className="panel spaced">
          <Header title={approval ? "Approval queue" : "Conflict register"} />
          <div className="pad row">
            <Select
              label="Severity"
              value={sev}
              change={Sev}
              options={[["", "All severities"], "High", "Medium", "Low"]}
            />
            <Select
              label="Department"
              value={dept}
              change={Dept}
              options={[
                ["", "All departments"],
                ...[...new Set(conflicts.flatMap((c) => c.teams))],
              ]}
            />
            <Select
              value={min}
              label="Estimated impact"
              options={[
                ["", "Any impact"],
                ["6000", "≥ " + money(6000)],
                ["7000", "≥ " + money(7000)],
              ]}
              change={Min}
            />
          </div>
          <Grid
            id={section}
            rows={rows}
            cols={[
              { key: "title", title: "Decision", w: 185 },
              { key: "severity", title: "Severity", w: 85 },
              { key: "owner", title: "Decision owner" },
              { key: "impact", title: "Estimated impact", money: true },
              { key: "status", title: "Status", w: 105 },
            ]}
            filterKey="status"
            onOpen={(r) => {
              setId(r.id);
              document
                .getElementById("detail")
                ?.scrollIntoView({ block: "start" });
            }}
          />
        </section>
      )}
      {c && (!board || !demo || workspace === "Decision board") && (
        <Detail key={p.id + st.period + c.id} c={c} compact={approval} />
      )}
    </>
  );
}
function Detail({ c, compact = false }: { c: Conflict; compact?: boolean }) {
  const { t, st, p, portfolio, role, review, key, money, num } = useHotel(),
    d = review(c.id),
    qc = useQueryClient();
  const [alt, A] = useState(Math.min(c.options.length - 1, d.alternative)),
    [action, Act] = useState<Status | null>(null),
    [note, N] = useState(""),
    [comment, C] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  const option = c.options[alt];
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get(
      "alternative",
    );
    if (value && /^\d+$/.test(value) && Number(value) < c.options.length)
      A(Number(value));
  }, [c.id, c.options.length]);
  async function record(change: Status | "Comment") {
    if (busy || (change !== "Comment" && !mayApprove(role))) return;
    const text = change === "Comment" ? comment : note;
    if (
      (change === "Comment" ||
        change === "Rejected" ||
        change === "Changes requested") &&
      !text.trim()
    )
      return;
    B(true);
    try {
      if (demo) st.record(key(c.id), change, alt, text);
      else {
        await api(
          "/decisions/" + encodeURIComponent(c.id) + "/events",
          { property: p.id, tenant: portfolio.tenant },
          reviewSchema,
          {
            method: "POST",
            headers: { "Idempotency-Key": crypto.randomUUID() },
            body: JSON.stringify({
              period: st.period,
              action: change,
              alternative: alt,
              note: text,
            }),
          },
        );
        await qc.invalidateQueries({
          queryKey: ["overview", portfolio.tenant, p.id, st.period],
        });
      }
      Act(null);
      N("");
      C("");
      M(t("Decision recorded"));
    } catch {
      M(t("Request failed. Try again."));
    } finally {
      B(false);
    }
  }
  return (
    <section className="panel" id="detail">
      <div className="detail-heading">
        <span className="feature-icon">
          <GitPullRequestArrow size={23} />
        </span>
        <div>
          <div className="eyeline">
            {c.id}{" "}
            <Badge tone={c.severity === "High" ? "red" : "warn"}>
              {t(c.severity + " priority")}
            </Badge>
          </div>
          <h2>{t(c.title)}</h2>
        </div>
        <Badge tone={d.status === "Approved" ? "good" : "neutral"}>
          {t(d.status)}
        </Badge>
      </div>
      <p className="pad muted">{t(c.cause)}</p>
      {compact && (
        <div className="approval-summary pad">
          <div>
            <small>{t("Selected solution")}</small>
            <h3>{t(option.title)}</h3>
            <p>
              {t(option.quality)} · {t("Risk")}: {t(option.risk)}
            </p>
          </div>
          <div>
            <strong>{money(option.gain - option.cost)}</strong>
            <small>{t("Estimated net benefit")}</small>
          </div>
        </div>
      )}
      {!compact && (
        <Facts
          items={[
            ["Capacity gap", num(c.gap) + " " + t(c.unit)],
            ["Decision owner", c.owner],
            ["Approval deadline", c.deadline],
            ["Estimated impact", money(option.gain - option.cost)],
          ]}
        />
      )}
      {compact && (
        <div className="approval-responsibility pad">
          <span>
            {t("Decision owner")} <b>{c.owner}</b>
          </span>
          <span>
            {t("Approval deadline")} <b>{c.deadline}</b>
          </span>
          <span>
            {t("Additional cost")} <b>{money(option.cost)}</b>
          </span>
        </div>
      )}
      {compact && (
        <details className="guide-disclosure approval-plan">
          <summary>{t("Review the action plan")}</summary>
          <ol className="guide-action-list">
            {incidentDetail(c, p, alt).steps.map((a, i) => (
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
        </details>
      )}
      <details className="approval-details" open={compact ? undefined : true}>
        <summary hidden={!compact}>
          {t("Alternatives and decision details")}
        </summary>
        <div className="detail-layout">
          <div>
            <h3>{t("Root cause & constraints")}</h3>
            <div className="dependencies">
              <b>{t(c.teams[0])}</b>
              <ArrowRight size={14} />
              <b>{t(c.teams[1])}</b>
            </div>
            <p>{t(c.constraint)}</p>
            <h4>{t("Competing objectives")}</h4>
            {c.objectives.map((s, i) => (
              <p key={s}>
                • {t(s)}
                {c.id === "CF-028"
                  ? " · " +
                    num(Math.round(([280, 240][i] * p.rooms) / 300)) +
                    " " +
                    t("rooms")
                  : ""}
              </p>
            ))}
            <h4>{t("Affected resources")}</h4>
            <p>{t(c.resource)}</p>
          </div>
          <div className="recommend">
            <div className="eyeline">
              <ShieldCheck size={15} />
              {t("Recommended resolution")}
            </div>
            <h3>{t(c.options[0].title)}</h3>
            <p>
              {t("Expected net impact")}{" "}
              <b>{money(c.options[0].gain - c.options[0].cost)}</b>
            </p>
            <p>
              {t("Service impact")} · {t(c.options[0].quality)}
            </p>
            <Link className="linkbtn" href={"/resource-graph/#" + c.id}>
              {t("Explore dependencies")} <ArrowRight size={13} />
            </Link>
          </div>
        </div>
        <Header
          title="Compare resolutions"
          sub="Incremental benefits and costs are estimates against the unchanged plan."
        />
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
          rows={c.options.map((a, i) => [
            <label className="radio" key={i}>
              <input
                type="radio"
                name="alternative"
                checked={alt === i}
                onChange={() => A(i)}
              />
              {t(a.title)}
            </label>,
            money(a.cost),
            money(a.gain),
            money(a.gain - a.cost),
            a.quality,
            a.risk,
            a.feasible ? "Feasible" : "Infeasible",
          ])}
        />
      </details>
      <div className="decision-actions row">
        {(
          [
            { s: "Approved", label: "Approve", icon: Check },
            { s: "Rejected", label: "Reject", icon: X },
            {
              s: "Changes requested",
              label: "Request changes",
              icon: MessageSquare,
            },
          ] as const
        ).map((o) => (
          <button
            className={"btn " + (o.s === "Approved" ? "primary" : "")}
            key={o.s}
            disabled={
              !mayApprove(role) ||
              busy ||
              (o.s === "Approved" && !option.feasible) ||
              (d.status === o.s && d.alternative === alt)
            }
            onClick={() => {
              N("");
              Act(o.s);
            }}
          >
            <o.icon size={14} />
            {t(o.label)}
          </button>
        ))}
        {!compact && (
          <Link className="btn" href={"/global-optimization/#" + c.id}>
            <RotateCcw size={13} />
            {t("Rerun optimization")}
          </Link>
        )}
        {!compact && (
          <Link className="btn" href={"/decision-center/#" + c.id}>
            {t("Investigate in 3D")}
            <ArrowRight size={13} />
          </Link>
        )}
      </div>
      {compact && (
        <p className="pad guide-small-note">
          {t("Demo decisions are saved on this device.")}{" "}
          {t("No execution reported by an operational system.")}
        </p>
      )}
      {msg && (
        <p className="pad green" role="status">
          {msg}
        </p>
      )}
      <details className="approval-details" open={compact ? undefined : true}>
        <summary hidden={!compact}>{t("History and comments")}</summary>
        <div className="detail-layout ruled">
          <div>
            <h3>{t("Decision timeline")}</h3>
            <div className="timeline">
              <b>{t("Conflict identified")}</b>
              <small>
                {c.id} · {t(demo ? "Demo snapshot" : "API data")}
              </small>
            </div>
            {d.history.map((h) => (
              <div className="timeline" key={h.id}>
                <b>
                  {t(h.action)} · {t(h.role)}
                </b>
                <small>
                  {new Intl.DateTimeFormat(st.lang, {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(new Date(h.date))}{" "}
                  {h.note}
                </small>
              </div>
            ))}
            <div className="timeline">
              <b>{t("Execution tracking")}</b>
              <small>
                {t("No execution reported by an operational system.")}
              </small>
            </div>
          </div>
          <form
            className="fields"
            onSubmit={(e) => {
              e.preventDefault();
              void record("Comment");
            }}
          >
            <h3>{t("Comments")}</h3>
            <textarea
              aria-label={t("Add comment")}
              placeholder={t("Add comment")}
              maxLength={600}
              value={comment}
              onChange={(e) => C(e.target.value)}
            />
            <button className="btn" disabled={!comment.trim() || busy}>
              {t("Add comment")}
            </button>
          </form>
        </div>
      </details>
      <Dialog
        title="Confirm decision"
        open={!!action}
        close={() => {
          if (!busy) Act(null);
        }}
      >
        <Notice>
          {c.id} · {t(action ?? "Pending")} · {t(option.title)}
        </Notice>
        <div className="fields topgap">
          <label>
            {t("Decision note")}
            <textarea
              value={note}
              maxLength={600}
              onChange={(e) => N(e.target.value)}
              required={action !== "Approved"}
            />
          </label>
        </div>
        <div className="dialog-foot">
          <button className="btn" onClick={() => Act(null)}>
            {t("Cancel")}
          </button>
          <button
            className="btn primary"
            disabled={busy || (action !== "Approved" && !note.trim())}
            onClick={() => action && void record(action)}
          >
            {t("Confirm decision")}
          </button>
        </div>
      </Dialog>
    </section>
  );
}
