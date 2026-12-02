"use client";
import { useState } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  Panel as FlowPanel,
  ReactFlowProvider,
  useReactFlow,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Search, Expand, Shrink, Scan } from "lucide-react";
import { useHotel } from "@/components/context";
import { Header, PageHead, Select, Notice } from "@/components/ui";
import ImpactFlow from "./impact-flow";
const resources = [
  ["Revenue Management", "Department", 0, 0],
  ["Housekeeping", "Department", 0, 140],
  ["Procurement", "Department", 0, 285],
  ["Planned room sales", "Decision", 230, 0],
  ["Attendant pool", "Employees", 230, 105],
  ["Linen carts", "Equipment", 230, 210],
  ["Linen partner", "Supplier", 230, 320],
  ["Overtime budget", "Budget", 465, 0],
  ["Ready rooms", "Rooms", 465, 117],
  ["Clean linen", "Inventory", 465, 258],
  ["Check-in deadline", "Constraint", 690, 115],
] as const;
const links = [
  [0, 3],
  [1, 4],
  [1, 5],
  [2, 6],
  [3, 8],
  [4, 8],
  [5, 9],
  [6, 9],
  [7, 4],
  [9, 8],
  [8, 10],
];
export default function GraphPage() {
  return (
    <ReactFlowProvider>
      <Explorer />
    </ReactFlowProvider>
  );
}
function Explorer() {
  const { p, t, num } = useHotel(),
    [selected, S] = useState(8),
    [mode, M] = useState("Direct dependencies"),
    [dep, D] = useState("All departments"),
    [q, Q] = useState(""),
    [full, F] = useState(false);
  const flow = useReactFlow();
  const visit = (seed: number, both = false) => {
    const set = new Set([seed]);
    for (let pass = 0; pass < resources.length; pass++)
      for (const [a, b] of links) {
        if (set.has(a)) set.add(b);
        if (both && set.has(b)) set.add(a);
      }
    return set;
  };
  const connected =
    mode === "Conflict path"
      ? new Set([0, 1, 3, 4, 8, 10])
      : mode === "Impact propagation"
        ? visit(selected)
        : new Set([
            selected,
            ...links.filter((pair) => pair.includes(selected)).flat(),
          ]);
  const dept = resources.findIndex((r) => r[0] === dep),
    visible = dept < 0 ? new Set(resources.map((_, i) => i)) : visit(dept);
  const nodes: Node[] = resources.map(([label, type, x, y], i) => ({
    id: String(i),
    position: { x, y },
    data: {
      label: (
        <span className="node-caption">
          <small>{t(type)}</small>
          <b>{t(label)}</b>
        </span>
      ),
    },
    className:
      (i === selected ? "focused " : "") +
      (connected.has(i) ? "related" : "faint"),
    hidden: !visible.has(i),
    selectable: true,
    ariaLabel: t(label),
  }));
  const edges: Edge[] = links.map(([a, b]) => ({
    id: a + "-" + b,
    source: String(a),
    target: String(b),
    type: "smoothstep",
    hidden: !visible.has(a) || !visible.has(b),
    style: {
      stroke: connected.has(a) && connected.has(b) ? "#2b866b" : "#aebcb6",
      strokeWidth: connected.has(a) && connected.has(b) ? 2.4 : 1.2,
    },
    markerEnd: { type: MarkerType.ArrowClosed, color: "#79978b" },
  }));
  const matches = resources
    .map((r, i) => ({ i, name: t(r[0]) }))
    .filter(
      (r) => visible.has(r.i) && r.name.toLowerCase().includes(q.toLowerCase()),
    );
  function pick(i: number) {
    S(i);
    const r = resources[i];
    void flow.setCenter(r[2] + 69, r[3] + 25, { zoom: 1.12, duration: 140 });
  }
  return (
    <>
      <PageHead
        title="Resource Graph"
        sub="Trace resources, operating constraints and decision dependencies."
        report={false}
      />
      <div className="spaced">
        <ImpactFlow />
      </div>
      <section
        className={"panel graphpanel " + (full ? "fullscreen" : "")}
        onKeyDown={(e) => {
          if (e.key === "Escape") F(false);
        }}
      >
        <Header title="Dependency explorer">
          <button className="btn" onClick={() => F(!full)}>
            {full ? <Shrink size={14} /> : <Expand size={14} />}{" "}
            {t(full ? "Exit full screen" : "Full screen")}
          </button>
        </Header>
        <div className="pad row">
          <Select
            label="Department"
            value={dep}
            options={[
              "All departments",
              ...resources.slice(0, 3).map((r) => r[0]),
            ]}
            change={(s) => {
              D(s);
              if (s !== "All departments")
                S(resources.findIndex((r) => r[0] === s));
            }}
          />
          <Select
            label="Dependency mode"
            value={mode}
            options={[
              "Direct dependencies",
              "Impact propagation",
              "Conflict path",
            ]}
            change={M}
          />
          <label className="field-search">
            <Search size={14} />
            <input
              aria-label={t("Find resource")}
              value={q}
              placeholder={t("Find resource")}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && matches[0]) pick(matches[0].i);
              }}
            />
          </label>
        </div>
        {q && (
          <div className="pad row">
            {matches.map((r) => (
              <button className="linkbtn" key={r.i} onClick={() => pick(r.i)}>
                {r.name}
              </button>
            ))}
            {!matches.length && t("No matching records")}
          </div>
        )}
        <div className="graphcanvas" dir="ltr">
          <ReactFlow
            fitView
            fitViewOptions={{ padding: 0.12 }}
            nodes={nodes}
            edges={edges}
            minZoom={0.23}
            maxZoom={2}
            nodesDraggable={false}
            nodesConnectable={false}
            onNodeClick={(_, n) => S(+n.id)}
            onSelectionChange={({ nodes }) => {
              if (nodes[0]) S(+nodes[0].id);
            }}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#bac9c1" gap={17} size={1} />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable />
            <FlowPanel position="top-right">
              <button
                className="btn"
                onClick={() => void flow.fitView({ padding: 0.12 })}
              >
                <Scan size={14} />
                {t("Fit graph")}
              </button>
            </FlowPanel>
          </ReactFlow>
        </div>
        <div className="pad stack topgap">
          <Select
            label="Select resource"
            value={String(selected)}
            options={resources
              .map((r, i) => [String(i), r[0]] as [string, string])
              .filter(([i]) => visible.has(+i))}
            change={(v) => pick(+v)}
          />
          <Notice>
            {t(resources[selected][0])} · {t(resources[selected][1])} ·{" "}
            {num(links.filter((e) => e.includes(selected)).length)}{" "}
            {t("direct dependencies")}
            {selected === 8
              ? " · " +
                num(Math.round((240 * p.rooms) / 300)) +
                " " +
                t("rooms")
              : ""}
          </Notice>
        </div>
      </section>
    </>
  );
}
