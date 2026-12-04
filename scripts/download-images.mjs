import { mkdir, writeFile } from "node:fs/promises";
const photos = [
  "1600210492486-724fe5c67fb0",
  "1600566752355-35792bedcfea",
  "1600607687920-4e2a09cf159d",
  "1600047509807-ba8f99d2cdde",
];
await mkdir("public/images", { recursive: true });
for (const [i, id] of photos.entries()) {
  const response = await fetch(
    `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=85&fm=jpg`,
  );
  if (!response.ok) throw Error(`Photo ${i + 1}: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 1000) throw Error("Invalid image");
  await writeFile(`public/images/interior-${i + 1}.jpg`, bytes);
  console.log(`Interior ${i + 1}: ${bytes.length} bytes`);
}
