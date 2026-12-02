"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  Clock3,
} from "lucide-react";
import { useHotel } from "@/components/context";
import { PageHead, Badge } from "@/components/ui";
import { demo } from "@/lib/api";
import WorkspaceLoading from "@/components/workspace-loading";
const FinancialOverview = dynamic(() => import("./overview"), {
  loading: WorkspaceLoading,
});
export default function Priorities() {
  const { p, st } = useHotel();
  return <HotelPriorities key={p.id + "/" + st.period} />;
}
function HotelPriorities() {
  const { conflicts, review, data, t, money, num } = useHotel();
  const [details, setDetails] = useState(false);
  const pending = conflicts
    .filter((c) => review(c.id).status === "Pending")
    .sort(
      (a, b) =>
        Number(b.severity === "High") - Number(a.severity === "High") ||
        b.options[0].gain -
          b.options[0].cost -
          (a.options[0].gain - a.options[0].cost),
    );
  if (details)
    return (
      <>
        <button
          className="linkbtn priorities-back"
          onClick={() => setDetails(false)}
        >
          <ChevronLeft size={15} />
          {t("Back to priorities")}
        </button>
        <FinancialOverview />
      </>
    );
  return (
    <div className="priorities">
      <PageHead
        title="Executive Overview"
        sub="Understand what needs attention. Choose the next action."
      />
      <section className="priority-summary" aria-label={t("Hotel at a glance")}>
        <Link href="/decision-center/">
          <span>{t("Problems to resolve")}</span>
          <strong>{num(pending.length)}</strong>
          <small>
            {t("Awaiting a decision")}
            <ArrowUpRight size={13} />
          </small>
        </Link>
        <Link href="/roi-savings/">
          <span>{t("Verified savings")}</span>
          <strong>{money(data.savings)}</strong>
          <small>
            {t(
              demo
                ? "Verified in the demo ledger"
                : "Recorded in the savings ledger",
            )}
            <ArrowUpRight size={13} />
          </small>
        </Link>
        <Link href="/roi-savings/">
          <span>{t("Potential savings")}</span>
          <strong>{money(data.potential)}</strong>
          <small>
            {t("Estimated, not yet verified")}
            <ArrowUpRight size={13} />
          </small>
        </Link>
      </section>
      <div className="priorities-section-head">
        <div>
          <span className="eyeline">{t("A clear next step")}</span>
          <h2>{t("What needs your attention?")}</h2>
        </div>
        <span className="muted">{t("Highest priority first")}</span>
      </div>
      {pending.length === 0 ? (
        <section className="panel priority-clear">
          <CheckCircle2 size={28} />
          <h2>{t("No pending decisions")}</h2>
          <p>{t("Review approved decisions and track their execution.")}</p>
          <Link className="btn" href="/decision-approvals/">
            {t("View decisions")}
            <ArrowRight size={15} />
          </Link>
        </section>
      ) : (
        <div className="priority-list">
          {pending.slice(0, 3).map((c, i) => (
            <article
              className={
                "panel priority-item " + (i === 0 ? "priority-featured" : "")
              }
              key={c.id}
            >
              <div className="priority-rank">
                {String(i + 1).padStart(2, "0")}
              </div>
              <div className="priority-copy">
                <div className="priority-meta">
                  <Badge tone={c.severity === "High" ? "red" : "warn"}>
                    {t(c.severity + " priority")}
                  </Badge>
                  <span>
                    {t(c.teams[0])} · {t(c.teams[1])}
                  </span>
                </div>
                <h3>{t(c.title)}</h3>
                <p>{t(c.cause)}</p>
                <div className="priority-deadline">
                  <Clock3 size={13} />
                  {t("Decision by")} {c.deadline}
                  <span>· {c.owner}</span>
                </div>
              </div>
              <div className="priority-value">
                <small>{t("Estimated net benefit")}</small>
                <strong>{money(c.options[0].gain - c.options[0].cost)}</strong>
                <Link
                  className={"btn " + (i === 0 ? "primary" : "")}
                  href={"/decision-center/#" + c.id}
                >
                  {t(i === 0 ? "Resolve this problem" : "View solution")}
                  <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
      {pending.length > 3 && (
        <Link className="linkbtn" href="/decision-center/">
          {t("View all problems")}
          <ArrowRight size={14} />
        </Link>
      )}
      <div className="priorities-footer">
        <div>
          <AlertTriangle size={16} />
          <p>
            {t(
              demo
                ? "Demo estimates illustrate possible value. They are not realized hotel savings."
                : "Potential savings require approval and operational verification.",
            )}
          </p>
        </div>
        <button className="linkbtn" onClick={() => setDetails(true)}>
          {t("Financial details")}
          <ArrowUpRight size={14} />
        </button>
      </div>
    </div>
  );
}
