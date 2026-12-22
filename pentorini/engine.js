/* Pentorini-style calendar puzzle engine (shared by the page and the tests).
   7 columns × 9 rows: weekdays, 12 months, days 25–30, days 1–31, weekdays again.
   The 12 pentominoes (turning and flipping allowed) cover 60 of the 63 cells; the three left open
   must be the target month, day and weekday. Days 25–30 and every weekday have two cells; either may stay open. */
(function (root) {
"use strict";
const W = 7, H = 9, NC = 63, FULL = 4095;
const WD = "월화수목금토일", HAN = "月火水木金土日";
// 칸: {k: "w"|"m"|"d", v} — 요일 0=월 … 6=일
const CELL = [];
for (let i = 0; i < 7; i++) CELL.push({ k: "w", v: i });
for (let i = 1; i <= 12; i++) CELL.push({ k: "m", v: i });
for (let i = 25; i <= 30; i++) CELL.push({ k: "d", v: i });
for (let i = 1; i <= 31; i++) CELL.push({ k: "d", v: i });
for (let i = 0; i < 7; i++) CELL.push({ k: "w", v: i, han: true });
const label = i => { const c = CELL[i]; return c.k === "w" ? (c.han ? HAN : WD)[c.v] : c.k === "m" ? c.v + "월" : String(c.v); };
const cellsFor = (k, v) => CELL.map((c, i) => (c.k === k && c.v === v ? i : -1)).filter(i => i >= 0);
const MDAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const NAMES = "FILNPTUVWXYZ";
const BASE = {
  F: [[0, 1], [0, 2], [1, 0], [1, 1], [2, 1]], I: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], L: [[0, 0], [1, 0], [2, 0], [3, 0], [3, 1]],
  N: [[0, 1], [1, 1], [2, 0], [2, 1], [3, 0]], P: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]], T: [[0, 0], [0, 1], [0, 2], [1, 1], [2, 1]],
  U: [[0, 0], [0, 2], [1, 0], [1, 1], [1, 2]], V: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], W: [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]],
  X: [[0, 1], [1, 0], [1, 1], [1, 2], [2, 1]], Y: [[0, 1], [1, 0], [1, 1], [1, 2], [1, 3]], Z: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 2]],
};
const norm = c => { const r = Math.min(...c.map(p => p[0])), k = Math.min(...c.map(p => p[1])); return c.map(p => [p[0] - r, p[1] - k]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); };
const key = c => JSON.stringify(c);
const turned = c => norm(c.map(([a, b]) => [b, -a])), flipped = c => norm(c.map(([a, b]) => [a, -b]));
// 조각마다 서로 다른 방향. TURN/FLIP[p][o] = 돌리거나 뒤집은 뒤의 방향 번호
const ORI = [], TURN = [], FLIP = [];
[...NAMES].forEach((n, p) => {
  const list = []; let c = norm(BASE[n]);
  for (let f = 0; f < 2; f++) { for (let r = 0; r < 4; r++) { if (!list.some(x => key(x) === key(c))) list.push(c); c = turned(c); } c = flipped(c); }
  const idx = q => list.findIndex(x => key(x) === key(q));
  ORI.push(list); TURN.push(list.map(x => idx(turned(x)))); FLIP.push(list.map(x => idx(flipped(x))));
});
const dims = (p, o) => [Math.max(...ORI[p][o].map(q => q[0])) + 1, Math.max(...ORI[p][o].map(q => q[1])) + 1];
// 놓인 자리 = [방향, 왼쪽 위 칸]. 판 밖이면 null
function cellsOf(p, pos) {
  if (!pos || !ORI[p] || !ORI[p][pos[0]]) return null;
  const r0 = Math.floor(pos[1] / W), c0 = pos[1] % W, [h, w] = dims(p, pos[0]);
  if (!(pos[1] >= 0 && pos[1] < NC) || r0 + h > H || c0 + w > W) return null;
  return ORI[p][pos[0]].map(([a, b]) => (r0 + a) * W + c0 + b);
}
// 풀이: 첫 칸 기준 자리 목록
const AT = Array.from({ length: NC }, () => [...NAMES].map(() => []));
[...NAMES].forEach((_, p) => ORI[p].forEach((_, o) => { for (let i = 0; i < NC; i++) { const cs = cellsOf(p, [o, i]); if (cs) AT[Math.min(...cs)][p].push({ o, i, cs }); } }));
const shuffle = (a, rnd) => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function solveHoles(holes, rnd, cap) {
  const B = new Uint8Array(NC), where = new Array(12).fill(null); let used = 0, nodes = 0;
  holes.forEach(h => { B[h] = 1; });
  const order = shuffle([...Array(12).keys()], rnd), q = new Uint8Array(NC);
  const regionsOk = () => {                       // 남은 빈 곳이 모두 5의 배수여야 해요
    const V = Uint8Array.from(B);
    for (let s = 0; s < NC; s++) if (!V[s]) {
      let n = 0, top = 0; V[s] = 1; q[top++] = s;
      while (top) { const a = q[--top], x = a % W; n++; if (a >= W && !V[a - W]) { V[a - W] = 1; q[top++] = a - W; } if (a < NC - W && !V[a + W]) { V[a + W] = 1; q[top++] = a + W; } if (x && !V[a - 1]) { V[a - 1] = 1; q[top++] = a - 1; } if (x < W - 1 && !V[a + 1]) { V[a + 1] = 1; q[top++] = a + 1; } }
      if (n % 5) return false;
    }
    return true;
  };
  const go = () => {
    if (used === FULL) return true;
    if (++nodes > cap) return null;
    let i = 0; while (B[i]) i++;
    for (const p of order) if (!(used >> p & 1)) for (const t of AT[i][p]) {
      const cs = t.cs; if (B[cs[0]] || B[cs[1]] || B[cs[2]] || B[cs[3]] || B[cs[4]]) continue;
      for (const c of cs) B[c] = 1; used |= 1 << p; where[p] = [t.o, t.i];
      const r = regionsOk() ? go() : false; if (r !== false) return r;
      for (const c of cs) B[c] = 0; used &= ~(1 << p); where[p] = null;
    }
    return false;
  };
  if (!regionsOk()) return false;
  const r = go(); return r ? where : r;
}
function solve(date, rnd) {
  const m = cellsFor("m", date.m)[0], opts = [];
  for (const d of cellsFor("d", date.d)) for (const w of cellsFor("w", date.w)) opts.push([m, d, w]);
  shuffle(opts, rnd);
  for (const cap of [3000, 3000, 3000, 20000, 20000, 200000, Infinity]) for (const h of opts) { const r = solveHoles(h, rnd, cap); if (r) return r; }
  return null;                                    // 7월 31일 토요일 하나만 답이 없어요
}
const weekday = (y, m, d) => (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
function randomDate(rnd, year) {
  const y = year + rnd(3) - 1, m = 1 + rnd(12), d = 1 + rnd(new Date(Date.UTC(y, m, 0)).getUTCDate());
  return { y, m, d, w: weekday(y, m, d) };
}

/* game: the same date for everyone; the first to finish wins the round */
function newRound(g, rnd) {
  g.round += 1;
  let date = g.mode === "today" && g.round === 1 ? g.today : randomDate(rnd, g.today.y), sol = solve(date, rnd);
  g.swapped = !sol;
  while (!sol) { date = randomDate(rnd, g.today.y); sol = solve(date, rnd); }
  g.date = date; g.solution = sol;
  g.fixed = shuffle([...Array(12).keys()], rnd).slice(0, g.given);
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ done: null, out: false }));
  g.order = []; g.phase = "solving";
  return g;
}
// opts.now = {y, m, d}: 게임을 시작한 폰의 오늘 날짜
function setup(players, rnd, opts) {
  const n = opts.now, given = +opts.given;
  const g = { mode: opts.mode === "random" ? "random" : "today", given: given > 0 && given < 10 ? given : 0, rounds: +opts.rounds || 1, round: 0, today: { y: n.y, m: n.m, d: n.d, w: weekday(n.y, n.m, n.d) },
    score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
const ownerOf = where => { const own = new Array(NC).fill(-1); where.forEach((pos, p) => { const cs = pos && cellsOf(p, pos); if (cs) cs.forEach(c => { own[c] = p; }); }); return own; };
// 12조각이 겹치지 않고 다 놓였고, 남은 세 칸이 목표 월·일·요일인가
function check(g, where) {
  if (!Array.isArray(where) || where.length !== 12) return false;
  const own = new Array(NC).fill(-1);
  for (let p = 0; p < 12; p++) { const cs = cellsOf(p, where[p]); if (!cs) return false; for (const c of cs) { if (own[c] >= 0) return false; own[c] = p; } }
  if (g.fixed.some(p => key(where[p]) !== key(g.solution[p]))) return false;
  const open = CELL.filter((_, i) => own[i] < 0), has = (k, v) => open.some(c => c.k === k && c.v === v);
  return has("m", g.date.m) && has("d", g.date.d) && has("w", g.date.w);
}
function apply(g, seat, a, N, rnd) {
  const me = g.p[seat];
  if (a.type === "submit") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out || !check(g, a.where)) return null;
    me.done = Math.max(1, Math.round(+a.ms || 0)); g.order.push(seat);
    g.log.push(`${g.round}번째 달력 — ${N[seat]} 님이 ${g.order.length}등 (${Math.round(me.done / 1000)}초)`);
  } else if (a.type === "giveup") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out) return null;
    me.out = true; g.log.push(`${N[seat]} 님이 ${g.round}번째 달력을 포기했어요`);
  } else if (a.type === "next") {
    if (g.phase !== "scored" || g.over) return null;
    return newRound(g, rnd);
  } else return null;
  if (g.p.every(x => x.done != null || x.out)) {
    const pay = g.p.length === 1 ? [1] : g.p.length === 2 ? [3, 1] : [3, 2, 1], award = g.p.map(() => 0);
    g.order.forEach((s, k) => { award[s] = pay[k] || 0; });
    g.score = g.score.map((v, s) => v + award[s]);
    g.history.push({ round: g.round, date: g.date, award, p: g.p.map(x => ({ done: x.done })) });
    g.phase = "scored"; if (g.round >= g.rounds) g.over = true;
  }
  return g;
}
const api = { W, H, NC, WD, CELL, MDAYS, NAMES, ORI, TURN, FLIP, label, cellsFor, cellsOf, dims, solve, weekday, ownerOf, check, setup, apply };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PTE = api;
})(this);
