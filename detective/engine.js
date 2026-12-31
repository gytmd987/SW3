/* 백로 탐정 사무소 — 규칙 */
(function (root) {
"use strict";
const D = typeof module === "object" && module.exports ? require("./cases.js") : root.DETDATA;
const { CITY, FOLK, CASES } = D, place = id => CITY.find(c => c.id === id);
const OVER = 3, HINT = 5;                                       // 백로 선생보다 더 간 곳 하나에 3점, 힌트 하나에 5점
function setup(players, o) { return { v: 1, n: players.length, solo: !!o.solo, ch: o.ch || 0, start: o.now, visits: [], hints: 0, ans: {}, phase: "play" }; }
const reader = (g, k) => (g.solo ? 0 : k % g.n);                 // k번째로 간 곳을 읽어 주는 사람
const pages = (g, seat) => CASES[g.ch].paper.map((_, i) => i).filter(i => g.solo || g.phase === "done" || i % g.n === seat);
function valid(q, v) { return q.k === "opt" ? Number.isInteger(v) && v >= 0 && v < q.o.length : q.k === "place" ? !!place(v) : FOLK.some(f => f[0] === v); }
function score(g) {
  const c = CASES[g.ch], right = c.ask.map((q, i) => g.ans[i] === q.a), base = c.ask.reduce((s, q, i) => s + (right[i] ? q.p : 0), 0);
  const over = Math.max(0, g.visits.length - c.par) * OVER, hint = g.hints * HINT;
  return { right, base, over, hint, total: Math.max(0, base - over - hint) };
}
function apply(g, seat, a) {
  const c = CASES[g.ch];
  if (g.phase === "play") {
    if (a.type === "visit") { if (!c.at[a.id] || g.visits.includes(a.id)) return null; g.visits.push(a.id); return g; }
    if (a.type === "hint") { if (a.k !== g.hints || g.hints >= c.hints.length) return null; g.hints++; return g; }
    if (a.type === "ask") { if (!g.visits.length) return null; g.phase = "ask"; return g; }
    return null;
  }
  if (g.phase === "ask") {
    if (a.type === "ans") { const q = c.ask[a.i]; if (!q || !valid(q, a.v)) return null; g.ans[a.i] = a.v; return g; }
    if (a.type === "submit") { if (c.ask.some((_, i) => g.ans[i] === undefined)) return null; g.phase = "done"; g.end = a.now; return g; }
    return null;
  }
  if (g.phase === "done" && a.type === "close") { g.phase = "over"; return g; }
  return null;
}
const API = { CITY, FOLK, CASES, OVER, HINT, place, setup, apply, reader, pages, score };
if (typeof module === "object" && module.exports) module.exports = API; else root.DET = API;
})(typeof window === "object" ? window : this);
