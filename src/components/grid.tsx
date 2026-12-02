"use client";
import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Columns3,
  Download,
  Bookmark,
  Check,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useHotel } from "./context";
import { Dialog, Select } from "./ui";
import { download } from "@/lib/csv";
import type { RecordRow } from "@/lib/model";
import { demo } from "@/lib/api";
export interface Col {
  key: string;
  title: string;
  money?: boolean;
  w?: number;
}
type View = {
  q: string;
  filter: string;
  sort: SortingState;
  visibility: Record<string, boolean>;
  sizes: Record<string, number>;
};
const blank: View = { q: "", filter: "", sort: [], visibility: {}, sizes: {} };
export function Grid({
  id,
  rows,
  cols,
  filterKey,
  onOpen,
}: {
  id: string;
  rows: RecordRow[];
  cols: Col[];
  filterKey?: string;
  onOpen?: (row: RecordRow) => void;
}) {
  const { t, p, st, money, num } = useHotel();
  const storage = "tour.view." + p.id + "/" + id;
  const [v, V] = useState<View>(blank),
    [selected, S] = useState<Record<string, boolean>>({}),
    [dialog, D] = useState(false),
    [saved, C] = useState(false),
    [pageIndex, P] = useState(0);
  useEffect(() => {
    try {
      V(JSON.parse(localStorage.getItem(storage) ?? "null") ?? blank);
    } catch {
      V(blank);
    }
    S({});
    P(0);
    C(false);
  }, [storage, st.period]);
  const change = (n: Partial<View>) => {
    V((v) => ({ ...v, ...n }));
    P(0);
    C(false);
  };
  const data = useMemo(
    () =>
      rows.filter(
        (r) =>
          (!filterKey || !v.filter || String(r[filterKey]) === v.filter) &&
          (!v.q ||
            Object.values(r).some((x) =>
              t(String(x))
                .toLocaleLowerCase()
                .includes(v.q.toLocaleLowerCase()),
            )),
      ),
    [rows, v.q, v.filter, filterKey, t],
  );
  const columns = useMemo<ColumnDef<RecordRow>[]>(
    () =>
      cols.map((c) => ({
        id: c.key,
        accessorKey: c.key,
        header: t(c.title),
        size: c.w ?? 122,
        minSize: 75,
        cell: (e) => {
          const val = e.getValue();
          return c.money
            ? money(Number(val))
            : typeof val === "number"
              ? num(val)
              : t(String(val ?? "—"));
        },
      })),
    [cols, t, money, num],
  );
  const max = Math.max(0, Math.ceil(data.length / 8) - 1),
    page = Math.min(max, pageIndex);
  const table = useReactTable({
    data,
    columns,
    getRowId: (r) => r.id,
    state: {
      sorting: v.sort,
      columnSizing: v.sizes,
      columnVisibility: v.visibility,
      rowSelection: selected,
      pagination: { pageIndex: page, pageSize: 8 },
    },
    enableRowSelection: true,
    onRowSelectionChange: S,
    columnResizeMode: "onChange",
    onSortingChange: (fn) =>
      change({ sort: typeof fn === "function" ? fn(v.sort) : fn }),
    onColumnSizingChange: (fn) =>
      V((old) => ({
        ...old,
        sizes: typeof fn === "function" ? fn(old.sizes) : fn,
      })),
    onColumnVisibilityChange: (fn) =>
      change({ visibility: typeof fn === "function" ? fn(v.visibility) : fn }),
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
  });
  const chosen = table.getSelectedRowModel().rows,
    fields = cols.filter((c) => v.visibility[c.key] !== false);
  function csv() {
    const list = chosen.length ? chosen : table.getSortedRowModel().rows;
    download(
      id + "-" + st.period,
      ["Source", "Property", "Period", ...fields.map((c) => t(c.title))],
      list.map((r) => [
        demo ? "Demo" : "API",
        p.name,
        st.period,
        ...fields.map((c) =>
          c.money
            ? money(Number(r.original[c.key]))
            : t(String(r.original[c.key])),
        ),
      ]),
    );
  }
  return (
    <div className="datagrid">
      <div className="gridtools">
        <label className="field-search">
          <Search size={14} />
          <input
            aria-label={t("Search records")}
            placeholder={t("Search records")}
            value={v.q}
            onChange={(e) => change({ q: e.target.value })}
          />
        </label>
        {filterKey && (
          <Select
            label="Filter records"
            value={v.filter}
            options={[
              ["", "All records"],
              ...[...new Set(rows.map((r) => String(r[filterKey])))],
            ]}
            change={(s) => change({ filter: s })}
          />
        )}
        <div className="gridacts">
          <button
            className="ico"
            onClick={() => D(true)}
            title={t("Columns")}
            aria-label={t("Columns")}
          >
            <Columns3 size={15} />
          </button>
          <button
            className="ico"
            aria-label={t("Save view")}
            title={t("Save view")}
            onClick={() => {
              localStorage.setItem(storage, JSON.stringify(v));
              C(true);
            }}
          >
            {saved ? <Check size={15} /> : <Bookmark size={15} />}
          </button>
          <button
            className="ico"
            onClick={csv}
            aria-label={t("Export CSV")}
            title={t("Export CSV")}
          >
            <Download size={15} />
          </button>
        </div>
      </div>
      {chosen.length > 0 && (
        <div className="bulk">
          {num(chosen.length)} {t("selected")}
          <button className="linkbtn" onClick={csv}>
            {t("Export selection")}
          </button>
          <button className="linkbtn" onClick={() => S({})}>
            {t("Clear selection")}
          </button>
        </div>
      )}
      <div className="grid-scroll">
        <table style={{ minWidth: table.getTotalSize() + 34 }}>
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                <th className="checkcol">
                  <input
                    type="checkbox"
                    aria-label={t("Select page")}
                    checked={
                      table.getIsAllPageRowsSelected() && data.length > 0
                    }
                    onChange={table.getToggleAllPageRowsSelectedHandler()}
                  />
                </th>
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    aria-sort={
                      h.column.getIsSorted() === "asc"
                        ? "ascending"
                        : h.column.getIsSorted() === "desc"
                          ? "descending"
                          : "none"
                    }
                    style={{ width: h.getSize() }}
                  >
                    <button onClick={h.column.getToggleSortingHandler()}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      <ArrowUpDown size={10} />
                    </button>
                    <span
                      className="resize"
                      tabIndex={0}
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={
                        t("Resize column") +
                        " " +
                        t(cols.find((c) => c.key === h.id)!.title)
                      }
                      onMouseDown={h.getResizeHandler()}
                      onTouchStart={h.getResizeHandler()}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                          e.preventDefault();
                          change({
                            sizes: {
                              ...v.sizes,
                              [h.id]: Math.max(
                                75,
                                h.getSize() +
                                  (e.key === "ArrowRight" ? 10 : -10),
                              ),
                            },
                          });
                        }
                      }}
                    />
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((r) => (
              <tr key={r.id} data-selected={r.getIsSelected()}>
                <td className="checkcol">
                  <input
                    type="checkbox"
                    aria-label={t("Select row") + " " + r.id}
                    checked={r.getIsSelected()}
                    onChange={r.getToggleSelectedHandler()}
                  />
                </td>
                {r.getVisibleCells().map((c, i) => (
                  <td key={c.id}>
                    {i === 0 && onOpen ? (
                      <button
                        className="cell-link textbrand"
                        onClick={() => onOpen(r.original)}
                      >
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                        <ChevronRight size={12} />
                      </button>
                    ) : (
                      flexRender(c.column.columnDef.cell, c.getContext())
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!data.length && <p className="empty">{t("No matching records")}</p>}
      <div className="gridfoot">
        <span role="status">
          {saved ? t("View saved") : num(data.length) + " " + t("records")}
        </span>
        <div>
          <button
            className="ico"
            disabled={page === 0}
            onClick={() => P(page - 1)}
            aria-label={t("Previous page")}
          >
            <ChevronLeft size={14} />
          </button>
          {data.length ? page + 1 : 0} / {Math.ceil(data.length / 8)}
          <button
            className="ico"
            disabled={page >= max}
            onClick={() => P(page + 1)}
            aria-label={t("Next page")}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
      <Dialog open={dialog} close={() => D(false)} title="Columns">
        <div className="checks">
          {table.getAllLeafColumns().map((c) => (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={c.getIsVisible()}
                disabled={fields.length === 1 && c.getIsVisible()}
                onChange={c.getToggleVisibilityHandler()}
              />
              {t(cols.find((x) => x.key === c.id)!.title)}
            </label>
          ))}
        </div>
      </Dialog>
    </div>
  );
}
