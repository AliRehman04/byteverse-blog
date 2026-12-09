import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Original ByteVerse diagrams for the btoa/atob errors guide. Every value shown was reproduced
// in Node.js 24.12.0 and Chromium 156 on 9 December 2026. Run once; WebP outputs are committed.
const directory = fileURLToPath(new URL("../public/blog/btoa-atob-errors-javascript/", import.meta.url));
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const sans = "Segoe UI, Arial, sans-serif";
const mono = "Consolas, Courier New, monospace";
const t = (x, y, value, { size = 24, fill = "#e2e8f0", weight = 400, anchor = "middle", font = sans } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" font-family="${font}" text-anchor="${anchor}">${xml(value)}</text>`;
const frame = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="${width}" height="${height}" fill="#14161a"/>
${body}
</svg>`;
const arrow = (id, fill) => `<marker id="${id}" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="13" refY="8" orient="auto"><path d="M0 0 L16 8 L0 16 Z" fill="${fill}"/></marker>`;
const TEAL = "#14b8a6";
const RED = "#f87171";
const AMBER = "#fbbf24";

// Image 1: Hero (1600x900): text -> btoa() fails; text -> TextEncoder (UTF-8 bytes) -> Base64 works
const bytes = ["63", "61", "66", "C3", "A9", "20", "E2", "9C", "93", "20", "F0", "9F", "98", "80"];
const byteRow = bytes.map((b, i) => {
  const x = 596 + (i % 7) * 52;
  const y = 470 + Math.floor(i / 7) * 58;
  const multi = i >= 3 && i !== 5 && i !== 9;
  return `<rect x="${x}" y="${y}" width="44" height="44" rx="7" fill="${multi ? "#134e4a" : "#1e293b"}" stroke="${multi ? TEAL : "#475569"}" stroke-width="2"/>${t(x + 22, y + 30, b, { size: 17, weight: 700, fill: multi ? "#ccfbf1" : "#cbd5e1", font: mono })}`;
}).join("\n");
const hero = frame(1600, 900, `<defs>${arrow("ht", TEAL)}${arrow("hr", RED)}</defs>
${t(800, 84, "btoa() encodes bytes, not text", { size: 44, weight: 700, fill: "#f8fafc" })}
${t(800, 128, "Encode the string to UTF-8 first, then Base64-encode the bytes", { size: 24, fill: "#94a3b8" })}
<rect x="80" y="380" width="380" height="190" rx="20" fill="#1b1f26" stroke="#334155" stroke-width="2.5"/>
${t(270, 436, "JavaScript string", { size: 22, weight: 600, fill: "#94a3b8" })}
${t(270, 500, '"café ✓"', { size: 44, weight: 700, fill: "#f8fafc", font: mono })}
${t(270, 546, "+ emoji, Urdu, curly quotes…", { size: 19, fill: "#64748b" })}
<path d="M 270 380 V 250 H 1080" fill="none" stroke="${RED}" stroke-width="4" stroke-dasharray="14 10" marker-end="url(#hr)"/>
<rect x="560" y="216" width="200" height="56" rx="28" fill="#2c1619" stroke="${RED}" stroke-width="2.5"/>
${t(660, 253, "btoa(text)", { size: 24, weight: 700, fill: "#fca5a5", font: mono })}
<rect x="1100" y="190" width="420" height="124" rx="16" fill="#2c1619" stroke="${RED}" stroke-width="2.5"/>
${t(1310, 238, "InvalidCharacterError", { size: 26, weight: 700, fill: "#fca5a5", font: mono })}
${t(1310, 280, "…outside of the Latin1 range", { size: 21, fill: "#fecaca" })}
<line x1="460" y1="475" x2="560" y2="475" stroke="${TEAL}" stroke-width="4" marker-end="url(#ht)"/>
<rect x="570" y="380" width="420" height="250" rx="20" fill="#1b1f26" stroke="${TEAL}" stroke-width="2.5"/>
${t(780, 430, "TextEncoder → UTF-8 bytes", { size: 23, weight: 700, fill: "#5eead4" })}
${byteRow}
<line x1="990" y1="505" x2="1090" y2="505" stroke="${TEAL}" stroke-width="4" marker-end="url(#ht)"/>
<rect x="1100" y="420" width="420" height="170" rx="20" fill="#0f2928" stroke="${TEAL}" stroke-width="2.5"/>
${t(1310, 470, "Base64 (works everywhere)", { size: 23, weight: 700, fill: "#5eead4" })}
${t(1310, 530, "Y2Fmw6kg4pyT", { size: 34, weight: 700, fill: "#f8fafc", font: mono })}
${t(1310, 566, "IPCfmIA=", { size: 34, weight: 700, fill: "#f8fafc", font: mono })}
<rect x="250" y="720" width="1100" height="100" rx="16" fill="#1b1f26" stroke="#2d333b" stroke-width="2"/>
${t(800, 765, "bytes.toBase64()  ·  or  btoa(binaryString)  ·  or  Buffer.from(text).toString(\"base64\")", { size: 22, fill: "#cbd5e1", font: mono })}
${t(800, 800, "Same output in Chromium 156 and Node.js 24.12", { size: 19, fill: "#64748b" })}`);

