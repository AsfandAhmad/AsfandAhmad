// Turns the snake SVGs made by Platane/snk into a dragon.
// Usage: node dragonize.mjs in.svg out.svg dark|light
import { readFileSync, writeFileSync } from "node:fs";

const [src, out, theme] = process.argv.slice(2);
const COLORS = {
  dark: { body: "#fbbf24", ridge: "#b91c1c", wing: "#dc2626", bone: "#fdba74", eye: "#2a1a16" },
  light: { body: "#7e1313", ridge: "#fbbf24", wing: "#ea580c", bone: "#7e1313", eye: "#fcd34d" },
};
const c = COLORS[theme];
if (!src || !out || !c) throw new Error("usage: dragonize.mjs in.svg out.svg dark|light");

let svg = readFileSync(src, "utf8");
const total = Number(svg.match(/\.s\{[^}]*?(\d+)ms/)?.[1]);
const frames = svg.match(/@keyframes s0\{((?:[^{}]+\{[^{}]*\})+)\}/)?.[1];
if (!total || !frames) throw new Error("snk output format changed: head animation not found");

// Every point where the head turns, in time order.
const points = [];
for (const [, stops, x, y] of frames.matchAll(/([^{}]+)\{transform:translate\((-?[\d.]+)px,\s*(-?[\d.]+)px\)\}/g))
  for (const s of stops.split(",")) points.push({ t: parseFloat(s), x: +x, y: +y });
points.sort((a, b) => a.t - b.t);
if (points.length < 2) throw new Error("snk output format changed: no path points");

// Heading for each straight run, unwrapped so turns take the short way round.
const runs = [];
let step = Infinity; // percent of the loop needed to cross one 16px cell
for (let i = 1; i < points.length; i++) {
  const a = points[i - 1], b = points[i];
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
  if (!len) continue;
  step = Math.min(step, ((b.t - a.t) * 16) / len);
  let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
  if (runs.length) {
    const prev = runs.at(-1).deg;
    deg = prev + ((((deg - prev + 180) % 360) + 360) % 360) - 180;
  }
  runs.push({ t: a.t, deg });
}
const pct = (n) => `${+Math.min(100, Math.max(0, n)).toFixed(3)}%`;
let turn = `0%{transform:rotate(${runs[0].deg}deg)}`;
for (let i = 1; i < runs.length; i++) {
  if (runs[i].deg === runs[i - 1].deg) continue;
  turn += `${pct(runs[i].t - step * 0.3)}{transform:rotate(${runs[i - 1].deg}deg)}`;
  turn += `${pct(runs[i].t + step * 0.3)}{transform:rotate(${runs[i].deg}deg)}`;
}
turn += `100%{transform:rotate(${runs.at(-1).deg}deg)}`;

// Each part replays the head's path a little later, so the body follows every bend.
const cell = (total * step) / 100;
const part = (lag, art) => {
  const d = `animation-delay:${Math.round(lag * cell - total)}ms`;
  return `<g class="dm" style="${d}"><g transform="translate(8 8)"><g class="dr" style="${d}">${art}</g></g></g>`;
};

const wing = `<path d="M3-3C1-12-3-19-12-23C-11-19-12-17-15-15C-12-14-12-11-14-8C-10-9-8-6-7-3z" fill="${c.wing}"/><path d="M3-3C1-12-3-19-12-23M0-8L-15-15M-1-5L-14-8" fill="none" stroke="${c.bone}" stroke-width="1.3" stroke-linecap="round"/>`;
const wings = `<g class="dw">${wing}</g><g transform="scale(1 -1)"><g class="dw">${wing}</g></g>`;
const flame = `<g class="df"><path d="M13 0C17-6 24-6 34 0C24 6 17 6 13 0z" fill="#ea580c"/><path d="M13 0C17-3.500 21-3.500 27 0C21 3.500 17 3.500 13 0z" fill="#fde68a"/></g>`;
const head = `${flame}<path d="M-3-5C-8-7-12-11-15-10C-12-7-9-3-5-2zM-3 5C-8 7-12 11-15 10C-12 7-9 3-5 2z" fill="${c.bone}"/><path d="M-7-5C-3-9 3-8 6-5L13-3.500C15-2 15 2 13 3.500L6 5C3 8-3 9-7 5z" fill="${c.body}"/><path d="M-7 0L-1-1.500L4 0L-1 1.500z" fill="${c.ridge}"/><circle cx="3" cy="-4" r="1.700" fill="${c.eye}"/><circle cx="3" cy="4" r="1.700" fill="${c.eye}"/><circle cx="12" cy="-1.500" r=".7" fill="${c.eye}"/><circle cx="12" cy="1.500" r=".7" fill="${c.eye}"/>`;
const tail = `<path d="M4-1.500L-3-6L-12 0L-3 6L4 1.500z" fill="${c.wing}"/>`;

const COUNT = 15, GAP = 0.42;
const parts = [part((COUNT + 0.6) * GAP, tail)];
for (let i = COUNT; i >= 1; i--) {
  const r = +(6.6 - (4.6 * i) / COUNT).toFixed(2);
  let art = `<circle r="${r}" fill="${c.body}"/>`;
  if (i % 2) art += `<path d="M${-r * 0.7} 0L${r * 0.3} ${-r * 0.45}V${r * 0.45}z" fill="${c.ridge}"/>`;
  parts.push(part(i * GAP, i === 4 ? wings + art : art));
}
parts.push(part(0, head));

const css = `@keyframes dm{${frames}}@keyframes dr{${turn}}@keyframes dw{to{transform:scaleY(.55)}}@keyframes df{0%{transform:scale(.55,.7)}45%{transform:scale(1.050,1)}70%{transform:scale(.75,.85)}100%{transform:scale(1.150,1.050)}}.dm{animation:dm ${total}ms linear infinite}.dr{animation:dr ${total}ms linear infinite}.dw{animation:dw .38s ease-in-out infinite alternate}.df{transform-origin:12px 0;animation:df .42s ease-in-out infinite alternate}`;

const before = svg.length;
svg = svg.replace(/<rect class="s s\d+"[^>]*\/>/g, "");
if (svg.length === before) throw new Error("snk output format changed: snake body not found");
svg = svg
  .replace("</style>", `${css}</style>`)
  .replace(/viewBox="[^"]*" width="\d+" height="\d+"/, 'viewBox="-24 -40 896 204" width="896" height="204"')
  .replace("</svg>", `${parts.join("")}</svg>`);
writeFileSync(out, svg);
