// Draws a 3D dragon burning through the contribution graph made by Platane/snk.
// Usage: node dragonize.mjs in.svg out.svg dark|light
// The dragon is a pre-rendered wing beat (.github/dragon/sprite.webp, made from model.js with three.js).
import { readFileSync, writeFileSync } from "node:fs";

const [src, out, theme] = process.argv.slice(2);
if (!src || !out || !["dark", "light"].includes(theme)) throw new Error("usage: dragonize.mjs in.svg out.svg dark|light");
const dir = new URL("../dragon/", import.meta.url);
const sprite = JSON.parse(readFileSync(new URL("sprite.json", dir)));
const image = readFileSync(new URL("sprite.webp", dir)).toString("base64");
const svg = readFileSync(src, "utf8");

// Read the squares and their colours.
const vars = Object.fromEntries([...svg.matchAll(/--(c\d|ce):(#[0-9a-f]+)/gi)].map((m) => [m[1], m[2]]));
const level = Object.fromEntries([...svg.matchAll(/\.c\.(c[0-9a-z]+)\{fill:var\(--(c\d)\)/g)].map((m) => [m[1], m[2]]));
const cells = [...svg.matchAll(/<rect class="c(?: (c[0-9a-z]+))?" x="(-?[\d.]+)" y="(-?[\d.]+)"/g)].map((m) => ({ level: level[m[1]], x: +m[2], y: +m[3] }));
if (cells.length < 300 || !vars.ce) throw new Error("snk output format changed: squares not found");

const n = (v) => +v.toFixed(2);
const right = Math.max(...cells.map((c) => c.x)) + 14;
const LOOP = 17, START = -4.2;            // seconds
const W = 300, H = (W * sprite.h) / sprite.w, TOP = -218;
const mouth = [sprite.mouth[0] * W, sprite.mouth[1] * H];
const reach = [92, 60 - (TOP + mouth[1])]; // from the mouth to where the fire lands
const from = -W - 120, to = right + 40;     // flight path of the image's left edge
const OUT = 54, BACK = 60, HOME = 97;      // percent of the loop: burn pass ends, return starts, return ends

// Squares: each column burns when the fire gets there and grows back on the return flight.
const hit = (x) => ((x + 6 - mouth[0] - reach[0] - from) / (to - from)) * OUT;
const grow = (x) => BACK + ((right + 60 - x) / (right + 60 + W)) * (HOME - BACK);
const columns = [...new Set(cells.filter((c) => c.level).map((c) => c.x))];
let css = columns.map((x, i) => {
  const h = hit(x), g = grow(x);
  return `@keyframes b${i}{0%,${n(h)}%{fill:var(--f);opacity:1;transform:none}${n(h + 0.5)}%{fill:#fff3b0;opacity:1;transform:scale(1.35)}${n(h + 1.6)}%{fill:#f97316;opacity:1;transform:scale(1.1)}${n(h + 3.6)}%{fill:#7f1d1d;opacity:0;transform:scale(.3)}${n(g)}%{fill:#fbbf24;opacity:0;transform:scale(.3)}${n(g + 1.6)}%,100%{fill:var(--f);opacity:1;transform:none}}.b${i}{animation-name:b${i}}`;
}).join("");
const base = cells.map((c) => `M${c.x + 2} ${c.y}h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z`).join("");
const lit = cells.filter((c) => c.level).map((c) => `<rect class="b b${columns.indexOf(c.x)}" x="${c.x}" y="${c.y}" width="12" height="12" rx="2" style="--f:${vars[c.level]};animation-delay:${n(START + c.y * 0.0025)}s"/>`).join("");

// Fire: puffs that leave the mouth, spread and cool down.
const PUFFS = 54;
let puffs = "";
for (let i = 0; i < PUFFS; i++) {
  const spread = Math.sin(i * 2.4) * 26;
  puffs += `<circle class="p" r="${n(9 + (i % 4) * 1.5)}" fill="url(#fire)" style="--x:${n(reach[0] + spread)}px;--y:${n(reach[1] - Math.abs(spread) * 0.25)}px;animation-delay:${n(-(i / PUFFS) * 0.85)}s"/>`;
}
let sparks = "";
for (let i = 0; i < 12; i++)
  sparks += `<circle class="k" cx="${n(reach[0] + Math.sin(i * 5.1) * 34)}" cy="${n(reach[1] + Math.cos(i * 3.7) * 30)}" r="${n(1.2 + (i % 3) * 0.5)}" fill="${i % 2 ? "#fbbf24" : "#fb923c"}" style="animation-delay:${n(-i * 0.13)}s"/>`;

css = `.b{fill:var(--f);animation:b0 ${LOOP}s linear infinite;transform-box:fill-box;transform-origin:center}
.fly{transform:translate(${n(right * 0.3)}px,${TOP}px);animation:fly ${LOOP}s linear ${START}s infinite}
@keyframes fly{0%{transform:translate(${from}px,${TOP}px)}${OUT}%{transform:translate(${n(to)}px,${TOP}px)}${OUT + 0.01}%,${BACK}%{transform:translate(${n(right + W + 60)}px,${TOP}px) scaleX(-1)}${HOME}%,99.99%{transform:translate(-60px,${TOP}px) scaleX(-1)}100%{transform:translate(${from}px,${TOP}px)}}
.fire{animation:fire ${LOOP}s linear ${START}s infinite}@keyframes fire{0%,${OUT}%{opacity:1}${OUT + 0.01}%,99.99%{opacity:0}100%{opacity:1}}
.wing{animation:wing 1.15s steps(${sprite.frames}) infinite}@keyframes wing{to{transform:translateX(${-W * sprite.frames}px)}}
.p{animation:p .85s linear infinite}@keyframes p{0%{transform:translate(0,0) scale(.45);opacity:0}6%{opacity:.95}65%{opacity:.7}100%{transform:translate(var(--x),var(--y)) scale(3);opacity:0}}
.k{animation:k 1.5s ease-out infinite}@keyframes k{0%{transform:none;opacity:1}100%{transform:translate(-26px,-62px);opacity:0}}
.gl{animation:gl .3s ease-in-out infinite alternate}@keyframes gl{from{opacity:.4}to{opacity:.7}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.p,.k{display:none}}`.replace("@media", () => `${css}@media`);

const result = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -222 ${n(right + 28)} 344" width="${n(right + 28)}" height="344" role="img" aria-label="A 3D dragon flying over my contribution graph and burning the squares"><title>A 3D dragon burning through my contribution graph</title><style>${css}</style><defs><radialGradient id="fire"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".28" stop-color="#fcc934" stop-opacity=".8"/><stop offset=".6" stop-color="#f97316" stop-opacity=".42"/><stop offset="1" stop-color="#dc2626" stop-opacity="0"/></radialGradient><radialGradient id="glow"><stop offset="0" stop-color="#fb923c" stop-opacity=".8"/><stop offset="1" stop-color="#ea580c" stop-opacity="0"/></radialGradient><clipPath id="frame"><rect width="${W}" height="${n(H)}"/></clipPath></defs><path d="${base}" fill="${vars.ce}"/>${lit}<g class="fly"><g class="fire"><g transform="translate(${n(mouth[0])} ${n(mouth[1])})"><ellipse class="gl" cx="${reach[0]}" cy="${n(reach[1])}" rx="95" ry="62" fill="url(#glow)"/>${puffs}${sparks}</g></g><g clip-path="url(#frame)"><image class="wing" width="${W * sprite.frames}" height="${n(H)}" preserveAspectRatio="none" href="data:image/webp;base64,${image}"/></g></g></svg>`;
writeFileSync(out, result);