// Image 2: Diagnosis flowchart (1200x1600)
const checks = [
  ["Contains - or _ ?", "Base64URL (JWT, URL param)", "Swap - → +  and  _ → /, re-pad"],
  ["Starts with data: ?", "Data URI prefix", "Keep only the part after the comma"],
  ["length % 4 === 1 ?", "Truncated or over-padded", "Fix storage/transport; get full value"],
  ["Value is null / undefined ?", "Lost before decoding", "Type-check; atob(null) returns \"ée\""],
];
const flow = frame(1200, 1600, `<defs>${arrow("ft", TEAL)}${arrow("fr", RED)}${arrow("fa", AMBER)}</defs>
${t(600, 70, "Which btoa / atob error do you have?", { size: 38, weight: 700, fill: "#f8fafc" })}
<rect x="400" y="110" width="400" height="80" rx="40" fill="#1c232d" stroke="${TEAL}" stroke-width="3"/>
${t(600, 160, "Read the error message", { size: 27, weight: 700, fill: "#f8fafc" })}
<path d="M 400 150 H 220 V 250" fill="none" stroke="${AMBER}" stroke-width="3.5" marker-end="url(#fa)"/>
<path d="M 800 150 H 900 V 250" fill="none" stroke="${RED}" stroke-width="3.5" marker-end="url(#fr)"/>
<rect x="40" y="262" width="360" height="300" rx="18" fill="#1b1f26" stroke="${AMBER}" stroke-width="2.5"/>
${t(220, 312, "\"…Latin1 range\"", { size: 25, weight: 700, fill: "#fde68a" })}
${t(220, 346, "Encoding (btoa)", { size: 20, fill: "#94a3b8" })}
${t(220, 400, "A character above U+00FF", { size: 20, fill: "#e2e8f0" })}
${t(220, 430, "(emoji, ✓, €, Urdu, Chinese)", { size: 19, fill: "#94a3b8" })}
<rect x="70" y="462" width="300" height="70" rx="12" fill="#0f2928" stroke="${TEAL}" stroke-width="2"/>
${t(220, 494, "TextEncoder → bytes", { size: 20, weight: 700, fill: "#5eead4" })}
${t(220, 520, "→ toBase64() / btoa()", { size: 19, fill: "#99f6e4", font: mono })}
<rect x="620" y="262" width="540" height="90" rx="18" fill="#2c1619" stroke="${RED}" stroke-width="2.5"/>
${t(890, 302, "\"…not correctly encoded\"", { size: 25, weight: 700, fill: "#fca5a5" })}
${t(890, 334, "Decoding (atob) — check in this order", { size: 19, fill: "#fecaca" })}
${checks.map(([q, cause, fix], i) => {
  const y = 610 + i * 235;
  return `<line x1="890" y1="${i === 0 ? 352 : y - 54}" x2="890" y2="${y - 6}" stroke="${RED}" stroke-opacity="0.7" stroke-width="3" marker-end="url(#fr)"/>
<path d="M 890 ${y} L 1150 ${y + 60} L 890 ${y + 120} L 630 ${y + 60} Z" fill="#1c232d" stroke="#60a5fa" stroke-width="2.5"/>
${t(890, y + 68, q, { size: 22, weight: 700, fill: "#f8fafc", font: mono })}
<line x1="630" y1="${y + 60}" x2="530" y2="${y + 60}" stroke="${TEAL}" stroke-width="3" marker-end="url(#ft)"/>
${t(580, y + 50, "yes", { size: 17, weight: 700, fill: "#5eead4" })}
<rect x="40" y="${y + 10}" width="480" height="100" rx="14" fill="#0f2928" stroke="${TEAL}" stroke-width="2"/>
${t(64, y + 50, cause, { size: 21, weight: 700, fill: "#f8fafc", anchor: "start" })}
${t(64, y + 84, fix, { size: 18, fill: "#99f6e4", anchor: "start" })}
${i < checks.length - 1 ? t(905, y + 160, "no", { size: 17, weight: 700, fill: "#fca5a5", anchor: "start" }) : ""}`;
}).join("\n")}
${t(600, 1550, "Tip: console.log(JSON.stringify(value), typeof value, value?.length) before you change any code", { size: 19, fill: "#64748b" })}`);

