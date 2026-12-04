import {
  COMMUNES,
  type Filters,
  type Property,
  type SearchInterpretation,
} from "./types";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function filterProperties(
  properties: readonly Property[],
  filters: Filters,
): Property[] {
  const query = normalize(filters.query?.trim() ?? "");
  const result = properties.filter(
    (p) =>
      (!query ||
        normalize(
          `${p.title} ${p.commune} ${p.neighborhood} ${p.description}`,
        ).includes(query)) &&
      (!filters.communes?.length || filters.communes.includes(p.commune)) &&
      (filters.minUf === undefined || p.priceUf >= filters.minUf) &&
      (filters.maxUf === undefined || p.priceUf <= filters.maxUf) &&
      (filters.bedrooms === undefined || p.bedrooms === filters.bedrooms) &&
      (filters.minBathrooms === undefined ||
        p.bathrooms >= filters.minBathrooms) &&
      (filters.minUsableM2 === undefined ||
        p.usableM2 >= filters.minUsableM2) &&
      (filters.parking === undefined || p.parking > 0 === filters.parking) &&
      (filters.storage === undefined || p.storage > 0 === filters.storage) &&
      (filters.pets === undefined || p.petsAllowed === filters.pets) &&
      (filters.nearMetro === undefined ||
        (p.metroDistanceM !== null &&
          (filters.nearMetro
            ? p.metroDistanceM <= 800
            : p.metroDistanceM > 800))) &&
      (!filters.tourOnly || p.hasTour) &&
      (!filters.status || p.status === filters.status),
  );
  switch (filters.sort) {
    case "price-asc":
      return result.sort((a, b) => a.priceUf - b.priceUf);
    case "price-desc":
      return result.sort((a, b) => b.priceUf - a.priceUf);
    case "area-desc":
      return result.sort((a, b) => b.usableM2 - a.usableM2);
    case "commune":
      return result.sort((a, b) => a.commune.localeCompare(b.commune, "es"));
    default:
      return result;
  }
}

const words: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  veinte: 20,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
};
const numberPattern =
  "(?:\\d[\\d.,]*|(?:un[oa]?|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)(?:\\s+mil(?:\\s+(?:cien|doscientos|trescientos|cuatrocientos|quinientos|seiscientos|setecientos|ochocientos|novecientos))?)?)";
function parseNumber(raw: string): number {
  if (/\d/.test(raw))
    return Number(raw.replace(/\.(?=\d{3}(?:\D|$))/g, "").replace(",", "."));
  const parts = raw.split(/\s+mil(?:\s+)?/);
  const hundreds: Record<string, number> = {
    cien: 100,
    doscientos: 200,
    trescientos: 300,
    cuatrocientos: 400,
    quinientos: 500,
    seiscientos: 600,
    setecientos: 700,
    ochocientos: 800,
    novecientos: 900,
  };
  return parts.length > 1
    ? (words[parts[0]] ?? 0) * 1000 + (hundreds[parts[1]] ?? 0)
    : (words[raw] ?? 0);
}

