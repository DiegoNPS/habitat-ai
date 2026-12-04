"use client";

import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, useGLTF } from "@react-three/drei";
import {
  EYE_HEIGHT,
  moveWithCollision,
  roomAt,
  rooms,
  walls,
  type Room,
} from "./rooms";
import styles from "./ApartmentTour.module.css";

type Direction = "forward" | "back" | "left" | "right";
type CameraPosition = { x: number; y: number; z: number; yaw: number };
type Destination = { room: Room; version: number };
const MODEL = "/models/habitat-apartment.glb";
const roomYaw = (room: Room) =>
  room.id === "living" ? Math.PI - 0.45 : Math.PI;

class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Model({ onReady }: { onReady: () => void }) {
  const { scene } = useGLTF(MODEL);
  useEffect(() => {
    onReady();
  }, [onReady]);
  return <primitive object={scene} />;
}

function CameraRig({
  destination,
  moving,
  onPosition,
}: {
  destination: Destination;
  moving: Direction | null;
  onPosition: (p: CameraPosition) => void;
}) {
  const { camera, gl, invalidate } = useThree();
  const keys = useRef(new Set<string>());
  const angles = useRef({ yaw: Math.PI, pitch: -0.06 });
  const lastReport = useRef(0);
  const report = useCallback(
    () =>
      onPosition({
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw: angles.current.yaw,
      }),
    [camera, onPosition],
  );
  useEffect(() => {
    camera.position.set(
      destination.room.center[0],
      EYE_HEIGHT,
      destination.room.center[1],
    );
    const yaw = roomYaw(destination.room);
    angles.current = { yaw, pitch: -0.06 };
    camera.rotation.set(-0.06, yaw, 0, "YXZ");
    report();
    invalidate();
  }, [destination, camera, invalidate, report]);
  useEffect(() => {
    const canvas = gl.domElement;
    canvas.setAttribute("tabindex", "0");
    canvas.setAttribute(
      "aria-label",
      "Recorrido 3D: arrastra para mirar; usa W A S D o las flechas para caminar.",
    );
    const pressed = keys.current;
    let dragging = false,
      lastX = 0,
      lastY = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.focus({ preventScroll: true });
      canvas.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      angles.current.yaw -= (e.clientX - lastX) * 0.004;
      angles.current.pitch = Math.max(
        -1.2,
        Math.min(1.2, angles.current.pitch - (e.clientY - lastY) * 0.004),
      );
      lastX = e.clientX;
      lastY = e.clientY;
      camera.rotation.set(angles.current.pitch, angles.current.yaw, 0);
      report();
      invalidate();
    };
    const up = () => {
      dragging = false;
    };
    const keydown = (e: KeyboardEvent) => {
      if (
        [
          "w",
          "a",
          "s",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        keys.current.add(e.key.toLowerCase());
        invalidate();
      }
    };
    const keyup = (e: KeyboardEvent) => {
      keys.current.delete(e.key.toLowerCase());
    };
    const blur = () => {
      keys.current.clear();
      dragging = false;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    canvas.addEventListener("keydown", keydown);
    canvas.addEventListener("keyup", keyup);
    canvas.addEventListener("blur", blur);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
      canvas.removeEventListener("keydown", keydown);
      canvas.removeEventListener("keyup", keyup);
      canvas.removeEventListener("blur", blur);
      pressed.clear();
    };
  }, [camera, gl, invalidate, report]);
  useEffect(() => {
    if (moving) invalidate();
  }, [moving, invalidate]);
  useFrame(({ clock }, delta) => {
    const k = keys.current;
    let forward =
      Number(k.has("w") || k.has("arrowup") || moving === "forward") -
      Number(k.has("s") || k.has("arrowdown") || moving === "back");
    let strafe =
      Number(k.has("d") || k.has("arrowright") || moving === "right") -
      Number(k.has("a") || k.has("arrowleft") || moving === "left");
    if (!forward && !strafe) return;
    const length = Math.hypot(forward, strafe);
    forward /= length;
    strafe /= length;
    const speed = Math.min(delta, 0.06) * 2,
      yaw = angles.current.yaw;
    const [x, z] = moveWithCollision(
      [camera.position.x, camera.position.z],
      [
        (-Math.sin(yaw) * forward + Math.cos(yaw) * strafe) * speed,
        (-Math.cos(yaw) * forward - Math.sin(yaw) * strafe) * speed,
      ],
    );
    camera.position.set(x, EYE_HEIGHT, z);
    if (clock.elapsedTime - lastReport.current > 0.1) {
      report();
      lastReport.current = clock.elapsedTime;
    }
    invalidate();
  });
  return null;
}

