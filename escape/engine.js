/* 방탈출 카드 — 규칙. 빨강+파랑 번호를 더해 카드를 찾고, 숨은 번호·자물쇠·기계를 푼다. */
(function (root) {
"use strict";
const D = typeof module === "object" && module.exports ? require("./cards.js") : root.ESCDATA;
const { ADV, MACH } = D;
const card = (g, id) => ADV[g.adv].cards[id];
// 두 명이면 카드에 적힌 대로, 셋·넷이면 번호순으로 돌아가며 나눠요 (짝이 되는 단서는 되도록 다른 사람에게)
const owner = (g, id) => { if (g.solo) return 0; const s = card(g, id).s || 0; if (g.n < 3) return s % g.n; const k = Object.keys(ADV[g.adv].cards).indexOf(String(id)) >> 1; return (s + (g.n === 4 ? 2 * (k % 2) : k)) % g.n; };
const seesAll = c => c.c === "p";                               // 장소는 모두가 본다
function put(g, id) {
  const c = card(g, id);
  (c.del || []).forEach(x => { g.table = g.table.filter(y => String(y) !== String(x)); });
  if (!g.table.some(y => String(y) === String(id))) g.table.push(id);
  if (!g.seen.includes(String(id))) g.seen.push(String(id));
  if (c.mach && !g.mach[id]) g.mach[id] = reset(c.mach);
  g.fresh = [String(id)];
  (c.add || []).forEach(x => { if (!g.table.includes(x)) g.table.push(x); g.seen.push(String(x)); g.fresh.push(String(x)); if (card(g, x).mach) g.mach[x] = reset(card(g, x).mach); });
}
const reset = k => (k === "pump" ? { d: MACH.pump.start.slice(), k: 0 } : k === "bulbs" ? { b: MACH.bulbs.start, k: 0 } : { o: [], k: 0 });
function setup(players, o) {
  const g = { v: 1, n: players.length, solo: !!o.solo, adv: o.adv === 0 ? 0 : 1, start: o.now, table: [], seen: [], mach: {}, hints: {}, miss: 0, msg: "", phase: "play" };
  put(g, ADV[g.adv].first); return g;
}
const has = (g, id) => g.table.some(x => String(x) === String(id));
const BAD = ["아무 일도 일어나지 않는다.", "한참 끙끙대 봤지만 소용없다.", "이건 아닌 것 같다.", "보람 없는 몇 분이 지나갔다."];
const miss = (g, t) => { g.miss++; g.msg = t || BAD[g.miss % BAD.length]; g.bad = (g.bad || 0) + 1; return g; };
function solve(g, id, now) { const c = card(g, id); g.msg = ""; if (c.win) { g.phase = "over"; g.end = now; return g; } const all = []; c.open.forEach(x => { put(g, x); all.push(...g.fresh); }); g.fresh = all; return g; }
function apply(g, seat, a) {
  if (g.phase !== "play") return null;
  const c = a.id !== undefined ? card(g, a.id) : null;
  if (a.type === "mix") {
    if (!has(g, a.r) || !has(g, a.b) || card(g, a.r).c !== "r" || card(g, a.b).c !== "b") return null;
    const n = +a.r + +a.b, t = card(g, n);
    if (!t || t.hid || g.seen.includes(String(n))) return miss(g, `${card(g, a.r).t} + ${card(g, a.b).t}. ${BAD[(g.miss + 1) % BAD.length]}`);
    g.msg = ""; put(g, n); return g;
  }
  if (a.type === "find") {
    const n = String(+a.n), t = card(g, n);
    if (g.seen.includes(n)) { g.msg = "이미 찾은 카드예요."; g.bad = (g.bad || 0) + 1; return g; }
    if (!t || !t.hid || !hidOpen(g, n)) return miss(g, `${n}번. 그런 카드는 아직 찾을 수 없다.`);
    g.msg = ""; put(g, n); return g;
  }
  if (a.type === "hint") { if (!c || !has(g, a.id) || !c.h) return null; const k = g.hints[a.id] || 0; if (a.k !== k || k >= c.h.length) return null; g.hints[a.id] = k + 1; return g; }
  if (!c || !has(g, a.id)) return null;
  if (a.type === "code" && c.c === "l") { if (owner(g, a.id) !== seat || !/^\d+$/.test(a.v) || a.v.length !== c.len) return null; return a.v === c.code ? solve(g, a.id, a.now) : miss(g, `${a.v}. 자물쇠는 꿈쩍도 하지 않는다.`); }
  if (a.type === "mach" && c.mach) {
    if (!g.solo && owner(g, a.id) === seat) return null;        // 보는 사람은 만질 수 없어요
    const m = g.mach[a.id], q = MACH[c.mach];
    if (a.i === "reset") { g.mach[a.id] = Object.assign(reset(c.mach), { k: m.k + 1 }); return g; }
    if (!(a.i >= 0 && a.i < q.n)) return null;
    m.k++;
    if (c.mach === "pump") { m.d = m.d.map((x, j) => (x + q.eff[a.i][j]) % q.mod); return m.d.every((x, j) => x === q.goal[j]) ? solve(g, a.id, a.now) : g; }
    if (c.mach === "bulbs") { m.b ^= q.eff[a.i]; return m.b === 63 ? solve(g, a.id, a.now) : g; }
    if (m.o.includes(a.i)) return null;
    m.o.push(a.i); if (m.o.length < q.n) return g;
    if (m.o.every((x, j) => x === q.goal[j])) return solve(g, a.id, a.now);
    m.o = []; return miss(g, "탈출정이 부르르 떨더니 멈춘다. 순서가 틀렸다.");
  }
  return null;
}
// 숨은 번호는 그 번호가 보이는 카드가 나온 뒤에만 찾을 수 있어요
const SRC = [{ 21: ["A"] }, { 9: ["A"], 53: [35], 66: ["B2"], 97: [60, 61] }];
const hidOpen = (g, n) => (SRC[g.adv][n] || []).every(x => has(g, x));
const API = { setup, apply, card, owner, seesAll, has, ADV, MACH, SRC };
if (typeof module === "object" && module.exports) module.exports = API; else root.ESC = API;
})(typeof window === "object" ? window : this);