/** Small deterministic interpreter. Every unconsumed meaningful fragment is disclosed. */
export function interpretQuery(query: string): SearchInterpretation {
  const filters: Filters = {};
  const explanation: string[] = [];
  const unresolved: string[] = [];
  if (query.length > 2000)
    return {
      filters,
      explanation,
      unresolved: ["Consulta demasiado larga: máximo 2000 caracteres."],
      engine: "rules",
    };
  let text = normalize(query);
  const consume = (
    pattern: RegExp,
    action: (match: RegExpMatchArray) => void,
  ) => {
    text = text.replace(pattern, (...args: unknown[]) => {
      const match = args.slice(0, -2) as string[];
      action(match as RegExpMatchArray);
      return " ";
    });
  };
  for (const commune of COMMUNES) {
    const name = normalize(commune);
    const pattern = new RegExp(
      `\\b(?:(sin|excepto|excluir|no en)\\s+)?${name === "santiago centro" ? "santiago(?: centro)?" : name}\\b`,
      "g",
    );
    consume(pattern, (match) => {
      if (match[1])
        unresolved.push(
          `Exclusión de comuna no aplicada: ${commune}. Usa el selector de comunas.`,
        );
      else
        filters.communes = [...new Set([...(filters.communes ?? []), commune])];
    });
  }
  if (filters.communes)
    explanation.push(`Comunas: ${filters.communes.join(", ")}.`);
  const assigned = new Map<string, number | boolean>();
  const conflicts = new Set<string>();
  const set = (key: keyof Filters, value: number | boolean, label: string) => {
    if (conflicts.has(key)) return;
    if (assigned.has(key) && assigned.get(key) !== value) {
      delete filters[key];
      conflicts.add(key);
      unresolved.push(
        `Criterios contradictorios para ${label}; no se aplicó ese filtro.`,
      );
      return;
    }
    assigned.set(key, value);
    Object.assign(filters, { [key]: value });
  };
  consume(
    new RegExp(
      `\\b(?:no(?: quiero| necesito)?|sin|excepto)\\s+${numberPattern}\\s*(?:dormitorios?|habitaciones?|banos?)\\b`,
      "g",
    ),
    (m) =>
      unresolved.push(
        `Negación numérica no compatible: «${m[0]}». No se aplicó.`,
      ),
  );
  consume(
    new RegExp(
      `\\b(?:al menos|minimo|maximo|hasta|mas de|menos de)\\s+${numberPattern}\\s*(?:dormitorios?|habitaciones?)\\b`,
      "g",
    ),
    (m) =>
      unresolved.push(
        `Rango de dormitorios no compatible con el filtro exacto: «${m[0]}». No se aplicó.`,
      ),
  );
  consume(
    new RegExp(
      `\\b(${numberPattern})\\s*(?:dormitorios?|habitaciones?|dorms?)\\b`,
      "g",
    ),
    (m) => set("bedrooms", parseNumber(m[1]), "dormitorios"),
  );
  consume(new RegExp(`\\b(${numberPattern})\\s*banos?\\b`, "g"), (m) =>
    set("minBathrooms", parseNumber(m[1]), "baños mínimos"),
  );
  consume(
    new RegExp(
      `(?:desde|minimo|al menos|mas de)\\s*(${numberPattern})\\s*(?:m2|m²|metros(?: cuadrados)?)`,
      "g",
    ),
    (m) => set("minUsableM2", parseNumber(m[1]), "superficie mínima"),
  );
  consume(
    new RegExp(
      `entre\\s+(${numberPattern})\\s*(?:uf\\s*)?y\\s+(${numberPattern})\\s*uf\\b`,
      "g",
    ),
    (m) => {
      set("minUf", parseNumber(m[1]), "precio mínimo UF");
      set("maxUf", parseNumber(m[2]), "presupuesto máximo UF");
    },
  );
  consume(
    new RegExp(`(?:desde|minimo|mas de)\\s*(${numberPattern})\\s*uf\\b`, "g"),
    (m) => set("minUf", parseNumber(m[1]), "precio mínimo UF"),
  );
  consume(
    new RegExp(
      `(?:(hasta|maximo|menos de|bajo|presupuesto(?: de)?)\\s*)?(${numberPattern})\\s*uf\\b`,
      "g",
    ),
    (m) => set("maxUf", parseNumber(m[2]), "presupuesto máximo UF"),
  );
  for (const [key, term] of [
    ["parking", "estacionamiento(?:s)?"],
    ["storage", "bodega(?:s)?"],
    ["pets", "mascotas?"],
  ] as const) {
    consume(
      new RegExp(
        `\\b(?:(sin|no(?: quiero| necesito)?|no permite[n]?|no acepta[n]?)\\s+|(?:con|acepta[n]?|permite[n]?|apto para)\\s+)?${term}\\b`,
        "g",
      ),
      (m) => set(key, !m[1], key),
    );
  }
  consume(
    /\b(?:(lejos del?|sin|no cerca del?)\s+|(?:cerca del?|cercano al?|a pasos del?|con)\s+)?metro\b/g,
    (m) => set("nearMetro", !/^(lejos|sin|no)/.test(m[0]), "cercanía al Metro"),
  );
  consume(/\b(?:con\s+)?(?:tour(?: 3d)?|recorrido 3d)\b/g, () =>
    set("tourOnly", true, "recorrido 3D"),
  );
  if (
    filters.maxUf !== undefined &&
    filters.minUf !== undefined &&
    filters.minUf > filters.maxUf
  ) {
    delete filters.minUf;
    delete filters.maxUf;
    unresolved.push(
      "Rango UF contradictorio; no se aplicó el rango de precios.",
    );
  }
  if (filters.bedrooms !== undefined)
    explanation.push(`Exactamente ${filters.bedrooms} dormitorios.`);
  if (filters.minBathrooms !== undefined)
    explanation.push(`Al menos ${filters.minBathrooms} baños.`);
  if (filters.minUsableM2 !== undefined)
    explanation.push(`Desde ${filters.minUsableM2} m² útiles.`);
  if (filters.maxUf !== undefined)
    explanation.push(`Hasta ${filters.maxUf} UF.`);
  if (filters.minUf !== undefined)
    explanation.push(`Desde ${filters.minUf} UF.`);
  for (const [key, label] of [
    ["parking", "estacionamiento"],
    ["storage", "bodega"],
    ["pets", "permiso de mascotas"],
  ] as const)
    if (filters[key] !== undefined)
      explanation.push(`${filters[key] ? "Con" : "Sin"} ${label}.`);
  if (filters.nearMetro !== undefined)
    explanation.push(
      filters.nearMetro
        ? "Metro a 800 m o menos en línea recta desde ubicación ficticia a un punto del snapshot OSM; no es tiempo de viaje."
        : "Metro a más de 800 m en línea recta desde ubicación ficticia a un punto del snapshot OSM.",
    );
  if (filters.tourOnly) explanation.push("Con recorrido 3D.");
  const leftover = text
    .replace(
      /\b(busco|quiero|necesito|departamentos?|deptos?|un|una|en|de|del|la|el|los|las|y|o|con|que|tenga|tengan|para|por|favor|idealmente|al|menos|precio)\b/g,
      " ",
    )
    .replace(/[.,;:!?¿¡]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (leftover)
    unresolved.push(
      `No interpretado: «${leftover}». No se aplicó como filtro.`,
    );
  return { filters, explanation, unresolved, engine: "rules" };
}

export function propertyInsights(
  property: Property,
  properties: readonly Property[],
): { advantages: string[]; tradeoffs: string[] } {
  const advantages: string[] = [];
  const tradeoffs: string[] = [];
  const peers = properties.filter(
    (p) => p.commune === property.commune && p.id !== property.id,
  );
  if (peers.length) {
    const average =
      peers.reduce((sum, p) => sum + p.priceUf / p.usableM2, 0) / peers.length;
    (property.priceUf / property.usableM2 <= average
      ? advantages
      : tradeoffs
    ).push(
      `Precio por m² ${property.priceUf / property.usableM2 <= average ? "igual o menor" : "mayor"} que el promedio de otros ${peers.length} departamentos ficticios de ${property.commune}.`,
    );
  }
  if (property.parking > 0)
    advantages.push(
      `Incluye ${property.parking} estacionamiento(s) según la ficha sintética.`,
    );
  else tradeoffs.push("La ficha no incluye estacionamiento.");
  if (property.metroDistanceM === null)
    tradeoffs.push("No hay distancia al Metro declarada.");
  else
    (property.metroDistanceM <= 800 ? advantages : tradeoffs).push(
      `Metro: ${property.metroDistanceM} m en línea recta desde ubicación ficticia al punto OSM más cercano del snapshot; no verificada en terreno.`,
    );
  if (property.petsAllowed === true)
    advantages.push("La ficha sintética permite mascotas.");
  else
    tradeoffs.push(
      property.petsAllowed === null
        ? "Política de mascotas sin confirmar."
        : "La ficha sintética no permite mascotas.",
    );
  if (property.condition === "Por renovar")
    tradeoffs.push(
      "Condición declarada: por renovar; no se estimó costo de obras.",
    );
  if (property.status !== "available")
    tradeoffs.push(
      property.status === "sold"
        ? "Estado de demostración: vendido."
        : "Estado de demostración: reservado.",
    );
  return { advantages, tradeoffs };
}
