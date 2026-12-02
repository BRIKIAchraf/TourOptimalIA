"use client";
import { useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useHotel } from "@/components/context";
import type { HotelSceneProps } from "./hotel-scene";
const colors: Record<string, string> = {
  Occupied: "#7ea591",
  Ready: "#45a67d",
  Cleaning: "#85a8c9",
  Maintenance: "#cea567",
};
export default function LightHotel(props: HotelSceneProps) {
  const { t } = useHotel(),
    [yaw, Y] = useState(-28),
    [zoom, Z] = useState(1),
    drag = useRef<{ x: number; start: number } | null>(null);
  return (
    <div
      className={"light-hotel " + (props.playing ? "playing" : "")}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("button,input")) return;
        drag.current = { x: e.clientX, start: yaw };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current)
          Y(
            Math.max(
              -78,
              Math.min(
                78,
                drag.current.start + (e.clientX - drag.current.x) * 0.25,
              ),
            ),
          );
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
    >
      <div className="light-ground" />
      <div
        className="light-building"
        style={{
          transform:
            "translate(-50%,-50%) rotateX(58deg) rotateZ(" +
            yaw +
            "deg) scale(" +
            zoom +
            ")",
        }}
      >
        {[1, 2, 3, 4, 5, 6].map((floor) => {
          const rooms = props.rooms.filter((r) => r.floor === floor),
            columns = Math.ceil(rooms.length / 2);
          return (
            <div
              key={floor}
              className={
                "light-level " +
                (floor === props.floor ? "active " : "") +
                (floor === props.issueFloor ? "problem-zone" : "")
              }
              style={{
                transform:
                  "translateZ(" + floor * (props.explode ? 26 : 12) + "px)",
              }}
            >
              <div
                className="light-rooms"
                style={{
                  gridTemplateColumns: "repeat(" + columns + ",minmax(0,1fr))",
                }}
              >
                {rooms.map((room) => (
                  <button
                    key={room.id}
                    aria-label={
                      "3D " +
                      t("Room") +
                      " " +
                      room.id +
                      " · " +
                      t(room.status) +
                      (room.issue ? " · " + t("Affected") : "")
                    }
                    aria-pressed={room.id === props.selected}
                    style={{
                      background: room.issue
                        ? "#c57c64"
                        : (colors[room.status] ?? "#7ea591"),
                    }}
                    onClick={() => props.onSelect(room)}
                    title={room.id + " · " + t(room.status)}
                  >
                    <span>{room.id}</span>
                    {room.issue && (
                      <b className="room-problem-marker" aria-hidden="true">
                        !
                      </b>
                    )}
                  </button>
                ))}
              </div>
              <div className="light-corridor">
                {t("Floor")} {floor}
              </div>
              <i className="light-facade" />
              <i className="light-side" />
            </div>
          );
        })}
      </div>
      {props.flow !== "No flow" && (
        <div
          className={
            "light-route " +
            (props.flow === "Energy flow"
              ? "energy"
              : props.flow === "Housekeeping flow"
                ? "housekeeping"
                : "guests")
          }
        >
          <span>
            {t(props.flow)} → {t("Floor")} {props.floor}
          </span>
          <i />
          <i />
          <i />
        </div>
      )}
      <div className="light-tools">
        <button
          className="ico"
          aria-label={t("Reset 3D view")}
          onClick={() => {
            Y(-28);
            Z(1);
          }}
        >
          <RotateCcw size={15} />
        </button>
        <label>
          {t("Viewing angle")}
          <input
            type="range"
            min="-78"
            max="78"
            value={yaw}
            onChange={(e) => Y(+e.target.value)}
          />
        </label>
        <button
          className="ico"
          aria-label={t("Zoom in")}
          disabled={zoom >= 1.35}
          onClick={() => Z((z) => Math.min(1.35, z + 0.1))}
        >
          <ZoomIn size={15} />
        </button>
        <button
          className="ico"
          aria-label={t("Zoom out")}
          disabled={zoom <= 0.65}
          onClick={() => Z((z) => Math.max(0.65, z - 0.1))}
        >
          <ZoomOut size={15} />
        </button>
      </div>
      <div className="light-caption">
        {t("Lightweight 3D view")} · {t("Select a room to inspect its state")}
      </div>
    </div>
  );
}