// Image 3: Base64 vs Base64URL (1600x900)
const sample = (x, y, chars, hi) => {
  let cx = x;
  return chars.split("").map((ch) => {
    const h = hi[ch];
    const box = `<rect x="${cx}" y="${y}" width="40" height="54" rx="6" fill="${h ? h.bg : "#1e293b"}" stroke="${h ? h.stroke : "#334155"}" stroke-width="2"/>${t(cx + 20, y + 37, ch, { size: 26, weight: 700, fill: h ? h.fg : "#e2e8f0", font: mono })}`;
    cx += 46;
    return box;
  }).join("");
};
const amberHi = { bg: "#3b2f12", stroke: AMBER, fg: "#fde68a" };
const tealHi = { bg: "#134e4a", stroke: TEAL, fg: "#ccfbf1" };
const alphabet = frame(1600, 900, `${t(800, 76, "Base64 vs Base64URL: same bytes, different alphabet", { size: 40, weight: 700, fill: "#f8fafc" })}
<rect x="60" y="120" width="710" height="560" rx="20" fill="#1b1f26" stroke="${AMBER}" stroke-width="2.5"/>
${t(415, 178, "Base64 (RFC 4648 §4)", { size: 30, weight: 700, fill: "#fde68a" })}
${t(415, 214, "What atob() and btoa() expect", { size: 20, fill: "#94a3b8" })}
${t(100, 278, "A–Z  a–z  0–9", { size: 28, weight: 700, fill: "#e2e8f0", anchor: "start", font: mono })}
${sample(100, 304, "+/=", { "+": amberHi, "/": amberHi, "=": amberHi })}
${t(260, 341, "62nd, 63rd char + padding", { size: 20, fill: "#94a3b8", anchor: "start" })}
${t(100, 430, "Bytes FB FF BF encode to:", { size: 21, fill: "#cbd5e1", anchor: "start" })}
${sample(100, 452, "+/+/", { "+": amberHi, "/": amberHi })}
${t(100, 560, "Bytes FB FF encode to:", { size: 21, fill: "#cbd5e1", anchor: "start" })}
${sample(100, 582, "+/8=", { "+": amberHi, "/": amberHi, "=": amberHi })}
<rect x="830" y="120" width="710" height="560" rx="20" fill="#1b1f26" stroke="${TEAL}" stroke-width="2.5"/>
${t(1185, 178, "Base64URL (RFC 4648 §5)", { size: 30, weight: 700, fill: "#5eead4" })}
${t(1185, 214, "JWTs, URL params, Web Push keys", { size: 20, fill: "#94a3b8" })}
${t(870, 278, "A–Z  a–z  0–9", { size: 28, weight: 700, fill: "#e2e8f0", anchor: "start", font: mono })}
${sample(870, 304, "-_", { "-": tealHi, _: tealHi })}
<rect x="964" y="304" width="40" height="54" rx="6" fill="none" stroke="#64748b" stroke-width="2" stroke-dasharray="6 5"/>
${t(984, 341, "=", { size: 26, weight: 700, fill: "#64748b", font: mono })}
<line x1="968" y1="352" x2="1000" y2="310" stroke="${RED}" stroke-width="3"/>
${t(1030, 341, "padding usually dropped", { size: 20, fill: "#94a3b8", anchor: "start" })}
${t(870, 430, "Same bytes FB FF BF:", { size: 21, fill: "#cbd5e1", anchor: "start" })}
${sample(870, 452, "-_-_", { "-": tealHi, _: tealHi })}
${t(870, 560, "Same bytes FB FF:", { size: 21, fill: "#cbd5e1", anchor: "start" })}
${sample(870, 582, "-_8", { "-": tealHi, _: tealHi })}
${t(1030, 619, "← atob() throws on this", { size: 20, weight: 700, fill: "#fca5a5", anchor: "start" })}
<rect x="60" y="720" width="1480" height="120" rx="16" fill="#14181e" stroke="#2d333b" stroke-width="2"/>
${t(800, 768, "Convert:  s.replace(/-/g, \"+\").replace(/_/g, \"/\")  then pad to a multiple of 4", { size: 23, fill: "#e2e8f0", font: mono })}
${t(800, 810, "or decode directly:  Uint8Array.fromBase64(s, { alphabet: \"base64url\" })", { size: 23, fill: "#5eead4", font: mono })}`);

