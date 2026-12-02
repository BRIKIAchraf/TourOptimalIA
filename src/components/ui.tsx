"use client";
import * as D from "@radix-ui/react-dialog";
import {
  X,
  ChevronDown,
  CalendarDays,
  Download,
  Check,
  FileText,
  ArrowRight,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useHotel } from "./context";
import { periods, rates } from "@/lib/model";
import { dateOf } from "@/lib/demo";
import { download } from "@/lib/csv";
import { demo } from "@/lib/api";
export function Dialog({
  open,
  close,
  title,
  children,
  wide = false,
}: {
  open: boolean;
  close: () => void;
  title: string;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const { t } = useHotel();
  return (
    <D.Root
      open={open}
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <D.Portal>
        <D.Overlay className="overlay" />
        <D.Content
          className={"dialog " + (wide ? "wide" : "")}
          aria-describedby={undefined}
        >
          <div className="dialog-head">
            <D.Title>{t(title)}</D.Title>
            <D.Close className="ico" aria-label={t("Close")}>
              <X size={18} />
            </D.Close>
          </div>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
export function Select({
  value,
  change,
  options,
  label,
}: {
  value: string;
  change: (v: string) => void;
  options: (string | [string, string])[];
  label: string;
}) {
  const { t } = useHotel();
  return (
    <span className="select">
      <select
        aria-label={t(label)}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((o) => {
          const [v, k] = typeof o === "string" ? [o, o] : o;
          return (
            <option key={v} value={v}>
              {t(k)}
            </option>
          );
        })}
      </select>
      <ChevronDown size={12} />
    </span>
  );
}
export const Badge = ({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: string;
}) => <span className={"badge " + tone}>{children}</span>;
export function Header({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children?: React.ReactNode;
}) {
  const { t } = useHotel();
  return (
    <div className="panel-head">
      <div>
        <h2>{t(title)}</h2>
        {sub && <p>{t(sub)}</p>}
      </div>
      {children}
    </div>
  );
}
export function PageHead({
  title,
  sub,
  report = true,
}: {
  title: string;
  sub: string;
  report?: boolean;
}) {
  const { t, p, st, month, data } = useHotel(),
    [open, O] = useState(""),
    [kind, K] = useState("Executive summary");
  const { lang, period, currency } = st;
  const range = new Intl.DateTimeFormat(lang, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .formatRange(dateOf(period), dateOf(period, data.days.length))
    .replace(/[\s\u2009\u202f]+/g, " ");
  function exportReport() {
    const m = (n: number) => Math.round(n * rates[currency] * 100) / 100;
    const prefix = [demo ? "Demo" : "API", p.name, period, currency];
    const head = ["Source", "Property", "Period", "Currency"];
    if (kind === "Daily financials")
      download(
        "daily-" + p.id + "-" + period,
        [
          ...head,
          "Day",
          "Revenue",
          "Operating expenses",
          "Optimized",
          "Baseline",
        ],
        data.days.map((d) => [
          ...prefix,
          d.day,
          m(d.revenue),
          m(d.expenses),
          m(d.optimized),
          m(d.baseline),
        ]),
      );
    else if (kind === "Savings ledger")
      download(
        "savings-" + p.id + "-" + period,
        [...head, "Decision", "Status", "Amount"],
        data.ledger.map((d) => [...prefix, t(d.title), t(d.state), m(d.value)]),
      );
    else
      download(
        "executive-" + p.id + "-" + period,
        [
          ...head,
          "Revenue",
          "Operating expenses",
          "Gross operating profit",
          "Verified savings",
          "Potential",
          "Occupancy %",
          "RevPAR",
          "GOPPAR",
        ],
        [
          [
            ...prefix,
            m(data.revenue),
            m(data.expenses),
            m(data.profit),
            m(data.savings),
            m(data.potential),
            Number((data.occupancy * 100).toFixed(2)),
            m(data.revpar),
            m(data.goppar),
          ],
        ],
      );
    O("");
  }
  return (
    <>
      <div className="page-head">
        <div>
          <div className="title-line">
            <h1>{t(title)}</h1>
            <span className="source-tag">
              <i />
              {t(demo ? "Demo data" : "API data")}
            </span>
          </div>
          <p>{t(sub)}</p>
        </div>
        <div className="actions">
          <button className="btn" onClick={() => O("date")}>
            <CalendarDays size={14} />
            {range}
            <ChevronDown size={12} />
          </button>
          {report && (
            <button className="btn primary" onClick={() => O("export")}>
              <Download size={14} />
              {t("Export report")}
            </button>
          )}
        </div>
      </div>
      <Dialog
        open={open === "date"}
        close={() => O("")}
        title="Reporting period"
      >
        <div className="menu-list">
          {periods.map((m) => (
            <button
              key={m}
              onClick={() => {
                st.set("period", m);
                O("");
              }}
            >
              <CalendarDays size={16} />
              {month(m)}
              {m === period && <Check size={15} />}
            </button>
          ))}
        </div>
      </Dialog>
      <Dialog
        open={open === "export"}
        close={() => O("")}
        title="Export report"
      >
        <p className="muted">
          {p.name} · {month()}
        </p>
        <div className="menu-list">
          {["Executive summary", "Daily financials", "Savings ledger"].map(
            (x) => (
              <button key={x} aria-pressed={kind === x} onClick={() => K(x)}>
                <FileText size={16} />
                {t(x)}
                {kind === x && <Check size={15} />}
              </button>
            ),
          )}
        </div>
        <div className="dialog-foot">
          <small>CSV · {currency}</small>
          <button className="btn primary" onClick={exportReport}>
            <Download size={14} />
            {t("Download CSV")}
          </button>
        </div>
      </Dialog>
    </>
  );
}
export function FlowLink({ to, label }: { to: string; label: string }) {
  const { t } = useHotel();
  return (
    <Link className="panel-link" href={to}>
      {t(label)}
      <ArrowRight size={14} />
    </Link>
  );
}
export function Tabs({
  options,
  value,
  change,
}: {
  options: string[];
  value: string;
  change: (v: string) => void;
}) {
  const { t } = useHotel();
  return (
    <div className="tabs">
      {options.map((o) => (
        <button key={o} aria-pressed={value === o} onClick={() => change(o)}>
          {t(o)}
        </button>
      ))}
    </div>
  );
}
export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  const { t } = useHotel();
  return (
    <div
      className="facts"
      style={{ "--cols": Math.min(4, items.length) } as React.CSSProperties}
    >
      {items.map(([k, v]) => (
        <div key={k}>
          <small>{t(k)}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Table({
  cols,
  rows,
}: {
  cols: string[];
  rows: React.ReactNode[][];
}) {
  const { t } = useHotel();
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {cols.map((k) => (
              <th key={k}>{t(k)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((v, j) => (
                <td key={j}>{typeof v === "string" ? t(v) : v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Notice({
  children,
  tone = "plain",
}: {
  children: React.ReactNode;
  tone?: string;
}) {
  return (
    <div role="status" className={"notice " + tone}>
      {children}
    </div>
  );
}
