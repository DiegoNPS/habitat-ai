import layout from "./rooms.json";
import wallLayout from "./walls.json";
import furnitureBounds from "./obstacles.json";

export interface Room {
  id: string;
  name: string;
  bounds: [number, number, number, number];
  center: [number, number];
  dimensions: [number, number];
  description: string;
}
export const rooms: Room[] = layout.map((r) => ({
  ...r,
  bounds: r.bounds as Room["bounds"],
  center: r.center as Room["center"],
  dimensions: [r.bounds[1] - r.bounds[0], r.bounds[3] - r.bounds[2]],
}));
export type Wall = readonly [number, number, number, number];
// Openings between these segments are actual walkable doorways (metres).
export const walls = wallLayout as unknown as readonly Wall[];
export const EYE_HEIGHT = 1.6;
export function roomAt(x: number, z: number): Room | undefined {
  return rooms.find(
    (r) =>
      x >= r.bounds[0] &&
      x <= r.bounds[1] &&
      z >= r.bounds[2] &&
      z <= r.bounds[3],
  );
}
export function canStand(x: number, z: number, radius = 0.19): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !roomAt(x, z)) return false;
  if (
    furnitureBounds.some(
      ([x1, x2, z1, z2]) =>
        Math.hypot(
          x - Math.max(x1, Math.min(x2, x)),
          z - Math.max(z1, Math.min(z2, z)),
        ) < radius,
    )
  )
    return false;
  return walls.every(([ax, az, bx, bz]) => {
    const dx = bx - ax,
      dz = bz - az,
      l = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l));
    return Math.hypot(x - (ax + t * dx), z - (az + t * dz)) >= radius;
  });
}
export function moveWithCollision(
  position: [number, number],
  delta: [number, number],
): [number, number] {
  let [x, z] = position;
  // Substeps prevent a long frame from tunnelling through a thin wall.
  const steps = Math.max(1, Math.ceil(Math.hypot(...delta) / 0.08));
  for (let i = 0; i < steps; i++) {
    if (canStand(x + delta[0] / steps, z)) x += delta[0] / steps;
    if (canStand(x, z + delta[1] / steps)) z += delta[1] / steps;
  }
  return [x, z];
}
