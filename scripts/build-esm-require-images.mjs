import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Original ByteVerse diagrams for the "require is not defined in ES module scope" guide.
const directory = fileURLToPath(new URL("../public/blog/require-is-not-defined-in-es-module-scope/", import.meta.url));
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const sans = "Segoe UI, Arial, sans-serif";
const mono = "Consolas, Courier New, monospace";
const t = (x, y, value, { size = 24, fill = "#e2e8f0", weight = 400, anchor = "middle", font = sans } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" font-family="${font}" text-anchor="${anchor}">${xml(value)}</text>`;
const frame = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="${width}" height="${height}" fill="#0f141c"/>
${body}
</svg>`;
const arrow = (id, fill) => `<marker id="${id}" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto"><path d="M0 0 L14 7 L0 14 Z" fill="${fill}"/></marker>`;

// Diagram 1: Decision flowchart — Is your file ESM or CJS? -> 5 fixes (1500x960)
const fixes = [
  { x: 55, title: "Fix 1: Use import", sub: "Replace require() with", code: "import x from 'pkg'", color: "#22c55e", bg: "#0e291a", goal: "Want ESM" },
  { x: 340, title: "Fix 2: Remove type", sub: "Delete from package.json", code: '"type": "module"', color: "#38bdf8", bg: "#0d2536", goal: "Want CJS" },
  { x: 625, title: "Fix 3: Rename .cjs", sub: "Keep ESM elsewhere", code: "mv file.js file.cjs", color: "#38bdf8", bg: "#0d2536", goal: "1-2 CJS files" },
  { x: 910, title: "Fix 4: createRequire", sub: "Load CJS inside ESM", code: "createRequire(url)", color: "#f59e0b", bg: "#2b1d08", goal: "Hybrid project" },
  { x: 1195, title: "Fix 5: Node 22.12+", sub: "For ERR_REQUIRE_ESM", code: "require(esm-pkg)", color: "#a78bfa", bg: "#1f1636", goal: "CJS -> ESM pkg" },
];
const flowchart = frame(1500, 960, `<defs>${arrow("g", "#22c55e")}${arrow("b", "#38bdf8")}${arrow("a", "#f59e0b")}${arrow("p", "#a78bfa")}</defs>
${t(750, 68, "How to diagnose and fix: require is not defined in ES module scope", { size: 34, weight: 700, fill: "#f8fafc" })}
<rect x="380" y="108" width="740" height="84" rx="18" fill="#182232" stroke="#22c55e" stroke-width="3"/>
${t(750, 146, "Step 1: Why is Node treating this file as ESM?", { size: 24, weight: 700, fill: "#f8fafc" })}
${t(750, 176, 'Check nearest package.json ("type": "module") or .mjs extension', { size: 17, fill: "#94a3b8", font: mono })}
<line x1="750" y1="192" x2="750" y2="256" stroke="#22c55e" stroke-width="3" marker-end="url(#g)"/>
<rect x="460" y="260" width="580" height="84" rx="18" fill="#182232" stroke="#38bdf8" stroke-width="3"/>
${t(750, 298, "Step 2: Which module system do you want?", { size: 24, weight: 700, fill: "#f8fafc" })}
${t(750, 328, "Pick the branch that matches your project setup", { size: 18, fill: "#94a3b8" })}
<line x1="750" y1="344" x2="750" y2="410" stroke="#64748b" stroke-width="3"/>
<line x1="180" y1="410" x2="1320" y2="410" stroke="#64748b" stroke-width="3"/>
${fixes.map((f) => {
  const cx = f.x + 125;
  const marker = f.color === "#22c55e" ? "g" : f.color === "#38bdf8" ? "b" : f.color === "#f59e0b" ? "a" : "p";
  return `<line x1="${cx}" y1="410" x2="${cx}" y2="482" stroke="${f.color}" stroke-width="3" marker-end="url(#${marker})"/>
<rect x="${f.x + 25}" y="426" width="200" height="36" rx="18" fill="${f.bg}" stroke="${f.color}" stroke-width="2"/>
${t(cx, 450, f.goal, { size: 17, weight: 700, fill: "#f8fafc" })}
<rect x="${f.x}" y="492" width="250" height="290" rx="18" fill="#161d27" stroke="${f.color}" stroke-width="2.5"/>
${t(cx, 548, f.title, { size: 23, weight: 700, fill: "#f8fafc" })}
${t(cx, 594, f.sub, { size: 18, fill: "#94a3b8" })}
<rect x="${f.x + 18}" y="638" width="214" height="58" rx="10" fill="#0b1017" stroke="#2d3748" stroke-width="1.5"/>
${t(cx, 673, f.code, { size: 16, weight: 700, fill: f.color, font: mono })}`;
}).join("\n")}
<rect x="180" y="836" width="1140" height="72" rx="14" fill="#161d27" stroke="#2d3748" stroke-width="2"/>
${t(750, 880, "Verify: run  node -e \"console.log(typeof require)\"  and test your target file with  node your-file.js", { size: 20, fill: "#cbd5e1", font: mono })}`);

// Diagram 2: CommonJS vs ES Modules side-by-side comparison (1500x920)
const compRows = [
  ["Default import", "const app = require('express')", "import app from 'express'"],
  ["Named import", "const { join } = require('path')", "import { join } from 'path'"],
  ["JSON import", "const cfg = require('./cfg.json')", "import cfg from './cfg.json' with { type: 'json' }"],
  ["Default export", "module.exports = myFn", "export default myFn"],
  ["Named export", "exports.myFn = myFn", "export const myFn = myFn"],
  ["Directory path", "__dirname / __filename", "import.meta.dirname / import.meta.filename"],
  ["Conditional load", "if (ok) require('./mod')", "if (ok) await import('./mod')"],
];
const comparison = frame(1500, 920, `${t(750, 68, "CommonJS (CJS) vs ES Modules (ESM) Quick Syntax Comparison", { size: 34, weight: 700, fill: "#f8fafc" })}
<rect x="50" y="106" width="1400" height="62" rx="12" fill="#1b2432"/>
${t(150, 145, "Pattern", { size: 22, weight: 700, fill: "#94a3b8", anchor: "start" })}
${t(545, 145, "CommonJS (.cjs / default .js)", { size: 22, weight: 700, fill: "#38bdf8" })}
${t(1105, 145, "ES Modules (.mjs / type: module)", { size: 22, weight: 700, fill: "#22c55e" })}
${compRows.map(([label, cjs, esm], i) => {
  const y = 186 + i * 96;
  return `<rect x="50" y="${y}" width="1400" height="80" rx="12" fill="#151c26" stroke="#263142" stroke-width="2"/>
${t(76, y + 48, label, { size: 21, weight: 700, fill: "#f8fafc", anchor: "start" })}
<rect x="295" y="${y + 15}" width="490" height="50" rx="8" fill="#0d1520" stroke="#1e3a5f" stroke-width="1.5"/>
${t(315, y + 46, cjs, { size: 17, fill: "#bae6fd", anchor: "start", font: mono })}
<rect x="815" y="${y + 15}" width="610" height="50" rx="8" fill="#0c1c15" stroke="#14532d" stroke-width="1.5"/>
${t(835, y + 46, esm, { size: 17, fill: "#bbf7d0", anchor: "start", font: mono })}`;
}).join("\n")}
${t(750, 888, "Node.js 20.11+ supports import.meta.dirname; JSON import attributes require Node.js 20.10+.", { size: 19, fill: "#94a3b8" })}`);

await mkdir(directory, { recursive: true });
const outputs = [
  ["esm-cjs-decision-flowchart.webp", flowchart, 1500, 960],
  ["commonjs-vs-esm-comparison.webp", comparison, 1500, 920],
];
for (const [name, svg, width, height] of outputs) {
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer();
  const info = await sharp(buffer).metadata();
  assert.deepEqual([info.width, info.height, info.format], [width, height, "webp"]);
  await writeFile(join(directory, name), buffer);
  console.log(name, `${Math.round(buffer.length / 1024)} KB`);
}
