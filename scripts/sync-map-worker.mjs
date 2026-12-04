import { copyFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
const root = new URL("../", import.meta.url);
await mkdir(new URL("public/vendor/maplibre/", root), { recursive: true });
for (const [source, target] of [
  ["dist/maplibre-gl-worker.mjs", "maplibre-gl-worker.mjs"],
  ["LICENSE.txt", "LICENSE.txt"],
]) {
  await copyFile(
    new URL(`node_modules/maplibre-gl/${source}`, root),
    new URL(`public/vendor/maplibre/${target}`, root),
  );
}
console.log(
  "MapLibre worker copied from the locked dependency to",
  fileURLToPath(new URL("public/vendor/maplibre/", root)),
);
