"use client";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ScatterChart,
  Scatter,
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Play, Download, SlidersHorizontal } from "lucide-react";
import { useHotel } from "@/components/context";
import { PageHead, Header, Notice, Badge, Facts, Table } from "@/components/ui";
import { compute, initial, modelNames, type Model } from "@/lib/optimize";
import { download } from "@/lib/csv";
const schema = z.object({
  demand: z.number().int().min(1).max(600),
  capacity: z.number().int().min(0).max(600),
  budget: z.number().min(0).max(200000),
  teams: z.number().int().min(0).max(30),
  weight: z.number().min(0).max(100),
  hours: z.number().min(0.001).max(60),
  days: z.number().int().min(1).max(7),
  staging: z.boolean(),
  target: z.number().min(50).max(100),
  kind: z.enum(modelNames),
  problem: z.enum(["Room readiness", "Peak energy load", "Weekend staffing"]),
});
export default function Studio() {
  const { p, st } = useHotel();
  return <StudioInner key={p.id + st.period} />;
}
function StudioInner() {
  const { p, t, num, money } = useHotel();
  const form = useForm<Model>({
    resolver: zodResolver(schema),
    defaultValues: {
      ...initial,
      demand: Math.round((280 * p.rooms) / 300),
      capacity: Math.round((240 * p.rooms) / 300),
    },
  });
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form;
  const [result, R] = useState<{
      run: ReturnType<typeof compute>;
      config: Model;
      variants: (number | undefined)[];
    } | null>(null),
    [busy, B] = useState(false);
  useEffect(() => {
    const hash = location.hash;
    const prob =
      hash === "#CF-027"
        ? "Peak energy load"
        : hash === "#CF-026"
          ? "Weekend staffing"
          : "Room readiness";
    setValue("problem", prob);
  }, [setValue]);
  const problem = watch("problem");
  useEffect(() => {
    const [a, b] =
      problem === "Room readiness"
        ? [280, 240]
        : problem === "Peak energy load"
          ? [380, 300]
          : [18, 16];
    setValue("demand", Math.round((a * p.rooms) / 300));
    setValue("capacity", Math.round((b * p.rooms) / 300));
  }, [problem, setValue, p]);
  async function run(m: Model) {
    B(true);
    await new Promise((r) => setTimeout(r, 40));
    const res = compute(m);
    R({
      run: res,
      config: { ...m },
      variants: [0.75, 1, 1.25].map((v, i) =>
        i === 1
          ? res.best?.gain
          : compute({ ...m, budget: m.budget * v }).best?.gain,
      ),
    });
    B(false);
  }
  const field = (
    k: "demand" | "capacity" | "budget" | "teams" | "days" | "hours" | "target",
    label: string,
    step = 1,
  ) => (
    <label key={k}>
      {t(label)}
      <input
        type="number"
        step={step}
        aria-invalid={!!errors[k]}
        {...register(k, { valueAsNumber: true })}
      />
      {errors[k] && (
        <small className="red">{t("Value outside model limits")}</small>
      )}
    </label>
  );
  const res = result?.run;
  return (
    <>
      <PageHead
        title="Global Optimization"
        sub="Configure constraints and compare feasible operating plans."
        report={false}
      />
      <div className="grid2">
        <form className="panel" onSubmit={handleSubmit(run)}>
          <Header title="Model configuration">
            <SlidersHorizontal size={17} />
          </Header>
          <div className="fields pad">
            <label>
              {t("Optimization problem")}
              <select {...register("problem")}>
                {["Room readiness", "Peak energy load", "Weekend staffing"].map(
                  (n) => (
                    <option value={n} key={n}>
                      {t(n)}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              {t("Model formulation")}
              <select {...register("kind")}>
                {modelNames.map((n) => (
                  <option key={n} value={n}>
                    {t(n)}
                  </option>
                ))}
              </select>
            </label>
            <h3>{t("Hard constraints")}</h3>
            <div className="pair">
              {field("demand", "Required units")}
              {field("capacity", "Available units")}
              {field("budget", "Cost ceiling (EUR)")}
              {field("teams", "Maximum teams")}
            </div>
            <label className="radio">
              <input type="checkbox" {...register("staging")} />
              {t("Allow staged delivery")}
            </label>
            <h3>{t("Objective weights")}</h3>
            <label>
              {t("Financial contribution")} · {watch("weight")}%
              <input
                type="range"
                min={0}
                max={100}
                {...register("weight", { valueAsNumber: true })}
              />
            </label>
            <p className="muted">
              {t("Service quality")} · {100 - watch("weight")}%
            </p>
            <div className="pair">
              {field("target", "Service target (%)")}
              {field("days", "Planning horizon (days)")}
              {field("hours", "Time limit (seconds)", 0.001)}
            </div>
            <button className="btn primary" disabled={busy}>
              <Play size={14} />
              {t("Run demo optimization")}
            </button>
          </div>
        </form>
        <div className="stack">
          <section className="panel">
            <Header title="Optimization results">
              <Badge tone={res?.best ? "good" : "neutral"}>
                {t(busy ? "Running" : (res?.status ?? "Not run"))}
              </Badge>
            </Header>
            <div className="pad stack">
              <Notice>
                {t(
                  "Local finite search evaluates a bounded integer model. Native solver execution requires a backend.",
                )}
              </Notice>
              {busy && <progress aria-label={t("Running")} />}{" "}
              {!result && !busy && (
                <p className="empty">
                  {t("Run the model to evaluate feasible alternatives.")}
                </p>
              )}
              {result && res && (
                <>
                  <Facts
                    items={[
                      ["Candidates", num(res.evaluated)],
                      ["Elapsed time", num(res.elapsed, 2) + " ms"],
                      ["Optimality gap", res.gap === null ? "—" : "0%"],
                    ]}
                  />
                  <p className="muted">{t(res.reason)}</p>
                  {res.best ? (
                    <div className="recommend">
                      <h3>{t("Selected plan")}</h3>
                      <p>
                        {t("Additional teams")} · {num(res.best.teams)} |{" "}
                        {t("Staged units")} · {num(res.best.staged)}
                      </p>
                      <p>
                        {t("Expected net impact")} <b>{money(res.best.gain)}</b>{" "}
                        · {t("Service quality")} {num(res.best.quality, 1)}%
                      </p>
                    </div>
                  ) : (
                    <Notice tone="warn">
                      {t("No feasible plan within the configured limits.")}
                    </Notice>
                  )}
                  <button
                    className="btn"
                    onClick={() =>
                      download(
                        "optimization-" + p.id,
                        [
                          "Source",
                          "Formulation",
                          "Status",
                          "Candidates",
                          "Elapsed ms",
                          "Gap",
                          "Net EUR",
                        ],
                        [
                          [
                            "Demo local finite search",
                            result.config.kind,
                            res.status,
                            res.evaluated,
                            res.elapsed,
                            res.gap ?? "—",
                            res.best?.gain ?? "—",
                          ],
                        ],
                      )
                    }
                  >
                    <Download size={14} />
                    {t("Export calculation")}
                  </button>
                </>
              )}
            </div>
          </section>
          <section className="panel">
            <Header
              title="Pareto frontier"
              sub="Net financial impact and service quality"
            />
            {res?.frontier.length ? (
              <div className="rechart">
                <ResponsiveContainer>
                  <ScatterChart>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      dataKey="gain"
                      name={t("Net impact")}
                      tickFormatter={(n) => money(n, 0, true)}
                      domain={["auto", "auto"]}
                    />
                    <YAxis
                      dataKey="quality"
                      name={t("Service quality")}
                      type="number"
                      domain={["dataMin - 1", "dataMax + 1"]}
                      unit="%"
                    />
                    <Tooltip />
                    <Scatter data={res.frontier} fill="#348b71" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="empty">
                {t("Feasible alternatives appear after a calculation.")}
              </p>
            )}
          </section>
          {result && (
            <section className="panel">
              <Header title="Budget sensitivity" />
              <Table
                cols={["Cost ceiling", "Expected net impact"]}
                rows={result.variants.map((v, i) => [
                  money(result.config.budget * [0.75, 1, 1.25][i]),
                  v == null ? t("Infeasible") : money(v),
                ])}
              />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
