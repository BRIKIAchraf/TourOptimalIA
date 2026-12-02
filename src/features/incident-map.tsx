"use client";
import { useState } from "react";
import { useHotel } from "@/components/context";
import type { Conflict } from "@/lib/model";
import { incidentDetail } from "@/lib/incidents";
import { inventory, roomState } from "@/lib/operations";
import HotelScene from "./hotel-scene";
export default function IncidentMap({
  conflict: c,
  recovered,
  gap,
}: {
  conflict: Conflict;
  recovered: number;
  gap: number;
}) {
  const { p, data, t, num } = useHotel(),
    detail = incidentDetail(c, p),
    all = inventory(p);
  const [selected, setSelected] = useState(""),
    [floor, setFloor] = useState(detail.floor);
  const affected = new Set(detail.rooms),
    restored = new Set(detail.rooms.slice(0, recovered));
  const selectedRoom =
    all.find((r) => r.id === selected && r.floor === floor)?.id ??
    all.find((r) => r.floor === floor)!.id;
  const rooms = all.map((r, i) => ({
    ...r,
    status: restored.has(r.id)
      ? "Ready"
      : roomState((i * 19) % p.rooms, 10, 2, data.days[14].occupied),
    issue: affected.has(r.id) && !restored.has(r.id) ? c.id : undefined,
  }));
  return (
    <>
      <HotelScene
        rooms={rooms}
        floor={floor}
        selected={selectedRoom}
        issueFloor={gap > 0 ? detail.floor : undefined}
        issueZone={gap > 0 ? detail.zone : undefined}
        explode={true}
        flow={
          c.id === "CF-027"
            ? "Energy flow"
            : c.id === "CF-026"
              ? "Guest flow"
              : "Housekeeping flow"
        }
        playing={false}
        onSelect={(r) => {
          setFloor(r.floor);
          setSelected(r.id);
        }}
      />
      <div className="incident-map-legend">
        <span className="incident-swatch problem" />
        {t("Affected rooms")}
        <span className="incident-swatch recovered" />
        {t("Recovered in preview")}
        <b>
          {t("Selected room")} {selectedRoom}
        </b>
      </div>
      <div className="pad">
        <label>
          {t("Inspect room")}{" "}
          <select
            aria-label={t("Inspect room")}
            value={selectedRoom}
            onChange={(e) => setSelected(e.target.value)}
          >
            {all
              .filter((r) => r.floor === floor)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
          </select>
        </label>
        <span className="muted">
          {" "}
          · {t("Floor")} {num(floor)}
        </span>
      </div>
    </>
  );
}
