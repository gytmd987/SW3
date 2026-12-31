/* 도시 그림: 2400×1800. 조각마다 자리(상자)를 기록해 두고 타일로 나눠 그린다. (사건 장면이 들어 있어요 — 스포일러!) */
(function (root) {
"use strict";
const W = 2400, H = 1800, INK = "#2c2a33";
const parts = [];                                              // {z, x0,y0,x1,y1, s}
const put = (z, x0, y0, x1, y1, s) => parts.push({ z, x0, y0, x1, y1, s });
let seed = 20331; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648, pick = a => a[Math.floor(rnd() * a.length)];
const R = (x, y, w, h, f, r = 0, e = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
const O = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
const L = (d, w = 1.6, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const F = (d, f, o = O) => `<path d="${d}" fill="${f}" ${o}/>`;
const C = (x, y, r, f, o = O) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${o}/>`;
const T = (x, y, t, s, f = INK, e = "") => `<text x="${x}" y="${y}" font-family="sans-serif" font-weight="700" font-size="${s}" text-anchor="middle" fill="${f}" ${e}>${t}</text>`;
const G = (x, y, s, i, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ""}${typeof s === "string" ? ` scale(${s})` : s === 1 ? "" : ` scale(${s})`}">${i}</g>`;

/* 사람: 발이 (0,0), 키 54쯤 */
const SKIN = ["#f3cfab", "#e8b98c", "#c98f63", "#8a5a3c"];
const HAT = {
  top: c => F("M-8 -47H8M-5.500 -47V-60H5.500V-47Z", "#26242b") + R(-5.5, -51, 11, 3, c || "#d8413a"),
  wide: c => `<ellipse cx="0" cy="-47" rx="12" ry="3.200" fill="${c}" ${O}/>` + F("M-6 -47C-6 -55 6 -55 6 -47Z", c),
  cap: c => F("M-7 -46C-7 -54 7 -54 7 -46Z", c) + L("M6 -46H12", 2.4),
  chef: () => F("M-6 -46V-51C-11 -54 -6 -60 -2 -57C0 -61 5 -60 5 -57C10 -58 10 -52 6 -51V-46Z", "#fff"),
  helmet: c => F("M-8 -45C-8 -55 8 -55 8 -45Z", c) + L("M-10 -45H10", 2.2),
  beanie: c => F("M-7 -45C-7 -55 7 -55 7 -45Z", c) + C(0, -54, 2, "#fff"),
  hood: c => F("M-8 -34C-11 -52 11 -52 8 -34C6 -46 -6 -46 -8 -34Z", c),
  police: () => F("M-8 -46C-10 -54 10 -54 8 -46Z", "#2f4a80") + L("M-7 -46H11", 2.2) + C(0, -50, 1.4, "#f3c53a", ""),
  veil: () => F("M-7 -48C-14 -30 -14 -14 -17 -4L-6 -20Z", "#fff"),
  straw: () => `<ellipse cx="0" cy="-46" rx="11" ry="3" fill="#ecd08a" ${O}/>` + F("M-6 -46C-6 -54 6 -54 6 -46Z", "#ecd08a"),
};
const HAIR = {
  short: h => F("M-7 -40C-8 -51 8 -51 7 -40C5 -45 -4 -46 -7 -40Z", h),
  long: h => F("M-7 -28C-10 -52 10 -52 7 -28L5 -42C2 -46 -4 -45 -5 -41Z", h),
  bun: h => C(0, -50, 3.4, h) + F("M-7 -40C-8 -50 8 -50 7 -40C4 -45 -4 -45 -7 -40Z", h),
  braid: h => F("M-7 -40C-8 -51 8 -51 7 -40C5 -45 -4 -46 -7 -40Z", h) + L("M-6 -40C-11 -34 -8 -28 -11 -20", 4, h) + L("M-13 -21L-9 -20", 2, "#d8413a"),
  bald: () => "",
};
function man(o) {
  const s = o.s || "#5b8fc9", p = o.p || "#4a4a5a", k = SKIN[o.k || 0], sh = o.shoe || INK, h = o.h || "#3a2a22", pose = o.pose || "stand";
  const legs = { stand: ["M-3 -18V-2", "M3 -18V-2"], walk: ["M-2 -18L-7 -2", "M2 -18L7 -3"], run: ["M-2 -18L-10 -9L-14 -11", "M2 -18L9 -11L8 -2"], sit: ["M-2 -18L8 -17V-3", "M2 -16L12 -15V-2"], jump: ["M-3 -18L-9 -12L-6 -5", "M3 -18L9 -12L6 -5"] }[pose] || ["M-3 -18V-2", "M3 -18V-2"];
  const feet = { stand: [[-3, -1], [4, -1]], walk: [[-7, -1], [8, -2]], run: [[-15, -10], [10, -1]], sit: [[10, -2], [14, -1]], jump: [[-6, -4], [7, -4]] }[pose] || [[-3, -1], [4, -1]];
  const arm = { down: ["M-7 -31L-9 -19", "M7 -31L9 -19"], up: ["M-7 -31L-12 -44", "M7 -31L12 -45"], wave: ["M-7 -31L-9 -19", "M7 -31L13 -45"], front: ["M-6 -31L8 -25", "M6 -31L14 -26"], head: ["M-7 -31L-12 -38L-5 -44", "M7 -31L12 -38L5 -44"], point: ["M-7 -31L-9 -19", "M7 -31L18 -34"], hip: ["M-7 -31L-12 -25L-6 -20", "M7 -31L12 -25L6 -20"] }[o.arm || "down"];
  const face = `${C(2, -41, 0.9, INK, "")}${C(5.4, -41, 0.9, INK, "")}${o.sad ? L("M2 -36.500Q4 -38.500 6 -36.500", 1.1) : o.oh ? C(4, -37, 1.3, INK, "") : o.stache ? "" : L("M2 -37.500Q4 -36 6 -37.500", 1.1)}${o.stache ? L("M0 -38.400Q2 -40 4 -38.600Q6 -40 7.500 -38.400", 2, h) : ""}${o.beard ? F("M-5 -39C-5 -29 8 -29 7 -39C5 -36 -1 -36 -5 -39Z", h, "") : ""}${o.glass ? `<g fill="none" stroke="${INK}" stroke-width="1"><circle cx="1.600" cy="-41" r="2.300"/><circle cx="6.400" cy="-41" r="2.300"/></g>` : ""}${o.tear ? L("M1.500 -39V-35M6 -39V-35", 1.2, "#4aa3dd") : ""}`;
  const skirt = o.skirt ? F("M-7 -22L-11 -8H11L7 -22Z", o.skirt) : "", coat = o.coat ? F("M-8 -33L-10 -9H10L8 -33Z", s) + L("M0 -31V-9", 1) : "";
  const stripes = o.stripe ? L("M-7 -30H7M-7 -26H7M-7 -22H7", 1.8, o.stripe) : "";
  const inner = `<ellipse cx="0" cy="0" rx="10" ry="2.500" fill="#0002"/>${o.back || ""}${L(legs[0], 5.2)}${L(legs[1], 5.2)}${L(legs[0], 3.4, p)}${L(legs[1], 3.4, p)}${feet.map(([x, y]) => `<ellipse cx="${x + 1}" cy="${y}" rx="3.800" ry="2.200" fill="${sh}" stroke="${INK}" stroke-width=".8"/>`).join("")}
    ${L(arm[0], 5)}${L(arm[0], 3.2, s)}${F("M-7 -33C-4 -35 4 -35 7 -33L7 -17H-7Z", s)}${stripes}${skirt}${coat}${o.apron ? F("M-5 -29H5V-14H-5Z", o.apron) : ""}${o.tie ? L("M1 -33V-25", 2, o.tie) : ""}
    ${C(0, -41, 7, k)}${HAIR[o.cut || "short"](h)}${face}${o.hood ? HAT.hood(o.hood) : ""}${o.hat ? HAT[o.hat[0]](o.hat[1]) : ""}${L(arm[1], 5)}${L(arm[1], 3.2, s)}${o.item || ""}`;
  return o.lie ? `<g transform="translate(-24 -5) rotate(90) translate(0 0)">${inner.replace(/<ellipse cx="0" cy="0" rx="10"[^>]+>/, "")}</g>` : inner;
}
const P = (x, y, o = {}, z) => { const sc = o.sc || 1; put(z || y, x - 46 * sc, y - 74 * sc, x + 46 * sc, y + 14, G(x, y, o.flip ? `${-sc} ${sc}` : sc, man(o))); };
const I = (z, x, y, w, h, s) => put(z, x - w / 2, y - h, x + w / 2, y + 6, `<g transform="translate(${x} ${y})">${s}</g>`);   // 물건: 바닥 가운데 기준

/* 물건들 */
const bag = c => F("M-6 0H6L5 10H-5Z", c) + L("M-3 0C-3 -5 3 -5 3 0", 1.4);
const cake = n => [[9, 0], [6.5, 1], [4.2, 2]].slice(0, n).map(([w, i]) => R(-w, -7 - i * 7, w * 2, 7, ["#ffd7e4", "#fff4dc", "#ffb3c9"][i], 1.5, O) + L(`M${-w + 2} ${-5 - i * 7}H${w - 2}`, 1.4, "#e0608a")).join("") + (n === 3 ? C(0, -23, 2, "#d8413a") : "");
const dog = (c, flip, x = "") => `<g ${flip ? 'transform="scale(-1 1)"' : ""}>${L("M-9 -10L-14 -16", 3, c)}${F("M-10 -14H8V-6H-10Z", c)}${L("M-8 -6V0M-4 -6V0M3 -6V0M7 -6V0", 2.6)}${F("M5 -21H14L17 -16H12V-11H5Z", c)}${F("M6 -21L4 -14L8 -16Z", INK)}${C(11, -18, 1, INK, "")}${x}</g>`;
const cat = c => F("M-6 0C-8 -12 2 -14 4 -8L6 0Z", c) + C(4, -12, 4.5, c) + F("M0 -15L1 -20L4 -16M5 -16L8 -20L8.500 -14", c) + L("M-6 -1C-13 -1 -11 -9 -14 -10", 2.4, c) + C(3, -12, .8, INK, "") + C(6, -12, .8, INK, "");
const gull = () => F("M-14 -4C-8 -12 -3 -8 0 -3C3 -8 8 -12 14 -4C8 -7 3 -4 1 2H-3C-3 -4 -8 -7 -14 -4Z", "#fff") + F("M1 -2L6 -1L1 1Z", "#f0a02c");
const tophat = () => F("M-10 0H10M-7 0V-15H7V0Z", "#26242b") + R(-7, -5, 14, 3.6, "#d8413a");
const bone = (s = 1) => `<g transform="scale(${s})">${F("M-16 -3C-22 -10 -28 -2 -22 0C-28 3 -21 10 -16 4H16C21 10 28 3 22 0C28 -2 22 -10 16 -3Z", "#fbf6e6")}</g>`;
const pot = (b) => (b ? F("M-14 0L-6 -7L-2 0ZM2 0L5 -6L12 -1ZM-1 -2L2 -9L6 -4Z", "#c96a3b") + L("M-8 -2C-12 -12 -2 -12 2 -16", 2, "#3f9a4f") + C(4, -17, 3.6, "#f2688e") : F("M-6 -8H6L4 0H-4Z", "#c96a3b") + L("M0 -8V-15", 1.8, "#3f9a4f") + C(0, -17, 3.6, "#f2688e") + C(-4, -13, 2.4, "#5bb36a") + C(4, -13, 2.4, "#5bb36a"));
const gem = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${F("M-5 -3L-3 -6H3L5 -3L0 4Z", "#7fe3f5", `stroke="${INK}" stroke-width="1"`)}${L("M-5 -3H5M-2 -3L0 4L2 -3", .7)}</g>`;
const star = (x, y) => F(`M${x} ${y - 5}l1.400 3.400l3.600 .3l-2.800 2.300l.9 3.500l-3.100 -1.900l-3.100 1.900l.9 -3.500l-2.800 -2.300l3.600 -.3z`, "#ffd84a", `stroke="${INK}" stroke-width=".8"`);
const tree = (x, y, s = 1, c = "#5bb36a") => put(y - 4, x - 34 * s, y - 86 * s, x + 34 * s, y + 6, G(x, y, s, `<ellipse cx="0" cy="0" rx="18" ry="4" fill="#0002"/>${F("M-4 0L-3 -30H3L4 0Z", "#8a5f3c")}${F("M-24 -34C-34 -48 -20 -62 -14 -60C-12 -78 14 -78 16 -62C30 -60 30 -40 22 -34C12 -26 -14 -26 -24 -34Z", c)}${L("M-12 -46C-8 -50 -4 -50 -2 -46M6 -54C10 -58 14 -56 15 -52", 1.4, "#0004")}`));
const lamp = (x, y) => put(y, x - 10, y - 84, x + 10, y + 4, G(x, y, 1, `${L("M0 0V-70", 3)}${C(0, -75, 6.5, "#ffe9a8")}${L("M-5 0H5", 4)}`));
const bench = (x, y) => put(y - 8, x - 26, y - 28, x + 26, y + 4, G(x, y, 1, `${R(-24, -26, 48, 7, "#c58b52", 2, O)}${R(-24, -15, 48, 5, "#c58b52", 2, O)}${L("M-20 -10V0M20 -10V0M-20 -20V-14M20 -20V-14", 2.4)}`));
const bin = (x, y, e = "") => put(y, x - 14, y - 40, x + 16, y + 4, G(x, y, 1, `${e}${F("M-9 -22H9L7 0H-7Z", "#8fa3ad")}${L("M-4 -18L-3 -4M0 -18V-4M4 -18L3 -4", 1)}`));
const car = (x, y, c, k = 0, flip) => put(y, x - 52, y - 46, x + 52, y + 6, G(x, y, flip ? "-1 1" : 1, k === 1 ? `${F("M-48 -8V-38H20L44 -24V-8Z", c)}${F("M22 -34L38 -23H22Z", "#cfeaf3")}${R(-42, -33, 54, 14, "#fff8", 2)}${C(-28, -6, 8, INK)}${C(26, -6, 8, INK)}${C(-28, -6, 3, "#ddd")}${C(26, -6, 3, "#ddd")}` : k === 2 ? `${R(-50, -42, 100, 34, c, 5, O)}${[-42, -22, -2, 18].map(i => R(i, -36, 16, 13, "#cfeaf3", 2, O)).join("")}${R(38, -36, 9, 26, "#cfeaf3", 2, O)}${C(-28, -6, 8, INK)}${C(28, -6, 8, INK)}${C(-28, -6, 3, "#ddd")}${C(28, -6, 3, "#ddd")}` : `${F("M-40 -8V-20L-28 -22L-20 -34H12L24 -22L40 -18V-8Z", c)}${F("M-23 -23L-17 -31H-5V-23ZM-1 -23V-31H10L18 -23Z", "#cfeaf3")}${C(-23, -6, 7.5, INK)}${C(23, -6, 7.5, INK)}${C(-23, -6, 3, "#ddd")}${C(23, -6, 3, "#ddd")}${C(38, -15, 2, "#ffe27a")}`));
const flower = (x, y) => put(y, x - 5, y - 12, x + 5, y + 2, G(x, y, 1, L("M0 0V-7", 1.4, "#3f9a4f") + C(0, -9, 3, pick(["#f2688e", "#f6c62e", "#fff", "#b58be0"]), `stroke="${INK}" stroke-width=".8"`)));

/* 바닥: 다섯 줄의 거리와 세로 길 둘 */
const ROW = r => r * 360, U = r => ROW(r) + 262, D = r => ROW(r) + 350;
function ground() {
  for (let r = 0; r < 5; r++) {
    const y = ROW(r), sea = r === 4;
    put(-10, 0, y, W, y + 360, `${R(0, y, W, 361, ["#cfe3c0", "#dfe0c8", "#c9e2bb", "#e4dcc4", "#d9e6e8"][r])}${sea ? R(0, y + 30, W, 70, "#e9dfc9") + L(`M0 ${y + 30}H${W}M0 ${y + 100}H${W}`, 1.6) : R(0, y + 212, W, 58, "#eee7d8") + R(0, y + 270, W, 50, "#a6a8b0") + R(0, y + 318, W, 42, "#eee7d8") + L(`M0 ${y + 270}H${W}M0 ${y + 318}H${W}`, 1.6) + `<path d="M0 ${y + 294}H${W}" stroke="#fff" stroke-width="3" stroke-dasharray="26 20"/>`}`);
  }
  for (const x of [780, 1600]) put(-9, x, 0, x + 80, 1470, `${R(x, 0, 80, 1470, "#a6a8b0")}${L(`M${x} 0V1470M${x + 80} 0V1470`, 1.6)}<path d="M${x + 40} 0V1470" stroke="#fff" stroke-width="3" stroke-dasharray="26 20"/>${[0, 1, 2, 3].map(r => [262, 324].map(q => Array.from({ length: 6 }, (_, i) => R(x + 6 + i * 12, ROW(r) + q - 18, 7, 22, "#fff")).join("")).join("")).join("")}`);
  put(-8, 0, 1540, W, H, `${R(0, 1540, W, 260, "#7cc3d8")}${Array.from({ length: 70 }, () => { const x = rnd() * W, y = 1570 + rnd() * 215; return L(`M${x.toFixed(0)} ${y.toFixed(0)}q8 -6 16 0t16 0`, 1.6, "#c4e8f0"); }).join("")}`);
  put(-7, 0, 1530, 900, H, F("M0 1530H760C840 1570 700 1640 600 1690C480 1740 300 1720 200 1800H0Z", "#f3dfa6"));
}
const SIGN = ["#d8413a", "#2f7fc2", "#2f9a62", "#e08a1e", "#7a54a8", "#c2487a", "#38606e"];
/* 건물: 앞면을 잘라 안이 보이는 1층(rooms)과 창문 */
function bld(r, x, w, name, c, o = {}) {
  const h = o.h || 190, b = ROW(r) + 214, y = b - h, sg = o.sign || pick(SIGN), top = Math.max(0, Math.floor((h - 92) / 46));
  let s = R(x, y, w, h, c, 2, O);
  if (o.roof === "gable") s += F(`M${x - 8} ${y}L${x + w / 2} ${y - 34}L${x + w + 8} ${y}Z`, "#b5533c"); else s += R(x - 4, y - 7, w + 8, 9, "#8d8478", 1, O);
  const n = Math.max(2, Math.floor(w / 52)), gap = w / n;
  for (let f = 0; f < top; f++) for (let i = 0; i < n; i++) { const wx = x + gap * i + gap / 2 - 13, wy = y + 10 + f * 46, lit = rnd(); if (o.noWin && o.noWin(f, i)) continue;
    s += R(wx, wy, 26, 30, lit > .72 ? "#ffe9a8" : "#bfe0ea", 1, O) + L(`M${wx + 13} ${wy}V${wy + 30}M${wx} ${wy + 15}H${wx + 26}`, 1) + (o.pots ? "" : lit > .9 ? C(wx + 13, wy + 18, 4, SKIN[1]) + F(`M${wx + 6} ${wy + 30}C${wx + 7} ${wy + 21} ${wx + 19} ${wy + 21} ${wx + 20} ${wy + 30}Z`, pick(SIGN)) : lit < .12 ? `<g transform="translate(${wx + 12} ${wy + 30}) scale(.8)">${cat("#6b5a50")}</g>` : ""); }
  s += R(x + 6, b - 72, w - 12, 72, o.room || "#f6ecd2", 1, O);
  s += R(x + 4, b - 90, w - 8, 19, sg, 3, O) + T(x + w / 2, b - 75.5, name, 14, "#fff");
  s += o.in ? o.in(x, b) : "";
  if (!o.noDoor) s += R(x + w - 38, b - 52, 26, 52, "#8a5f3c", 1, O) + C(x + w - 17, b - 25, 1.6, "#f3c53a", "") ;
  put(b - 60, x - 12, y - 40, x + w + 12, b + 2, s); return { y, b };
}
const shelf = (x, y, w, f) => L(`M${x} ${y}H${x + w}`, 2.2) + Array.from({ length: Math.floor(w / 13) }, (_, i) => f(x + 7 + i * 13, y, i)).join("");
const deco = {
  bread: (x, b) => shelf(x + 14, b - 40, 90, (i, y) => `<ellipse cx="${i}" cy="${y - 4}" rx="5" ry="3.500" fill="#d9974e" ${O}/>`) + shelf(x + 14, b - 14, 90, (i, y) => `<ellipse cx="${i}" cy="${y - 4}" rx="5" ry="3.500" fill="#e8b566" ${O}/>`),
  flowers: (x, b) => shelf(x + 12, b - 12, 80, (i, y, k) => C(i, y - 10, 4, ["#f2688e", "#f6c62e", "#b58be0"][k % 3]) + L(`M${i} ${y - 6}V${y}`, 1.6, "#3f9a4f")),
  books: (x, b) => [18, 42, 66].map(q => shelf(x + 12, b - q + 10, 90, (i, y, k) => R(i - 4, y - 14, 5, 14, SIGN[(k + q) % 7], 0, `stroke="${INK}" stroke-width=".8"`))).join(""),
  wash: (x, b) => [0, 1].map(i => R(x + 14 + i * 32, b - 34, 26, 32, "#fff", 2, O) + C(x + 27 + i * 32, b - 17, 8, "#9fd4ea")).join(""),
  desks: (x, b, n = 4) => Array.from({ length: n }, (_, i) => R(x + 20 + i * 50, b - 20, 30, 5, "#c58b52", 1, O) + L(`M${x + 24 + i * 50} ${b - 15}V${b}M${x + 46 + i * 50} ${b - 15}V${b}`, 2)).join(""),
  hats: (x, b) => shelf(x + 12, b - 40, 100, (i, y, k) => k % 2 ? "" : `<g transform="translate(${i + 4} ${y}) scale(.8)">${k % 4 ? F("M-10 0H10M-6 0C-6 -10 6 -10 6 0Z", "#8a6fb5") : tophat()}</g>`),
  beds: (x, b) => [0, 1].map(i => R(x + 16 + i * 84, b - 20, 62, 12, "#fff", 2, O) + R(x + 16 + i * 84, b - 27, 14, 10, "#cfeaf3", 2, O) + C(x + 26 + i * 84, b - 27, 6, SKIN[i]) + L(`M${x + 18 + i * 84} ${b - 8}V${b}M${x + 76 + i * 84} ${b - 8}V${b}`, 2)).join(""),
};

/* ───────────── 도시 짓기 ───────────── */
ground();
// 0번 줄
bld(0, 24, 236, "호텔 구름", "#e8c9a0", { h: 206, in: (x, b) => R(x + 16, b - 26, 70, 26, "#a5553b", 2, O) + T(x + 51, b - 9, "안내", 11, "#fff") });
bld(0, 282, 190, "빵집", "#f4d9c6", { h: 150, in: deco.bread }); bld(0, 492, 130, "꽃집", "#d5e6c8", { h: 140, in: deco.flowers }); bld(0, 642, 124, "세탁소", "#cfe0ea", { h: 176, in: deco.wash });
// 박물관: 안이 크게 보인다
{ const x = 876, b = 214; put(150, x - 12, 0, x + 372, b + 2, `${R(x, 60, 360, 154, "#efe9da", 0, O)}${F(`M${x - 10} 60L${x + 180} 8L${x + 370} 60Z`, "#e0d5bd")}${T(x + 180, 50, "자연사 박물관", 17)}${[0, 1, 2, 3, 4].map(i => R(x + 8 + i * 84, 62, 10, 152, "#fff", 0, O)).join("")}${R(x + 22, 78, 66, 136, "#cfe3da", 0, O)}${R(x + 106, 78, 66, 136, "#cfe3da", 0, O)}${R(x + 190, 78, 150, 136, "#cfe3da", 0, O)}
  ${F(`M${x + 200} 196C${x + 212} 150 ${x + 250} 146 ${x + 276} 150L${x + 296} 112L${x + 322} 108L${x + 326} 118L${x + 304} 124L${x + 292} 160L${x + 288} 206H${x + 280}L${x + 274} 176H${x + 246}L${x + 244} 206H${x + 236}L${x + 234} 172Z`, "#fbf6e6")}${L(`M${x + 214} 170L${x + 200} 196M${x + 246} 154V172M${x + 256} 152V174M${x + 266} 152V174`, 2)}${R(x + 192, 206, 146, 8, "#8a5f3c", 0, O)}${T(x + 262, 96, "공룡 뼈대", 11)}
  ${R(x + 112, 168, 54, 46, "#b98a55", 1, O)}<g opacity=".55">${`<g transform="translate(${x + 139} 150) scale(.9)"><path d="M-16 -3C-22 -10 -28 -2 -22 0C-28 3 -21 10 -16 4H16C21 10 28 3 22 0C28 -2 22 -10 16 -3Z" fill="none" stroke="${INK}" stroke-width="1.600" stroke-dasharray="3 3"/></g>`}</g>${T(x + 139, 188, "넓적다리뼈", 9.5)}${T(x + 139, 202, "?!", 13, "#d8413a")}${R(x + 34, 178, 42, 36, "#b98a55", 1, O)}${C(x + 55, 162, 12, "#d8b46a")}${L(`M${x + 48} 162C${x + 52} 154 ${x + 62} 158 ${x + 62} 164C${x + 60} 170 ${x + 52} 168 ${x + 54} 163`, 1.6)}`); }
bld(0, 1262, 160, "서점", "#d9cfe6", { h: 184, in: deco.books }); bld(0, 1442, 146, "사진관", "#f0e0b0", { h: 144, in: (x, b) => R(x + 14, b - 60, 26, 20, "#fff", 0, O) + R(x + 48, b - 56, 20, 26, "#fff", 0, O) + L(`M${x + 24} ${b}L${x + 34} ${b - 26}L${x + 44} ${b}`, 2) + R(x + 26, b - 38, 16, 12, "#444", 2, O) });
bld(0, 1694, 178, "철물점", "#e6d2b4", { h: 150, in: (x, b) => [0, 1, 2, 3, 4].map(i => L(`M${x + 22 + i * 20} ${b - 60}V${b - 26}`, 2.6, "#8a5f3c") + (i % 2 ? F(`M${x + 17 + i * 20} ${b - 28}H${x + 27 + i * 20}V${b - 18}L${x + 22 + i * 20} ${b - 12}L${x + 17 + i * 20} ${b - 18}Z`, "#9aa5ad") : R(x + 14 + i * 20, b - 62, 16, 7, "#777", 1, O))).join("") });
// 보석상: 바닥에 구멍
bld(0, 1892, 186, "보석상 반짝", "#cfd8ea", { h: 170, sign: "#38606e", room: "#e9eefa", in: (x, b) => `${R(x + 14, b - 36, 46, 36, "#9fc4d8", 1, O)}${R(x + 18, b - 32, 38, 12, "#fff", 0, O)}${L(`M${x + 20} ${b - 32}L${x + 34} ${b - 22}L${x + 28} ${b - 20}M${x + 50} ${b - 32}L${x + 40} ${b - 24}`, 1.2)}${T(x + 37, b - 8, "0개", 10, "#d8413a")}<ellipse cx="${x + 104}" cy="${b - 6}" rx="24" ry="8" fill="#241c18" ${O}/>${F(`M${x + 76} ${b - 2}L${x + 82} ${b - 12}L${x + 90} ${b - 3}ZM${x + 120} ${b - 2}L${x + 128} ${b - 13}L${x + 136} ${b - 2}Z`, "#9a7a5a")}${gem(x + 104, b - 24, 1)}${L(`M${x + 70} ${b - 56}l6 6m0 -6l-6 6`, 2, "#d8413a")}` });
bld(0, 2098, 280, "경찰서", "#bcd0e6", { h: 196, sign: "#2f4a80", in: (x, b) => R(x + 14, b - 60, 62, 60, "#ddd", 0, O) + L(Array.from({ length: 6 }, (_, i) => `M${x + 22 + i * 10} ${b - 60}V${b}`).join(""), 2.4) + deco.desks(x + 74, b, 3) });
// 1번 줄
bld(1, 24, 256, "은행", "#d7d9c4", { h: 176, sign: "#2f9a62", in: (x, b) => R(x + 14, b - 30, 130, 30, "#c58b52", 1, O) + [0, 1, 2].map(i => R(x + 24 + i * 40, b - 54, 26, 22, "#e7f3f7", 1, O)).join("") + C(x + 172, b - 34, 20, "#9aa5ad") + C(x + 172, b - 34, 12, "#c9d3da") });
bld(1, 300, 190, "신발 가게", "#f0cfd8", { h: 156, in: (x, b) => [44, 20].map(q => shelf(x + 14, b - q, 100, (i, y, k) => k % 2 ? "" : F(`M${i - 6} ${y}V${y - 8}H${i}L${i + 8} ${y - 3}V${y}Z`, SIGN[k % 7]))).join("") });
bld(1, 510, 256, "왕갈비", "#e5b79a", { h: 180, sign: "#d8413a", in: (x, b) => `${R(x + 106, b - 26, 44, 26, "#555", 3, O)}<ellipse cx="${x + 128}" cy="${b - 26}" rx="22" ry="6" fill="#b5432c" ${O}/><g transform="translate(${x + 128} ${b - 38}) rotate(-58)">${bone(1.1)}</g>${L(`M${x + 112} ${b - 48}q-5 -5 0 -10M${x + 146} ${b - 48}q5 -5 0 -10`, 1.6, "#888")}${R(x + 14, b - 20, 40, 5, "#c58b52", 1, O)}${L(`M${x + 20} ${b - 15}V${b}M${x + 48} ${b - 15}V${b}`, 2)}${T(x + 44, b - 50, "새 메뉴", 10, "#d8413a")}${T(x + 44, b - 38, "공룡 갈비", 11)}<g transform="translate(${x + 176} ${b}) scale(-1 1)">${man({ s: "#fff", p: "#444", hat: ["chef"], stache: 1, apron: "#d8413a", arm: "front", h: "#2a211c" })}</g>` });
bld(1, 876, 330, "별빛 극장", "#c9a7c9", { h: 200, sign: "#7a54a8", in: (x, b) => [0, 1, 2].map(i => R(x + 16 + i * 62, b - 62, 44, 56, ["#38606e", "#e08a1e", "#2f7fc2"][i], 1, O) + T(x + 38 + i * 62, b - 40, ["고래", "모험", "사랑"][i], 12, "#fff") + star(x + 38 + i * 62, b - 22)).join("") });
bld(1, 1226, 180, "카페 모카", "#ead7bd", { h: 150, sign: "#8a5f3c", in: (x, b) => R(x + 14, b - 28, 60, 28, "#8a5f3c", 1, O) + C(x + 30, b - 34, 5, "#fff") + C(x + 48, b - 34, 5, "#fff") });
bld(1, 1426, 162, "오락실", "#b9c8f0", { h: 170, in: (x, b) => [0, 1, 2].map(i => R(x + 12 + i * 34, b - 46, 24, 46, SIGN[i + 1], 2, O) + R(x + 16 + i * 34, b - 40, 16, 13, "#222", 1) + C(x + 24 + i * 34, b - 33, 2.6, "#59d98c", "")).join("") });
// 아파트: 창마다 화분, 한 곳만 비었다
{ const x = 1694, w = 320, b = ROW(1) + 214, h = 206, miss = "0,2"; bld(1, x, w, "햇살 아파트", "#efc9a8", { h, pots: 1, sign: "#c2487a", in: (x0, b0) => R(x0 + 14, b0 - 40, 60, 34, "#fff", 0, O) + L(Array.from({ length: 3 }, (_, i) => `M${x0 + 14} ${b0 - 32 + i * 9}H${x0 + 74}`).join("") + `M${x0 + 34} ${b0 - 40}V${b0 - 6}M${x0 + 54} ${b0 - 40}V${b0 - 6}`, 1.2) + T(x0 + 44, b0 - 46, "우편함", 9) });
  const n = Math.floor(w / 52), gap = w / n; let s = ""; for (let f = 0; f < 2; f++) for (let i = 0; i < n; i++) { const wx = x + gap * i + gap / 2, wy = b - h + 10 + f * 46; s += R(wx - 17, wy + 30, 34, 4, "#8a5f3c", 0, O); if (`${f},${i}` !== miss) s += `<g transform="translate(${wx} ${wy + 30}) scale(.72)">${pot()}</g>`; else s += R(wx - 13, wy, 26, 30, "#5a5148", 0, O) + F(`M${wx - 13} ${wy}h5v30h-5zM${wx + 8} ${wy}h5v30h-5z`, "#fff") + L(`M${wx - 6} ${wy + 29}q4 4 8 0M${wx - 3} ${wy + 38}v7M${wx + 3} ${wy + 38}v10`, 1.6, "#8a5f3c"); } put(b - 50, x, b - h, x + w, b - 90, s); }
bld(1, 2034, 140, "미용실", "#f6d5e4", { h: 142, in: (x, b) => [0, 1].map(i => R(x + 14 + i * 40, b - 60, 24, 30, "#cfeaf3", 12, O) + R(x + 18 + i * 40, b - 20, 16, 14, "#c2487a", 3, O)).join("") });
bld(1, 2194, 184, "악기점", "#d6c3a4", { h: 172, in: (x, b) => [0, 1, 2].map(i => `<g transform="translate(${x + 30 + i * 38} ${b - 6}) scale(.9)">${F("M0 -4C-14 -4 -13 -20 -7 -23C-12 -30 -6 -38 0 -36C6 -38 12 -30 7 -23C13 -20 14 -4 0 -4Z", ["#b5653a", "#8a4a2a", "#c98a4a"][i])}${L("M0 -36V-58M-2 -30V-10M2 -30V-10", 2)}</g>`).join("") });
// 2번 줄
bld(2, 24, 356, "바다 초등학교", "#f2dc9e", { h: 190, sign: "#2f7fc2", in: (x, b) => deco.desks(x, b, 5) + R(x + 60, b - 62, 150, 30, "#2f6a4a", 1, O) + T(x + 135, b - 42, "3 + 5 = 8", 13, "#fff") });
bld(2, 400, 176, "장난감", "#c4e4ea", { h: 146, in: (x, b) => shelf(x + 12, b - 36, 100, (i, y, k) => k % 2 ? C(i, y - 5, 4.5, SIGN[k % 7]) : R(i - 4, y - 9, 9, 9, SIGN[(k + 3) % 7], 1, O)) + C(x + 34, b - 14, 11, "#c98a4a") + C(x + 34, b - 28, 7, "#c98a4a") });
bld(2, 596, 170, "우체국", "#f0b8a8", { h: 164, sign: "#d8413a", in: (x, b) => R(x + 14, b - 28, 80, 28, "#c58b52", 1, O) + R(x + 24, b - 38, 20, 11, "#fff", 0, O) + R(x + 54, b - 40, 26, 12, "#e8b566", 0, O) });
bld(2, 1694, 180, "모자 가게", "#e4d0ee", { h: 152, sign: "#7a54a8", in: deco.hats }); bld(2, 1894, 236, "해맑은 병원", "#fff", { h: 192, sign: "#d8413a", in: deco.beds }); bld(2, 2150, 228, "동물 병원", "#cfe8c8", { h: 158, in: (x, b) => R(x + 16, b - 26, 60, 6, "#9aa5ad", 1, O) + L(`M${x + 22} ${b - 20}V${b}M${x + 70} ${b - 20}V${b}`, 2) + `<g transform="translate(${x + 44} ${b - 26}) scale(.9)">${cat("#f0a04a")}</g><g transform="translate(${x + 120} ${b})">${dog("#fff")}</g>` });
// 공원
{ const y = ROW(2); put(-6, 862, y, 1598, y + 268, `${R(864, y + 4, 734, 262, "#a5d48f", 26, O)}${F(`M880 ${y + 200}C980 ${y + 150} 1060 ${y + 210} 1180 ${y + 190}S1420 ${y + 150} 1580 ${y + 200}L1580 ${y + 230}C1420 ${y + 184} 1300 ${y + 226} 1180 ${y + 224}S980 ${y + 190} 880 ${y + 236}Z`, "#efe0b8", "")}${F(`M960 ${y + 60}C1010 ${y + 30} 1120 ${y + 40} 1130 ${y + 80}C1136 ${y + 120} 1010 ${y + 134} 966 ${y + 112}C936 ${y + 98} 936 ${y + 76} 960 ${y + 60}Z`, "#8fd0e4")}${L(`M990 ${y + 76}q8 -6 16 0t16 0M1050 ${y + 96}q8 -6 16 0t16 0`, 1.6, "#d9f2f8")}`);
  for (const [dx, dy, f] of [[1010, 100, 0], [1034, 92, 0], [1070, 74, 1]]) I(y + dy, dx, y + dy, 26, 20, `<g ${f ? 'transform="scale(-1 1)"' : ""}>${F("M-9 -2C-9 -8 4 -8 5 -5L6 -12C6 -16 13 -15 12 -11L10 -2C6 3 -6 3 -9 -2Z", "#fff")}${L("M12 -12H16", 2.4, "#f0a02c")}</g>`);
  put(y + 168, 1230, y + 60, 1350, y + 176, `<ellipse cx="1290" cy="${y + 160}" rx="58" ry="15" fill="#c9c4b6" ${O}/><ellipse cx="1290" cy="${y + 156}" rx="50" ry="11" fill="#8fd0e4" ${O}/>${F(`M1284 ${y + 156}L1286 ${y + 104}H1294L1296 ${y + 156}Z`, "#c9c4b6")}<ellipse cx="1290" cy="${y + 104}" rx="24" ry="6" fill="#c9c4b6" ${O}/>${L(`M1290 ${y + 100}C1286 ${y + 72} 1266 ${y + 78} 1262 ${y + 104}M1290 ${y + 100}C1294 ${y + 72} 1314 ${y + 78} 1318 ${y + 104}M1290 ${y + 100}V${y + 76}`, 2.4, "#4aa3dd")}`);
  for (const [x, dy, s, c] of [[892, 66, .9], [926, 154, 1], [1174, 74, .9, "#7cc26a"], [1218, 150, .8], [1386, 80, 1, "#7cc26a"], [1572, 84, .95], [1420, 60, .75, "#e8b04a"], [880, 246, .8, "#7cc26a"]]) tree(x, y + dy, s, c);
  for (const x of [1130, 1410]) bench(x, y + 180);
  // 결혼식 아치
  put(y + 188, 1452, y + 80, 1548, y + 194, `${L(`M1460 ${y + 190}V${y + 120}C1462 ${y + 84} 1538 ${y + 84} 1540 ${y + 120}V${y + 190}`, 5, "#fff")}${L(`M1457 ${y + 190}V${y + 120}C1459 ${y + 80} 1541 ${y + 80} 1543 ${y + 120}V${y + 190}`, 1.2)}${Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (i / 10); return C((1500 - 40 * Math.cos(a)).toFixed(1), (y + 122 - 32 * Math.sin(a)).toFixed(1), 4.4, i % 2 ? "#f2688e" : "#fff"); }).join("")}`);
  for (let i = 0; i < 46; i++) flower(880 + rnd() * 700, y + 30 + rnd() * 20 + (i % 5) * 44); }
// 3번 줄: 시장, 기차역, 공사장
for (let i = 0; i < 5; i++) { const x = 30 + i * 148, b = ROW(3) + 214, c = SIGN[(i * 2 + 1) % 7], nm = ["생선", "과일", "옷", "그릇", "채소"][i]; put(b, x - 6, b - 108, x + 140, b + 4, `${L(`M${x + 6} ${b}V${b - 84}M${x + 126} ${b}V${b - 84}`, 4)}${F(`M${x - 4} ${b - 70}L${x + 8} ${b - 102}H${x + 124}L${x + 136} ${b - 70}Z`, c)}${[0, 2, 4].map(k => F(`M${x + 19 + k * 23} ${b - 102}h20l${2 + k} 32h-26z`, "#fff", "")).join("")}${R(x + 38, b - 98, 56, 19, "#fff", 3, O)}${T(x + 66, b - 84, nm, 13)}${R(x + 2, b - 28, 128, 28, "#c58b52", 1, O)}${i === 2 ? ["#2f7fc2", "#d8413a", "#2f9a62", "#e08a1e"].map((k, q) => F(`M${x + 14 + q * 30} ${b - 62}l6 -5h8l6 5l-4 6v18h-12v-18z`, k) + (q % 2 ? "" : L(`M${x + 19 + q * 30} ${b - 54}h10M${x + 19 + q * 30} ${b - 48}h10M${x + 19 + q * 30} ${b - 42}h10`, 1.6, "#fff"))).join("") : Array.from({ length: 8 }, (_, k) => i === 0 ? F(`M${x + 8 + k * 15} ${b - 32}c4 -6 10 -4 12 0c-2 4 -8 6 -12 0z`, "#a9c6d6") : C(x + 14 + k * 15, b - 33, 5.5, [["#d8413a", "#f6a02c"], ["#d8413a", "#f6a02c"], 0, ["#cfeaf3", "#e8c9a0"], ["#5bb36a", "#f08a3c"]][i][k % 2])).join("")}`); }
{ const y = ROW(3), b = y + 214; put(b - 60, 862, y, 1598, b + 2, `${R(876, y + 34, 710, 76, "#d98f6a", 2, O)}${F(`M866 ${y + 36}L900 ${y + 8}H1562L1596 ${y + 36}Z`, "#7a4a3a")}${C(1231, y + 58, 17, "#fff")}${L(`M1231 ${y + 58}V${y + 47}M1231 ${y + 58}H1239`, 2)}${T(1231, y + 96, "바다역", 17, "#fff")}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => i > 2 && i < 5 ? "" : R(900 + i * 86, y + 48, 34, 44, "#bfe0ea", 14, O)).join("")}${R(866, y + 194, 732, 20, "#cfc7b4", 0, O)}${L(`M866 ${y + 206}H1598`, 1.4, "#f6c62e")}`);
  // 기차: 창문이 보인다
  put(b - 40, 866, y + 108, 1598, y + 200, `${R(880, y + 116, 560, 72, "#3f8f7a", 8, O)}${F(`M1448 ${y + 188}V${y + 116}H1530C1566 ${y + 120} 1584 ${y + 160} 1586 ${y + 188}Z`, "#3f8f7a")}${F(`M1526 ${y + 126}C1548 ${y + 130} 1562 ${y + 146} 1566 ${y + 156}H1526Z`, "#cfeaf3")}${R(880, y + 166, 700, 7, "#f6e3a0")}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => R(898 + i * 67, y + 126, 48, 34, "#e7f3f7", 3, O)).join("")}${R(1462, y + 126, 44, 34, "#e7f3f7", 3, O)}${[900, 980, 1090, 1170, 1290, 1380, 1480, 1550].map(x => C(x, y + 192, 9, INK) + C(x, y + 192, 3.5, "#ccc")).join("")}`); }
{ const y = ROW(3), b = y + 214; put(b - 70, 1690, y, 2390, b + 4, `${R(1694, y + 120, 684, 94, "#d9b98a", 0, O)}${L(`M1830 ${b}V${y + 20}M1850 ${b}V${y + 20}`, 3.4, "#e0a020")}${L(Array.from({ length: 11 }, (_, i) => `M1830 ${y + 24 + i * 17}L1850 ${y + 40 + i * 17}`).join(""), 2, "#e0a020")}${L(`M1760 ${y + 26}H2060M1840 ${y + 6}L1770 ${y + 26}M1840 ${y + 6}L2050 ${y + 26}M1840 ${y + 26}V${y + 6}`, 3.4, "#e0a020")}${L(`M2010 ${y + 26}V${y + 70}`, 2)}${R(1970, y + 70, 80, 9, "#9aa5ad", 1, O)}${[0, 1, 2].map(f => R(2140, b - 46 - f * 52, 220, 7, "#9aa5ad", 0, O) + L(`M2146 ${b - f * 52}V${b - 46 - f * 52}M2214 ${b - f * 52}V${b - 46 - f * 52}M2286 ${b - f * 52}V${b - 46 - f * 52}M2354 ${b - f * 52}V${b - 46 - f * 52}`, 4, "#9aa5ad")).join("")}${F(`M1880 ${b}C1900 ${b - 34} 1960 ${b - 34} 1990 ${b}Z`, "#b98a55")}${R(1700, b - 26, 90, 26, "#f6c62e", 0, O)}${L(`M1700 ${b}L1720 ${b - 26}M1726 ${b}L1746 ${b - 26}M1752 ${b}L1772 ${b - 26}`, 5)}`); }
for (let x = 40; x < 780; x += 62) tree(x, ROW(3) + 96 + rnd() * 14, .8 + rnd() * .2, pick(["#5bb36a", "#7cc26a", "#8fcb78"]));
for (const x of [1712, 1772, 2090, 2160, 2230, 2300, 2360]) tree(x, ROW(3) + 116, .9, pick(["#5bb36a", "#7cc26a"]));
// 4번 줄: 부두와 바다
{ const ship = (x, y, c, n, s = 1) => put(y, x - 150 * s, y - 130 * s, x + 150 * s, y + 24, G(x, y, s, `${R(-70, -72, 120, 34, "#fff", 3, O)}${R(-40, -100, 64, 30, "#fff", 3, O)}${R(-8, -128, 20, 30, c, 1, O)}${[-58, -30, -2, 26].map(i => C(i + 6, -55, 7, "#bfe0ea")).join("")}${F("M-130 -38H134L104 12H-104Z", c)}${T(0, -10, n, 17, "#fff")}${L("M-140 14q12 -8 24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0t24 0", 2, "#fff")}`));
  ship(1330, 1688, "#d8413a", "바다의 여왕"); ship(1860, 1752, "#2f7fc2", "통통호", .72);
  put(1500, 760, 1530, 1010, 1700, `${F("M860 1530H930V1690H860Z", "#c58b52")}${L("M860 1556H930M860 1582H930M860 1608H930M860 1634H930M860 1660H930", 1.4)}${L("M866 1690V1706M924 1690V1706", 5, "#8a5f3c")}`);
  put(1480, 2130, 1330 + 110, 2300, 1640, `${F("M2120 1620C2140 1570 2290 1566 2320 1620C2330 1640 2110 1644 2120 1620Z", "#9a948a")}`);
  put(1640, 2160, 1440, 2280, 1600, `${F("M2194 1594L2204 1476H2236L2246 1594Z", "#fff")}${F("M2200 1520L2202 1498H2238L2240 1520ZM2196 1566L2198 1544H2242L2244 1566Z", "#d8413a")}${R(2196, 1470, 48, 8, "#38606e", 1, O)}${R(2206, 1450, 28, 20, "#ffe9a8", 1, O)}${F("M2202 1450H2238L2232 1443H2208Z", "#38606e")}`);
  for (const [x, y, c] of [[90, 1640, "#d8413a"], [250, 1600, "#2f7fc2"], [430, 1670, "#e08a1e"]]) put(y - 2, x - 44, y - 76, x + 44, y + 4, G(x, y, 1, `${L("M0 0V-60", 3)}${F("M-40 -46C-34 -76 34 -76 40 -46C28 -52 14 -52 0 -46C-14 -52 -28 -52 -40 -46Z", c)}${L("M0 -46V-68M-20 -49C-18 -60 -10 -66 0 -68M20 -49C18 -60 10 -66 0 -68", 1)}${R(-34, -8, 60, 6, "#fff", 2, O)}`)); }

/* ───────────── 사건 속 사람들 ───────────── */
const gent = { s: "#26242b", p: "#26242b", stache: 1, h: "#5b5148", tie: "#d8413a", cut: "bald" };
P(1800, U(2), { ...gent, hat: ["top"], arm: "hip" }, 1000);                                                   // ㄱ1 새 모자
P(1650, U(2) + 26, { ...gent, arm: "up", oh: 1, pose: "jump" }, 1012); I(1013, 1672, U(2) - 50, 44, 46, `${gull()}<g transform="translate(1 20)">${tophat()}</g>`);   // ㄱ2 갈매기
P(1330, 1062 - 122 + 30, { ...gent, arm: "head", sad: 1 }, 972);                                              // ㄱ3 분수 앞
I(1642, 2220, 1445, 40, 40, `<g transform="rotate(180 0 -8)">${tophat()}</g><g transform="translate(0 -18) scale(.9)">${gull()}</g>${C(-3, -15, 3, "#fff")}${C(4, -15, 3, "#fff")}`);  // ㄱ4 등대 꼭대기
const lady = { s: "#f6c62e", p: "#f3cfab", skirt: "#f6c62e", cut: "long", h: "#7a3f22" }, thief = { s: "#3f9a4f", hood: "#3f9a4f", p: "#4a4a5a", shoe: "#e0312a", cut: "bald" }, redbag = bag("#e0312a");
P(206, U(1) + 4, { ...lady, arm: "up", oh: 1, item: L("M-14 -56l-3 -5M0 -58v-6M14 -56l3 -5", 2, "#d8413a") }, 630);
P(66, U(1), { ...lady, pose: "walk", flip: 1, item: G(9, -18, 1, redbag) }, 622);
P(420, D(1), { ...thief, pose: "run", arm: "front", item: G(15, -24, 1, redbag) + L("M-22 -30H-32M-20 -22H-32M-22 -14H-30", 1.6) });
bench(116, D(1)); P(108, D(1) - 2, { ...thief, pose: "sit", arm: "front", item: R(3, -40, 18, 17, "#f6f3ea", 0, O) + L("M6 -36H18M6 -32H18M6 -28H14", 1) }, 712);
bin(772, U(1) + 2, `<g transform="translate(0 -31) rotate(24)">${redbag}</g>${L("M-7 -24L-14 -34M8 -24L15 -31", 1.4)}`);
P(400, U(3) + 4, { s: "#fff", stripe: "#2f7fc2", p: "#4a4a5a", shoe: "#e0312a", cut: "bald", arm: "front", item: F("M8 -30l10 -2l2 12l-10 3z", "#3f9a4f") }, 1346);
P(905, 1688, { s: "#fff", stripe: "#2f7fc2", p: "#4a4a5a", shoe: "#e0312a", cut: "bald", hat: ["straw"], arm: "front", item: L("M12 -27L44 -46V10", 1.6) }, 1690);
const baker = { s: "#fff", p: "#8fa3ad", hat: ["chef"], h: "#c98a4a", cut: "short" };
P(420, U(0) + 4, { ...baker, pose: "walk", arm: "front", item: G(16, -26, 1, cake(3)) }, 270);
P(818, 316, { ...baker, pose: "jump", arm: "up", oh: 1, item: G(12, -46, 1, cake(2), 12) + G(30, -70, 1, R(-4.2, -7, 8.4, 7, "#ffb3c9", 1.5, O) + C(0, -9, 2, "#d8413a"), 30) }, 322);
P(852, 330, { s: "#e08a1e", p: "#2f7fc2", sc: .78, pose: "run", hat: ["cap", "#7a54a8"], arm: "up", oh: 1, item: R(-15, -1, 34, 4, "#d8413a", 2, O) + C(-9, 5, 2.4, "#444") + C(13, 5, 2.4, "#444") }, 331);
P(930, D(0), { s: "#2f4a80", p: "#2f4a80", arm: "hip", sad: 1, item: G(0, -47, 1.2, R(-4.2, -7, 8.4, 7, "#ffb3c9", 1.5, O) + C(0, -9, 2, "#d8413a")) + L("M-6 -46C-8 -42 -7 -38 -8 -35M7 -46C8 -42 7 -40 8 -36", 2.4, "#ffb3c9") });
P(1010, D(1), { ...baker, pose: "walk", arm: "front", item: G(16, -26, 1, cake(2)) }); I(711, 1056, D(1), 40, 34, dog("#c98a4a", 1, L("M5 -13H12", 2.6, "#2f7fc2") + L("M15 -13L16 -10", 2, "#f2688e")));
I(1000, 944, ROW(2) + 160, 60, 40, dog("#c98a4a", 0, L("M5 -13H12", 2.6, "#2f7fc2")) + `<g transform="translate(24 0)">${R(-6.5, -7, 13, 7, "#fff4dc", 1.5, O)}${F("M-7 -8l4 3l-2 4l-4 -2z", "#a5d48f", "")}</g>`);
P(1488, 912, { s: "#fff", skirt: "#fff", p: "#fff", cut: "bun", h: "#5a3a22", hat: ["veil"], tear: 1, sad: 1 }, 914); P(1514, 912, { s: "#26242b", p: "#26242b", tie: "#fff", h: "#26242b", oh: 1, flip: 1 }, 914); P(1562, 918, { ...baker, flip: 1, sad: 1, arm: "front", item: G(16, -26, 1, cake(1)) }, 919);
const thiefB = { s: "#8a5f3c", coat: 1, p: "#3a3a44", h: "#2a211c", beard: 1, hat: ["wide", "#5a4030"] }, cello = r => `<g transform="translate(16 -20) rotate(${r || 12})">${F("M0 -26C5 -26 5 -14 7 -10C13 -4 12 14 0 14C-12 14 -13 -4 -7 -10C-5 -14 -5 -26 0 -26Z", "#3a3a44")}${C(0, 2, 2, "#f6c62e", "")}</g>`;
P(2300, U(1) + 4, { ...thiefB, pose: "walk", flip: 1, item: cello() }, 630); P(1240, D(0), { ...thiefB, pose: "walk", item: cello(-14) + L("M4 -46L2 -52", 0) });
P(1040, U(3) - 48, { ...thiefB, item: cello(26) }, 1300); P(1080, U(3) - 48, { s: "#fff", p: "#444", hat: ["chef"], stache: 1, apron: "#d8413a", h: "#2a211c", flip: 1, arm: "front", item: R(9, -31, 9, 6, "#5bb36a", 0, O) }, 1301);
const cheat = { s: "#8a4fb0", p: "#3a3a44", h: "#e0b04a" };
put(U(1) + 6, 1800, U(1) - 40, 1880, U(1) + 16, G(1836, U(1) + 8, 1, man({ ...cheat, lie: 1 }) + G(-66, -2, .9, pot(1)) + star(-58, -22) + star(-72, -26) + star(-46, -24)));
put(U(1) + 4, 1250, U(1) - 60, 1340, U(1) + 8, G(1294, U(1) + 4, 1, `${G(-20, 0, 1, man({ ...cheat, pose: "sit" }))}${G(24, 0, "-1 1", man({ s: "#d8413a", p: "#f3cfab", skirt: "#d8413a", cut: "long", h: "#26242b", pose: "sit" }))}${R(-6, -19, 16, 4, "#fff", 1, O)}${L("M2 -15V0", 2.4)}${F("M2 -52C-3 -60 -10 -52 2 -44C14 -52 7 -60 2 -52Z", "#f2688e")}`));
const wife = { s: "#5bb36a", p: "#f3cfab", skirt: "#5bb36a", cut: "long", h: "#c98a4a", hat: ["wide", "#f58fb5"] };
lamp(1392, D(1)); P(1406, D(1), { ...wife, flip: 1, arm: "hip", sad: 1, item: L("M-8 -60l-4 -5M0 -62v-6M8 -60l4 -5", 2, "#d8413a") });
P(1980, U(1) + 2, { ...wife, pose: "walk", flip: 1, sad: 1, arm: "front" }, 628);
put(ROW(3) + 190, 1360, ROW(3) + 120, 1416, ROW(3) + 166, `<svg x="1367" y="${ROW(3) + 127}" width="48" height="32" viewBox="-24 -56 48 32">${man({ ...wife, arm: "wave" })}</svg>`);
const big = { s: "#e08a1e", p: "#3f5a8a", beard: 1, h: "#3a2a22", hat: ["helmet", "#f6c62e"], sc: 1.25 }, tiny = { s: "#26242b", p: "#26242b", cut: "braid", h: "#f0cf6a", sc: .86 };
const shovel = L("M14 -44V-14", 2.6, "#8a5f3c") + F("M9 -15H19V-6L14 0L9 -6Z", "#9aa5ad");
P(1766, U(0) + 2, { ...big, item: shovel }, 266); P(1806, U(0) + 2, { ...tiny, flip: 1, arm: "front", item: R(9, -34, 14, 11, "#fff", 0, O) + L("M12 -30l4 3l4 -3", 1) }, 267);
put(D(0), 2280, D(0) - 66, 2394, D(0) + 6, G(2336, D(0), 1, `${F("M-50 0L-18 -58H30L54 0Z", "#f6a02c")}${F("M-6 0L4 -40L18 0Z", "#241c18")}${R(-44, -30, 30, 15, "#fff", 0, O)}${T(-29, -19, "공사중", 8.5)}${F("M16 0C24 -14 46 -14 54 0Z", "#9a7a5a")}${L("M44 -8L52 -34", 2.6, "#8a5f3c")}${F("M50 -34h7v-10h-7z", "#9aa5ad")}`)); P(2256, D(0) + 1, { ...big, pose: "walk", arm: "front", item: `<g transform="translate(17 -20)">${F("M-7 0H7L5 9H-5Z", "#8fa3ad")}${F("M-7 0C-4 -8 4 -8 7 0Z", "#9a7a5a")}</g>` });
{ const x = 1000, y = 1536; put(y, x - 60, y - 92, x + 60, y + 6, G(x, y, 1, `${L("M0 -34V-80", 3)}${F("M-36 -66C-30 -90 30 -90 36 -66Z", "#f58fb5")}${F("M-12 -68C-10 -84 10 -84 12 -68Z", "#fff")}${R(-30, -34, 60, 26, "#fff", 3, O)}${T(-2, -17, "빙수", 13, "#2f7fc2")}${C(-18, -6, 6, INK)}${C(18, -6, 6, INK)}${C(-18, -38, 5, "#ffb3c9")}${C(-6, -38, 5, "#fff4dc")}${gem(8, -39, 1.1)}${gem(19, -38, .9)}`)); P(1052, y + 1, { ...tiny, flip: 1, hat: ["cap", "#fff"], arm: "front" }); P(950, y + 1, { s: "#2f7fc2", p: "#e08a1e", sc: .74, arm: "front", oh: 1, item: F("M12 -26L20 -26L16 -14Z", "#e8b566") + C(16, -29, 5, "#fff") + gem(16, -36, .9) }); }
put(ROW(3) + 215, 1965, ROW(3) + 34, 2060, ROW(3) + 84, `<g transform="translate(2028 ${ROW(3) + 70}) scale(1.05)">${man({ ...big, sc: 1, lie: 1 })}</g>${T(1990, ROW(3) + 46, "z z", 12)}`);

/* ───────────── 붐비는 사람들 ───────────── */
const taken = []; parts.filter(p => p.z > 0 && p.y1 - p.y0 < 110 && p.x1 - p.x0 < 125).forEach(p => taken.push([(p.x0 + p.x1) / 2, p.y1 - 8]));
for (const [x, y] of [[1770, 630], [1810, 630], [1850, 630], [2190, 1500], [2220, 1500], [2250, 1500], [2190, 1460], [2250, 1460], [2170, 1530], [2270, 1530], [2310, 350], [2350, 350], [1040, 1290], [1080, 1290], [820, 320]]) taken.push([x, y]);
const free = (x, y, d = 40) => !taken.some(([a, b]) => Math.abs(a - x) < d && Math.abs(b - y) < 40);
const SHIRT = ["#5b8fc9", "#d97b5a", "#7cb87a", "#e8c05a", "#b07fc0", "#e59ab2", "#6aa8a8", "#c9c4b6", "#3f6f9a", "#f2f0ea", "#a05a4a", "#3f9a4f"], PANT = ["#4a4a5a", "#6a5a4a", "#3f5a8a", "#8a7a6a", "#2c3a4a"], HR = ["#2a211c", "#5a3a22", "#8a5f3c", "#26242b", "#c9c4bc"];
function someone() {
  const f = rnd() < .5, o = { s: pick(SHIRT), p: pick(PANT), h: pick(HR), k: Math.floor(rnd() * 4), cut: f ? pick(["long", "bun", "long"]) : pick(["short", "short", "bald"]), pose: pick(["stand", "walk", "walk", "stand"]), arm: pick(["down", "down", "hip", "wave", "front", "point"]), flip: rnd() < .5 };
  if (f && rnd() < .5) { o.skirt = pick(SHIRT); o.p = SKIN[o.k]; }
  if (rnd() < .16) o.hat = pick([["cap", "#7a54a8"], ["cap", "#2f7fc2"], ["beanie", "#d97b5a"], ["beanie", "#6aa8a8"], ["straw"]]);
  if (rnd() < .14) o.glass = 1; if (!f && rnd() < .16) o.beard = 1; if (rnd() < .16) { o.sc = .74; o.beard = 0; }
  if (o.arm === "front") o.item = pick([G(15, -24, 1, bag(pick(["#2f7fc2", "#e8c05a", "#8a5f3c"]))), R(8, -34, 14, 10, "#fff", 0, O), F("M12 -26L20 -26L16 -14Z", "#e8b566") + C(16, -29, 5, "#ffb3c9"), ""]);
  if (o.arm === "wave" && rnd() < .3) o.item = L("M13 -45V-62", 1) + `<ellipse cx="13" cy="-71" rx="7" ry="9" fill="${pick(SIGN)}" ${O}/>`;
  if (o.s === "#3f9a4f" && rnd() < .7 && !o.hat) o.hood = o.s;
  return o;
}
const spot = (x, y, o) => { if (!free(x, y)) return; taken.push([x, y]); P(x, y, o || someone()); };
for (let r = 0; r < 4; r++) { for (let x = 30; x < 2380; x += 44) { const j = x + rnd() * 18; if (rnd() < .85) spot(j, U(r) + rnd() * 6 - 6); if (rnd() < .72) spot(j, D(r) - rnd() * 6); } }
for (let x = 30; x < 2380; x += 48) if (rnd() < .7) spot(x + rnd() * 20, 1472 + rnd() * 62);
for (const [x, y] of [[900, 1298], [960, 1298], [1180, 1298], [1240, 1298], [1310, 1298], [1470, 1298], [1530, 1298], [930, 850], [1120, 896], [1160, 930], [1240, 918], [1360, 890], [1420, 930], [1010, 916], [1060, 922], [1400, 850], [1180, 860]]) spot(x, y - 6);
for (let i = 0; i < 16; i++) spot(60 + rnd() * 560, 1580 + rnd() * 90);
for (const [x, f] of [[2180, 0], [2250, 1], [2330, 2]]) P(x, ROW(3) + 214 - 46 - (f % 2) * 52, { s: "#d97b5a", p: "#3f5a8a", hat: ["helmet", "#f2f0ea"], k: f, arm: "point", sc: .8 }, ROW(3) + 210);
for (let i = 0; i < 8; i++) { if (i === 7) continue; const wx = 922 + i * 67, y = ROW(3) + 127; if (i % 3 !== 2) put(ROW(3) + 189, wx - 24, y, wx + 24, y + 34, `<svg x="${wx - 24}" y="${y}" width="48" height="32" viewBox="-24 -56 48 32">${man(someone())}</svg>`); }
for (const [r, x, c, k, f] of [[0, 180, "#d8413a", 0], [0, 560, "#f6c62e", 2], [0, 1100, "#5b8fc9", 0, 1], [0, 1480, "#fff", 1], [0, 2000, "#2f4a80", 0], [1, 300, "#7cb87a", 0, 1], [1, 640, "#fff", 1], [1, 1150, "#e08a1e", 0], [1, 1500, "#b07fc0", 0, 1], [1, 2070, "#f6c62e", 2], [1, 2310, "#5b8fc9", 0], [2, 200, "#f6c62e", 2, 1], [2, 640, "#d97b5a", 0], [2, 960, "#6aa8a8", 1], [2, 1350, "#d8413a", 0, 1], [2, 1960, "#fff", 1, 1], [2, 2290, "#7cb87a", 0], [3, 120, "#5b8fc9", 1, 1], [3, 520, "#e8c05a", 0], [3, 1000, "#d8413a", 2, 1], [3, 1420, "#e8c05a", 0], [3, 1760, "#e08a1e", 1], [3, 2180, "#e08a1e", 1, 1]]) car(x, ROW(r) + (f ? 290 : 313), c, k, f);
for (let r = 0; r < 4; r++) for (const x of [270, 500, 870, 1240, 1690, 2090]) if (free(x, D(r), 26)) lamp(x, D(r));
for (const [r, x] of [[0, 640], [0, 1430], [1, 1880], [2, 330], [2, 1760], [3, 700], [3, 2000]]) if (free(x, D(r), 34)) tree(x, D(r), .72, pick(["#5bb36a", "#7cc26a"]));
for (const [x, y] of [[640, D(2)], [2120, D(1)], [560, 1530], [1720, D(3)]]) if (free(x, y, 30)) I(y, x, y, 40, 34, dog(pick(["#fff", "#8a5f3c", "#6b5a50"]), rnd() < .5));
for (const [x, y] of [[300, 1500], [700, 1590], [1100, 1620], [1500, 1510], [1700, 1610], [2050, 1500], [2380, 1690], [1420, 60], [600, 740]]) put(1900, x - 16, y - 14, x + 16, y + 6, G(x, y, 1, gull()));
for (const [x, y, c] of [[600, 1740, "#2f9a62"], [2060, 1700, "#fff"], [1600, 1600, "#f6c62e"]]) put(y, x - 40, y - 70, x + 40, y + 10, G(x, y, 1, `${L("M0 -4V-64", 3)}${F("M3 -62L34 -14H3Z", c)}${F("M-3 -56L-24 -14H-3Z", "#fff")}${F("M-32 -8H34L24 6H-22Z", "#8a5f3c")}`));

parts.sort((a, b) => a.z - b.z);
/* 타일: 도시를 cols×rows로 나눈 svg 조각 */
const tile = (c, r, cols, rows) => area(c * W / cols, r * H / rows, W / cols, H / rows);
function area(x, y, w, h) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}">${parts.filter(p => p.x1 >= x && p.x0 <= x + w && p.y1 >= y && p.y0 <= y + h).map(p => p.s).join("")}</svg>`;
}
const API = { W, H, tile, area, count: parts.length };
if (typeof module === "object" && module.exports) module.exports = API; else root.CITY = API;
})(typeof window === "object" ? window : this);
