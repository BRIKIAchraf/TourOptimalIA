"use client";
import { usePathname } from "next/navigation";
import { useHotel } from "./context";
import { pages } from "@/lib/nav";
export default function WorkspaceLoading() {
  const path = usePathname().split("/").filter(Boolean)[0] ?? "",
    { t } = useHotel();
  const page = pages.find((p) => p.id === path);
  return (
    <section
      className="workspace-loading"
      aria-busy="true"
      data-testid="workspace-loading"
    >
      <h1>{t(page?.title ?? "Loading workspace")}</h1>
      <p role="status">{t("Loading workspace")}</p>
      <div className="skeleton" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </section>
  );
}
