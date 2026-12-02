import {
  LayoutDashboard,
  PanelsTopLeft,
  ChartNoAxesCombined,
  ConciergeBell,
  Brush,
  Wrench,
  UsersRound,
  TrendingUp,
  UtensilsCrossed,
  Package,
  Zap,
  GitPullRequestArrow,
  SlidersHorizontal,
  Network,
  FlaskConical,
  Building2,
  CalendarRange,
  ScanLine,
  BadgeEuro,
  ListChecks,
  Files,
  Plug,
  ScrollText,
  Settings2,
  type LucideIcon,
} from "lucide-react";
export interface Page {
  id: string;
  title: string;
  icon: LucideIcon;
}
const n = (id: string, title: string, icon: LucideIcon): Page => ({
  id,
  title,
  icon,
});
export const groups = [
  {
    name: "Overview",
    items: [
      n("", "Executive Overview", LayoutDashboard),
      n("decision-center", "Decision Center", PanelsTopLeft),
      n("financial-performance", "Financial Performance", ChartNoAxesCombined),
    ],
  },
  {
    name: "Operations",
    items: [
      n("front-office", "Front Office", ConciergeBell),
      n("housekeeping", "Housekeeping", Brush),
      n("maintenance", "Maintenance", Wrench),
      n("human-resources", "Human Resources", UsersRound),
      n("revenue-management", "Revenue Management", TrendingUp),
      n("food-beverage", "Food & Beverage", UtensilsCrossed),
      n("procurement", "Procurement", Package),
      n("energy-management", "Energy Management", Zap),
    ],
  },
  {
    name: "Intelligence",
    items: [
      n("conflict-resolution", "Conflict Resolution", GitPullRequestArrow),
      n("global-optimization", "Global Optimization", SlidersHorizontal),
      n("resource-graph", "Resource Graph", Network),
      n("scenario-simulator", "Scenario Simulator", FlaskConical),
      n("digital-twin", "Digital Twin", Building2),
      n("seasonal-planning", "Seasonal Planning", CalendarRange),
      n("predictive-intelligence", "Predictive Intelligence", ScanLine),
    ],
  },
  {
    name: "Management",
    items: [
      n("roi-savings", "ROI & Savings", BadgeEuro),
      n("decision-approvals", "Decision Approvals", ListChecks),
      n("reports", "Reports", Files),
      n("data-integrations", "Data Integrations", Plug),
      n("audit-logs", "Audit Logs", ScrollText),
      n("settings", "Settings", Settings2),
    ],
  },
];
export const pages = groups.flatMap((g) => g.items);
export const href = (id: string) => (id ? "/" + id + "/" : "/");