function FloorPlan({
  selected,
  choose,
  position,
}: {
  selected: string;
  choose: (r: Room) => void;
  position: CameraPosition;
}) {
  return (
    <svg
      viewBox="-0.45 -2 11 9.5"
      className={styles.plan}
      role="group"
      aria-label="Plano interactivo del departamento, escala en metros"
    >
      {rooms.map((r) => {
        const [x1, x2, z1, z2] = r.bounds;
        return (
          <g
            key={r.id}
            role="button"
            tabIndex={0}
            aria-label={`Ir a ${r.name}, ${r.dimensions[0] * r.dimensions[1]} metros cuadrados`}
            aria-pressed={selected === r.id}
            onClick={() => choose(r)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                choose(r);
              }
            }}
            className={styles.planRoom}
          >
            <rect
              x={x1}
              y={z1}
              width={x2 - x1}
              height={z2 - z1}
              fill={
                selected === r.id
                  ? "#d3dfd0"
                  : r.id === "terrace"
                    ? "#e3e9dd"
                    : "#f0e9dd"
              }
              stroke="#fffaf0"
              strokeWidth=".05"
            />
            <text
              x={(x1 + x2) / 2}
              y={(z1 + z2) / 2 - 0.08}
              textAnchor="middle"
              fontSize=".23"
              fill="#203e33"
            >
              {r.name}
            </text>
            <text
              x={(x1 + x2) / 2}
              y={(z1 + z2) / 2 + 0.28}
              textAnchor="middle"
              fontSize=".19"
              fill="#665f54"
            >
              {r.dimensions[0]} × {r.dimensions[1]} m
            </text>
          </g>
        );
      })}
      {walls.map(([a, b, c, d], i) => (
        <line
          key={i}
          x1={a}
          y1={b}
          x2={c}
          y2={d}
          stroke="#536052"
          strokeWidth=".08"
          pointerEvents="none"
        />
      ))}
      <circle
        cx={position.x}
        cy={position.z}
        r=".15"
        fill="#b96142"
        stroke="white"
        strokeWidth=".05"
        pointerEvents="none"
      />
      <text x="9.6" y="-.8" fontSize=".25" fill="#536052">
        N ↓
      </text>
    </svg>
  );
}

