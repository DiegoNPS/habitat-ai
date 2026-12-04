import { describe, expect, it } from "vitest";
import {
  PROPERTIES,
  POINTS_OF_INTEREST,
  UF_REFERENCE,
} from "../../src/lib/data";
import { COMMUNES } from "../../src/lib/types";
import { calculateMortgage } from "../../src/lib/finance";
import { distanceMeters, nearbyPoints } from "../../src/lib/geo";
import {
  filterProperties,
  interpretQuery,
  propertyInsights,
} from "../../src/lib/search";

describe("fictional catalogue integrity", () => {
  it("contains three distinct properties per commune and one coherent tour", () => {
    expect(PROPERTIES).toHaveLength(21);
    expect(new Set(PROPERTIES.map((p) => p.id)).size).toBe(21);
    expect(new Set(PROPERTIES.map((p) => p.slug)).size).toBe(21);
    for (const commune of COMMUNES)
      expect(PROPERTIES.filter((p) => p.commune === commune)).toHaveLength(3);
    for (const p of PROPERTIES) {
      expect(p.id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(p.totalM2).toBeGreaterThan(p.usableM2);
      expect(p.gallery).toHaveLength(3);
      expect(p.dataKind).toBe("synthetic");
    }
    expect(PROPERTIES.filter((p) => p.hasTour)).toHaveLength(1);
    expect(PROPERTIES[0]).toMatchObject({
      hasTour: true,
      usableM2: 70,
      totalM2: 79,
    });
    expect(POINTS_OF_INTEREST.length).toBeLessThanOrEqual(180);
    expect(
      POINTS_OF_INTEREST.every(
        (p) =>
          p.provenance === "verified" &&
          p.source.includes("openstreetmap.org/") &&
          p.source.includes("ODbL"),
      ),
    ).toBe(true);
    expect(UF_REFERENCE.kind).toBe("illustrative");
  });
});

describe("mortgage mathematics", () => {
  const input = {
    priceUf: 4000,
    ufValue: 40000,
    downPaymentPercent: 20,
    annualRatePercent: 5,
    years: 20,
  };
  it("uses an effective annual rate and amortizes to zero", () => {
    const result = calculateMortgage(input);
    const monthly = 1.05 ** (1 / 12) - 1;
    expect(result.monthlyRate).toBeCloseTo(monthly, 12);
    let balance = result.principalClp;
    for (let i = 0; i < 240; i++)
      balance = balance * (1 + monthly) - result.monthlyPaymentClp;
    expect(balance).toBeCloseTo(0, 3);
    expect(result.totalInterestClp).toBeGreaterThan(0);
  });
  it("separates costs and annual gross yield", () => {
    const result = calculateMortgage({
      ...input,
      annualRatePercent: 0,
      commonExpensesClp: 70000,
      insuranceClp: 10000,
      otherMonthlyCostsClp: 5000,
      monthlyRentClp: 600000,
    });
    expect(result.monthlyPaymentClp).toBeCloseTo(128000000 / 240);
    expect(result.monthlyTotalClp).toBe(result.monthlyPaymentClp + 85000);
    expect(result.grossYieldPercent).toBe(4.5);
    expect(result.totalInterestClp).toBe(0);
    expect(result.monthlyCosts.commonExpenses).toBe(70000);
  });
  it("handles a fully paid home and a missing rent assumption", () => {
    expect(
      calculateMortgage({ ...input, downPaymentPercent: 100 }),
    ).toMatchObject({
      principalClp: 0,
      monthlyPaymentClp: 0,
      totalInterestClp: 0,
      grossYieldPercent: null,
    });
  });
  it.each([
    { priceUf: NaN },
    { ufValue: Infinity },
    { downPaymentPercent: 101 },
    { annualRatePercent: -1 },
    { years: 0 },
    { years: 40.5 },
    { monthlyRentClp: -1 },
    { insuranceClp: NaN },
  ])("rejects invalid input %j", (patch) => {
    expect(() => calculateMortgage({ ...input, ...patch })).toThrow(RangeError);
  });
});

describe("grounded search", () => {
  it("interprets the core Spanish request and executes its filters", () => {
    const result = interpretQuery(
      "Busco departamento en Providencia con dos dormitorios, cerca del metro, mascotas y estacionamiento hasta 4.500 UF",
    );
    expect(result.filters).toMatchObject({
      communes: ["Providencia"],
      bedrooms: 2,
      nearMetro: true,
      pets: true,
      parking: true,
      maxUf: 4500,
    });
    expect(result.unresolved).toEqual([]);
    expect(
      filterProperties(PROPERTIES, result.filters).map((p) => p.id),
    ).toEqual([PROPERTIES[0].id]);
  });
  it("understands spelled prices, negations and reveals unsupported requests", () => {
    expect(
      interpretQuery(
        "dos dormitorios hasta cuatro mil quinientos UF sin estacionamiento no mascotas",
      ).filters,
    ).toMatchObject({ bedrooms: 2, maxUf: 4500, parking: false, pets: false });
    const unsupported = interpretQuery(
      "vista al mar y rentabilidad garantizada",
    );
    expect(unsupported.filters).toEqual({});
    expect(unsupported.unresolved.join(" ")).toMatch(
      /vista.*mar.*rentabilidad garantizada/,
    );
    const result = interpretQuery("no tres dormitorios");
    expect(result.filters.bedrooms).toBeUndefined();
    expect(result.unresolved.join(" ")).toContain("Negación");
  });
  it("does not silently choose contradictory requirements", () => {
    const result = interpretQuery(
      "dos dormitorios y tres dormitorios con mascotas sin mascotas desde 6000 UF hasta 4500 UF",
    );
    expect(result.filters.bedrooms).toBeUndefined();
    expect(result.filters.pets).toBeUndefined();
    expect(result.filters.minUf).toBeUndefined();
    expect(result.filters.maxUf).toBeUndefined();
    expect(result.unresolved).toHaveLength(3);
  });
  it("handles ranges and does not pretend a minimum-bedroom request is exact", () => {
    expect(
      interpretQuery("entre 3000 y 4500 UF no necesito estacionamiento")
        .filters,
    ).toMatchObject({ minUf: 3000, maxUf: 4500, parking: false });
    const result = interpretQuery("al menos dos dormitorios");
    expect(result.filters.bedrooms).toBeUndefined();
    expect(result.unresolved.join(" ")).toContain("Rango de dormitorios");
  });
  it("keeps unknown attributes out of negative results and never mutates input", () => {
    const unknownPet = PROPERTIES.find((p) => p.petsAllowed === null)!;
    expect(filterProperties([unknownPet], { pets: false })).toEqual([]);
    expect(
      filterProperties(PROPERTIES, { nearMetro: false }).every(
        (p) => p.metroDistanceM !== null && p.metroDistanceM > 800,
      ),
    ).toBe(true);
    const ids = PROPERTIES.map((p) => p.id);
    const sorted = filterProperties(PROPERTIES, { sort: "price-asc" });
    expect(sorted[0].priceUf).toBe(
      Math.min(...PROPERTIES.map((p) => p.priceUf)),
    );
    expect(PROPERTIES.map((p) => p.id)).toEqual(ids);
    expect(
      propertyInsights(unknownPet, PROPERTIES).tradeoffs.join(" "),
    ).toContain("sin confirmar");
  });
});

describe("geographic distances", () => {
  it("returns zero, symmetric distances and a known one-degree equatorial arc", () => {
    const origin = { latitude: 0, longitude: 0 };
    const next = { latitude: 0, longitude: 1 };
    expect(distanceMeters(origin, origin)).toBe(0);
    expect(distanceMeters(origin, next)).toBeCloseTo(111195.08, 1);
    expect(distanceMeters(origin, next)).toBe(distanceMeters(next, origin));
    expect(distanceMeters(origin, { latitude: 0, longitude: 180 })).toBeCloseTo(
      Math.PI * 6371008.8,
    );
    expect(() =>
      distanceMeters(origin, { latitude: 91, longitude: 0 }),
    ).toThrow();
  });
  it("sorts points by straight-line distance while preserving provenance", () => {
    const points = nearbyPoints(PROPERTIES[0], POINTS_OF_INTEREST);
    expect(points[0].distanceM).toBeLessThanOrEqual(points[1].distanceM);
    expect(points.every((p) => p.provenance === "verified")).toBe(true);
  });
  it("derives Metro distance from the bounded OSM snapshot for fictional coordinates", () => {
    const stations = POINTS_OF_INTEREST.filter((p) => p.category === "metro");
    expect(stations.length).toBeGreaterThan(0);
    for (const property of PROPERTIES)
      expect(property.metroDistanceM).toBe(
        Math.round(
          Math.min(
            ...stations.map((station) => distanceMeters(property, station)),
          ),
        ),
      );
  });
});
