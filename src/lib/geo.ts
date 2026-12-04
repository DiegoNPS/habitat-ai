import type { PointOfInterest, Property } from "./types";

type Coordinates = { latitude: number; longitude: number };
function validate(point: Coordinates) {
  if (
    !Number.isFinite(point.latitude) ||
    !Number.isFinite(point.longitude) ||
    Math.abs(point.latitude) > 90 ||
    Math.abs(point.longitude) > 180
  )
    throw new RangeError("Coordenadas inválidas");
}

/** Straight-line distance in meters. Never represents a route or walking time. */
export function distanceMeters(a: Coordinates, b: Coordinates): number {
  validate(a);
  validate(b);
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.latitude * rad) *
      Math.cos(b.latitude * rad) *
      Math.sin(dLon / 2) ** 2;
  return 6_371_008.8 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, h))));
}

export function nearbyPoints(
  property: Property,
  pois: readonly PointOfInterest[],
): (PointOfInterest & { distanceM: number })[] {
  return pois
    .map((point) => ({
      ...point,
      distanceM: Math.round(distanceMeters(property, point)),
    }))
    .sort((a, b) => a.distanceM - b.distanceM);
}
