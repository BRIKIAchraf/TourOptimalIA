"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  PanelLeft,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Search,
  Sun,
  Moon,
  Bell,
  LifeBuoy,
  Building2,
  Ellipsis,
  Check,
  ArrowUpRight,
  CheckCheck,
  Command,
  Globe2,
} from "lucide-react";
import { groups, pages, href } from "@/lib/nav";
import { useHotel } from "./context";
import { Dialog, Select } from "./ui";
import { rates, type Locale, type Currency, type Role } from "@/lib/model";
import { demo } from "@/lib/api";
export const locales: [string, string][] = [
  ["en", "English"],
  ["fr", "Français"],
  ["es", "Español"],
  ["it", "Italiano"],
  ["ar", "العربية"],
];
export function Preferences() {
  const { st, t } = useHotel();
  return (
    <div className="fields">
      <label>
        {t("Language")}
        <Select
          label="Language"
          value={st.lang}
          options={locales}
          change={(v) => st.set("lang", v as Locale)}
        />
      </label>
      <label>
        {t("Display currency")}
        <Select
          label="Display currency"
          value={st.currency}
          options={Object.keys(rates)}
          change={(v) => st.set("currency", v as Currency)}
        />
      </label>
      {demo && (
        <label>
          {t("Demo role")}
          <Select
            label="Demo role"
            value={st.role}
            options={["General Manager", "Department Manager", "Analyst"]}
            change={(v) => st.set("role", v as Role)}
          />
        </label>
      )}
    </div>
  );
}
export function Brand() {
  return (
    <span className="brand">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path fill="#198375" d="m2 14 18-10 18 10-18 10z" />
        <path
          fill="#126c5e"
          d="m2 19 4.5-2.6 13.5 7.8 13.5-7.8L38 19 20 29.5z"
        />
        <path
          fill="#14554b"
          d="m2 24 4.5-2.6 13.5 7.8 13.5-7.8L38 24 20 34.5z"
        />
        <path fill="#ecf7ef" d="m12.5 14 7.5-4.3 7.5 4.3-7.5 4.3z" />
      </svg>
      <span className="wordmark">
        TourOptima <b>AI</b>
      </span>
    </span>
  );
}
export default function Shell({ children }: { children: React.ReactNode }) {
  const { p, st, t, role, portfolio, conflicts, review, key } = useHotel(),
    path = usePathname().split("/").filter(Boolean)[0] ?? "",
    router = useRouter();
  const active = pages.find((n) => n.id === path) ?? pages[0],
    group = groups.find((g) => g.items.some((n) => n.id === path));
  const [pop, P] = useState(""),
    [advanced, setAdvanced] = useState(false),
    [mobile, M] = useState(false),
    [more, A] = useState(false),
    [fold, F] = useState<string[]>([]),
    [q, Q] = useState(""),
    [grp, G] = useState(p.group);
  const primary = [
    ["", "Hotel priorities"],
    ["decision-center", "Resolve a problem"],
    ["decision-approvals", "Approvals"],
    ["roi-savings", "Savings"],
    ["digital-twin", "Hotel in 3D"],
  ];
  useEffect(() => {
    if (
      ![
        "",
        "decision-center",
        "decision-approvals",
        "roi-savings",
        "digital-twin",
      ].includes(path)
    )
      setAdvanced(true);
  }, [path]);
  const pending = conflicts.filter((c) => review(c.id).status === "Pending"),
    unread = pending.filter((c) => !st.read.includes(key(c.id)));
  function show(s: string) {
    Q("");
    P(s);
    if (s === "hotel") G(p.group);
  }
  function go(s: string, h = "") {
    P("");
    M(false);
    router.push(href(s) + h);
  }
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        Q("");
        P((v) => (v === "search" ? "" : "search"));
      }
      if (e.key === "Escape") M(false);
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const matches = pages.filter((i) =>
    t(i.title).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div
      className={
        "app " + (st.collapsed ? "small " : "") + (mobile ? "mobile-open" : "")
      }
    >
      <a href="#main" className="skip">
        {t("Skip to content")}
      </a>
      {mobile && (
        <button
          className="scrim"
          aria-label={t("Close")}
          onClick={() => M(false)}
        />
      )}
      <aside>
        <div className="brand-line">
          <Link href="/" aria-label="TourOptima AI">
            <Brand />
          </Link>
          <button
            className="ico mobile-only"
            aria-label={t("Close")}
            onClick={() => M(false)}
          >
            <X size={16} />
          </button>
        </div>
        <button
          className="hotel-switch"
          title={p.name}
          onClick={() => show("hotel")}
        >
          <i>
            <Building2 size={19} />
          </i>
          <span>
            <strong>{p.name}</strong>
            <small>
              {p.city}, {t("France")}
            </small>
          </span>
          <ChevronsUpDown size={12} />
        </button>
        <nav aria-label={t("Main navigation")}>
          <div className="navgroup primary-navigation">
            <p className="nav-caption">{t("Your hotel")}</p>
            {primary.map(([id, label]) => {
              const item = pages.find((n) => n.id === id)!;
              return (
                <Link
                  key={id}
                  href={href(id)}
                  aria-current={path === id ? "page" : undefined}
                  title={t(label)}
                  className={"navitem " + (path === id ? "current" : "")}
                  onClick={() => M(false)}
                >
                  <item.icon size={17} />
                  <span>{t(label)}</span>
                  {id === "decision-approvals" && pending.length > 0 && (
                    <em>{pending.length}</em>
                  )}
                </Link>
              );
            })}
          </div>
          <button
            className="navitem advanced-nav-toggle"
            aria-expanded={advanced}
            aria-controls="advanced-navigation"
            onClick={() => setAdvanced(!advanced)}
          >
            <Ellipsis size={17} />
            <span>{t("All workspaces")}</span>
            <ChevronDown size={12} />
          </button>
          {advanced && (
            <div id="advanced-navigation">
              {groups.map((g) => {
                const hidden = !st.collapsed && fold.includes(g.name),
                  cut =
                    g.name === "Operations" &&
                    !st.collapsed &&
                    !more &&
                    !g.items.slice(3).some((n) => n.id === path);
                return (
                  <div className="navgroup" key={g.name}>
                    <button
                      className="nav-head"
                      aria-expanded={!hidden}
                      onClick={() =>
                        F((v) =>
                          v.includes(g.name)
                            ? v.filter((x) => x !== g.name)
                            : [...v, g.name],
                        )
                      }
                    >
                      {t(g.name)}
                      <ChevronDown size={11} />
                    </button>
                    {!hidden &&
                      (cut ? g.items.slice(0, 3) : g.items)
                        .filter((n) => !primary.some(([id]) => id === n.id))
                        .map((n) => (
                          <Link
                            href={href(n.id)}
                            key={n.id}
                            title={t(n.title)}
                            aria-current={path === n.id ? "page" : undefined}
                            className={
                              "navitem " + (n.id === path ? "current" : "")
                            }
                            onClick={() => M(false)}
                          >
                            <n.icon size={16} />
                            <span>{t(n.title)}</span>
                            {n.id === "conflict-resolution" &&
                              pending.length > 0 && <em>{pending.length}</em>}
                          </Link>
                        ))}
                    {g.name === "Operations" && !hidden && !st.collapsed && (
                      <button className="navitem more" onClick={() => A(!more)}>
                        <Ellipsis size={16} />
                        <span>
                          {t(more ? "Fewer departments" : "More departments")}
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </nav>
        <div className="profile-foot">
          <button
            onClick={() => show("profile")}
            title={t("Profile & preferences")}
          >
            <span className="avatar">AB</span>
            <span>
              <strong>Achraf Briki</strong>
              <small>{t(role)}</small>
            </span>
            <ChevronsUpDown size={13} />
          </button>
        </div>
      </aside>
      <div className="stage">
        <header className="topbar">
          <div className="crumb">
            <button
              className="ico desktop-only"
              aria-label={t("Toggle sidebar")}
              onClick={() => st.set("collapsed", !st.collapsed)}
            >
              <PanelLeft size={17} />
            </button>
            <button
              className="ico mobile-only"
              aria-label={t("Open navigation")}
              onClick={() => M(true)}
            >
              <Menu size={18} />
            </button>
            <i />
            <span>{t(group?.name ?? "Overview")}</span>
            <ChevronRight size={12} />
            <b>{t(active.title)}</b>
          </div>
          <div className="actions">
            <Link
              className="sync"
              href="/data-integrations/"
              title={t("Data Integrations")}
            >
              <i />
              {t(demo ? "Demo snapshot" : "API data")}
            </Link>
            <button className="search-btn" onClick={() => show("search")}>
              <Search size={15} />
              <span>{t("Search workspace")}</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              className="ico"
              title={t("Switch theme")}
              aria-label={t("Switch theme")}
              onClick={() =>
                st.set("theme", st.theme === "light" ? "dark" : "light")
              }
            >
              {st.theme === "light" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <button
              className="ico bell"
              aria-label={t("Notifications")}
              onClick={() => show("notifications")}
            >
              <Bell size={17} />
              {unread.length > 0 && <i />}
            </button>
            <button
              className="ico help"
              aria-label={t("Workspace help")}
              onClick={() => show("help")}
            >
              <LifeBuoy size={16} />
            </button>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
      <Dialog
        open={pop === "search"}
        close={() => P("")}
        title="Search workspace"
      >
        <div className="field-search">
          <Search size={16} />
          <input
            autoFocus
            aria-label={t("Search pages or decisions")}
            placeholder={t("Search pages or decisions")}
            value={q}
            onChange={(e) => Q(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches[0]) go(matches[0].id);
            }}
          />
          <kbd>ESC</kbd>
        </div>
        <div className="menu-list">
          {q &&
            conflicts
              .filter((c) => t(c.title).toLowerCase().includes(q.toLowerCase()))
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => go("conflict-resolution", "#" + c.id)}
                >
                  {t(c.title)} <small>{c.id}</small>
                </button>
              ))}
          {matches.map((n) => (
            <button key={n.id} onClick={() => go(n.id)}>
              <n.icon size={16} />
              {t(n.title)}
              <ArrowUpRight size={13} />
            </button>
          ))}
          {!matches.length &&
            !conflicts.some((c) =>
              t(c.title).toLowerCase().includes(q.toLowerCase()),
            ) && <p className="empty">{t("No matching records")}</p>}
        </div>
      </Dialog>
      <Dialog
        open={pop === "hotel"}
        close={() => P("")}
        title="Select property"
      >
        <div className="fields">
          <label>
            {t("Property group")}
            <Select
              value={grp}
              label="Property group"
              change={G}
              options={[...new Set(portfolio.properties.map((p) => p.group))]}
            />
          </label>
        </div>
        <div className="menu-list">
          {portfolio.properties
            .filter((x) => x.group === grp)
            .map((x) => (
              <button
                key={x.id}
                onClick={() => {
                  st.set("property", x.id);
                  P("");
                }}
              >
                <Building2 size={18} />
                <span>
                  {x.name}
                  <small>
                    {x.city} · {x.rooms} {t("rooms")}
                  </small>
                </span>
                {p.id === x.id && <Check size={15} />}
              </button>
            ))}
        </div>
      </Dialog>
      <Dialog
        open={pop === "notifications"}
        close={() => P("")}
        title="Notifications"
      >
        <button
          className="linkbtn"
          onClick={() => unread.forEach((c) => st.mark(key(c.id)))}
        >
          <CheckCheck size={15} />
          {t("Mark all as read")}
        </button>
        <div className="menu-list">
          {pending.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                st.mark(key(c.id));
                go("decision-approvals", "#" + c.id);
              }}
            >
              <Bell size={15} />
              <span>
                {t(c.title)}
                <small>{c.owner}</small>
              </span>
              <small>{t(st.read.includes(key(c.id)) ? "Read" : "New")}</small>
            </button>
          ))}
          {!pending.length && (
            <p className="empty">{t("No pending decisions")}</p>
          )}
        </div>
      </Dialog>
      <Dialog
        open={pop === "profile"}
        close={() => P("")}
        title="Profile & preferences"
      >
        <Preferences />
      </Dialog>
      <Dialog open={pop === "help"} close={() => P("")} title="Workspace help">
        <div className="menu-list">
          <button onClick={() => show("search")}>
            <Command size={16} />
            {t("Search workspace")} <kbd>Ctrl / ⌘ K</kbd>
          </button>
          <button onClick={() => show("profile")}>
            <Globe2 size={16} />
            {t("Profile & preferences")} <ChevronRight size={14} />
          </button>
        </div>
        <p className="notice">
          {t("Demo decisions are saved on this device.")}
        </p>
      </Dialog>
    </div>
  );
}
