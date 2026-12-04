import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Original ByteVerse diagrams for the JsonWebTokenError guide. Run once; the exported WebP files are committed.
const directory = fileURLToPath(new URL("../public/blog/jsonwebtokenerror-jwt-malformed-invalid-signature/", import.meta.url));
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const sans = "Segoe UI, Arial, sans-serif";
const mono = "Consolas, Courier New, monospace";
const t = (x, y, value, { size = 24, fill = "#e2e8f0", weight = 400, anchor = "middle", font = sans } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" font-family="${font}" text-anchor="${anchor}">${xml(value)}</text>`;
const frame = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="${width}" height="${height}" fill="#0b1220"/>
${body}
</svg>`;
const arrowhead = (id, fill) => `<marker id="${id}" markerUnits="userSpaceOnUse" markerWidth="16" markerHeight="16" refX="12" refY="8" orient="auto"><path d="M0 0 L16 8 L0 16 Z" fill="${fill}"/></marker>`;
const glow = `<filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const hatch = `<pattern id="hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill="#f59e0b"/></pattern>`;
const link = (x1, y1, x2, y2, color = "#475569") => `<path d="M${x1} ${y1} C ${x1 + 22} ${y1}, ${x2 - 22} ${y2}, ${x2} ${y2}" fill="none" stroke="${color}" stroke-width="2.5"/>`;

// Token passes through three checkpoints; the third one is amber because it rejects the token.
const gate = (x, color) => `<path d="M${x - 90} 640 V 390 A 90 90 0 0 1 ${x + 90} 390 V 640" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round"/>`;
const capsule = (x, fill, label, ink) => `<rect x="${x}" y="415" width="360" height="110" rx="55" fill="${fill}"/>${t(x + 180, 484, label, { size: 30, weight: 700, fill: ink })}`;
const hero = frame(1600, 900, `<defs>${glow}<radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#22d3ee" stop-opacity="0.25"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></radialGradient></defs>
<ellipse cx="800" cy="470" rx="760" ry="330" fill="url(#halo)"/>
<line x1="0" y1="640" x2="1600" y2="640" stroke="#334155" stroke-width="3"/>
${[676, 728, 800, 880].map((y) => `<line x1="0" y1="${y}" x2="1600" y2="${y}" stroke="#1e293b" stroke-width="2"/>`).join("")}
${[-1500, -900, -450, 0, 450, 900, 1350, 1800, 2250].map((dx) => `<line x1="800" y1="640" x2="${800 + dx}" y2="900" stroke="#1e293b" stroke-width="2"/>`).join("")}
${t(120, 130, "jwt.verify()", { size: 34, weight: 700, fill: "#94a3b8", anchor: "start", font: mono })}
${gate(400, "#22d3ee")}${gate(800, "#22d3ee")}
<g filter="url(#glow)">${gate(1200, "#f59e0b")}</g>
${capsule(220, "#22d3ee", "header", "#0b1220")}${capsule(620, "#0891b2", "payload", "#f8fafc")}${capsule(1020, "#a5f3fc", "signature", "#0b1220")}
<circle cx="600" cy="470" r="11" fill="#a5f3fc" filter="url(#glow)"/><circle cx="1000" cy="470" r="11" fill="#a5f3fc" filter="url(#glow)"/>
${t(1200, 700, "rejected", { size: 32, weight: 700, fill: "#fbbf24" })}`);

// Each stage has a branch to the exact error messages it can produce, in the order of jsonwebtoken 9.x verify().
const stages = [
  ["Presence", ["jwt must be provided", "jwt must be a string"]],
  ["Shape", ["jwt malformed"]],
  ["Decode", ["invalid token"]],
  ["Key and algorithm", ["secret or public key must be provided", "jwt signature is required", "invalid algorithm"]],
  ["Signature", ["invalid signature"]],
  ["Time claims", ["jwt not active", "jwt expired", "maxAge exceeded"]],
  ["Identity claims", ["jwt audience invalid", "jwt issuer invalid"]],
];
const flowchart = frame(1200, 1500, `<defs>${arrowhead("cyan", "#22d3ee")}${arrowhead("amber", "#f59e0b")}</defs>
${t(600, 110, "Order of the checks in jsonwebtoken 9.x", { size: 40, weight: 700, fill: "#f8fafc" })}
${t(600, 160, "Checks run top to bottom and stop at the first failure.", { size: 26, fill: "#94a3b8" })}
${stages.map(([name, errors], index) => {
  const cy = 260 + index * 185;
  const height = 64 + (errors.length - 1) * 34;
  const firstLine = cy - ((errors.length - 1) * 34) / 2 + 8;
  return `<rect x="60" y="${cy - 48}" width="440" height="96" rx="18" fill="#111c2e" stroke="#22d3ee" stroke-width="3"/>
${t(280, cy + 10, `${index + 1}. ${name}`, { size: 28, weight: 700, fill: "#e0f2fe" })}
${index < stages.length - 1 ? `<path d="M280 ${cy + 48} V ${cy + 137}" stroke="#22d3ee" stroke-width="3" marker-end="url(#cyan)"/>` : ""}
<path d="M500 ${cy} H 586" stroke="#f59e0b" stroke-width="3" marker-end="url(#amber)"/>
<rect x="590" y="${cy - height / 2}" width="560" height="${height}" rx="26" fill="#2a1a05" stroke="#f59e0b" stroke-width="3"/>
${errors.map((message, line) => t(870, firstLine + line * 34, message, { size: 22, fill: "#fde68a", font: mono })).join("\n")}`;
}).join("\n")}`);

const axis = 480;
const marks = [[330, "iat", "issued at", 330, "middle"], [640, "nbf", "not before", 652, "start"], [1160, "exp", "expires", 1148, "end"]];
const timeline = frame(1600, 900, `<defs>${glow}${hatch}</defs>
${t(800, 130, "Valid window: nbf to exp, widened by clockTolerance", { size: 40, weight: 700, fill: "#f8fafc" })}
<circle cx="100" cy="${axis}" r="34" fill="none" stroke="#94a3b8" stroke-width="5"/>
<path d="M100 ${axis - 19} V ${axis} H 118" fill="none" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
<line x1="160" y1="${axis}" x2="1480" y2="${axis}" stroke="#64748b" stroke-width="4"/>
${t(1500, axis + 9, "time", { size: 26, fill: "#94a3b8", anchor: "start" })}
<rect x="600" y="${axis - 18}" width="40" height="36" fill="url(#hatch)"/>
<rect x="1160" y="${axis - 18}" width="40" height="36" fill="url(#hatch)"/>
<rect x="640" y="${axis - 18}" width="520" height="36" rx="18" fill="#22d3ee" filter="url(#glow)"/>
${t(900, axis + 9, "valid window", { size: 26, weight: 700, fill: "#0b1220" })}
${marks.map(([x, key, meaning, labelX, anchor]) => `<line x1="${x}" y1="${axis - 100}" x2="${x}" y2="${axis + 100}" stroke="#e2e8f0" stroke-width="4"/>${t(x, axis - 130, key, { size: 34, weight: 700, fill: "#f8fafc" })}${t(labelX, axis + 150, meaning, { size: 26, fill: "#94a3b8", anchor })}`).join("")}
<line x1="620" y1="${axis + 18}" x2="620" y2="${axis + 190}" stroke="#f59e0b" stroke-width="2"/>
<line x1="1180" y1="${axis + 18}" x2="1180" y2="${axis + 190}" stroke="#f59e0b" stroke-width="2"/>
${t(620, axis + 220, "clockTolerance", { size: 26, weight: 700, fill: "#fbbf24" })}${t(1180, axis + 220, "clockTolerance", { size: 26, weight: 700, fill: "#fbbf24" })}
<rect x="470" y="800" width="36" height="22" rx="11" fill="#22d3ee"/>${t(520, 818, "token valid between nbf and exp", { size: 24, anchor: "start" })}
<rect x="930" y="800" width="36" height="22" fill="url(#hatch)"/>${t(980, 818, "clockTolerance margin", { size: 24, anchor: "start" })}`);

// Families come from the article's error groups; leaves repeat the fix sections of the article.
const families = [
  ["Extraction", [
    ["jwt must be provided", "Send the header; return 401 if no token"],
    ["jwt malformed", "Check for undefined, null or JWE"],
    ["invalid token", "Strip Bearer, quotes and whitespace"],
  ]],
  ["Key / algorithm", [
    ["invalid signature", "Match the secret or public key on both sides"],
    ["invalid algorithm", "Pass one algorithm family in algorithms"],
    ["jwt signature is required", "Find what issued the unsigned token"],
    ["secret or public key must be provided", "Fail fast at startup when the key is missing"],
  ]],
  ["Time", [
    ["jwt expired", "Refresh the token on the client"],
    ["jwt not active", "Fix the clock with NTP, then clockTolerance"],
    ["maxAge exceeded", "Set maxAge to at least the token lifetime"],
  ]],
  ["Claims", [
    ["jwt audience invalid", "Compare aud with your API identifier"],
    ["jwt issuer invalid", "Compare iss, including trailing slashes"],
  ]],
];
let row = 0;
const laid = families.map(([name, items]) => {
  const ys = items.map(() => 150 + 66 * row++);
  return { name, items, ys, y: (ys[0] + ys[ys.length - 1]) / 2 };
});
const rootY = laid.reduce((sum, family) => sum + family.y, 0) / laid.length;
const tree = frame(1600, 1000, laid.map((family) => {
  const branches = family.items.map(([message, fix], index) => {
    const ly = family.ys[index];
    return `${link(460, family.y, 500, ly)}`
      + `${link(960, ly, 1000, ly)}`
      + `<rect x="500" y="${ly - 22}" width="460" height="44" rx="22" fill="#2a1a05" stroke="#f59e0b" stroke-width="2.5"/>${t(730, ly + 7, message, { size: 20, weight: 600, fill: "#fde68a" })}`
      + `<rect x="1000" y="${ly - 22}" width="570" height="44" rx="14" fill="#111c2e" stroke="#f59e0b" stroke-opacity="0.6" stroke-width="2"/>${t(1285, ly + 7, fix, { size: 20, fill: "#e2e8f0" })}`;
  }).join("");
  return `${link(190, rootY, 240, family.y, "#22d3ee")}${branches}`
    + `<rect x="240" y="${family.y - 28}" width="220" height="56" rx="14" fill="#0e3a44" stroke="#22d3ee" stroke-width="2.5"/>${t(350, family.y + 8, family.name, { size: 24, weight: 700, fill: "#e0f2fe" })}`;
}).join("")
  + `<rect x="30" y="${rootY - 40}" width="160" height="80" rx="18" fill="#22d3ee"/>${t(110, rootY - 4, "Error", { size: 26, weight: 700, fill: "#0b1220" })}${t(110, rootY + 26, "message?", { size: 26, weight: 700, fill: "#0b1220" })}`);

await mkdir(directory, { recursive: true });
const outputs = [
  ["jsonwebtokenerror-jwt-verification-hero.webp", hero, 1600, 900],
  ["jsonwebtoken-verify-check-order-flowchart.webp", flowchart, 1200, 1500],
  ["jwt-exp-nbf-clocktolerance-timeline.webp", timeline, 1600, 900],
  ["jsonwebtokenerror-diagnosis-decision-tree.webp", tree, 1600, 1000],
];
for (const [name, svg, width, height] of outputs) {
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
  const info = await sharp(buffer).metadata();
  assert.deepEqual([info.width, info.height, info.format], [width, height, "webp"]);
  await writeFile(join(directory, name), buffer);
  console.log(name, `${Math.round(buffer.length / 1024)} KB`);
}
