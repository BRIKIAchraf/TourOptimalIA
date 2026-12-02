"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { tr } from "@/i18n/messages";
import { isStaleAsset, mayReload, reloadGuardKey } from "@/lib/recovery";
export default function ErrorView({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const locale = useStore((s) => s.lang),
    [refreshing, R] = useState(false),
    stale = isStaleAsset(error);
  const t = (s: string) => tr(locale, s);
  useEffect(() => {
    if (!stale) return;
    try {
      if (!mayReload(sessionStorage.getItem(reloadGuardKey), Date.now()))
        return;
      sessionStorage.setItem(reloadGuardKey, String(Date.now()));
      R(true);
      window.location.reload();
    } catch {
      R(false);
    }
  }, [stale]);
  return (
    <section className="panel empty" role="alert">
      <h1>
        {t(
          refreshing
            ? "Refreshing workspace"
            : stale
              ? "Page update required"
              : "Workspace unavailable",
        )}
      </h1>
      <p>
        {t(
          stale
            ? "This workspace needs the latest application files."
            : "The workspace could not be loaded. Try again or reload the page.",
        )}
      </p>
      <div className="row recovery-actions">
        {!stale && (
          <button className="btn primary" onClick={reset}>
            {t("Retry")}
          </button>
        )}
        <button
          className={"btn " + (stale ? "primary" : "")}
          onClick={() => window.location.reload()}
          disabled={refreshing}
        >
          {t("Reload page")}
        </button>
      </div>
    </section>
  );
}
