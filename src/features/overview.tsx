"use client";
import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  ArrowRight,
  BedDouble,
  Wallet,
  ShieldCheck,
  Lightbulb,
  GitPullRequestArrow,
  Zap,
  UsersRound,
  ChevronRight,
  Building2,
  DoorOpen,
  Layers3,
  TriangleAlert,
  Clock3,
} from "lucide-react";
import { Header, PageHead, Table, FlowLink } from "@/components/ui";
import { useHotel } from "@/components/context";
import Elevation from "@/components/elevation";
import Trend, { Spark } from "@/components/trend";
import { groups, href } from "@/lib/nav";
import { demo } from "@/lib/api";
export const costs = [
  ["front-office", 14, 86, "On track"],
  ["housekeeping", 25, 94, "At capacity"],
  ["maintenance", 10, 72, "On track"],
  ["food-beverage", 21, 83, "On track"],
  ["energy-management", 10, 88, "Watch"],
] as const;
export function DepartmentCosts() {
  const { t, data, money } = useHotel();
  return (
    <section className="panel">
      <Header
        title="Department performance"
        sub="Operating costs and capacity in selected departments"
      >
        <Link className="linkbtn" href="/financial-performance/">
          {t("View details")}
          <ArrowUpRight size={13} />
        </Link>
      </Header>
      <Table
        cols={["Department", "Operating cost", "Utilization", "Status"]}
        rows={costs.map(([id, w, use, status]) => {
          const d = groups[1].items.find((n) => n.id === id)!;
          return [
            <Link className="cell-link" key={id} href={href(id)}>
              <d.icon size={15} />
              {t(d.title)}
            </Link>,
            money((data.expenses * w) / 100),
            <span key="use" className="util">
              <i>
                <b style={{ width: use + "%" }} />
              </i>
              {use}%
            </span>,
            <span
              key="s"
              className={
                "dot-status " + (status === "On track" ? "good" : "warn")
              }
            >
              <i />
              {t(status)}
            </span>,
          ];
        })}
      />
    </section>
  );
}
export default function Overview() {
  const {
    data: d,
    previous: prev,
    money,
    t,
    month,
    p,
    num,
    pct,
    conflicts,
    review,
  } = useHotel();
  const open = conflicts.filter((c) => review(c.id).status === "Pending");
  const verified = d.ledger.filter((x) => x.state === "Verified"),
    est = d.ledger.filter((x) => x.state === "Estimated");
  const cum = (a: typeof verified) =>
    a.map((_, i) => a.slice(0, i + 1).reduce((s, e) => s + e.value, 0));
  const cards = [
    {
      name: "Occupancy rate",
      v: pct(d.occupancy),
      icon: BedDouble,
      color: "teal",
      line: "#4a927d",
      values: d.days.map((d) => d.occupied),
      delta: prev
        ? "↗ " + num((d.occupancy - prev.occupancy) * 100, 1) + " " + t("pts")
        : "",
      note: prev ? "vs prior month" : "Period total",
      dest: "front-office",
    },
    {
      name: "RevPAR",
      v: money(d.revpar, 2),
      icon: Wallet,
      color: "blue",
      line: "#6588a7",
      values: d.days.map((d) => d.roomRevenue),
      delta: prev ? "↗ " + pct(d.revpar / prev.revpar - 1) : "",
      note: prev ? "vs prior month" : "Period total",
      dest: "financial-performance",
    },
    {
      name: "Verified savings",
      v: money(d.savings),
      icon: ShieldCheck,
      color: "teal",
      line: "#548e79",
      values: cum(verified),
      n: verified.length,
      note: "verified decisions",
      dest: "roi-savings",
    },
    {
      name: "Optimization potential",
      v: money(d.potential),
      icon: Lightbulb,
      color: "ochre",
      line: "#b39159",
      values: cum(est),
      n: est.length,
      note: "open opportunities",
      dest: "global-optimization",
    },
  ];
  return (
    <>
      <PageHead
        title="Executive Overview"
        sub="Financial performance and operational priorities across your property."
      />
      <section className="hero">
        <div className="hero-label">
          <span>
            <Activity size={14} />
          </span>
          {t("Financial snapshot")}
          <i />
          <small>{month()}</small>
        </div>
        <div className="hero-values">
          <div className="big">
            <small>{t("Total revenue")}</small>
            <strong>{money(d.revenue)}</strong>
            {prev && (
              <div>
                <b>
                  <ArrowUpRight size={13} />
                  {pct(d.revenue / prev.revenue - 1)}
                </b>{" "}
                {t("vs prior month")}
              </div>
            )}
          </div>
          <div>
            <small>{t("Operating expenses")}</small>
            <strong>{money(d.expenses)}</strong>
            <div>
              {pct(d.expenses / d.revenue)} {t("of revenue")}
            </div>
          </div>
          <div>
            <small>{t("Gross operating profit")}</small>
            <strong>{money(d.profit)}</strong>
            <div>
              {pct(d.profit / d.revenue)} {t("GOP margin")}
            </div>
          </div>
        </div>
        <Link
          className="hotel-art"
          href="/digital-twin/"
          aria-label={t("Open digital twin")}
        >
          <Elevation />
          <small>
            <Building2 size={10} />
            {num(p.rooms)} {t("rooms")} · {t("Digital Twin")}{" "}
            <ArrowUpRight size={10} />
          </small>
        </Link>
      </section>
      <div className="kpis">
        {cards.map((c) => (
          <Link className="kpi" key={c.name} href={href(c.dest)}>
            <div className="metric-label">
              <span className={"icon-tile " + c.color}>
                <c.icon size={16} />
              </span>
              {t(c.name)}
            </div>
            <div className="kpi-val">
              <strong>{c.v}</strong>
              <Spark v={c.values} color={c.line} />
            </div>
            <div className="metric-foot">
              {c.delta ? (
                <b>{c.delta}</b>
              ) : c.n !== undefined ? (
                <>
                  <i className={c.color} />
                  {num(c.n)}
                </>
              ) : null}
              {t(c.note)}
            </div>
          </Link>
        ))}
      </div>
      <div className="analytics">
        <Trend />
        <section className="panel inbox">
          <Header title="Decision inbox">
            <span className="counter">
              {num(open.length)} {t("pending")}
            </span>
          </Header>
          <div className="inbox-list">
            {open.map((c) => {
              const i = conflicts.indexOf(c),
                Icon = [GitPullRequestArrow, Zap, UsersRound][i % 3];
              return (
                <Link key={c.id} href={"/decision-center/#" + c.id}>
                  <span
                    className={"icon-tile " + ["rose", "ochre", "blue"][i % 3]}
                  >
                    <Icon size={17} />
                  </span>
                  <span>
                    <small className={"priority " + (i === 0 ? "red" : "warn")}>
                      <i />
                      {t(c.severity + " priority")}
                    </small>
                    <strong>{t(c.title)}</strong>
                    <small>
                      {money(c.options[0].gain - c.options[0].cost)}{" "}
                      {t("estimated impact")}
                    </small>
                  </span>
                  <ChevronRight size={14} />
                </Link>
              );
            })}
            {!open.length && (
              <p className="empty">{t("No pending decisions")}</p>
            )}
          </div>
          <FlowLink label="Open decision center" to="/decision-approvals/" />
        </section>
      </div>
      <div className="analytics">
        <DepartmentCosts />
        <section className="panel">
          <Header title="Operational pulse" sub="Capacity and upcoming risks" />
          {[
            {
              icon: DoorOpen,
              k: "Occupied room nights",
              v: num(d.roomNights),
              to: "front-office",
            },
            {
              icon: Layers3,
              k: "GOP per available room",
              v: money(d.goppar, 2),
              to: "financial-performance",
            },
            {
              icon: TriangleAlert,
              k: "Active decision conflicts",
              v: num(open.length),
              to: "conflict-resolution",
            },
            {
              icon: Clock3,
              k: "Upcoming operational risks",
              v: num(open.length),
              to: "predictive-intelligence",
            },
          ].map((x) => (
            <Link key={x.k} className="pulse" href={href(x.to)}>
              <x.icon size={15} />
              {t(x.k)}
              <b>{x.v}</b>
              <ChevronRight size={13} />
            </Link>
          ))}
        </section>
      </div>
      <section className="panel">
        <Header
          title="Recent optimization results"
          sub="Verified outcomes from the savings ledger"
        >
          <Link className="linkbtn" href="/roi-savings/">
            {t("View ledger")}
            <ArrowRight size={13} />
          </Link>
        </Header>
        <div className="recent">
          {verified.map((e) => (
            <div key={e.id}>
              <ShieldCheck size={15} />
              <span>
                {t(e.title)}
                <small>{t(e.department)}</small>
              </span>
              <b>{money(e.value)}</b>
            </div>
          ))}
        </div>
      </section>
      <div className="foot-meta">
        {t(demo ? "Demo snapshot" : "API data")} · {p.name} ·{" "}
        {t(demo ? "No live systems connected" : "Financial performance")}
      </div>
    </>
  );
}
