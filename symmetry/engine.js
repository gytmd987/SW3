/* Symmetry puzzle engine (shared by the page and the tests).
   Shapes live on a square grid where every cell is cut by both diagonals into four triangles
   (0 = top, 1 = right, 2 = bottom, 3 = left), so pieces can have straight and 45° edges.
   A triangle is [x, y, q]. Pieces move by whole cells and turn by 90°; they may not be flipped.
   Goal: each colour's pieces, joined edge to edge without overlapping, form one shape with a
   mirror line (vertical, horizontal or diagonal). Holes are fine if they are mirrored too. */
(function (root) {
"use strict";
const key = (x, y, q) => x + "," + y + "," + q;
// 90° 돌리기 (화면 기준 시계 방향): (x, y) → (-y, x)
const rotTri = ([x, y, q]) => [-y - 1, x, (q + 1) % 4];
function normalize(tris) {
  const mx = Math.min(...tris.map(t => t[0])), my = Math.min(...tris.map(t => t[1]));
  return tris.map(([x, y, q]) => [x - mx, y - my, q]).sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
}
const rotate = (tris, k) => { let t = tris; for (let i = 0; i < ((k % 4) + 4) % 4; i++) t = t.map(rotTri); return normalize(t); };
const place = (tris, rot, dx, dy) => rotate(tris, rot).map(([x, y, q]) => [x + dx, y + dy, q]);
const sizeOf = tris => ({ w: Math.max(...tris.map(t => t[0])) + 1, h: Math.max(...tris.map(t => t[1])) + 1 });

// neighbours of a triangle that share a whole edge with it
function nbrs([x, y, q]) {
  const out = [[x, y, (q + 1) % 4], [x, y, (q + 3) % 4]];
  if (q === 0) out.push([x, y - 1, 2]); else if (q === 1) out.push([x + 1, y, 3]); else if (q === 2) out.push([x, y + 1, 0]); else out.push([x - 1, y, 1]);
  return out;
}
function connected(tris) {
  if (!tris.length) return false;
  const set = new Set(tris.map(t => key(...t))), seen = new Set([key(...tris[0])]), st = [tris[0]];
  while (st.length) { const t = st.pop(); for (const n of nbrs(t)) { const k = key(...n); if (set.has(k) && !seen.has(k)) { seen.add(k); st.push(n); } } }
  return seen.size === set.size;
}
/* mirror lines. Each maps a triangle to its mirror image.
   vertical x = a/2, horizontal y = b/2, diagonal y = x + c, anti-diagonal x + y = c */
const MIRRORS = {
  v: (a, [x, y, q]) => [a - 1 - x, y, [0, 3, 2, 1][q]],
  h: (b, [x, y, q]) => [x, b - 1 - y, [2, 1, 0, 3][q]],
  d: (c, [x, y, q]) => [y - c, x + c, [3, 2, 1, 0][q]],
  a: (c, [x, y, q]) => [c - 1 - y, c - 1 - x, [1, 0, 3, 2][q]],
};
// returns the mirror line {type, v} if the shape is mirror-symmetric, else null
function mirrorLine(tris) {
  if (!tris.length) return null;
  const set = new Set(tris.map(t => key(...t)));
  const xs = tris.map(t => t[0]), ys = tris.map(t => t[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const tries = [["v", x0 + x1 + 1], ["h", y0 + y1 + 1]];
  for (let c = y0 - x1 - 1; c <= y1 - x0 + 1; c++) tries.push(["d", c]);
  for (let c = x0 + y0; c <= x1 + y1 + 2; c++) tries.push(["a", c]);
  for (const [type, v] of tries) if (tris.every(t => set.has(key(...MIRRORS[type](v, t))))) return { type, v };
  return null;
}

/* puzzle generator: grow half a shape against a mirror line, mirror it, then cut it into pieces */
const LEVELS = {
  easy: { half: [4, 6], pieces: 3, cut: .25, groups: 1 },
  normal: { half: [6, 8], pieces: 3, cut: .4, groups: 1 },
  hard: { half: [8, 11], pieces: 4, cut: .5, groups: 1, hole: true },
  double: { half: [5, 7], pieces: 3, cut: .4, groups: 2 },
};
function makeShape(rnd, L) {
  for (let tries = 0; tries < 200; tries++) {
    const W = 4, H = 6, cells = new Set(), n = L.half[0] + rnd(L.half[1] - L.half[0] + 1);
    const start = [W - 1, rnd(H)]; cells.add(start + "");
    while (cells.size < n) {
      const list = [...cells].map(s => s.split(",").map(Number)), [cx, cy] = list[rnd(list.length)];
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][rnd(4)], nx = cx + dx, ny = cy + dy;
      if (nx >= 0 && nx < W && ny >= 0 && ny < H) cells.add(nx + "," + ny);
    }
    // 가장자리 칸 몇 개를 대각선으로 잘라 45° 변을 만들어요 (반쪽 삼각형 두 개만 남겨요)
    let tris = [];
    for (const s of cells) {
      const [x, y] = s.split(",").map(Number);
      const open = q => !cells.has(q === 0 ? x + "," + (y - 1) : q === 1 ? (x + 1) + "," + y : q === 2 ? x + "," + (y + 1) : (x - 1) + "," + y);
      const corners = [[0, 1], [1, 2], [2, 3], [3, 0]].filter(([a, b]) => open(a) && open(b) && !(x === W - 1 && (a === 1 || b === 1)));
      if (corners.length && rnd(100) < L.cut * 100) {
        const [a, b] = corners[rnd(corners.length)];
        tris.push([x, y, (a + 2) % 4], [x, y, (b + 2) % 4]);   // 열린 두 변 반대쪽 반만 남김
      } else for (let q = 0; q < 4; q++) tris.push([x, y, q]);
    }
    if (L.hole) {   // 거울선에서 떨어진 안쪽 칸 하나를 비워 구멍 (양쪽 같이)
      const inner = [...cells].map(s => s.split(",").map(Number)).filter(([x, y]) => x < W - 1 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => cells.has((x + dx) + "," + (y + dy))));
      if (inner.length) { const [hx, hy] = inner[rnd(inner.length)]; tris = tris.filter(t => !(t[0] === hx && t[1] === hy)); }
    }
    const full = tris.concat(tris.map(t => MIRRORS.v(2 * W, t)));
    if (!connected(full) || !mirrorLine(full)) continue;
    return normalize(full);
  }
  return null;
}
// cut a shape into k connected pieces of similar size, growing from k seeds
function cut(rnd, shape, k) {
  const all = shape.map(t => key(...t)), set = new Set(all);
  for (let tries = 0; tries < 300; tries++) {
    const owner = new Map(), fronts = [];
    const seeds = []; while (seeds.length < k) { const s = all[rnd(all.length)]; if (!seeds.includes(s)) seeds.push(s); }
    seeds.forEach((s, i) => { owner.set(s, i); fronts.push([s]); });
    const sizes = seeds.map(() => 1), target = all.length / k;
    let stuck = 0;
    while (owner.size < all.length && stuck < 5000) {
      // 가장 작은 조각부터 한 칸씩 키워요
      let i = -1; fronts.forEach((f, j) => { if (f.length && (i < 0 || sizes[j] < sizes[i])) i = j; });
      if (i < 0) break;
      const f = fronts[i], s = f[rnd(f.length)], t = s.split(",").map(Number);
      const opts = nbrs(t).map(n => key(...n)).filter(n => set.has(n) && !owner.has(n));
      if (!opts.length) { f.splice(f.indexOf(s), 1); stuck++; continue; }
      const n = opts[rnd(opts.length)]; owner.set(n, i); f.push(n); sizes[i]++;
      if (sizes[i] > target * 1.6) fronts[i] = [];
    }
    if (owner.size < all.length) continue;
    const pieces = seeds.map((_, i) => all.filter(s => owner.get(s) === i).map(s => s.split(",").map(Number)));
    if (pieces.some(p => p.length < 4 || !connected(p))) continue;
    // 조각 하나가 혼자 대칭이면서 전체 모양 그대로면 너무 쉬움 → 조각 수가 맞으면 OK
    // 정답 자리도 같이 돌려줘요 (조각의 원래 왼쪽 위 좌표)
    return pieces.map(p => ({ tris: normalize(p), ox: Math.min(...p.map(t => t[0])), oy: Math.min(...p.map(t => t[1])) }));
  }
  return null;
}
function generate(rnd, level) {
  const L = LEVELS[level] || LEVELS.normal;
  const groups = [];
  for (let gi = 0; gi < L.groups; gi++) {
    let shape = null, pieces = null;
    while (!pieces) { shape = makeShape(rnd, L); if (shape) pieces = cut(rnd, shape, L.pieces); }
    groups.push({ shape, pieces });
  }
  // 조각을 흩어 놓아요: 판 위에 겹치지 않게, 무작위 방향으로
  const BW = 12, BH = 15, list = [];
  // 정답 배치: 색마다 도형을 판 위쪽부터 차례로
  let oy = 1;
  groups.forEach((gr, gi) => {
    const { w, h } = sizeOf(gr.shape), ox = Math.floor((BW - w) / 2);
    gr.pieces.forEach(p => list.push({ g: gi, tris: p.tris, sol: { rot: 0, x: ox + p.ox, y: oy + p.oy } }));
    oy += h + 1;
  });
  for (let tries = 0; tries < 500; tries++) {
    const occ = new Set(), pos = [];
    let ok = true;
    for (const pc of list) {
      const rot = rnd(4), r = rotate(pc.tris, rot), { w, h } = sizeOf(r);
      let placed = false;
      for (let t = 0; t < 80 && !placed; t++) {
        const dx = rnd(BW - w + 1), dy = rnd(BH - h + 1);
        // 조각 사이에 한 칸씩 띄워요
        const cellsUsed = new Set(r.map(([x, y]) => (x + dx) + "," + (y + dy)));
        let clash = false;
        for (const c of cellsUsed) { const [cx, cy] = c.split(",").map(Number); for (let ox = -1; ox <= 1 && !clash; ox++) for (let oy = -1; oy <= 1 && !clash; oy++) if (occ.has((cx + ox) + "," + (cy + oy))) clash = true; }
        if (clash) continue;
        cellsUsed.forEach(c => occ.add(c)); pos.push({ rot, x: dx, y: dy }); placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (!ok) continue;
    // 처음부터 맞춰져 있으면 안 되니 확인
    const st = check(list.map(p => p.tris), list.map(p => p.g), pos);
    if (st.groups.some(x => x.solved)) continue;
    return { pieces: list.map(p => p.tris), group: list.map(p => p.g), start: pos, sol: list.map(p => p.sol), groups: L.groups, board: [BW, BH], answer: groups.map(g => g.shape) };
  }
  return null;
}
/* checking a layout: per colour, overlap / joined / mirror line */
function check(pieces, group, pos) {
  const placed = pieces.map((t, i) => place(t, pos[i].rot, pos[i].x, pos[i].y));
  const seen = new Map(), overlap = new Set();
  placed.forEach((ts, i) => ts.forEach(t => { const k = key(...t); if (seen.has(k)) { overlap.add(i); overlap.add(seen.get(k)); } else seen.set(k, i); }));
  const nG = Math.max(...group) + 1, groups = [];
  for (let gi = 0; gi < nG; gi++) {
    const idx = placed.map((_, i) => i).filter(i => group[i] === gi);
    const tris = idx.flatMap(i => placed[i]);
    // 몇 조각이 이어져 있는지 (변을 맞댄 것만)
    const comp = idx.map(i => i), find = i => (comp[idx.indexOf(i)] === i ? i : find(comp[idx.indexOf(i)]));
    const owner = new Map(); idx.forEach(i => placed[i].forEach(t => owner.set(key(...t), i)));
    idx.forEach(i => placed[i].forEach(t => nbrs(t).forEach(n => { const j = owner.get(key(...n)); if (j != null && j !== i) { const a = find(i), b = find(j); if (a !== b) comp[idx.indexOf(a)] = b; } })));
    const roots = new Set(idx.map(find));
    const joined = idx.length - roots.size + 1;
    const hasOverlap = idx.some(i => overlap.has(i));
    const line = !hasOverlap && roots.size === 1 ? mirrorLine(tris) : null;
    groups.push({ joined, total: idx.length, overlap: hasOverlap, line, solved: !!line });
  }
  // 다른 색끼리 겹쳐도 안 돼요
  return { groups, overlap: [...overlap], solved: groups.every(g => g.solved) && !overlap.size };
}

/* game: same puzzle for everyone, first to finish wins the round */
function newRound(g, rnd) {
  g.round += 1;
  let pz = null; while (!pz) pz = generate(rnd, g.level);
  g.pieces = pz.pieces; g.group = pz.group; g.start = pz.start; g.sol = pz.sol; g.board = pz.board; g.answer = pz.answer;
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ done: null, out: false }));
  g.order = []; g.phase = "solving";
  return g;
}
function setup(players, rnd, opts) {
  const g = { level: opts.level || "normal", rounds: +opts.rounds || 3, round: 0, score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
const okPos = (g, pos) => Array.isArray(pos) && pos.length === g.pieces.length && pos.every(p => p && [p.rot, p.x, p.y].every(Number.isInteger));
function apply(g, seat, a, N, rnd) {
  const me = g.p[seat];
  if (a.type === "submit") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out) return null;
    if (!okPos(g, a.pos) || !check(g.pieces, g.group, a.pos).solved) return null;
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
const api = { key, rotate, place, normalize, sizeOf, nbrs, connected, mirrorLine, MIRRORS, LEVELS, makeShape, cut, generate, check, setup, apply };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SYE = api;
})(this);
