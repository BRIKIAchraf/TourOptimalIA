"use client";
import {
  useState,
  useMemo,
  useEffect,
  useRef,
  createContext,
  useContext,
} from "react";
import {
  QueryClientProvider,
  QueryClient,
  useQuery,
} from "@tanstack/react-query";
import { NextIntlClientProvider, useFormatter } from "next-intl";
import { useStore, emptyReview } from "@/lib/store";
import {
  demo,
  demoBundle,
  demoPortfolio,
  loadBundle,
  loadPortfolio,
  HttpError,
  type Portfolio,
  type Bundle,
} from "@/lib/api";
import { rates, type Property } from "@/lib/model";
import { tr } from "@/i18n/messages";
import { dateOf } from "@/lib/demo";
const Context = createContext<{
  p: Property;
  portfolio: Portfolio;
  bundle: Bundle;
} | null>(null);
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30000,
            retry: (n, e) =>
              n < 2 && (!(e instanceof HttpError) || e.status >= 500),
          },
        },
      }),
  );
  const { lang, theme } = useStore();
  useEffect(() => {
    void useStore.persist.rehydrate();
    document.documentElement.dataset.hydrated = "true";
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);
  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider
        locale={lang}
        messages={{}}
        timeZone="Europe/Paris"
      >
        <Scope>{children}</Scope>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}
function Scope({ children }: { children: React.ReactNode }) {
  const { property, period } = useStore();
  const portfolio = useQuery({
    queryKey: ["portfolio"],
    queryFn: ({ signal }) => loadPortfolio(signal),
    enabled: !demo,
  });
  const pf = demo ? demoPortfolio : portfolio.data;
  const p = pf?.properties.find((x) => x.id === property) ?? pf?.properties[0];
  const offline = useMemo(
    () => (demo && p ? demoBundle(p, period) : undefined),
    [p, period],
  );
  const b = useQuery({
    queryKey: ["overview", pf?.tenant, p?.id, period],
    queryFn: ({ signal }) => loadBundle(p!, period, pf!.tenant, signal),
    enabled: !demo && !!p,
  });
  const bundle = offline ?? b.data;
  if (!p || !pf || !bundle)
    return (
      <main className="panel empty" role="status">
        <h2>
          {portfolio.error || b.error
            ? "Workspace unavailable"
            : pf && !p
              ? "No authorized properties"
              : "Loading workspace"}
        </h2>
        {(portfolio.error || b.error) && (
          <button
            onClick={() => {
              void portfolio.refetch();
              if (p) void b.refetch();
            }}
          >
            Retry
          </button>
        )}
      </main>
    );
  return (
    <Context.Provider value={{ p, portfolio: pf, bundle }}>
      {children}
    </Context.Provider>
  );
}
export function useHotel() {
  const c = useContext(Context);
  if (!c) throw Error("Missing hotel context");
  const st = useStore(),
    fmt = useFormatter(),
    { p, portfolio, bundle } = c;
  const { lang, currency, period } = st;
  const key = (id: string) => p.id + "/" + period + "/" + id;
  const t = (s: string) => tr(lang, s);
  const date = (day: number, short = true) =>
    fmt.dateTime(dateOf(period, day), {
      month: short ? "short" : "long",
      day: "numeric",
      timeZone: "UTC",
    });
  const month = (m = period, short = false) =>
    fmt.dateTime(dateOf(m), {
      month: short ? "short" : "long",
      year: "numeric",
      timeZone: "UTC",
    });
  const money = (n: number, d = 0, compact = false) =>
    fmt.number(n * rates[currency], {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: d,
      maximumFractionDigits: d,
      notation: compact ? "compact" : "standard",
    });
  return {
    p,
    portfolio,
    role: demo ? st.role : portfolio.role,
    ...bundle,
    key,
    review: (id: string) =>
      (demo ? st.reviews[key(id)] : bundle.reviews[id]) ?? emptyReview,
    st,
    t,
    date,
    month,
    money,
    num: (n: number, d = 0) =>
      fmt.number(n, { minimumFractionDigits: d, maximumFractionDigits: d }),
    pct: (n: number, d = 1) =>
      fmt.number(n, {
        style: "percent",
        minimumFractionDigits: d,
        maximumFractionDigits: d,
      }),
  };
}
export function useDraft<T>(key: string, initial: T) {
  const original = useRef(initial);
  const [value, setValue] = useState(initial),
    [prior, setPrior] = useState<{ v: T } | null>(null);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      setValue(raw ? JSON.parse(raw) : original.current);
    } catch {
      setValue(original.current);
    }
    setPrior(null);
  }, [key]);
  const save = (v: T) => {
    localStorage.setItem(key, JSON.stringify(v));
    setPrior({ v: value });
    setValue(v);
  };
  return {
    value,
    save,
    canUndo: !!prior,
    undo: () => {
      if (prior) {
        localStorage.setItem(key, JSON.stringify(prior.v));
        setValue(prior.v);
        setPrior(null);
      }
    },
  };
}
