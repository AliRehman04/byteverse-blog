import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Original ByteVerse illustrations for the Ollama "does not support tools" guide. Run once; files are committed.
const directory = fileURLToPath(new URL("../public/blog/ollama-tools/", import.meta.url));
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const sans = "Segoe UI, Arial, sans-serif";
const mono = "Consolas, Courier New, monospace";
const t = (x, y, value, { size = 20, fill = "#0f172a", weight = 400, anchor = "middle", font = sans } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" font-family="${font}" text-anchor="${anchor}">${xml(value)}</text>`;

// The four places Ollama 0.40.19 reads, in the order the article lists them.
const sources = [
  { name: "Go template", detail: "TEMPLATE uses the .Tools variable", since: "July 2024", fill: "#dbeafe", stroke: "#2563eb", ink: "#1e3a8a" },
  { name: "Template inside the GGUF file", detail: "Text contains tools or tool_call", since: "Since 0.30.0", fill: "#dcfce7", stroke: "#16a34a", ink: "#14532d" },
  { name: "Built-in parser", detail: "Parser for the model family", since: "Since 0.12.0", fill: "#ede9fe", stroke: "#7c3aed", ink: "#4c1d95" },
  { name: "Declared capability", detail: "Config lists tools", since: "CAPABILITY tools", fill: "#fef3c7", stroke: "#d97706", ink: "#92400e" },
];
const source = ({ name, detail, since, fill, stroke, ink }, index) => {
  const top = 96 + index * 112;
  return `<rect x="40" y="${top}" width="520" height="96" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="2"/>`
    + `<circle cx="84" cy="${top + 48}" r="22" fill="${stroke}"/>${t(84, top + 56, index + 1, { size: 23, weight: 700, fill: "#ffffff" })}`
    + t(124, top + 41, name, { size: 25, weight: 700, fill: ink, anchor: "start" })
    + t(124, top + 73, detail, { size: 19, fill: "#334155", anchor: "start" })
    + t(544, top + 73, since, { size: 17, weight: 700, fill: ink, anchor: "end" })
    + `<path d="M560 ${top + 48} H600 V318 H632" fill="none" stroke="${stroke}" stroke-width="3"/>`;
};

// Large type on purpose: the article column shows this image at about half size, and smaller on phones.
const diagram = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
<defs><marker id="arrow" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="13" refY="8" orient="auto"><path d="M0 0 L16 8 L0 16 Z" fill="#334155"/></marker></defs>
<rect width="1200" height="675" fill="#f8fafc"/>
${t(600, 56, "Where Ollama looks for tool support", { size: 34, weight: 700 })}
${sources.map(source).join("\n")}
<rect x="632" y="238" width="220" height="160" rx="14" fill="#ffffff" stroke="#334155" stroke-width="3"/>
${t(742, 290, "Does any", { size: 24, weight: 700 })}
${t(742, 322, "source match?", { size: 24, weight: 700 })}
${t(742, 364, "Checked before loading", { size: 17, fill: "#475569" })}
<path d="M852 286 H888 V176 H916" fill="none" stroke="#334155" stroke-width="3" marker-end="url(#arrow)"/>
<path d="M852 350 H888 V452 H916" fill="none" stroke="#334155" stroke-width="3" marker-end="url(#arrow)"/>
${t(872, 220, "Yes", { size: 19, weight: 700, fill: "#15803d", anchor: "end" })}
${t(872, 420, "No", { size: 19, weight: 700, fill: "#b91c1c", anchor: "end" })}
<rect x="920" y="112" width="244" height="128" rx="12" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/>
${t(1042, 160, "Request accepted", { size: 24, weight: 700, fill: "#14532d" })}
${t(1042, 194, "ollama show lists tools", { size: 18, fill: "#14532d" })}
${t(1042, 220, "and the model loads", { size: 18, fill: "#14532d" })}
<rect x="920" y="384" width="244" height="150" rx="12" fill="#fee2e2" stroke="#dc2626" stroke-width="3"/>
${t(1042, 430, "HTTP 400", { size: 26, weight: 700, fill: "#7f1d1d" })}
${t(1042, 468, "does not support", { size: 20, fill: "#7f1d1d", font: mono })}
${t(1042, 496, "tools", { size: 20, fill: "#7f1d1d", font: mono })}
${t(600, 592, "The check only runs when a request carries a tools list. Plain chat is not affected.", { size: 19, fill: "#334155" })}
${t(600, 632, "Based on the Ollama 0.40.19 source code. Checked 28 November 2026.", { size: 17, fill: "#475569" })}
</svg>`;

const chip = (x, width, label) => `<rect x="${x}" y="584" width="${width}" height="38" rx="19" fill="#ffffff" fill-opacity="0.08" stroke="#64748b"/>`
  + t(x + width / 2, 609, label, { size: 17, weight: 700, fill: "#e2e8f0" });
const chips = [["Update Ollama", 158], ["Switch model", 146], ["Fix the Modelfile", 180], ["App settings", 142]];
const chipStart = (1200 - chips.reduce((sum, [, width]) => sum + width, 0) - 14 * (chips.length - 1)) / 2;
const line = (y, value, fill, weight = 400) => t(186, y, value, { size: 22, fill, anchor: "start", font: mono, weight });
const cover = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#1a1530"/></linearGradient></defs>
<rect width="1200" height="675" fill="url(#bg)"/>
<rect x="150" y="70" width="900" height="300" rx="16" fill="#0f172a" stroke="#334155" stroke-width="2"/>
<rect x="150" y="70" width="900" height="50" rx="16" fill="#1e293b"/><rect x="150" y="104" width="900" height="16" fill="#1e293b"/>
<circle cx="182" cy="95" r="7" fill="#ef4444"/><circle cx="206" cy="95" r="7" fill="#f59e0b"/><circle cx="230" cy="95" r="7" fill="#22c55e"/>
${t(600, 101, "Request with tools", { size: 18, fill: "#cbd5e1" })}
${line(166, "POST /api/chat", "#94a3b8")}
${line(200, '{ "model": "gemma3:4b", "tools": [ ... ] }', "#94a3b8")}
${line(250, "HTTP 400", "#fca5a5", 700)}
<rect x="174" y="270" width="852" height="74" rx="10" fill="#450a0a" stroke="#f87171" stroke-width="2" stroke-dasharray="8 6"/>
${line(301, '{"error":"registry.ollama.ai/library/gemma3:4b', "#fecaca")}
${line(331, 'does not support tools"}', "#fecaca", 700)}
${t(600, 462, "Ollama: does not support tools?", { size: 52, weight: 800, fill: "#f8fafc" })}
${t(600, 516, "Check ollama show, then fix the version, the model or the app", { size: 25, fill: "#cbd5e1" })}
${chips.map(([label, width], index) => chip(chipStart + chips.slice(0, index).reduce((sum, [, previous]) => sum + previous + 14, 0), width, label)).join("")}
</svg>`;

await mkdir(directory, { recursive: true });
for (const [name, svg] of [["ollama-tools-capability-sources.png", diagram], ["ollama-does-not-support-tools-cover.png", cover]]) {
  const buffer = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
  const info = await sharp(buffer).metadata();
  assert.deepEqual([info.width, info.height, info.format], [1200, 675, "png"]);
  await writeFile(new URL(`file:///${directory.replaceAll("\\", "/")}${name}`), buffer);
  console.log(name, `${Math.round(buffer.length / 1024)} KB`);
}
