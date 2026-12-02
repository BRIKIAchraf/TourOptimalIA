"use client";
import { useState } from "react";
import { useHotel } from "@/components/context";
import { PageHead, Header, Facts, Table, Notice, Tabs } from "@/components/ui";
import { Grid } from "@/components/grid";
import Trend from "@/components/trend";
import { budget } from "@/lib/operations";
import { sumLedger } from "@/lib/demo";
export function Bridge({
  steps,
}: {
  steps: { label: string; value: number; total?: boolean }[];
}) {
  const { t, money } = useHotel();
  let previous = 0;
  const vals = steps.map((s) => {
    const start = s.total ? 0 : previous,
      end = start + s.value;
    previous = end;
    return { ...s, start, end };
  });
  const low = Math.min(0, ...vals.flatMap((s) => [s.start, s.end])),
    high = Math.max(0, ...vals.flatMap((s) => [s.start, s.end])),
    span = high - low || 1;
  return (
    <div className="bridge">
      {vals.map((s) => (
        <div className="bridge-row" key={s.label}>
          <span>{t(s.label)}</span>
          <i>
            <b
              className={s.total ? "total" : s.value < 0 ? "neg" : ""}
              style={{
                left: (100 * (Math.min(s.start, s.end) - low)) / span + "%",
                width: Math.max(0.6, (100 * Math.abs(s.value)) / span) + "%",
              }}
            />
          </i>
          <strong>{money(s.value)}</strong>
        </div>
      ))}
    </div>
  );
}
export default function Finance({ roi = false }: { roi?: boolean }) {
  const { data, previous, p, money, pct, t, st } = useHotel();
  const [tab, S] = useState("Department budgets");
  const verified = sumLedger(data.ledger, "Verified"),
    implementation = Math.round(4100 * p.factor),
    subscription = Math.round(1900 * p.factor),
    fee = Math.round(verified * 0.06),
    total = implementation + subscription + fee,
    net = verified - total;
  const b = budget(data);
  return (
    <>
      <PageHead
        title={roi ? "ROI & Savings" : "Financial Performance"}
        sub={
          roi
            ? "Track realized savings, fees and the return on implementation."
            : "Review profitability, cost centers and budget variance."
        }
      />
      <div className="stack">
        {roi ? (
          <>
            <section className="panel">
              <Header
                title="Savings reconciliation"
                sub="Verified savings and projected opportunities are tracked separately."
              />
              <Facts
                items={[
                  ["Verified savings", money(verified)],
                  ["Estimated savings", money(data.potential)],
                  ["Net financial impact", money(net)],
                  ["Return on investment", pct(net / total)],
                ]}
              />
              <Bridge
                steps={[
                  { label: "Verified savings", value: verified, total: true },
                  { label: "Implementation costs", value: -implementation },
                  { label: "Subscription costs", value: -subscription },
                  { label: "Performance commission", value: -fee },
                  { label: "Net financial impact", value: net, total: true },
                ]}
              />
              <div className="pad">
                <Notice>
                  {t("Commission basis")} · 6% × {money(verified)} ={" "}
                  {money(fee)} · {t("Payback period")}{" "}
                  {new Intl.NumberFormat(st.lang, {
                    maximumFractionDigits: 1,
                  }).format((total / verified) * data.days.length)}{" "}
                  {t("days")}
                </Notice>
              </div>
            </section>
            <section className="panel">
              <Header
                title="Savings ledger"
                sub="Each decision is counted once."
              />
              <Grid
                id="savings"
                rows={data.ledger.map((x) => ({ ...x }))}
                cols={[
                  { key: "id", title: "Decision" },
                  { key: "title", title: "Optimization", w: 185 },
                  { key: "department", title: "Department" },
                  { key: "state", title: "Status" },
                  { key: "value", title: "Financial impact", money: true },
                ]}
                filterKey="state"
              />
            </section>
            <section className="panel">
              <Header title="Savings by department" />
              <Table
                cols={["Department", "Verified savings", "Estimated savings"]}
                rows={[...new Set(data.ledger.map((x) => x.department))].map(
                  (d) => [
                    t(d),
                    money(
                      sumLedger(
                        data.ledger.filter((x) => x.department === d),
                        "Verified",
                      ),
                    ),
                    money(
                      sumLedger(
                        data.ledger.filter((x) => x.department === d),
                        "Estimated",
                      ),
                    ),
                  ],
                )}
              />
            </section>
          </>
        ) : (
          <>
            <section className="panel">
              <Header title="Profit and loss" />
              <Facts
                items={[
                  ["Total revenue", money(data.revenue)],
                  ["Operating expenses", money(data.expenses)],
                  ["Gross operating profit", money(data.profit)],
                  ["GOP margin", pct(data.profit / data.revenue)],
                ]}
              />
              <Bridge
                steps={[
                  { label: "Total revenue", value: data.revenue, total: true },
                  { label: "Operating expenses", value: -data.expenses },
                  {
                    label: "Gross operating profit",
                    value: data.profit,
                    total: true,
                  },
                ]}
              />
            </section>
            <Trend />
            <section className="panel">
              <Header title="Financial analysis">
                <Tabs
                  options={[
                    "Department budgets",
                    "Cash flow",
                    "Capital expenditure",
                  ]}
                  value={tab}
                  change={S}
                />
              </Header>
              {tab === "Department budgets" ? (
                <Grid
                  id="budget"
                  rows={b.map((x) => ({ ...x, variance: x.budget - x.actual }))}
                  cols={[
                    { key: "name", title: "Cost center", w: 165 },
                    { key: "actual", title: "Operating expenses", money: true },
                    { key: "budget", title: "Budget", money: true },
                    { key: "variance", title: "Budget variance", money: true },
                  ]}
                />
              ) : tab === "Cash flow" ? (
                <Table
                  cols={["Period", "Receipts", "Payments", "Operating balance"]}
                  rows={Array.from(
                    { length: Math.ceil(data.days.length / 7) },
                    (_, i) => {
                      const ds = data.days.slice(i * 7, i * 7 + 7),
                        r = ds.reduce((a, x) => a + x.revenue, 0),
                        e = ds.reduce((a, x) => a + x.expenses, 0);
                      return [
                        String(ds[0].day) + "–" + ds.at(-1)!.day,
                        money(r),
                        money(e),
                        money(r - e),
                      ];
                    },
                  )}
                />
              ) : (
                <Table
                  cols={["Investment", "Budget", "Status"]}
                  rows={[
                    [t("HVAC controls"), money(24800 * p.factor), "Proposed"],
                    [
                      t("Laundry equipment"),
                      money(17300 * p.factor),
                      "Proposed",
                    ],
                  ]}
                />
              )}
            </section>
          </>
        )}
        {previous && (
          <section className="panel">
            <Header title="Baseline comparison" />
            <Table
              cols={["Metric", "Prior month", "Selected period", "Variance"]}
              rows={(
                [
                  ["Total revenue", data.revenue, previous.revenue],
                  ["Gross operating profit", data.profit, previous.profit],
                  ["Verified savings", verified, previous.savings],
                ] as const
              ).map(([k, a, b]) => [t(k), money(b), money(a), money(a - b)])}
            />
          </section>
        )}
      </div>
    </>
  );
}
