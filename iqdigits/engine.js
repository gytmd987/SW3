/* IQ Digits engine (shared by the page and the tests).
   Board: 4 rows × 5 columns of cells. Pieces sit on the cell borders: 5×5 horizontal edges and
   4×6 vertical edges, 49 in all. The ten digits 0–9 use 47 of them, so a full board leaves 2 gaps.
   Pieces may be turned but not flipped. A "sum" cell asks that the digits touching its border add up
   to its number; its white markings show how many digits touch it and on which sides.
   Edge ids: horizontal H(r,c) = r*5+c (r 0..4, c 0..4), vertical V(r,c) = 25 + r*6 + c (r 0..3, c 0..5). */
(function (root) {
"use strict";
const ROWS = 4, COLS = 5, NE = 49;
const H = (r, c) => r * 5 + c, V = (r, c) => 25 + r * 6 + c;
// edge midpoint on a doubled grid: H(r,c) → (2c+1, 2r), V(r,c) → (2c, 2r+1)
const mid = e => e < 25 ? [2 * (e % 5) + 1, 2 * Math.floor(e / 5)] : [2 * ((e - 25) % 6), 2 * Math.floor((e - 25) / 6) + 1];
const edgeAt = (x, y) => {
  if (y % 2 === 0 && x % 2 === 1) { const r = y / 2, c = (x - 1) / 2; return r >= 0 && r <= 4 && c >= 0 && c <= 4 ? H(r, c) : -1; }
  if (x % 2 === 0 && y % 2 === 1) { const r = (y - 1) / 2, c = x / 2; return r >= 0 && r <= 3 && c >= 0 && c <= 5 ? V(r, c) : -1; }
  return -1;
};
// 칸 (r,c)의 네 변: 위, 오른쪽, 아래, 왼쪽
const cellSides = (r, c) => [H(r, c), V(r, c + 1), H(r + 1, c), V(r, c)];

/* digit shapes as midpoints, in a 1-wide, 2-tall box (0 is a small 1×1 square) */
const SEG = { a: [1, 0], b: [2, 1], c: [2, 3], d: [1, 4], e: [0, 3], f: [0, 1], g: [1, 2] };
const DIG = { 0: null, 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
const shapeOf = d => d === 0 ? [[1, 0], [2, 1], [1, 2], [0, 1]] : DIG[d].split("").map(s => SEG[s]);
const norm = pts => {   // shift by even steps so the smallest x and y are 0 or 1
  const mx = Math.min(...pts.map(p => p[0])), my = Math.min(...pts.map(p => p[1]));
  const dx = mx - (mx & 1), dy = my - (my & 1);
  return pts.map(([x, y]) => [x - dx, y - dy]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
};
const rot = pts => norm(pts.map(([x, y]) => [-y, x]));
// every placement of every digit: { d, edges }
const PLACE = [];
for (let d = 0; d <= 9; d++) {
  const seen = new Set(); let pts = norm(shapeOf(d));
  for (let k = 0; k < 4; k++, pts = rot(pts)) {
    const key = JSON.stringify(pts); if (seen.has(key)) continue; seen.add(key);
    for (let ox = 0; ox <= 10; ox += 2) for (let oy = 0; oy <= 8; oy += 2) {
      const es = pts.map(([x, y]) => edgeAt(x + ox, y + oy));
      if (es.every(e => e >= 0)) PLACE.push({ d, edges: es.slice().sort((a, b) => a - b), rot: k });
    }
  }
}
const BY_EDGE = Array.from({ length: NE }, () => []);
PLACE.forEach((p, i) => p.edges.forEach(e => BY_EDGE[e].push(i)));
const SIZE = [4, 2, 5, 5, 4, 5, 6, 3, 7, 6];

/* solver: fill the board with the digits not yet placed; count solutions up to `limit`
   fixed: [{d, p}] (placement index), sums: [{r, c, sum, k}] (k = how many digits touch the cell) */
function solve(fixed, sums, limit = 2, rnd) {
  const owner = new Int8Array(NE).fill(-1);      // -1 free, -2 gap, else digit
  const used = new Array(10).fill(false), where = new Array(10).fill(-1);
  for (const f of fixed) { if (used[f.d]) return { count: 0 }; used[f.d] = true; where[f.d] = f.p; for (const e of PLACE[f.p].edges) { if (owner[e] !== -1) return { count: 0 }; owner[e] = f.d; } }
  const sumCells = sums.map(s => ({ s, sides: cellSides(s.r, s.c) }));
  const cellsOfEdge = Array.from({ length: NE }, () => []);
  sumCells.forEach((sc, i) => sc.sides.forEach(e => cellsOfEdge[e].push(i)));
  // 합 칸 검사: 다 채워지기 전에도 이미 닿은 숫자가 많거나 합이 넘치면 바로 막다른 길
  const okCell = sc => {
    let open = 0, t = 0, n = 0, seen = 0;
    for (const e of sc.sides) { const d = owner[e]; if (d === -1) open++; else if (d >= 0 && !(seen & (1 << d))) { seen |= 1 << d; t += d; n++; } }
    if (n > sc.s.k || t > sc.s.sum) return false;
    if (n === sc.s.k) return t === sc.s.sum;
    return open > 0;
  };
  const cellsOk = es => { for (const e of es) for (const i of cellsOfEdge[e]) if (!okCell(sumCells[i])) return false; return true; };
  if (!sumCells.every(okCell)) return { count: 0 };
  let gaps = NE - fixed.reduce((a, f) => a + PLACE[f.p].edges.length, 0) - used.reduce((a, u, d) => a + (u ? 0 : SIZE[d]), 0);
  if (gaps < 0) return { count: 0 };
  let found = 0, sol = null;
  function rec(from) {
    if (found >= limit) return;
    let e = from; while (e < NE && owner[e] !== -1) e++;
    if (e === NE) { found++; sol = where.slice(); return; }
    const opts = BY_EDGE[e].filter(pi => !used[PLACE[pi].d] && PLACE[pi].edges.every(x => owner[x] === -1));
    if (rnd) for (let i = opts.length - 1; i > 0; i--) { const j = rnd(i + 1); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    for (const pi of opts) {
      const P = PLACE[pi];
      used[P.d] = true; where[P.d] = pi; P.edges.forEach(x => { owner[x] = P.d; });
      if (cellsOk(P.edges)) rec(e + 1);
      P.edges.forEach(x => { owner[x] = -1; }); used[P.d] = false; where[P.d] = -1;
      if (found >= limit) return;
    }
    if (gaps > 0) { gaps--; owner[e] = -2; if (cellsOk([e])) rec(e + 1); owner[e] = -1; gaps++; }
  }
  rec(0);
  return { count: found, sol };
}
// what a sum cell looks like in a given full solution: its total, how many digits, which sides each digit touches
function sumInfo(where, r, c) {
  const owner = new Int8Array(NE).fill(-1);
  where.forEach((pi, d) => { if (pi >= 0) PLACE[pi].edges.forEach(e => { owner[e] = d; }); });
  const sides = cellSides(r, c).map(e => owner[e]);
  const ds = [...new Set(sides.filter(d => d >= 0))];
  return { r, c, sum: ds.reduce((a, b) => a + b, 0), k: ds.length, marks: sides.map(d => (d >= 0 ? ds.indexOf(d) : -1)) };
}

/* generator */
const LEVELS = {
  starter: { sums: 0, minFixed: 5 },
  junior: { sums: [1, 2], minFixed: 3 },
  expert: { sums: [1, 3], minFixed: 0 },
  master: { sums: [2, 4], minFixed: 0, noFixed: true },
};
function generate(rnd, level) {
  const L = LEVELS[level] || LEVELS.junior;
  for (let tries = 0; tries < 60; tries++) {
    const full = solve([], [], 1, rnd);
    if (!full.count) continue;
    const where = full.sol;
    const cells = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push(sumInfo(where, r, c));
    const useful = cells.filter(s => s.k >= 1);
    let sums = [];
    const nSums = Array.isArray(L.sums) ? L.sums[0] + rnd(L.sums[1] - L.sums[0] + 1) : L.sums;
    for (let i = useful.length - 1; i > 0; i--) { const j = rnd(i + 1); [useful[i], useful[j]] = [useful[j], useful[i]]; }
    sums = useful.slice(0, nSums);
    // 시작 숫자: 모두 놓은 상태에서 하나씩 빼 봐요 (답이 하나로 남을 때만)
    let fixed = where.map((p, d) => ({ d, p }));
    const order = fixed.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = rnd(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    for (const i of order) {
      if (fixed.length <= L.minFixed) break;
      const next = fixed.filter(f => f.d !== i);
      if (solve(next, sums, 2).count === 1) fixed = next;
    }
    if (L.noFixed && fixed.length) {
      // 시작 숫자 없이: 합 칸을 더 넣어서라도 빼 봐요
      for (const s of useful.slice(nSums)) { if (!fixed.length) break; sums.push(s); for (const f of fixed.slice()) { const next = fixed.filter(x => x !== f); if (solve(next, sums, 2).count === 1) fixed = next; } }
      if (fixed.length) continue;
    }
    if (level === "starter" && fixed.length > 6) continue;
    return { fixed, sums, solution: where };
  }
  return null;
}

/* game: same puzzle for everyone, first to finish wins the round */
// 미리 만들어 둔 문제(bank.js)에서 꺼내요. 없으면 그 자리에서 만들어요.
const BANK = () => (typeof module !== "undefined" && module.exports ? (() => { try { return require("./bank.js"); } catch (e) { return null; } })() : root.IQDB);
function fromBank(g, rnd) {
  const B = BANK(), list = B && B[g.level];
  if (!list || !list.length) return null;
  g.seen = (g.seen || []).filter(i => i < list.length);
  if (g.seen.length >= list.length) g.seen = [];
  let i; do i = rnd(list.length); while (g.seen.includes(i));
  g.seen.push(i);
  const [fx, sm, sol] = list[i];
  return { no: i + 1, fixed: fx.map(([d, p]) => ({ d, p })), sums: sm.map(([r, c, sum, k, mk]) => ({ r, c, sum, k, marks: mk.match(/-?\d/g).map(Number) })), solution: sol };
}
function newRound(g, rnd) {
  g.round += 1;
  let pz = fromBank(g, rnd);
  while (!pz) pz = generate(rnd, g.level);
  g.no = pz.no || null; g.fixed = pz.fixed; g.sums = pz.sums; g.solution = pz.solution;
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ done: null, out: false }));
  g.order = []; g.phase = "solving";
  return g;
}
function setup(players, rnd, opts) {
  const g = { level: opts.level || "junior", rounds: +opts.rounds || 3, round: 0, score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
// a full board the player built: every digit placed once, no overlap, starting digits kept, sums right
function checkBoard(g, where) {
  if (!Array.isArray(where) || where.length !== 10) return false;
  const owner = new Int8Array(NE).fill(-1);
  for (let d = 0; d <= 9; d++) {
    const pi = where[d]; if (!(pi >= 0 && pi < PLACE.length) || PLACE[pi].d !== d) return false;
    for (const e of PLACE[pi].edges) { if (owner[e] !== -1) return false; owner[e] = d; }
  }
  if (g.fixed.some(f => where[f.d] !== f.p)) return false;
  return g.sums.every(s => { const i = sumInfo(where, s.r, s.c); return i.sum === s.sum && i.k === s.k; });
}
function apply(g, seat, a, N, rnd) {
  const me = g.p[seat];
  if (a.type === "submit") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out) return null;
    if (!checkBoard(g, a.where)) return null;
    me.done = Math.max(1, Math.round(+a.ms || 0)); g.order.push(seat);
    g.log.push(`${g.round}번째 퍼즐 — ${N[seat]} 님이 ${g.order.length}등 (${Math.round(me.done / 1000)}초)`);
  } else if (a.type === "giveup") {
    if (g.phase !== "solving" || !me || me.done != null || me.out) return null;
    me.out = true; g.log.push(`${N[seat]} 님이 ${g.round}번째 퍼즐을 포기했어요`);
  } else if (a.type === "next") {
    if (g.phase !== "scored" || g.over) return null;
    return newRound(g, rnd);
  } else return null;
  if (g.p.every(x => x.done != null || x.out)) {
    const pay = g.p.length === 1 ? [1] : g.p.length === 2 ? [3, 1] : [3, 2, 1], award = g.p.map(() => 0);
    g.order.forEach((s, k) => { award[s] = pay[k] || 0; });
    g.score = g.score.map((v, s) => v + award[s]);
    g.history.push({ round: g.round, award, p: g.p.map(x => ({ done: x.done })) });
    g.phase = "scored"; if (g.round >= g.rounds) g.over = true;
  }
  return g;
}
const api = { ROWS, COLS, NE, H, V, mid, edgeAt, cellSides, PLACE, BY_EDGE, SIZE, shapeOf, norm, rot, solve, sumInfo, generate, checkBoard, setup, apply, LEVELS };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.IQD = api;
})(this);
