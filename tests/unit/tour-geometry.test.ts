import { describe, it, expect } from "vitest";
import {
  rooms,
  canStand,
  roomAt,
  moveWithCollision,
} from "../../src/components/tour/rooms";

describe("shared apartment dimensions", () => {
  it("has 70 square metres inside plus an explicit 9 square metre terrace", () => {
    expect(
      rooms
        .filter((r) => r.id !== "terrace")
        .reduce((n, r) => n + r.dimensions[0] * r.dimensions[1], 0),
    ).toBe(70);
    expect(rooms.find((r) => r.id === "terrace")?.dimensions).toEqual([6, 1.5]);
  });
  it("places every selectable camera in its matching walkable room", () => {
    for (const r of rooms) {
      expect(canStand(...r.center)).toBe(true);
      expect(roomAt(...r.center)?.id).toBe(r.id);
    }
  });
});
describe("camera collision", () => {
  it("rejects exterior, invalid coordinates, and the closed section of an interior wall", () => {
    expect(canStand(-1, 2)).toBe(false);
    expect(canStand(5, 8)).toBe(false);
    expect(canStand(NaN, 2)).toBe(false);
    expect(canStand(3, 4)).toBe(false);
  });
  it("lets a visitor walk through a real doorway into the principal bedroom", () => {
    const p = moveWithCollision([2, 3.5], [0, 1]);
    expect(p[1]).toBeCloseTo(4.5);
    expect(roomAt(...p)?.id).toBe("bedroom");
  });
  it("prevents wall tunnelling across a long frame", () => {
    const p = moveWithCollision([3, 3], [0, 3]);
    expect(p[1]).toBeLessThan(3.82);
    expect(p[1]).toBeGreaterThan(3.7);
  });
  it("slides along walls and protects the terrace railing", () => {
    const p = moveWithCollision([3, 3.7], [0.5, 0.5]);
    expect(p[0]).toBeCloseTo(3.5);
    expect(p[1]).toBeLessThan(3.82);
    expect(moveWithCollision([3, -0.8], [0, -2])[1]).toBeGreaterThan(-1.32);
  });
  it("keeps the camera out of beds and kitchen furniture", () => {
    expect(canStand(1.4, 5.8)).toBe(false);
    expect(canStand(7.8, 2.7)).toBe(false);
  });
});
