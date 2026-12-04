import { mkdir, writeFile } from "node:fs/promises";

// Bounded read-only Overpass request. No retries or unbounded geographic queries.
const query =
  '[out:json][timeout:25];(nwr["railway"="station"]["name"](-33.56,-70.69,-33.38,-70.53);nwr["shop"="supermarket"]["name"](-33.56,-70.69,-33.38,-70.53);nwr["amenity"="hospital"]["name"](-33.56,-70.69,-33.38,-70.53);nwr["leisure"="park"]["name"](-33.56,-70.69,-33.38,-70.53););out center 180;';
const endpoint =
  process.env.OVERPASS_ENDPOINT ??
  "https://overpass.kumi.systems/api/interpreter";
const sourceUrl = `${endpoint}?data=${encodeURIComponent(query)}`;
const response = await fetch(sourceUrl, {
  headers: {
    Accept: "application/json",
    "User-Agent":
      "HabitatAI-Portfolio-Demo/1.0 (bounded OSM attribution snapshot)",
  },
  signal: AbortSignal.timeout(45000),
});
if (!response.ok) throw new Error(`Overpass returned HTTP ${response.status}`);
const body = await response.text();
let raw;
try {
  raw = JSON.parse(body);
} catch {
  throw new Error(`Overpass did not return JSON: ${body.slice(0, 350)}`);
}
if (!Array.isArray(raw.elements)) throw new Error("Invalid Overpass response");
const fetchedAt = new Date().toISOString();
const seen = new Set();
const points = raw.elements
  .flatMap((element) => {
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    const name = element.tags?.name;
    if (!name || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
    const category =
      element.tags.railway === "station"
        ? "metro"
        : element.tags.shop === "supermarket"
          ? "supermarket"
          : element.tags.amenity === "hospital"
            ? "hospital"
            : "park";
    // Railway stations outside the Metro network are not advertised as Metro.
    if (
      category === "metro" &&
      !/metro/i.test(
        `${element.tags.network ?? ""} ${element.tags.operator ?? ""}`,
      ) &&
      element.tags.station !== "subway" &&
      element.tags.subway !== "yes"
    )
      return [];
    const deduplication = `${category}:${name.toLowerCase()}:${lat.toFixed(3)}:${lon.toFixed(3)}`;
    if (seen.has(deduplication)) return [];
    seen.add(deduplication);
    const osmUrl = `https://www.openstreetmap.org/${element.type}/${element.id}`;
    return [
      {
        id: `osm-${element.type}-${element.id}`,
        name,
        category,
        latitude: lat,
        longitude: lon,
        provenance: "verified",
        source: `OpenStreetMap contributors · ODbL 1.0 · ${osmUrl} · snapshot ${fetchedAt.slice(0, 10)}; fuente cartográfica consultada, sin verificación en terreno.`,
        osmType: element.type,
        osmId: element.id,
        sourceUrl: osmUrl,
        license: "ODbL-1.0",
        fetchedAt,
      },
    ];
  })
  .slice(0, 180);
if (points.length === 0)
  throw new Error(
    "No suitable named points found; existing snapshot unchanged",
  );
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../data/osm-pois.json", import.meta.url),
  JSON.stringify(
    {
      sourceUrl,
      fetchedAt,
      license: "ODbL-1.0",
      attribution: "© OpenStreetMap contributors",
      query,
      elements: raw.elements,
    },
    null,
    2,
  ) + "\n",
);
await writeFile(
  new URL("../data/pois.json", import.meta.url),
  JSON.stringify(points, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    count: points.length,
    categories: Object.fromEntries(
      ["metro", "park", "hospital", "supermarket"].map((category) => [
        category,
        points.filter((p) => p.category === category).length,
      ]),
    ),
    fetchedAt,
  }),
);
