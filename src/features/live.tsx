"use client";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { useHotel } from "@/components/context";
import { PageHead, Header, Notice } from "@/components/ui";
import { Grid } from "@/components/grid";
import { api } from "@/lib/api";
import { pages } from "@/lib/nav";
const dataset = z.object({
  title: z.string(),
  columns: z.array(
    z.object({
      key: z.string(),
      title: z.string(),
      money: z.boolean().optional(),
    }),
  ),
  rows: z.array(
    z.object({ id: z.string() }).catchall(z.union([z.string(), z.number()])),
  ),
});
export default function Live({ section }: { section: string }) {
  const { p, portfolio, st, t } = useHotel();
  const q = useQuery({
    queryKey: ["feature", portfolio.tenant, p.id, st.period, section],
    queryFn: ({ signal }) =>
      api(
        "/workspaces/" +
          encodeURIComponent(section) +
          "?period=" +
          encodeURIComponent(st.period),
        { property: p.id, tenant: portfolio.tenant },
        dataset,
        { signal },
      ),
  });
  return (
    <>
      <PageHead
        title={pages.find((x) => x.id === section)!.title}
        sub={p.name}
        report={false}
      />
      <section className="panel">
        <Header title={q.data?.title ?? "Operational records"} />
        {q.isLoading ? (
          <p className="empty">{t("Loading")}</p>
        ) : q.error ? (
          <div className="pad">
            <Notice>
              {t("Request failed. Try again.")}{" "}
              <button className="linkbtn" onClick={() => void q.refetch()}>
                {t("Retry")}
              </button>
            </Notice>
          </div>
        ) : q.data ? (
          <Grid id={section} cols={q.data.columns} rows={q.data.rows} />
        ) : null}
      </section>
    </>
  );
}
