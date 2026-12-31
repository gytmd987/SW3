/* 한 장의 도시 — 규칙 */
(function (root) {
"use strict";
const CASES = typeof module === "object" && module.exports ? require("./cases.js") : root.CITYCASES;
function setup(players, o) { return { v: 1, n: players.length, solo: !!o.solo, ci: o.ci || 0, step: 0, start: o.now, miss: 0, hints: 0, hint: false, ping: null, last: null, k: 0, solved: 0, phase: "play" }; }
const reader = g => (g.solo ? 0 : (g.ci + g.step) % g.n);
const step = g => CASES[g.ci].steps[g.step];
const hit = (at, x, y) => (x - at[0]) ** 2 + (y - at[1]) ** 2 <= at[2] ** 2;
// 힌트 동그라미: 답이 들어 있는 넓은 곳 (답이 한가운데는 아니에요)
const zone = g => { const [x, y] = step(g).at, a = (g.ci * 7 + g.step * 3) % 6 * Math.PI / 3; return [Math.round(x + 150 * Math.cos(a)), Math.round(y + 150 * Math.sin(a)), 270]; };
function apply(g, seat, a) {
  const ok = Number.isFinite(a.x) && Number.isFinite(a.y);
  if (a.type === "ping" && ok) { g.ping = { x: a.x, y: a.y, by: seat, k: ++g.k }; return g; }
  if (g.phase === "play") {
    if (a.type === "guess" && ok) {
      if (a.ci !== g.ci || a.step !== g.step) return null;      // 상대가 먼저 맞힌 뒤 늦게 온 답
      const r = hit(step(g).at, a.x, a.y); g.last = { x: a.x, y: a.y, ok: r, by: seat, k: ++g.k };
      if (!r) { g.miss++; return g; }
      g.step++; g.hint = false; g.ping = null; if (g.step >= CASES[g.ci].steps.length) { g.phase = "solved"; g.solved++; g.end = a.now; } return g;
    }
    if (a.type === "hint" && !g.hint && a.step === g.step) { g.hint = true; g.hints++; return g; }
    return null;
  }
  if (g.phase === "solved" && a.type === "next") { if (g.ci >= CASES.length - 1) { g.phase = "over"; return g; } g.ci++; g.step = 0; g.phase = "play"; g.hint = false; g.ping = g.last = null; return g; }
  return null;
}
const API = { CASES, setup, apply, reader, step, zone, hit };
if (typeof module === "object" && module.exports) module.exports = API; else root.CITYGAME = API;
})(typeof window === "object" ? window : this);
