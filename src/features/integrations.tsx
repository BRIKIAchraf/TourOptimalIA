"use client";
import { useState, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Plug,
  FileSpreadsheet,
  RefreshCw,
  Download,
  Upload,
  Server,
  CheckCircle2,
} from "lucide-react";
import { useHotel } from "@/components/context";
import {
  PageHead,
  Header,
  Tabs,
  Select,
  Notice,
  Table,
  Dialog,
  Badge,
} from "@/components/ui";
import { Grid } from "@/components/grid";
import { download, parseCsv } from "@/lib/csv";
import { mapKeys, validateImport, type Mapping } from "@/lib/imports";
import { api, demo } from "@/lib/api";
const categories = [
  ["pms", "Property management system"],
  ["erp", "Finance & ERP"],
  ["hr", "Human resources system"],
  ["pos", "Point of sale"],
  ["cmms", "Maintenance system"],
  ["bms", "Building energy system"],
  ["api", "REST API"],
  ["webhook", "Webhooks"],
];
const connection = z.object({
  id: z.string(),
  name: z.string(),
  state: z.enum(["Connected", "Disconnected", "Syncing", "Error"]),
  lastSync: z.string().datetime().nullable(),
  quality: z.number().min(0).max(1).nullable(),
});
const sync = z.object({
  id: z.string(),
  source: z.string(),
  time: z.string(),
  status: z.string(),
});
export default function Integrations() {
  const { p, portfolio, st, t, num, pct } = useHotel(),
    [tab, T] = useState("Connections"),
    [inspect, I] = useState(""),
    [test, S] = useState(""),
    [busy, B] = useState(false),
    qc = useQueryClient();
  const ctx = { tenant: portfolio.tenant, property: p.id },
    scope = ["integrations", portfolio.tenant, p.id];
  const q = useQuery({
    queryKey: scope,
    queryFn: ({ signal }) =>
      api("/integrations", ctx, z.array(connection), { signal }),
    enabled: !demo,
  });
  const history = useQuery({
    queryKey: [...scope, "history"],
    queryFn: ({ signal }) =>
      api("/integrations/history", ctx, z.array(sync), { signal }),
    enabled: !demo && tab === "Sync history",
  });
  const data = demo
    ? categories.map(([id, name]) => ({
        id,
        name,
        state: "Disconnected",
        quality: null,
        lastSync: null,
      }))
    : (q.data ?? []);
  const c = data.find((x) => x.id === inspect);
  const date = (s: string) =>
    new Intl.DateTimeFormat(st.lang, {
      dateStyle: "short",
      timeStyle: "short",
    }).format(new Date(s));
  async function check(id: string) {
    B(true);
    S("");
    try {
      if (demo) {
        S("No backend endpoint configured.");
        return;
      }
      const r = await api(
        "/integrations/" + encodeURIComponent(id) + "/test",
        ctx,
        z.object({ confirmed: z.boolean() }),
        { method: "POST" },
      );
      S(
        r.confirmed
          ? "Connection confirmed by backend."
          : "Connection was not confirmed.",
      );
      await qc.invalidateQueries({ queryKey: scope });
    } catch {
      S("Request failed. Try again.");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <PageHead
        title="Data Integrations"
        sub="Inspect source connections, validate imports and monitor freshness."
        report={false}
      />
      <div className="toolbar">
        <Tabs
          value={tab}
          change={T}
          options={["Connections", "Spreadsheet import", "Sync history"]}
        />
        <small className="muted">
          {num(data.filter((c) => c.state === "Connected").length)}{" "}
          {t("confirmed connections")}
        </small>
      </div>
      {tab === "Connections" ? (
        <section className="panel">
          <Header title="Connection registry">
            <Plug size={17} />
          </Header>
          {q.error ? (
            <div className="pad">
              <Notice tone="warn">
                {t("Request failed. Try again.")}
                <button className="linkbtn" onClick={() => void q.refetch()}>
                  {t("Retry")}
                </button>
              </Notice>
            </div>
          ) : !demo && q.isLoading ? (
            <p className="empty">{t("Loading")}</p>
          ) : (
            <Table
              cols={["Source", "Status", "Last sync", "Data quality", "Action"]}
              rows={data.map((i) => [
                <span className="asset-name" key={i.id}>
                  <Server size={15} />
                  {t(i.name)}
                </span>,
                <Badge
                  key="s"
                  tone={i.state === "Connected" ? "good" : "neutral"}
                >
                  {t(i.state)}
                </Badge>,
                i.lastSync ? date(i.lastSync) : t("Never"),
                i.quality != null ? pct(i.quality) : "—",
                <button
                  className="linkbtn"
                  key="a"
                  onClick={() => {
                    I(i.id);
                    S("");
                  }}
                >
                  {t("Inspect")}
                </button>,
              ])}
            />
          )}
        </section>
      ) : tab === "Spreadsheet import" ? (
        <Importer key={p.id + st.period} />
      ) : (
        <section className="panel">
          <Header title="Synchronization history">
            <button
              className="btn"
              onClick={() => {
                if (!demo) void history.refetch();
                else S("Demo snapshot");
              }}
            >
              <RefreshCw size={13} />
              {t("Refresh")}
            </button>
          </Header>
          {history.error ? (
            <p className="empty">{t("Request failed. Try again.")}</p>
          ) : history.isLoading ? (
            <p className="empty">{t("Loading")}</p>
          ) : history.data?.length ? (
            <Table
              cols={["Source", "Time", "Status"]}
              rows={history.data.map((h) => [h.source, date(h.time), h.status])}
            />
          ) : (
            <p className="empty">
              {t("No synchronization events")}
              {test === "Demo snapshot" ? " · " + t(test) : ""}
            </p>
          )}
        </section>
      )}
      <Dialog open={!!c} close={() => I("")} title={c?.name ?? "Connection"}>
        <div className="stack">
          <Notice>
            {t(c?.state ?? "Disconnected")} ·{" "}
            {t("Backend confirmation required")}
          </Notice>
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => c && void check(c.id)}
          >
            <Plug size={14} />
            {t(busy ? "Testing" : "Test connection")}
          </button>
          {test && <p role="status">{t(test)}</p>}
        </div>
      </Dialog>
    </>
  );
}
function Importer() {
  const { p, st, t, num } = useHotel(),
    file = useRef<HTMLInputElement>(null),
    [raw, R] = useState<string[][]>([]),
    [msg, M] = useState(""),
    [name, N] = useState(""),
    [busy, B] = useState(false),
    [done, U] = useState(false),
    [mapping, S] = useState<Mapping>({ identifier: 0, date: 1, amount: 2 });
  const mapped = validateImport(raw.slice(1), mapping),
    valid = mapped.filter((r) => r.status === "Valid").length;
  async function read(f: File) {
    B(true);
    M("");
    R([]);
    N(f.name);
    U(false);
    try {
      if (f.size > 5 * 1024 * 1024) throw Error("File exceeds 5 MB.");
      let matrix: string[][];
      if (/\.csv$/i.test(f.name)) matrix = parseCsv(await f.text());
      else if (/\.xlsx$/i.test(f.name)) {
        const x = await import("read-excel-file");
        matrix = (await x.default(f)).map((row) =>
          row.map((cell) =>
            cell instanceof Date
              ? cell.toISOString().slice(0, 10)
              : String(cell ?? ""),
          ),
        );
      } else throw Error("Choose a CSV or XLSX file.");
      if ((matrix[0]?.length ?? 0) < 3 || matrix.length < 2)
        throw Error("Expected a header and three columns.");
      if (matrix.length > 10001) throw Error("Maximum 10,000 records.");
      R(matrix);
      S({ identifier: 0, date: 1, amount: 2 });
    } catch (e) {
      M(e instanceof Error ? e.message : "Import failed");
    } finally {
      B(false);
    }
  }
  function stage() {
    try {
      localStorage.setItem(
        "tour.import." + p.id + "/" + st.period,
        JSON.stringify({
          name,
          mapping,
          rows: mapped.map((r) => ({
            id: r.key,
            date: r.date,
            value: r.amount,
          })),
        }),
      );
      U(true);
      M("Records staged on this device.");
    } catch {
      M("Local storage is full.");
    }
  }
  return (
    <section className="panel">
      <Header
        title="Spreadsheet import"
        sub="Map and validate CSV or Excel records before staging."
      >
        <button
          className="btn"
          onClick={() =>
            download(
              "import-template",
              ["id", "date", "amount"],
              [["ROOM-101", st.period + "-01", 128.5]],
            )
          }
        >
          <Download size={14} />
          {t("Template")}
        </button>
      </Header>
      <div className="pad stack">
        <div className="upload">
          <FileSpreadsheet size={25} />
          <b>{name || t("Choose a spreadsheet")}</b>
          <small>CSV / XLSX · 5 MB</small>
          <input
            ref={file}
            aria-label={t("Upload spreadsheet")}
            type="file"
            accept=".csv,.xlsx"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void read(f);
              e.target.value = "";
            }}
          />
          <button
            className="btn"
            disabled={busy}
            onClick={() => file.current?.click()}
          >
            <Upload size={14} />
            {t(busy ? "Loading" : "Browse files")}
          </button>
        </div>
        {msg && <Notice tone={done ? "good" : "warn"}>{t(msg)}</Notice>}
        {raw.length > 0 && (
          <>
            <div className="fields map-fields">
              {mapKeys.map((k, i) => (
                <label key={k}>
                  {t(["Record identifier", "Date (ISO)", "Numeric value"][i])}
                  <Select
                    label={k}
                    value={String(mapping[k])}
                    change={(v) => {
                      S({ ...mapping, [k]: +v });
                      U(false);
                      M("");
                    }}
                    options={raw[0].map((v, i) => [
                      String(i),
                      v || String(i + 1),
                    ])}
                  />
                </label>
              ))}
            </div>
            <Grid
              id="import-preview"
              rows={mapped}
              cols={[
                { key: "row", title: "Row", w: 65 },
                { key: "key", title: "Record identifier" },
                { key: "date", title: "Date" },
                { key: "amount", title: "Numeric value" },
                { key: "status", title: "Validation" },
              ]}
              filterKey="status"
            />
            <div className="toolbar">
              <span>
                {num(valid)} / {num(mapped.length)} {t("valid records")}
              </span>
              <button
                className="btn primary"
                disabled={
                  done ||
                  !mapped.length ||
                  valid !== mapped.length ||
                  new Set(Object.values(mapping)).size !== 3
                }
                onClick={stage}
              >
                <CheckCircle2 size={14} />
                {t("Stage validated records")}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
