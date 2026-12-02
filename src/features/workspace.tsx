"use client";
import dynamic from "next/dynamic";
import { demo } from "@/lib/api";
import { groups } from "@/lib/nav";
import WorkspaceLoading from "@/components/workspace-loading";
const Departments = dynamic(() => import("./departments"), {
    loading: WorkspaceLoading,
  }),
  Finance = dynamic(() => import("./finance"), { loading: WorkspaceLoading }),
  Decisions = dynamic(() => import("./conflicts"), {
    loading: WorkspaceLoading,
  }),
  Studio = dynamic(() => import("./studio"), { loading: WorkspaceLoading }),
  Graph = dynamic(() => import("./graph"), { loading: WorkspaceLoading }),
  Scenario = dynamic(() => import("./scenario"), { loading: WorkspaceLoading }),
  Seasonal = dynamic(() => import("./scenario").then((m) => m.Seasonal), {
    loading: WorkspaceLoading,
  }),
  Twin = dynamic(() => import("./twin"), { loading: WorkspaceLoading }),
  Integrations = dynamic(() => import("./integrations"), {
    loading: WorkspaceLoading,
  }),
  Admin = dynamic(() => import("./admin"), { loading: WorkspaceLoading }),
  Live = dynamic(() => import("./live"), { loading: WorkspaceLoading });
export default function Workspace({ section }: { section: string }) {
  if (
    ["conflict-resolution", "decision-center", "decision-approvals"].includes(
      section,
    )
  )
    return <Decisions section={section} />;
  if (section === "data-integrations") return <Integrations />;
  if (!demo && !["settings", "reports", "audit-logs"].includes(section))
    return <Live section={section} />;
  if (groups[1].items.some((x) => x.id === section))
    return <Departments section={section} />;
  switch (section) {
    case "roi-savings":
    case "financial-performance":
      return <Finance roi={section === "roi-savings"} />;
    case "global-optimization":
      return <Studio />;
    case "resource-graph":
      return <Graph />;
    case "scenario-simulator":
      return <Scenario />;
    case "seasonal-planning":
      return <Seasonal />;
    case "digital-twin":
      return <Twin />;
    default:
      return <Admin section={section} />;
  }
}
