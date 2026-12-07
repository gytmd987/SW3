/* Fence (Slitherlink / Loop Fence) engine, shared by the page and the tests.
   An R×C grid of cells. Edges between grid points can carry a fence. The answer is one closed
   fence loop; a number in a cell says how many of that cell's four sides are fenced.
   Edge ids: horizontal edges first (row 0..R, col 0..C-1), then vertical (row 0..R-1, col 0..C). */
(function (root) {
"use strict";
function geom(R, C) {
  const H = (R + 1) * C, E = H + R * (C + 1);
  const hE = (r, c) => r * C + c, vE = (r, c) => H + r * (C + 1) + c, pt = (r, c) => r * (C + 1) + c;
  const cellEdges = [], vertEdges = Array.from({ length: (R + 1) * (C + 1) }, () => []), edgeVerts = [], edgeCells = Array.from({ length: E }, () => []);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const es = [hE(r, c), hE(r + 1, c), vE(r, c), vE(r, c + 1)];
    cellEdges.push(es); es.forEach(e => edgeCells[e].push(r * C + c));
  }
  for (let r = 0; r <= R; r++) for (let c = 0; c < C; c++) edgeVerts[hE(r, c)] = [pt(r, c), pt(r, c + 1)];
  for (let r = 0; r < R; r++) for (let c = 0; c <= C; c++) edgeVerts[vE(r, c)] = [pt(r, c), pt(r + 1, c)];
  edgeVerts.forEach(([a, b], e) => { vertEdges[a].push(e); vertEdges[b].push(e); });
  return { R, C, H, E, hE, vE, cellEdges, vertEdges, edgeVerts, edgeCells };
}
const GEOM = {};
const G = (R, C) => GEOM[R + "x" + C] || (GEOM[R + "x" + C] = geom(R, C));

// on-edges form exactly one closed loop (every point degree 0 or 2, all connected)
function isSingleLoop(g, on) {
  const deg = new Map(); let first = -1, n = 0;
  on.forEach((v, e) => { if (!v) return; n++; first = e; g.edgeVerts[e].forEach(p => deg.set(p, (deg.get(p) || 0) + 1)); });
  if (!n) return false;
  for (const d of deg.values()) if (d !== 2) return false;
  // walk the loop from one edge
  const seen = new Set([first]), stack = [first];
  while (stack.length) { const e = stack.pop(); for (const p of g.edgeVerts[e]) for (const f of g.vertEdges[p]) if (on[f] && !seen.has(f)) { seen.add(f); stack.push(f); } }
  return seen.size === n;
}
const countSides = (g, on, cell) => g.cellEdges[cell].reduce((a, e) => a + (on[e] ? 1 : 0), 0);
function solved(g, clues, on) {
  if (!isSingleLoop(g, on)) return false;
  return clues.every((k, cell) => k < 0 || countSides(g, on, cell) === k);
}

/* solver: count solutions up to `limit`, with propagation on cells and points */
function solve(R, C, clues, limit = 2) {
  const g = G(R, C), E = g.E;
  let found = 0, sol = null;
  function propagate(st) {
    let changed = true;
    while (changed) {
      changed = false;
      for (let cell = 0; cell < clues.length; cell++) {
        const k = clues[cell]; if (k < 0) continue;
        let on = 0, un = 0; for (const e of g.cellEdges[cell]) { if (st[e] === 1) on++; else if (st[e] < 0) un++; }
        if (on > k || on + un < k) return false;
        if (un && (on === k || on + un === k)) { const v = on === k ? 0 : 1; for (const e of g.cellEdges[cell]) if (st[e] < 0) st[e] = v; changed = true; }
      }
      for (let p = 0; p < g.vertEdges.length; p++) {
        let on = 0, un = 0, last = -1; for (const e of g.vertEdges[p]) { if (st[e] === 1) on++; else if (st[e] < 0) { un++; last = e; } }
        if (on > 2 || (on === 1 && un === 0)) return false;
        if (!un) continue;
        if (on === 2 || (on === 0 && un === 1)) { for (const e of g.vertEdges[p]) if (st[e] < 0) st[e] = 0; changed = true; }
        else if (on === 1 && un === 1) { st[last] = 1; changed = true; }
      }
    }
    return true;
  }
  // a closed loop that leaves other fence pieces outside it is a dead end
  function loopCheck(st) {
    const on = st.map(v => v === 1);
    const seen = new Uint8Array(E); let loops = 0, total = 0, closedAll = false;
    for (let e = 0; e < E; e++) {
      if (!on[e]) continue; total++;
      if (seen[e]) continue;
      let size = 0, open = false; const stack = [e]; seen[e] = 1;
      while (stack.length) {
        const x = stack.pop(); size++;
        for (const p of g.edgeVerts[x]) {
          let d = 0; for (const f of g.vertEdges[p]) if (on[f]) d++;
          if (d < 2) open = true;
          for (const f of g.vertEdges[p]) if (on[f] && !seen[f]) { seen[f] = 1; stack.push(f); }
        }
      }
      if (!open) { loops++; closedAll = size; }
    }
    if (loops > 1 || (loops === 1 && closedAll !== total)) return "bad";
    return loops === 1 ? "closed" : "open";
  }
  function rec(st) {
    if (found >= limit) return;
    if (!propagate(st)) return;
    const lc = loopCheck(st);
    if (lc === "bad") return;
    if (lc === "closed") {
      const fin = st.map(v => (v === 1 ? 1 : 0));
      if (clues.every((k, cell) => k < 0 || countSides(g, fin, cell) === k)) { found++; sol = fin; }
      return;
    }
    // branch on an unknown edge next to a dangling fence end, else any unknown edge
    let pick = -1;
    for (let p = 0; p < g.vertEdges.length && pick < 0; p++) {
      let on = 0; for (const e of g.vertEdges[p]) if (st[e] === 1) on++;
      if (on === 1) for (const e of g.vertEdges[p]) if (st[e] < 0) { pick = e; break; }
    }
    if (pick < 0) pick = st.indexOf(-1);
    if (pick < 0) return;
    for (const v of [1, 0]) { const nx = st.slice(); nx[pick] = v; rec(nx); if (found >= limit) return; }
  }
  rec(new Array(E).fill(-1));
  return { count: found, sol };
}

/* generator: grow a blob of cells whose outline is one clean loop, number every cell, then
   erase numbers while the puzzle still has exactly one answer */
function outline(g, inside) {
  const on = new Array(g.E).fill(0);
  inside.forEach((v, cell) => { if (!v) return; g.cellEdges[cell].forEach(e => { on[e] ^= 1; }); });
  return on;
}
function generate(R, C, rnd, opts) {
  opts = opts || {};
  const g = G(R, C), N = R * C;
  const nb = cell => { const r = Math.floor(cell / C), c = cell % C, out = []; if (r) out.push(cell - C); if (r < R - 1) out.push(cell + C); if (c) out.push(cell - 1); if (c < C - 1) out.push(cell + 1); return out; };
  for (let tries = 0; tries < 50; tries++) {
    const inside = new Array(N).fill(false);
    inside[rnd(N)] = true;
    const target = Math.round(N * (.38 + rnd(20) / 100));
    let size = 1, stall = 0;
    while (size < target && stall < N * 6) {
      const front = []; inside.forEach((v, cell) => { if (v) nb(cell).forEach(x => { if (!inside[x]) front.push(x); }); });
      const x = front[rnd(front.length)];
      inside[x] = true;
      if (isSingleLoop(g, outline(g, inside))) { size++; stall = 0; } else { inside[x] = false; stall++; }
    }
    const on = outline(g, inside);
    if (!isSingleLoop(g, on)) continue;
    const clues = inside.map((_, cell) => countSides(g, on, cell));
    // 숫자 지우기: 무작위 순서로, 답이 하나로 남을 때만
    const order = clues.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rnd(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const keep = opts.keep || 0;                     // 쉽게: 지울 숫자를 일부 남겨요
    let removed = 0;
    for (const cell of order) {
      if (removed >= N - keep) break;
      const k = clues[cell]; clues[cell] = -1;
      if (solve(R, C, clues, 2).count !== 1) clues[cell] = k; else removed++;
    }
    if (opts.extra) {                                // 쉬움: 지운 숫자 몇 개를 되살려요
      const gone = order.filter(cell => clues[cell] < 0);
      for (let i = 0; i < opts.extra && i < gone.length; i++) clues[gone[i]] = countSides(g, on, gone[i]);
    }
    return { R, C, clues, solution: on.map(v => v ? 1 : 0), tries };
  }
  return null;
}

/* game */
const SIZES = { easy: [5, 5, 4], normal: [6, 6, 0], hard: [7, 7, 0], expert: [8, 8, 0] };   // [rows, cols, numbers given back]
function newRound(g, rnd) {
  g.round += 1;
  const [R, C, extra] = SIZES[g.level] || SIZES.normal;
  let pz = null; while (!pz) pz = generate(R, C, rnd, { extra });
  g.R = R; g.C = C; g.clues = pz.clues; g.solution = pz.solution;
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ done: null, out: false }));
  g.order = []; g.phase = "solving";
  return g;
}
function setup(players, rnd, opts) {
  const g = { level: opts.level || "normal", rounds: +opts.rounds || 3, round: 0, score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
function apply(g, seat, a, N, rnd) {
  const me = g.p[seat];
  if (a.type === "submit") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out) return null;
    const geo = G(g.R, g.C);
    if (!Array.isArray(a.on) || a.on.length !== geo.E) return null;
    const on = a.on.map(v => (v ? 1 : 0));
    if (!solved(geo, g.clues, on)) return null;           // 답이 아니면 받지 않아요
    me.done = Math.max(1, Math.round(+a.ms || 0)); g.order.push(seat);
    g.log.push(`${g.round}번째 울타리 — ${N[seat]} 님이 ${g.order.length}등 (${Math.round(me.done / 1000)}초)`);
  } else if (a.type === "giveup") {
    if (g.phase !== "solving" || !me || me.done != null || me.out) return null;
    me.out = true; g.log.push(`${N[seat]} 님이 ${g.round}번째 울타리를 포기했어요`);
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
const api = { G, solve, solved, generate, isSingleLoop, countSides, setup, apply, SIZES };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.FNE = api;
})(this);
