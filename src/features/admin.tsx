"use client";
import { useState } from "react";
import { useHotel } from "@/components/context";
import {
  Header,
  PageHead,
  Table,
  Facts,
  Tabs,
  Select,
  Notice,
} from "@/components/ui";
import { Preferences } from "@/components/shell";
import { Grid } from "@/components/grid";
import { Download, FileChartColumnIncreasing } from "lucide-react";
import { periods, rates } from "@/lib/model";
import { snapshot } from "@/lib/demo";
import { download } from "@/lib/csv";
import { demo } from "@/lib/api";
import Link from "next/link";
export default function Admin({ section }: { section: string }) {
  const {
    t,
    st,
    portfolio,
    p,
    data,
    money,
    num,
    pct,
    conflicts,
    review,
    month,
  } = useHotel();
  const [windowDays, W] = useState("7"),
    [msg, M] = useState("");
  if (section === "settings")
    return (
      <>
        <PageHead
          title="Settings"
          sub="Manage display preferences and property context."
          report={false}
        />
        <div className="grid2">
          <section className="panel">
            <Header title="Workspace preferences" />
            <div className="pad stack">
              <Preferences />
              <label>{t("Appearance")}</label>
              <Tabs
                value={st.theme === "light" ? "Light" : "Dark"}
                change={(s) =>
                  st.set("theme", s === "Light" ? "light" : "dark")
                }
                options={["Light", "Dark"]}
              />
              <Notice>
                {t("Illustrative exchange rate")} · 1 EUR ={" "}
                {num(rates[st.currency], 2)} {st.currency}
              </Notice>
            </div>
          </section>
          <section className="panel">
            <Header title="Property context" />
            <Table
              cols={["Property", "Property group", "City", "Rooms"]}
              rows={portfolio.properties.map((x) => [
                x.name,
                x.group,
                x.city,
                num(x.rooms),
              ])}
            />
          </section>
        </div>
      </>
    );
  if (section === "audit-logs") {
    const events = conflicts
      .flatMap((c) =>
        review(c.id).history.map((h) => ({
          id: h.id,
          decision: c.title,
          action: h.action,
          owner: h.role,
          note: h.note,
          time: new Intl.DateTimeFormat(st.lang, {
            dateStyle: "short",
            timeStyle: "short",
          }).format(new Date(h.date)),
          stamp: h.date,
        })),
      )
      .sort((a, b) => b.stamp.localeCompare(a.stamp));
    return (
      <>
        <PageHead
          title="Audit Logs"
          sub="Follow approval history and comments for this property."
          report={false}
        />
        <section className="panel">
          <Header title="Decision activity" />
          <Grid
            id="audit"
            rows={events}
            cols={[
              { key: "time", title: "Time" },
              { key: "decision", title: "Decision", w: 190 },
              { key: "action", title: "Action" },
              { key: "owner", title: "Role" },
              { key: "note", title: "Comment" },
            ]}
            filterKey="action"
          />
        </section>
      </>
    );
  }
  if (section === "reports") {
    const exportFile = (kind: string) => {
      const cv = (v: number) => Number((v * rates[st.currency]).toFixed(2)),
        ctx = [demo ? "Demo" : "API", p.name, st.currency];
      if (kind === "Annual financial report") {
        download(
          "annual-2026-" + p.id,
          [
            "Source",
            "Property",
            "Currency",
            "Month",
            "Revenue",
            "Expenses",
            "GOP",
            "Coverage",
          ],
          Array.from({ length: 12 }, (_, i) => {
            const m = "2026-" + String(i + 1).padStart(2, "0"),
              available = periods.find((x) => x === m);
            const ds =
              demo && available
                ? snapshot(p, available)
                : m === st.period
                  ? data
                  : null;
            return [
              ...ctx,
              m,
              ds ? cv(ds.revenue) : "",
              ds ? cv(ds.expenses) : "",
              ds ? cv(ds.profit) : "",
              ds ? "Recorded" : "Unavailable",
            ];
          }),
        );
      } else if (kind === "Savings ledger") {
        download(
          "savings-" + p.id,
          [
            "Source",
            "Property",
            "Currency",
            "Period",
            "ID",
            "Department",
            "State",
            "Value",
          ],
          data.ledger.map((l) => [
            ...ctx,
            st.period,
            l.id,
            t(l.department),
            t(l.state),
            cv(l.value),
          ]),
        );
      } else
        download(
          "daily-" + p.id,
          [
            "Source",
            "Property",
            "Currency",
            "Period",
            "Day",
            "Revenue",
            "Expenses",
            "Baseline",
          ],
          data.days.map((d) => [
            ...ctx,
            st.period,
            d.day,
            cv(d.revenue),
            cv(d.expenses),
            cv(d.baseline),
          ]),
        );
      M(kind);
    };
    return (
      <>
        <PageHead
          title="Reports"
          sub="Export executive, financial and savings reports for your property."
          report={false}
        />
        <section className="panel">
          <Header title="Report library" />
          {[
            "Daily financials",
            "Savings ledger",
            "Annual financial report",
          ].map((k) => (
            <div className="report-row" key={k}>
              <FileChartColumnIncreasing size={19} />
              <span>
                <b>{t(k)}</b>
                <small>
                  {k === "Annual financial report" ? "2026" : month()} ·{" "}
                  {p.name}
                </small>
              </span>
              <button className="btn" onClick={() => exportFile(k)}>
                <Download size={14} />
                {t("Download CSV")}
              </button>
            </div>
          ))}
          {msg && (
            <p className="pad green" role="status">
              {t("Report exported")} · {t(msg)}
            </p>
          )}
        </section>
      </>
    );
  }
  const win = data.days.slice(-Number(windowDays)),
    avg = win.reduce((a, d) => a + d.occupied, 0) / win.length,
    sigma = Math.sqrt(
      win.reduce((a, d) => a + (d.occupied - avg) ** 2, 0) / win.length,
    ),
    forecast = Math.round(avg);
  const nextDates = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(st.lang, {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(2026, Number(st.period.slice(-2)), i + 1))),
  );
  return (
    <>
      <PageHead
        title="Predictive Intelligence"
        sub="Inspect demand forecasts, uncertainty and upcoming operating risks."
        report={false}
      />
      <div className="stack">
        <section className="panel">
          <Header
            title="Seven-day occupancy outlook"
            sub="Moving average with one historical standard deviation."
          >
            <Select
              label="Observation window"
              value={windowDays}
              change={W}
              options={["7", "14", "21"]}
            />
          </Header>
          <Facts
            items={[
              ["Forecast rooms", num(forecast)],
              ["Occupancy rate", pct(avg / p.rooms)],
              ["Lower estimate", num(Math.max(0, Math.floor(avg - sigma)))],
              [
                "Upper estimate",
                num(Math.min(p.rooms, Math.ceil(avg + sigma))),
              ],
            ]}
          />
          <Table
            cols={[
              "Date",
              "Forecast rooms",
              "Lower estimate",
              "Upper estimate",
            ]}
            rows={nextDates.map((d) => [
              d,
              num(forecast),
              num(Math.max(0, Math.floor(avg - sigma))),
              num(Math.min(p.rooms, Math.ceil(avg + sigma))),
            ])}
          />
        </section>
        <section className="panel">
          <Header title="Upcoming operational risks" />
          <Table
            cols={[
              "Decision",
              "Severity",
              "Estimated impact",
              "Decision owner",
            ]}
            rows={conflicts
              .filter((c) => review(c.id).status === "Pending")
              .map((c) => [
                <Link
                  className="linkbtn"
                  key={c.id}
                  href={"/conflict-resolution/#" + c.id}
                >
                  {t(c.title)}
                </Link>,
                t(c.severity),
                money(c.options[0].gain - c.options[0].cost),
                c.owner,
              ])}
          />
        </section>
      </div>
    </>
  );
}
