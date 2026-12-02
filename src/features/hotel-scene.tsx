"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { useHotel } from "@/components/context";
import { RotateCcw, Move3D, ZoomIn, ZoomOut } from "lucide-react";
import LightHotel from "./light-hotel";

export interface SceneRoom {
  id: string;
  floor: number;
  status: string;
  issue?: string;
}
export interface HotelSceneProps {
  issueFloor?: number;
  issueZone?: string;
  rooms: SceneRoom[];
  floor: number;
  selected: string;
  explode: boolean;
  flow: string;
  playing: boolean;
  onSelect: (room: SceneRoom) => void;
}
type Runtime = {
  update: (props: HotelSceneProps) => void;
  reset: () => void;
  zoom: (factor: number) => void;
};
const palette: Record<string, string> = {
  Occupied: "#779e90",
  Ready: "#40a984",
  Cleaning: "#86a9cf",
  Maintenance: "#d7a057",
};
export default function HotelScene(props: HotelSceneProps) {
  const { t, p, st } = useHotel(),
    host = useRef<HTMLDivElement>(null),
    runtime = useRef<Runtime | null>(null),
    latest = useRef(props),
    [error, E] = useState(false),
    [ready, R] = useState(false);
  useEffect(() => {
    latest.current = props;
    runtime.current?.update(props);
  }, [props]);
  useEffect(() => {
    const container = host.current;
    if (!container) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      E(true);
      return;
    }
    let disposed = false,
      frame = 0,
      visible = true;
    const scene = new THREE.Scene(),
      camera = new THREE.PerspectiveCamera(38, 1, 0.1, 160),
      dark = st.theme === "dark";
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setClearColor(dark ? "#101f27" : "#edf3ef", 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.setAttribute("aria-hidden", "true");

    container.appendChild(renderer.domElement);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 3, 0);
    controls.minDistance = 8;
    controls.maxDistance = 37;
    controls.maxPolarAngle = Math.PI * 0.47;
    controls.enablePan = true;
    controls.enableDamping = false;
    const geometries: THREE.BufferGeometry[] = [],
      materials: THREE.Material[] = [],
      floors: THREE.Mesh[] = [],
      roomMeshes: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] =
        [];
    function geometry<T extends THREE.BufferGeometry>(g: T): T {
      geometries.push(g);
      return g;
    }
    function material<T extends THREE.Material>(m: T): T {
      materials.push(m);
      return m;
    }
    const building = new THREE.Group();
    scene.add(building);
    scene.add(new THREE.HemisphereLight("#f3fff9", "#53685d", 2.6));
    const sun = new THREE.DirectionalLight("#fff6e1", 3.2);
    sun.position.set(-5, 15, 12);
    scene.add(sun);
    const fill = new THREE.DirectionalLight("#bdddec", 1.8);
    fill.position.set(10, 4, -8);
    scene.add(fill);
    const ground = new THREE.Mesh(
      geometry(new THREE.BoxGeometry(20, 0.14, 12)),
      material(
        new THREE.MeshStandardMaterial({
          color: dark ? "#223a3d" : "#dce8df",
          roughness: 0.94,
        }),
      ),
    );
    ground.position.y = -0.22;
    scene.add(ground);
    const grid = new THREE.GridHelper(
      24,
      24,
      dark ? "#3a555c" : "#becfc4",
      dark ? "#233c43" : "#d3dfd6",
    );
    grid.position.y = -0.13;
    scene.add(grid);
    const floorGeometry = geometry(new THREE.BoxGeometry(15.8, 0.14, 7.1));
    const roomData = latest.current.rooms;
    for (let floor = 1; floor <= 6; floor++) {
      const plate = new THREE.Mesh(
        floorGeometry,
        material(
          new THREE.MeshStandardMaterial({
            color: dark ? "#4d6c6b" : "#bbd1c4",
            transparent: true,
            roughness: 0.78,
          }),
        ),
      );
      plate.userData.floor = floor;
      floors.push(plate);
      building.add(plate);
      const entries = roomData.filter((r) => r.floor === floor),
        columns = Math.ceil(entries.length / 2),
        width = 14.8 / columns;
      const shape = geometry(new THREE.BoxGeometry(width * 0.89, 0.58, 2.65));
      for (const [i, room] of entries.entries()) {
        const mesh = new THREE.Mesh(
          shape,
          material(
            new THREE.MeshStandardMaterial({
              color: palette[room.status] ?? "#86a497",
              transparent: true,
              roughness: 0.65,
              metalness: 0.05,
            }),
          ),
        );
        mesh.position.set(
          -7.4 + width * ((i % columns) + 0.5),
          floor * 0.92 + 0.4,
          i < columns ? -1.85 : 1.85,
        );
        mesh.userData.room = room;
        roomMeshes.push(mesh);
        building.add(mesh);
      }
      const corridor = new THREE.Mesh(
        geometry(new THREE.BoxGeometry(15.5, 0.035, 0.85)),
        material(
          new THREE.MeshStandardMaterial({
            color: dark ? "#233f41" : "#e1ebe0",
          }),
        ),
      );
      corridor.userData.floor = floor;
      corridor.userData.corridor = true;
      floors.push(corridor);
      building.add(corridor);
    }
    const core = new THREE.Mesh(
      geometry(new THREE.BoxGeometry(0.6, 6.5, 0.75)),
      material(
        new THREE.MeshStandardMaterial({
          color: "#426d65",
          transparent: true,
          opacity: 0.6,
        }),
      ),
    );
    core.position.set(7.8, 3, 0);
    building.add(core);
    const foyer = new THREE.Mesh(
      geometry(new THREE.BoxGeometry(4, 0.38, 1.9)),
      material(new THREE.MeshStandardMaterial({ color: "#608e7a" })),
    );
    foyer.position.set(0, 0.13, 4.1);
    building.add(foyer);
    const focus = new THREE.BoxHelper(
      roomMeshes[0],
      dark ? "#e8cf8c" : "#875d17",
    );
    scene.add(focus);
    const lineMaterial = material(
      new THREE.LineBasicMaterial({
        color: "#d1a151",
        transparent: true,
        opacity: 0.8,
      }),
    );
    let routeGeometry: THREE.BufferGeometry | null = null;
    const route = new THREE.Line(
      geometry(new THREE.BufferGeometry()),
      lineMaterial,
    );
    scene.add(route);
    const dots = Array.from({ length: 9 }, () => {
      const dot = new THREE.Mesh(
        geometry(new THREE.SphereGeometry(0.085, 8, 6)),
        material(new THREE.MeshBasicMaterial({ color: "#c28d3c" })),
      );
      scene.add(dot);
      return dot;
    });
    let curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-8, 0, 5),
      new THREE.Vector3(-9, 3, 4),
      new THREE.Vector3(-7, 4, 3),
    ]);
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const draw = () => {
      if (!disposed && visible) renderer.render(scene, camera);
    };
    function update(next: HotelSceneProps) {
      const map = new Map(next.rooms.map((r) => [r.id, r]));
      for (const plate of floors) {
        const f = Number(plate.userData.floor),
          mat = plate.material as THREE.MeshStandardMaterial;
        plate.position.y =
          f * (next.explode ? 1.55 : 0.92) +
          (plate.userData.corridor ? 0.095 : 0);
        mat.opacity = f === next.floor ? 1 : 0.5;
        mat.color.set(
          next.issueFloor === f
            ? "#d2a18d"
            : plate.userData.corridor
              ? dark
                ? "#233f41"
                : "#e1ebe0"
              : dark
                ? "#4d6c6b"
                : "#bbd1c4",
        );
      }
      for (const mesh of roomMeshes) {
        const r = map.get(mesh.userData.room.id as string);
        if (!r) continue;
        mesh.userData.room = r;
        mesh.position.y = r.floor * (next.explode ? 1.55 : 0.92) + 0.39;
        mesh.material.color.set(
          r.issue ? "#ba6653" : (palette[r.status] ?? "#779e90"),
        );
        mesh.material.opacity = r.floor === next.floor ? 0.98 : 0.28;
        mesh.material.emissive.set(
          r.id === next.selected ? "#3c7056" : "#000000",
        );
        mesh.material.emissiveIntensity = r.id === next.selected ? 0.32 : 0;
      }
      const selected = roomMeshes.find(
        (m) => m.userData.room.id === next.selected,
      );
      if (selected) {
        focus.setFromObject(selected);
        focus.visible = true;
      }
      const height = next.floor * (next.explode ? 1.55 : 0.92) + 0.4;
      const energy = next.flow === "Energy flow",
        housekeeping = next.flow === "Housekeeping flow";
      const color = energy ? "#bf9249" : housekeeping ? "#337eb1" : "#188b76";
      curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(
          housekeeping ? -9 : energy ? 9 : 0,
          0.1,
          housekeeping ? -4 : energy ? -4 : 5.7,
        ),
        new THREE.Vector3(
          housekeeping ? -9 : energy ? 9 : 0,
          height * 0.65,
          housekeeping ? -4 : energy ? -4 : 5.7,
        ),
        new THREE.Vector3(
          housekeeping ? -7 : energy ? 7 : 0,
          height,
          housekeeping ? -3 : energy ? -3 : 3.9,
        ),
      ]);
      routeGeometry?.dispose();
      routeGeometry = new THREE.BufferGeometry().setFromPoints(
        curve.getPoints(50),
      );
      route.geometry = routeGeometry;
      lineMaterial.color.set(color);
      route.visible = next.flow !== "No flow";
      dots.forEach((dot, i) => {
        dot.visible = route.visible;
        dot.material.color.set(color);
        dot.position.copy(curve.getPoint(i / dots.length));
      });
      core.scale.y = next.explode ? 1.52 : 1;
      core.position.y = next.explode ? 4.7 : 3;
      draw();
    }
    function reset() {
      controls.target.set(0, 3.2, 0);
      camera.position.set(13.8, 12.6, 17.5);
      controls.update();
      draw();
    }
    runtime.current = {
      update,
      reset,
      zoom: (factor) => {
        camera.position
          .sub(controls.target)
          .multiplyScalar(factor)
          .add(controls.target);
        camera.position.clampLength(8, 42);
        controls.update();
        draw();
      },
    };
    const resize = () => {
      const width = container.clientWidth,
        height = container.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) draw();
    });
    visibility.observe(container);
    const ray = new THREE.Raycaster(),
      pointer = new THREE.Vector2();
    let startX = 0,
      startY = 0;
    const down = (e: PointerEvent) => {
      startX = e.clientX;
      startY = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        (-(e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      ray.setFromCamera(pointer, camera);
      const hit =
        ray
          .intersectObjects(roomMeshes)
          .find(
            (h) =>
              (h.object.userData.room as SceneRoom).floor ===
              latest.current.floor,
          ) ?? ray.intersectObjects(roomMeshes)[0];
      if (hit) latest.current.onSelect(hit.object.userData.room as SceneRoom);
    };
    const lost = (e: Event) => {
      e.preventDefault();
      E(true);
      R(false);
    };
    renderer.domElement.addEventListener("pointerdown", down);
    renderer.domElement.addEventListener("pointerup", up);
    renderer.domElement.addEventListener("webglcontextlost", lost);
    controls.addEventListener("change", draw);
    let last = 0;
    const animate = (now: number) => {
      if (disposed) return;
      frame = requestAnimationFrame(animate);
      if (!visible || !latest.current.playing || reduced || now - last < 33)
        return;
      last = now;
      dots.forEach((dot, i) =>
        dot.position.copy(curve.getPoint((now / 5500 + i / dots.length) % 1)),
      );
      draw();
    };
    reset();
    resize();
    update(latest.current);
    R(true);
    frame = requestAnimationFrame(animate);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      runtime.current = null;
      observer.disconnect();
      visibility.disconnect();
      controls.removeEventListener("change", draw);
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", down);
      renderer.domElement.removeEventListener("pointerup", up);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      focus.geometry.dispose();
      (focus.material as THREE.Material).dispose();
      routeGeometry?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      grid.geometry.dispose();
      const gridMaterials = Array.isArray(grid.material)
        ? grid.material
        : [grid.material];
      gridMaterials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [p.id, st.theme]);
  return (
    <div
      className="scene-shell"
      data-testid="hotel-3d"
      data-state={error || ready ? "ready" : "loading"}
      data-renderer={error ? "css" : "webgl"}
    >
      <div
        className="scene-viewport"
        ref={host}
        role="img"
        aria-label={t("Interactive 3D hotel")}
      />
      <div className="scene-context">
        <span>
          <Move3D size={14} />
          {t("Hotel 3D")}
        </span>
        <b>
          {t("Floor")} {props.floor} ·{" "}
          {props.rooms.filter((r) => r.floor === props.floor).length}{" "}
          {t("rooms")}
        </b>
        {props.rooms.some((r) => r.issue) && (
          <small className="scene-problem-label">
            {t("Affected rooms")} · {props.rooms.filter((r) => r.issue).length}
          </small>
        )}
      </div>
      {!error && (
        <div className="scene-tools">
          <button
            className="btn"
            aria-label={t("Reset 3D view")}
            onClick={() => runtime.current?.reset()}
          >
            <RotateCcw size={14} />
            {t("Reset view")}
          </button>
          <button
            className="ico"
            aria-label={t("Zoom in")}
            onClick={() => runtime.current?.zoom(0.85)}
          >
            <ZoomIn size={16} />
          </button>
          <button
            className="ico"
            aria-label={t("Zoom out")}
            onClick={() => runtime.current?.zoom(1.18)}
          >
            <ZoomOut size={16} />
          </button>
        </div>
      )}
      {error ? (
        <LightHotel {...props} />
      ) : (
        <div className="scene-hint">
          {t("Drag to orbit · scroll to zoom · select a room")}
        </div>
      )}
      {props.issueZone && props.issueFloor && (
        <button
          className="scene-zone-callout"
          aria-label={t("Focus affected zone")}
          onClick={() => {
            const room = props.rooms.find((r) => r.floor === props.issueFloor);
            if (room) props.onSelect(room);
          }}
        >
          <b>! {t("Affected zone")}</b>
          <span>{t(props.issueZone)}</span>
          <small>
            {t("Floor")} {props.issueFloor}
          </small>
        </button>
      )}
      <span className="sr-only" role="status">
        {t(
          ready || error
            ? "3D model ready"
            : error
              ? "3D unavailable"
              : "Loading 3D model",
        )}
      </span>
    </div>
  );
}
