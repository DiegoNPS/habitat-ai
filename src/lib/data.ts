import { COMMUNES, type Property, type PointOfInterest } from "./types";
import osmPoints from "../../data/pois.json";
import { distanceMeters } from "./geo";

export const UF_REFERENCE = {
  value: 40000,
  date: "2026-12-03",
  kind: "illustrative",
} as const;

/** Source-verified OSM snapshot, not a ground survey or a completeness guarantee. */
export const POINTS_OF_INTEREST: PointOfInterest[] = osmPoints.map((point) => ({
  id: point.id,
  name: point.name,
  category: point.category as PointOfInterest["category"],
  latitude: point.latitude,
  longitude: point.longitude,
  provenance: "verified",
  source: point.source,
}));
const metroStations = POINTS_OF_INTEREST.filter(
  (point) => point.category === "metro",
);

const districts = [
  {
    slug: "providencia",
    neighborhood: "Sector residencial oriente",
    latitude: -33.431,
    longitude: -70.611,
    prices: [4450, 5900, 7200],
    areas: [70, 82, 98],
    rent: 690000,
  },
  {
    slug: "nunoa",
    neighborhood: "Sector residencial central",
    latitude: -33.455,
    longitude: -70.598,
    prices: [3800, 4650, 6100],
    areas: [48, 67, 89],
    rent: 540000,
  },
  {
    slug: "las-condes",
    neighborhood: "Sector residencial poniente",
    latitude: -33.415,
    longitude: -70.579,
    prices: [5100, 6900, 8900],
    areas: [51, 78, 108],
    rent: 730000,
  },
  {
    slug: "santiago-centro",
    neighborhood: "Sector urbano central",
    latitude: -33.446,
    longitude: -70.65,
    prices: [2200, 3100, 4200],
    areas: [34, 52, 72],
    rent: 360000,
  },
  {
    slug: "la-florida",
    neighborhood: "Sector residencial norte",
    latitude: -33.516,
    longitude: -70.599,
    prices: [2700, 3550, 4400],
    areas: [43, 61, 77],
    rent: 410000,
  },
  {
    slug: "macul",
    neighborhood: "Sector residencial norte",
    latitude: -33.483,
    longitude: -70.599,
    prices: [2900, 3700, 4800],
    areas: [45, 63, 82],
    rent: 440000,
  },
  {
    slug: "vitacura",
    neighborhood: "Sector residencial sur",
    latitude: -33.399,
    longitude: -70.586,
    prices: [6800, 8900, 11500],
    areas: [65, 92, 125],
    rent: 920000,
  },
] as const;

/** Entirely fictional inventory: prices, availability and attributes are demo data. */
export const PROPERTIES: Property[] = districts.flatMap(
  (district, communeIndex) =>
    district.prices.map((priceUf, index): Property => {
      const sequence = communeIndex * 3 + index;
      const usableM2 = district.areas[index];
      const imageIndex = (sequence % 4) + 1;
      const location = {
        latitude: district.latitude + index * 0.003,
        longitude: district.longitude + index * 0.0035,
      };
      return {
        id: `00000000-0000-4000-8000-${String(sequence + 1).padStart(12, "0")}`,
        slug: `${district.slug}-${["luz", "terraza", "amplitud"][index]}-${index + 1}`,
        title: [
          "Espacios de luz",
          "Vida con terraza",
          "Amplitud para compartir",
        ][index],
        commune: COMMUNES[communeIndex],
        neighborhood: district.neighborhood,
        addressLabel: `Ubicación ficticia aproximada · ${COMMUNES[communeIndex]}`,
        latitude: district.latitude + index * 0.003,
        longitude: district.longitude + index * 0.0035,
        priceUf,
        usableM2,
        totalM2: sequence === 0 ? 79 : usableM2 + [6, 9, 13][index],
        bedrooms: sequence === 0 ? 2 : index + 1,
        bathrooms: index === 0 ? 1 : 2,
        parking: index === 0 && sequence !== 0 ? 0 : index === 2 ? 2 : 1,
        storage: index === 0 && sequence !== 0 ? 0 : 1,
        commonExpensesClp: 55000 + communeIndex * 8500 + index * 23000,
        orientation: ["Nororiente", "Poniente", "Norte"][index],
        builtYear: 2022 - communeIndex - index * 3,
        condition:
          index === 2 && communeIndex === 3
            ? "Por renovar"
            : index === 1
              ? "Bueno"
              : "Excelente",
        status:
          sequence === 11 ? "reserved" : sequence === 20 ? "sold" : "available",
        petsAllowed: sequence === 8 ? null : index !== 2,
        floor: 3 + index * 4 + communeIndex,
        metroDistanceM: metroStations.length
          ? Math.round(
              Math.min(
                ...metroStations.map((station) =>
                  distanceMeters(location, station),
                ),
              ),
            )
          : null,
        amenities:
          index === 0
            ? ["Bicicletero", "Lavandería"]
            : index === 1
              ? ["Bicicletero", "Sala multiuso", "Conserjería"]
              : ["Conserjería", "Quincho", "Áreas comunes"],
        description: `Departamento ficticio de ${usableM2} m² útiles en ${COMMUNES[communeIndex]}, creado exclusivamente para explorar Habitat AI. Superficies, precio, gastos y política de mascotas son supuestos de demostración. Distancia al Metro calculada en línea recta desde la ubicación ficticia al punto más cercano del snapshot OSM; no es ruta ni verificación en terreno. Fotografías de interior referenciales: no representan esta propiedad. Sin oferta comercial ni afiliación con inmobiliarias.`,
        image: `/images/interior-${imageIndex}.jpg`,
        gallery: [0, 1, 2].map(
          (offset) => `/images/interior-${((sequence + offset) % 4) + 1}.jpg`,
        ),
        hasTour: sequence === 0,
        suggestedRentClp: district.rent + index * 145000,
        dataKind: "synthetic",
      };
    }),
);