export default function ApartmentTour({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [mode, setMode] = useState<"3d" | "plan">("3d");
  const [destination, setDestination] = useState<Destination>({
    room: rooms[0],
    version: 0,
  });
  const [selected, setSelected] = useState(rooms[0]);
  const [position, setPosition] = useState<CameraPosition>({
    x: rooms[0].center[0],
    y: EYE_HEIGHT,
    z: rooms[0].center[1],
    yaw: roomYaw(rooms[0]),
  });
  const [moving, setMoving] = useState<Direction | null>(null);
  const [status, setStatus] = useState<
    "checking" | "loading" | "ready" | "error" | "unsupported"
  >("checking");
  const [retry, setRetry] = useState(0);
  const [hotspot, setHotspot] = useState<Room | null>(null);
  const ready = useCallback(() => setStatus("ready"), []);
  const failure = useCallback(() => {
    setStatus("error");
    setMode("plan");
    setMoving(null);
  }, []);
  const updatePosition = useCallback((p: CameraPosition) => {
    setPosition(p);
    const r = roomAt(p.x, p.z);
    if (r) setSelected(r);
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const canvas = document.createElement("canvas");
        const context =
          canvas.getContext("webgl2") || canvas.getContext("webgl");
        if (!context) {
          setStatus("unsupported");
          setMode("plan");
          return;
        }
        context.getExtension("WEBGL_lose_context")?.loseContext();
        setStatus("loading");
      } catch {
        setStatus("unsupported");
        setMode("plan");
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [retry]);
  useEffect(() => {
    const release = () => setMoving(null);
    window.addEventListener("pointerup", release);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("blur", release);
    };
  }, []);
  const choose = (room: Room) => {
    setSelected(room);
    setHotspot(room);
    setDestination((d) => ({ room, version: d.version + 1 }));
    setPosition((p) => ({
      ...p,
      x: room.center[0],
      z: room.center[1],
      yaw: roomYaw(room),
    }));
  };
  const retryLoad = () => {
    useGLTF.clear(MODEL);
    setStatus("checking");
    setMode("3d");
    setRetry((r) => r + 1);
  };
  const available = status === "loading" || status === "ready";
  return (
    <section
      className={`${styles.tour} ${compact ? styles.compact : ""}`}
      aria-label="Departamento de demostración en 3D"
      data-testid="apartment-tour"
    >
      <div className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>ESPACIO PARA IMAGINAR</span>
          <h3>Recorre cada rincón.</h3>
          <p>
            Modelo original · 70 m² interiores + 9 m² de terraza · distribución
            ilustrativa.
          </p>
        </div>
        <div
          className={styles.tabs}
          role="group"
          aria-label="Vista del recorrido"
        >
          <button
            type="button"
            aria-pressed={mode === "3d"}
            disabled={!available}
            onClick={() => setMode("3d")}
          >
            Recorrido 3D
          </button>
          <button
            type="button"
            aria-pressed={mode === "plan"}
            onClick={() => setMode("plan")}
          >
            Plano
          </button>
        </div>
      </div>
      <div className={styles.body}>
        <div className={styles.viewport}>
          {available && (
            <div className={styles.canvas} hidden={mode !== "3d"}>
              <SceneBoundary key={retry} onError={failure}>
                <Canvas
                  frameloop="demand"
                  dpr={[1, 1.5]}
                  camera={{
                    fov: 68,
                    near: 0.05,
                    far: 55,
                    position: [3, EYE_HEIGHT, 2.2],
                  }}
                  gl={{ antialias: true, powerPreference: "low-power" }}
                  onCreated={({ gl }) => {
                    gl.domElement.addEventListener(
                      "webglcontextlost",
                      failure,
                      { once: true },
                    );
                  }}
                  fallback={
                    <p>WebGL no está disponible. Selecciona el plano.</p>
                  }
                >
                  <color attach="background" args={["#e9e5db"]} />
                  <ambientLight intensity={1.3} />
                  <hemisphereLight args={["#fff8e8", "#948571", 1.5]} />
                  <directionalLight position={[4, 6, -3]} intensity={2.3} />
                  <Suspense fallback={null}>
                    <Model onReady={ready} />
                    {rooms.map((r) => (
                      <Html
                        key={r.id}
                        position={[r.center[0], 1.5, r.center[1] + 0.5]}
                        center
                        zIndexRange={[8, 1]}
                        occlude
                      >
                        <button
                          className={styles.hotspot}
                          type="button"
                          aria-label={`Información: ${r.name}`}
                          onClick={() => {
                            setHotspot(r);
                          }}
                        >
                          ＋
                        </button>
                      </Html>
                    ))}
                  </Suspense>
                  <CameraRig
                    destination={destination}
                    moving={moving}
                    onPosition={updatePosition}
                  />
                </Canvas>
              </SceneBoundary>
              {status === "loading" && (
                <div className={styles.loading} role="status">
                  Preparando tu recorrido…{" "}
                  <button type="button" onClick={() => setMode("plan")}>
                    Explorar el plano mientras carga
                  </button>
                </div>
              )}
              <span className={styles.roomBadge}>{selected.name}</span>
              {status === "ready" && (
                <div
                  className={styles.walk}
                  role="group"
                  aria-label="Controles de desplazamiento"
                >
                  {(
                    [
                      ["left", "←", "Caminar a la izquierda"],
                      ["forward", "↑", "Caminar hacia adelante"],
                      ["back", "↓", "Caminar hacia atrás"],
                      ["right", "→", "Caminar a la derecha"],
                    ] as const
                  ).map(([direction, label, description]) => (
                    <button
                      key={direction}
                      type="button"
                      aria-label={description}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setMoving(direction);
                      }}
                      onPointerUp={() => setMoving(null)}
                      onPointerCancel={() => setMoving(null)}
                      onLostPointerCapture={() => setMoving(null)}
                      onKeyDown={(e) => {
                        if (e.key === " " || e.key === "Enter") {
                          e.preventDefault();
                          setMoving(direction);
                        }
                      }}
                      onKeyUp={() => setMoving(null)}
                      onBlur={() => setMoving(null)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {(mode === "plan" || !available) && (
            <div className={styles.largePlan}>
              <FloorPlan
                selected={selected.id}
                choose={choose}
                position={position}
              />
              <p>
                Selecciona una habitación. El punto arcilla indica tu posición.
              </p>
            </div>
          )}
        </div>
        <aside
          className={styles.sidebar}
          aria-label="Espacios del departamento"
        >
          <span className={styles.eyebrow}>TU PRÓXIMA PARADA</span>
          <div className={styles.rooms}>
            {rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={selected.id === r.id}
                onClick={() => choose(r)}
              >
                <span>{r.name}</span>
                <small>
                  {r.dimensions[0] * r.dimensions[1]} m²{" "}
                  <span aria-hidden="true">↗</span>
                </small>
              </button>
            ))}
          </div>
          <div className={styles.detail} aria-live="polite">
            <strong>{(hotspot ?? selected).name}</strong>
            <p>{(hotspot ?? selected).description}</p>
          </div>
          <div className={styles.miniPlan}>
            <FloorPlan
              selected={selected.id}
              choose={choose}
              position={position}
            />
          </div>
        </aside>
      </div>
      <div className={styles.footer}>
        <p>
          {status === "unsupported"
            ? "Tu dispositivo no dispone de WebGL. Puedes explorar todas las habitaciones en el plano."
            : status === "error"
              ? "No pudimos cargar el recorrido 3D. El plano sigue disponible."
              : "Arrastra para mirar · W A S D / flechas para caminar con el visor enfocado · selecciona un espacio para ir directamente."}
        </p>
        {(status === "error" || status === "unsupported") && (
          <button type="button" onClick={retryLoad}>
            Reintentar 3D
          </button>
        )}
        <output
          data-testid="camera-position"
          data-x={position.x.toFixed(3)}
          data-y={position.y.toFixed(3)}
          data-z={position.z.toFixed(3)}
          data-yaw={position.yaw.toFixed(3)}
          aria-label="Posición de cámara en metros"
        >
          x {position.x.toFixed(1)} · z {position.z.toFixed(1)} m
        </output>
      </div>
    </section>
  );
}
