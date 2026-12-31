/* 빈칸 사건부 — 규칙. 단서를 사람 수만큼 나눠 보고, 모은 낱말로 빈칸을 채운다. */
(function (root) {
"use strict";
const D = typeof module === "object" && module.exports ? require("./cases.js") : root.CASEDATA;
const C = D.CASES;
const owner = (g, i) => (g.solo ? 0 : i % g.n);
// 칸 목록: 이름 칸이든 문장 속 빈칸이든 [{c, a, p?}]
const parse = sec => sec.names ? sec.names.map(([p, a]) => ({ c: "n", a, p })) : [...sec.text.matchAll(/\{(\w):([^}|]+)(?:\|([^}]*))?\}/g)].map(m => ({ c: m[1], a: m[2], j: m[3] }));
const BL = C.map(c => c.board.map(parse));
function words(g) {                                           // 지금까지 모은 낱말 (모두 함께 써요)
  const out = [], seen = new Set(), add = (c, w) => { if (!seen.has(c + w)) { seen.add(c + w); out.push({ c, w }); } };
  Object.values(C[g.ch].people).forEach(p => p.a && add("n", p.a));
  g.open.forEach(i => D.wordsOf(C[g.ch].spots[i].s).forEach(x => add(x.c, x.w)));
  return out;
}
const setup = (players, o) => ({ v: 1, n: players.length, solo: !!o.solo, ch: Math.min(C.length - 1, Math.max(0, o.ch || 0)), start: o.now, open: [], slots: {}, ok: [], hints: 0, tries: 0, total: { hints: 0, tries: 0 }, phase: "play" });
const key = (s, b) => s + "." + b;
const filled = (g, s) => BL[g.ch][s].every((_, b) => g.slots[key(s, b)]);
const wrong = (g, s) => BL[g.ch][s].filter((x, b) => g.slots[key(s, b)] !== x.a).length;
function status(g, s) { if (g.ok.includes(s)) return "ok"; if (!filled(g, s)) return "empty"; return wrong(g, s) <= 2 && BL[g.ch][s].length > 3 ? "near" : "no"; }
function apply(g, seat, a, now) {
  if (g.phase === "over") return null;
  if (a.type === "next") {
    if (g.phase !== "solved") return null;
    g.total.hints += g.hints; g.total.tries += g.tries;
    if (g.ch === C.length - 1) { g.phase = "over"; g.end = now; return g; }
    return Object.assign(g, { ch: g.ch + 1, open: [], slots: {}, ok: [], hints: 0, tries: 0, phase: "play" });
  }
  if (g.phase !== "play") return null;
  if (a.type === "open") { if (!C[g.ch].spots[a.i] || owner(g, a.i) !== seat || g.open.includes(a.i)) return null; g.open.push(a.i); return g; }
  if (a.type === "hint") { if (a.n !== g.hints || g.hints >= C[g.ch].hints.length) return null; g.hints++; return g; }
  if (a.type === "put") {
    const x = BL[g.ch][a.s] && BL[g.ch][a.s][a.b]; if (!x || g.ok.includes(a.s)) return null;
    if (a.w == null) { if (!g.slots[key(a.s, a.b)]) return null; delete g.slots[key(a.s, a.b)]; return g; }
    if (!words(g).some(q => q.c === x.c && q.w === a.w) || g.slots[key(a.s, a.b)] === a.w) return null;
    g.slots[key(a.s, a.b)] = a.w;
    if (filled(g, a.s)) { if (!wrong(g, a.s)) { g.ok.push(a.s); if (g.ok.length === BL[g.ch].length) g.phase = "solved"; } else g.tries++; }
    return g;
  }
  return null;
}
const API = { setup, apply, words, owner, status, BL, C, key };
if (typeof module === "object" && module.exports) module.exports = API; else root.CASEB = API;
})(typeof window === "object" ? window : this);