// Image 4: Runtime support (1600x900), values from caniuse, Node.js 25 release notes and our Node 24.12 test
const runtimes = [
  ["Chrome / Edge", "140+", true, "browser"],
  ["Firefox", "133+", true, "browser"],
  ["Safari (macOS, iOS)", "18.2+", true, "browser"],
  ["Node.js 25 and later", "25.0.0+ (V8 14.1)", true, "server"],
  ["Node.js 24 LTS", "Not available (tested 24.12)", false, "server"],
];
const icon = (x, y, kind) => kind === "browser"
  ? `<rect x="${x}" y="${y}" width="46" height="36" rx="6" fill="none" stroke="#94a3b8" stroke-width="3"/><line x1="${x}" y1="${y + 11}" x2="${x + 46}" y2="${y + 11}" stroke="#94a3b8" stroke-width="3"/><circle cx="${x + 7}" cy="${y + 6}" r="2" fill="#94a3b8"/><circle cx="${x + 14}" cy="${y + 6}" r="2" fill="#94a3b8"/>`
  : `<rect x="${x + 4}" y="${y}" width="38" height="16" rx="4" fill="none" stroke="#94a3b8" stroke-width="3"/><rect x="${x + 4}" y="${y + 20}" width="38" height="16" rx="4" fill="none" stroke="#94a3b8" stroke-width="3"/><circle cx="${x + 34}" cy="${y + 8}" r="2.5" fill="#94a3b8"/><circle cx="${x + 34}" cy="${y + 28}" r="2.5" fill="#94a3b8"/>`;
const support = frame(1600, 900, `${t(800, 76, "Uint8Array.toBase64() / fromBase64() support", { size: 40, weight: 700, fill: "#f8fafc" })}
${t(800, 116, "Baseline 2025 (newly available since September 2025) · checked 9 December 2026", { size: 22, fill: "#94a3b8" })}
<rect x="100" y="150" width="1400" height="64" rx="14" fill="#1f242c"/>
${t(200, 192, "Runtime", { size: 23, weight: 700, fill: "#94a3b8", anchor: "start" })}
${t(860, 192, "Version", { size: 23, weight: 700, fill: "#94a3b8", anchor: "start" })}
${t(1390, 192, "Native", { size: 23, weight: 700, fill: "#94a3b8" })}
${runtimes.map(([name, ver, ok, kind], i) => {
  const y = 232 + i * 112;
  return `<rect x="100" y="${y}" width="1400" height="96" rx="16" fill="#1b1f26" stroke="${ok ? "#2d333b" : "#7f1d1d"}" stroke-width="2"/>
${icon(132, y + 30, kind)}
${t(200, y + 58, name, { size: 27, weight: 700, fill: "#f8fafc", anchor: "start" })}
<rect x="850" y="${y + 24}" width="${ver.length * 13 + 40}" height="48" rx="24" fill="${ok ? "#134e4a" : "#2c1619"}" stroke="${ok ? TEAL : RED}" stroke-width="2"/>
${t(870, y + 56, ver, { size: 21, weight: 700, fill: ok ? "#ccfbf1" : "#fca5a5", anchor: "start", font: mono })}
${ok
    ? `<circle cx="1390" cy="${y + 48}" r="24" fill="${TEAL}"/><path d="M ${1378} ${y + 48} l 8 9 l 16 -18" fill="none" stroke="#0b1f1d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="1390" cy="${y + 48}" r="24" fill="none" stroke="#64748b" stroke-width="3.5"/><line x1="1378" y1="${y + 48}" x2="1402" y2="${y + 48}" stroke="#64748b" stroke-width="4" stroke-linecap="round"/>`}`;
}).join("\n")}
${t(800, 840, "Feature-detect: typeof bytes.toBase64 === \"function\" — and keep the btoa() fallback", { size: 23, fill: "#5eead4", font: mono })}`);

await mkdir(directory, { recursive: true });
const outputs = [
  ["btoa-utf8-base64-encoding-flow.webp", hero, 1600, 900],
  ["atob-error-diagnosis-flowchart.webp", flow, 1200, 1600],
  ["base64-vs-base64url-alphabet.webp", alphabet, 1600, 900],
  ["uint8array-tobase64-support-2026.webp", support, 1600, 900],
];
for (const [name, svg, width, height] of outputs) {
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer();
  const info = await sharp(buffer).metadata();
  assert.deepEqual([info.width, info.height, info.format], [width, height, "webp"]);
  await writeFile(join(directory, name), buffer);
  console.log(name, `${Math.round(buffer.length / 1024)} KB`);
}
