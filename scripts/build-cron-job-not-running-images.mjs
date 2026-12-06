import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// Original ByteVerse diagrams for the "Cron Job Not Running?" guide. Run once; WebP outputs are committed.
const directory = fileURLToPath(new URL("../public/blog/cron-job-not-running/", import.meta.url));
const xml = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const sans = "Segoe UI, Arial, sans-serif";
const mono = "Consolas, Courier New, monospace";
const t = (x, y, value, { size = 24, fill = "#e2e8f0", weight = 400, anchor = "middle", font = sans } = {}) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" font-weight="${weight}" font-family="${font}" text-anchor="${anchor}">${xml(value)}</text>`;
const frame = (width, height, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="${width}" height="${height}" fill="#14161a"/>
${body}
</svg>`;
const glow = `<filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const arrow = (id, fill) => `<marker id="${id}" markerUnits="userSpaceOnUse" markerWidth="14" markerHeight="14" refX="11" refY="7" orient="auto"><path d="M0 0 L14 7 L0 14 Z" fill="${fill}"/></marker>`;

// Arc helper for concentric segmented rings
function arcPath(cx, cy, r, startDeg, endDeg) {
  const rad = (deg) => (deg - 90) * (Math.PI / 180);
  const x1 = cx + r * Math.cos(rad(startDeg));
  const y1 = cy + r * Math.sin(rad(startDeg));
  const x2 = cx + r * Math.cos(rad(endDeg));
  const y2 = cy + r * Math.sin(rad(endDeg));
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

// Image 1: Hero visual (1600x900) — five concentric segmented rings + failed red segment -> dashed line -> empty terminal
const rings = [
  { r: 260, segments: 12, color: "#14b8a6", opacity: 0.9, failIndex: 2 },
  { r: 215, segments: 10, color: "#14b8a6", opacity: 0.72, failIndex: -1 },
  { r: 170, segments: 8, color: "#14b8a6", opacity: 0.56, failIndex: -1 },
  { r: 125, segments: 6, color: "#14b8a6", opacity: 0.42, failIndex: -1 },
  { r: 80, segments: 5, color: "#14b8a6", opacity: 0.32, failIndex: -1 },
];
const cx = 460;
const cy = 450;
const ringSvg = rings.map(({ r, segments, color, opacity, failIndex }) => {
  const step = 360 / segments;
  const gap = 8;
  return Array.from({ length: segments }, (_, i) => {
    const start = i * step + gap / 2;
    const end = (i + 1) * step - gap / 2;
    const isFail = i === failIndex;
    return `<path d="${arcPath(cx, cy, r, start, end)}" fill="none" stroke="${isFail ? "#f87171" : color}" stroke-opacity="${isFail ? 1 : opacity}" stroke-width="${isFail ? 18 : 14}" stroke-linecap="round"${isFail ? ' filter="url(#glow)"' : ""}/>`;
  }).join("\n");
}).join("\n");

const hero = frame(1600, 900, `<defs>${glow}<radialGradient id="hhalo" cx="30%" cy="50%" r="45%"><stop offset="0%" stop-color="#14b8a6" stop-opacity="0.16"/><stop offset="100%" stop-color="#14b8a6" stop-opacity="0"/></radialGradient></defs>
<rect width="1600" height="900" fill="url(#hhalo)"/>
${ringSvg}
<circle cx="${cx}" cy="${cy}" r="12" fill="#14b8a6"/>
<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 110}" stroke="#e2e8f0" stroke-width="5" stroke-linecap="round"/>
<line x1="${cx}" y1="${cy}" x2="${cx + 75}" y2="${cy + 35}" stroke="#14b8a6" stroke-width="5" stroke-linecap="round"/>
<path d="M 712 375 C 800 345, 845 430, 920 430" fill="none" stroke="#f87171" stroke-width="4" stroke-dasharray="12 10"/>
<circle cx="712" cy="375" r="8" fill="#f87171" filter="url(#glow)"/>
<rect x="920" y="250" width="540" height="390" rx="18" fill="#0d1014" stroke="#2d333b" stroke-width="3"/>
<rect x="920" y="250" width="540" height="48" rx="18" fill="#1c2128"/>
<rect x="920" y="280" width="540" height="18" fill="#1c2128"/>
<circle cx="954" cy="274" r="7" fill="#ef4444"/>
<circle cx="980" cy="274" r="7" fill="#f59e0b"/>
<circle cx="1006" cy="274" r="7" fill="#22c55e"/>
${t(960, 360, "$", { size: 32, weight: 700, fill: "#14b8a6", anchor: "start", font: mono })}
<rect x="992" y="332" width="18" height="34" rx="2" fill="#e2e8f0" opacity="0.85"/>
${t(460, 775, "*   *   *   *   *", { size: 32, weight: 700, fill: "#64748b", font: mono })}
${t(460, 815, "min  hour  day  month  weekday", { size: 20, fill: "#64748b", font: mono })}`);

// Image 2: Decision flow (1400x1050)
const noItems = [
  ["1. Cron daemon running?", "systemctl status cron / crond"],
  ["2. Which crontab?", "user vs root vs /etc/cron.d"],
  ["3. Schedule & timezone", "day-field OR rule, UTC vs local"],
  ["4. File validity", "trailing newline, no dots in cron.d"],
];
const yesItems = [
  ["1. Environment & PATH", "minimal PATH, no .bashrc / nvm"],
  ["2. Unescaped % signs", "escape \\% or move to a script"],
  ["3. Relative paths", "cron starts in $HOME, use cd"],
  ["4. Permissions & CRLF", "chmod +x, shebang, dos2unix"],
  ["5. Overlapping runs", "guard long jobs with flock -n"],
];
const flowchart = frame(1400, 1050, `<defs>${arrow("teal", "#14b8a6")}${arrow("red", "#f87171")}</defs>
${t(700, 68, "Cron troubleshooting decision flow", { size: 38, weight: 700, fill: "#f8fafc" })}
<rect x="460" y="106" width="480" height="84" rx="42" fill="#1c232d" stroke="#14b8a6" stroke-width="3"/>
${t(700, 158, "CMD line in logs?", { size: 30, weight: 700, fill: "#f8fafc" })}
<path d="M 460 148 H 340 V 248" fill="none" stroke="#f87171" stroke-width="3.5" marker-end="url(#red)"/>
<path d="M 940 148 H 1060 V 248" fill="none" stroke="#14b8a6" stroke-width="3.5" marker-end="url(#teal)"/>
<rect x="240" y="182" width="200" height="42" rx="21" fill="#2c1619" stroke="#f87171" stroke-width="2"/>
${t(340, 210, "NO — never fired", { size: 20, weight: 700, fill: "#fca5a5" })}
<rect x="960" y="182" width="200" height="42" rx="21" fill="#0f2928" stroke="#14b8a6" stroke-width="2"/>
${t(1060, 210, "YES — job failed", { size: 20, weight: 700, fill: "#5eead4" })}
${noItems.map(([title, sub], i) => {
  const y = 264 + i * 165;
  return `<rect x="70" y="${y}" width="540" height="122" rx="16" fill="#1b1f26" stroke="#f87171" stroke-opacity="0.7" stroke-width="2.5"/>
${t(104, y + 52, title, { size: 25, weight: 700, fill: "#f8fafc", anchor: "start" })}
${t(104, y + 92, sub, { size: 20, fill: "#94a3b8", anchor: "start", font: mono })}
${i < noItems.length - 1 ? `<line x1="340" y1="${y + 122}" x2="340" y2="${y + 165}" stroke="#f87171" stroke-opacity="0.6" stroke-width="2.5"/>` : ""}`;
}).join("\n")}
${yesItems.map(([title, sub], i) => {
  const y = 264 + i * 145;
  return `<rect x="790" y="${y}" width="540" height="110" rx="16" fill="#1b1f26" stroke="#14b8a6" stroke-opacity="0.8" stroke-width="2.5"/>
${t(824, y + 48, title, { size: 24, weight: 700, fill: "#f8fafc", anchor: "start" })}
${t(824, y + 84, sub, { size: 19, fill: "#94a3b8", anchor: "start", font: mono })}
${i < yesItems.length - 1 ? `<line x1="1060" y1="${y + 110}" x2="1060" y2="${y + 145}" stroke="#14b8a6" stroke-opacity="0.6" stroke-width="2.5"/>` : ""}`;
}).join("\n")}
<line x1="700" y1="220" x2="700" y2="995" stroke="#2d333b" stroke-width="2" stroke-dasharray="8 8"/>`);

// Image 3: Shell vs Cron environment (1600x900)
const shellPathSegments = [
  ["~/.nvm/bin", 132], ["~/.venv/bin", 132], ["/usr/local/bin", 156], ["/usr/bin", 104], ["/bin", 72],
];
let sx = 90;
const shellBar = shellPathSegments.map(([label, w]) => {
  const box = `<rect x="${sx}" y="275" width="${w}" height="48" rx="8" fill="#134e4a" stroke="#14b8a6" stroke-width="2"/>${t(sx + w / 2, 306, label, { size: 17, weight: 700, fill: "#ccfbf1", font: mono })}`;
  sx += w + 10;
  return box;
}).join("\n");
const shellExtras = [
  ["~/.bashrc & ~/.profile", "Loaded on interactive login"],
  ["Version managers", "nvm, pyenv, conda, rbenv active"],
  ["Shell & working dir", "/bin/bash · your current folder"],
  ["Custom env vars", "API keys, tokens, project vars"],
];
const envCompare = frame(1600, 900, `${t(800, 74, "Your interactive terminal vs cron's environment", { size: 38, weight: 700, fill: "#f8fafc" })}
<rect x="60" y="120" width="695" height="720" rx="20" fill="#1b1f26" stroke="#14b8a6" stroke-width="2.5"/>
${t(407, 178, "Your terminal", { size: 32, weight: 700, fill: "#5eead4" })}
${t(90, 248, "PATH (long, includes user tools):", { size: 22, weight: 600, fill: "#cbd5e1", anchor: "start" })}
${shellBar}
${shellExtras.map(([title, desc], i) => {
  const y = 370 + i * 105;
  return `<rect x="90" y="${y}" width="635" height="84" rx="12" fill="#14181e" stroke="#2d3748" stroke-width="2"/>
<circle cx="128" cy="${y + 42}" r="14" fill="#14b8a6"/>
${t(162, y + 36, title, { size: 22, weight: 700, fill: "#f8fafc", anchor: "start" })}
${t(162, y + 66, desc, { size: 19, fill: "#94a3b8", anchor: "start" })}`;
}).join("\n")}
<line x1="800" y1="130" x2="800" y2="830" stroke="#14b8a6" stroke-width="3" stroke-opacity="0.5"/>
<rect x="845" y="120" width="695" height="720" rx="20" fill="#1b1f26" stroke="#334155" stroke-width="2.5"/>
${t(1192, 178, "Cron", { size: 32, weight: 700, fill: "#f8fafc" })}
${t(875, 248, "PATH (minimal default):", { size: 22, weight: 600, fill: "#cbd5e1", anchor: "start" })}
<rect x="875" y="275" width="140" height="48" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
${t(945, 306, "/usr/bin", { size: 18, weight: 700, fill: "#e2e8f0", font: mono })}
<rect x="1027" y="275" width="100" height="48" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
${t(1077, 306, "/bin", { size: 18, weight: 700, fill: "#e2e8f0", font: mono })}
<rect x="875" y="370" width="635" height="84" rx="12" fill="#14181e" stroke="#2d3748" stroke-width="2"/>
<circle cx="913" cy="412" r="14" fill="#64748b"/>
${t(947, 406, "SHELL=/bin/sh · HOME from /etc/passwd", { size: 21, weight: 700, fill: "#f8fafc", anchor: "start", font: mono })}
${t(947, 436, "No .bashrc, no .profile, no version managers", { size: 19, fill: "#94a3b8", anchor: "start" })}
<rect x="875" y="490" width="635" height="295" rx="14" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="10 8"/>
${t(1192, 628, "Everything else is unset unless you", { size: 24, fill: "#64748b" })}
${t(1192, 664, "define it in the crontab or script.", { size: 24, fill: "#64748b" })}`);

// Image 4: cron vs systemd timer comparison (1500x1000)
// state: "full" | "half" | "empty"
const dot = (x, y, state) => {
  if (state === "full") return `<circle cx="${x}" cy="${y}" r="18" fill="#14b8a6"/>`;
  if (state === "half") return `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#14b8a6" stroke-width="3.5"/><path d="M ${x} ${y - 18} A 18 18 0 0 0 ${x} ${y + 18} Z" fill="#14b8a6"/>`;
  return `<circle cx="${x}" cy="${y}" r="18" fill="none" stroke="#64748b" stroke-width="3.5"/>`;
};
const rows = [
  ["Logging", "Mail or manual redirect", "half", "Journal, automatic", "full"],
  ["Missed runs", "Skipped while off", "empty", "Persistent=true catch-up", "full"],
  ["Overlap protection", "Needs flock -n", "half", "Built into service unit", "full"],
  ["Environment", "Minimal, manual PATH", "half", "Unit EnvironmentFile=", "full"],
  ["Portability", "Every Unix / macOS", "full", "systemd Linux only", "half"],
];
const comparison = frame(1500, 1000, `${t(750, 74, "cron vs systemd timer", { size: 40, weight: 700, fill: "#f8fafc" })}
<rect x="60" y="118" width="1380" height="72" rx="14" fill="#1f242c"/>
${t(200, 164, "Feature", { size: 24, weight: 700, fill: "#94a3b8", anchor: "start" })}
${t(655, 164, "cron", { size: 26, weight: 700, fill: "#e2e8f0" })}
${t(1155, 164, "systemd timer", { size: 26, weight: 700, fill: "#5eead4" })}
${rows.map(([label, cronText, cronState, sdText, sdState], i) => {
  const y = 212 + i * 138;
  return `<rect x="60" y="${y}" width="1380" height="118" rx="16" fill="#1b1f26" stroke="#2d333b" stroke-width="2"/>
${t(100, y + 68, label, { size: 25, weight: 700, fill: "#f8fafc", anchor: "start" })}
${dot(475, y + 59, cronState)}
${t(515, y + 67, cronText, { size: 22, fill: "#cbd5e1", anchor: "start" })}
<line x1="920" y1="${y + 20}" x2="920" y2="${y + 98}" stroke="#2d333b" stroke-width="2"/>
${dot(975, y + 59, sdState)}
${t(1015, y + 67, sdText, { size: 22, fill: "#e2e8f0", anchor: "start" })}`;
}).join("\n")}
${dot(440, 945, "full")}${t(475, 953, "Built-in", { size: 20, fill: "#94a3b8", anchor: "start" })}
${dot(670, 945, "half")}${t(705, 953, "Partial / manual", { size: 20, fill: "#94a3b8", anchor: "start" })}
${dot(970, 945, "empty")}${t(1005, 953, "Not supported", { size: 20, fill: "#94a3b8", anchor: "start" })}`);

await mkdir(directory, { recursive: true });
const outputs = [
  ["cron-job-not-running-hero.webp", hero, 1600, 900],
  ["cron-troubleshooting-decision-flow.webp", flowchart, 1400, 1050],
  ["cron-vs-shell-environment-path.webp", envCompare, 1600, 900],
  ["cron-vs-systemd-timer-comparison.webp", comparison, 1500, 1000],
];
for (const [name, svg, width, height] of outputs) {
  const buffer = await sharp(Buffer.from(svg)).webp({ quality: 80 }).toBuffer();
  const info = await sharp(buffer).metadata();
  assert.deepEqual([info.width, info.height, info.format], [width, height, "webp"]);
  await writeFile(join(directory, name), buffer);
  console.log(name, `${Math.round(buffer.length / 1024)} KB`);
}
