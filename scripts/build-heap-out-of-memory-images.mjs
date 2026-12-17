import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const directory = fileURLToPath(new URL("../public/blog/javascript-heap-out-of-memory/", import.meta.url));

// Read the SVG diagram file
const svgPath = fileURLToPath(new URL("v8-heap-zones-diagram.svg", import.meta.url));
const heapZonesSvg = await readFile(svgPath, "utf-8");

await mkdir(directory, { recursive: true });

// Render SVG to WebP
const buffer = await sharp(Buffer.from(heapZonesSvg))
  .resize(1800, null, { withoutEnlargement: true })
  .webp({ quality: 85 })
  .toBuffer();
const info = await sharp(buffer).metadata();
assert.equal(info.format, "webp");
await writeFile(join(directory, "v8-heap-zones-diagram.webp"), buffer);
console.log("v8-heap-zones-diagram.webp", `${Math.round(buffer.length / 1024)} KB`);
