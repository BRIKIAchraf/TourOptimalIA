"use client";
import { useState } from "react";
import { useHotel } from "./context";
import { Header, Select } from "./ui";
import type { Day } from "@/lib/model";
const series = [
  ["revenue", "Actual revenue", "#16755e", ""],
  ["expenses", "Operating expenses", "#6488a8", ""],
  ["optimized", "Optimized scenario", "#70a776", "5 4"],
  ["baseline", "Historical baseline", "#9da6a2", "3 4"],
] as const;
export function Spark({ v, color }: { v: number[]; color: string }) {
  const min = Math.min(...v),
    max = Math.max(...v);
  const d = v
    .map(
      (n, i) =>
        2 +
        (65 * i) / Math.max(1, v.length - 1) +
        "," +
        (24 - (18 * (n - min)) / (max - min || 1)),
    )
    .join(" ");
  return (
    <svg className="spark" viewBox="0 0 70 29" aria-hidden="true">
      <polygon points={"2,28 " + d + " 67,28"} fill={color} opacity=".10" />
      <polyline
        points={d}
        fill="none"
        stroke={color}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
export default function Trend() {
  const { data, t, money, date } = useHotel(),
    [interval, I] = useState("Daily"),
    [hide, H] = useState<string[]>([]),
    [index, S] = useState<number | null>(null);
  const points =
    interval === "Daily"
      ? data.days
      : Array.from({ length: Math.ceil(data.days.length / 7) }, (_, i) => {
          const a = data.days.slice(i * 7, i * 7 + 7);
          return {
            day: a[0].day,
            ...Object.fromEntries(
              series.map(([k]) => [k, a.reduce((s, d) => s + d[k], 0)]),
            ),
          } as Day;
        });
  const step = interval === "Daily" ? 10000 : 100000,
    high =
      Math.ceil(
        Math.max(...points.map((d) => Math.max(d.revenue, d.optimized))) / step,
      ) * step,
    low = Math.max(
      0,
      Math.floor(Math.min(...points.map((d) => d.expenses)) / step) * step -
        step,
    ),
    W = 660,
    Y = 184,
    l = 48,
    r = 11,
    top = 11,
    bottom = 27,
    x = (i: number) => l + ((W - l - r) * i) / Math.max(1, points.length - 1),
    y = (n: number) =>
      top + ((high - n) / (high - low || 1)) * (Y - top - bottom),
    line = (k: keyof Day) =>
      points.map((p, i) => (i ? "L" : "M") + x(i) + "," + y(p[k])).join(" ");
  const idx = index == null ? null : Math.min(index, points.length - 1);
  return (
    <section className="panel trend">
      <Header
        title="Financial performance"
        sub="Revenue and operating expense trends"
      >
        <Select
          label="Chart interval"
          value={interval}
          options={["Daily", "Weekly"]}
          change={(v) => {
            I(v);
            S(null);
          }}
        />
      </Header>
      <div className="legend">
        {series.map(([k, name, color, dash]) => (
          <button
            aria-pressed={!hide.includes(k)}
            key={k}
            onClick={() =>
              H((h) =>
                h.includes(k)
                  ? h.filter((v) => v !== k)
                  : h.length < 3
                    ? [...h, k]
                    : h,
              )
            }
          >
            <i
              style={{
                borderColor: color,
                borderTopStyle: dash ? "dashed" : "solid",
              }}
            />
            {t(name)}
          </button>
        ))}
      </div>
      <div
        className="plot"
        tabIndex={0}
        role="group"
        aria-label={t("Inspect chart with arrow keys")}
        onBlur={() => S(null)}
        onKeyDown={(e) => {
          if (["ArrowRight", "ArrowLeft", "Escape"].includes(e.key)) {
            e.preventDefault();
            S(
              e.key === "Escape"
                ? null
                : Math.max(
                    0,
                    Math.min(
                      points.length - 1,
                      (idx ?? 0) + (e.key === "ArrowRight" ? 1 : -1),
                    ),
                  ),
            );
          }
        }}
      >
        <svg
          viewBox={"0 0 " + W + " " + Y}
          preserveAspectRatio="none"
          role="img"
          aria-label={t("Financial performance")}
          onPointerLeave={() => S(null)}
          onPointerMove={(e) => {
            const o = e.currentTarget.getBoundingClientRect();
            S(
              Math.max(
                0,
                Math.min(
                  points.length - 1,
                  Math.round(
                    ((((e.clientX - o.left) * W) / o.width - l) / (W - r - l)) *
                      (points.length - 1),
                  ),
                ),
              ),
            );
          }}
        >
          <defs>
            <linearGradient id="fill" x2="0" y2="1">
              <stop stopColor="#2f967b" stopOpacity=".15" />
              <stop offset="1" stopColor="#2f967b" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {Array.from(
            { length: 1 + Math.round((high - low) / step) },
            (_, i) => low + i * step,
          ).map((v) => (
            <g key={v}>
              <line
                x1={l}
                x2={W - r}
                y1={y(v)}
                y2={y(v)}
                className="gridline"
              />
              <text x={l - 8} y={y(v) + 3} textAnchor="end">
                {money(v, 0, true)}
              </text>
            </g>
          ))}
          {!hide.includes("revenue") && (
            <path
              d={
                line("revenue") +
                "L" +
                x(points.length - 1) +
                "," +
                (Y - bottom) +
                " L" +
                l +
                "," +
                (Y - bottom) +
                " Z"
              }
              fill="url(#fill)"
            />
          )}
          {[...series]
            .reverse()
            .filter(([k]) => !hide.includes(k))
            .map(([k, , clr, dash]) => (
              <path
                key={k}
                d={line(k)}
                stroke={clr}
                fill="none"
                strokeWidth={k === "revenue" ? 2.7 : 1.8}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray={dash}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          {points.map((p, i) =>
            interval === "Weekly" ||
            (i % 5 === 0 && i < points.length - 3) ||
            i === points.length - 1 ? (
              <text
                key={i}
                x={x(i)}
                y={Y - 5}
                textAnchor={
                  i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"
                }
              >
                {date(p.day)}
              </text>
            ) : null,
          )}
          {idx !== null && (
            <line
              x1={x(idx)}
              x2={x(idx)}
              y1={top}
              y2={Y - bottom}
              stroke="#8da397"
              strokeDasharray="3 3"
            />
          )}
        </svg>
        {idx !== null && (
          <div
            className={"tooltip " + (idx > points.length / 2 ? "left" : "")}
            role="status"
          >
            <b>{date(points[idx].day)}</b>
            {series
              .filter(([k]) => !hide.includes(k))
              .map(([k, n]) => (
                <span key={k}>
                  {t(n)} <b>{money(points[idx][k])}</b>
                </span>
              ))}
          </div>
        )}
      </div>
    </section>
  );
}
