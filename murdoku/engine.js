/* Murdoku engine (shared by the page and the tests).
   An N×N house plan split into rooms, with furniture. N people (suspects + the victim) stand on
   the plan: one per row and one per column, never on blocking furniture. Each person has a clue.
   When everyone is placed, the victim shares a room with exactly one other person: the murderer.
   Cells are numbered r*N + c. */
(function (root) {
"use strict";
const ROOMS = ["부엌", "거실", "침실", "서재", "욕실", "식당", "현관", "다락방", "정원", "창고", "응접실", "온실"];
// 설 수 있는 가구와, 사람이 설 수 없는 가구
const OBJ = {
  chair: { name: "의자", on: true, verb: "의자에 앉아 있었다" },
  bed: { name: "침대", on: true, verb: "침대에 누워 있었다" },
  rug: { name: "카펫", on: true, verb: "카펫 위에 서 있었다" },
  table: { name: "탁자", on: false },
  shelf: { name: "책장", on: false },
  plant: { name: "화분", on: false },
};
const OBJ_KEYS = Object.keys(OBJ);
const PEOPLE = ["가영", "나래", "다솜", "라희", "마루", "바다", "사랑", "아름"];
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

/* house plan: rooms grown from seeds, furniture sprinkled */
function makePlan(N, rnd) {
  const cells = N * N, nRooms = N - 1 + rnd(2), room = new Array(cells).fill(-1);
  const nb = i => { const r = Math.floor(i / N), c = i % N, o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
  const seeds = []; while (seeds.length < nRooms) { const s = rnd(cells); if (!seeds.includes(s)) seeds.push(s); }
  seeds.forEach((s, k) => { room[s] = k; });
  let left = cells - nRooms, guard = 0;
  while (left && guard++ < 100000) {
    const k = rnd(nRooms), mine = room.map((v, i) => (v === k ? i : -1)).filter(i => i >= 0);
    const front = mine.flatMap(nb).filter(i => room[i] < 0);
    if (!front.length) continue;
    room[front[rnd(front.length)]] = k; left--;
  }
  if (room.includes(-1)) return null;
  const sizes = Array.from({ length: nRooms }, (_, k) => room.filter(v => v === k).length);
  if (sizes.some(z => z < 2)) return null;
  const names = ROOMS.slice(); for (let i = names.length - 1; i > 0; i--) { const j = rnd(i + 1); [names[i], names[j]] = [names[j], names[i]]; }
  const obj = new Array(cells).fill(null);
  const want = Math.round(cells * (.28 + rnd(8) / 100));
  for (let t = 0; t < want; t++) { const i = rnd(cells); if (!obj[i]) obj[i] = OBJ_KEYS[[0, 0, 1, 2, 3, 3, 4, 5, 5][rnd(9)]]; }
  return { N, room, roomNames: names.slice(0, nRooms), obj };
}
const canStand = (P, i) => !P.obj[i] || OBJ[P.obj[i]].on;
const nbrs = (P, i) => { const N = P.N, r = Math.floor(i / N), c = i % N, o = []; if (r) o.push(i - N); if (r < N - 1) o.push(i + N); if (c) o.push(i - 1); if (c < N - 1) o.push(i + 1); return o; };
// "옆": 상하좌우로 붙어 있고 같은 방
const beside = (P, i, j) => nbrs(P, i).includes(j) && P.room[i] === P.room[j];

/* clues. Each clue is about one person: {who, kind, ...}; test(P, pos) with pos[person] = cell */
function clueTest(P, c, pos) {
  const i = pos[c.who]; if (i == null) return true;
  const N = P.N, r = Math.floor(i / N), col = i % N;
  switch (c.kind) {
    case "room": return P.room[i] === c.room;
    case "notroom": return P.room[i] !== c.room;
    case "on": return P.obj[i] === c.obj;
    case "beside": return nbrs(P, i).some(j => P.obj[j] === c.obj && P.room[j] === P.room[i]);
    case "row": return r === c.v;
    case "col": return col === c.v;
    case "north": { const j = pos[c.other]; return j == null || r < Math.floor(j / N); }
    case "west": { const j = pos[c.other]; return j == null || col < j % N; }
    case "sameroom": { const j = pos[c.other]; return j == null || P.room[i] === P.room[j]; }
    case "alone": return pos.every((k, p) => p === c.who || k == null || P.room[k] !== P.room[i]);
    case "edge": return r === 0 || r === N - 1 || col === 0 || col === N - 1;
  }
  return true;
}
function clueText(P, c, names) {
  const w = names[c.who], o = c.other != null ? names[c.other] : "";
  const rowName = v => ["맨 윗줄", "위에서 둘째 줄", "위에서 셋째 줄", "위에서 넷째 줄", "위에서 다섯째 줄", "위에서 여섯째 줄", "위에서 일곱째 줄"][v];
  const colName = v => ["맨 왼쪽 줄", "왼쪽에서 둘째 줄", "왼쪽에서 셋째 줄", "왼쪽에서 넷째 줄", "왼쪽에서 다섯째 줄", "왼쪽에서 여섯째 줄", "왼쪽에서 일곱째 줄"][v];
  switch (c.kind) {
    case "room": return `${josa(w, "은", "는")} ${P.roomNames[c.room]}에 있었다.`;
    case "notroom": return `${josa(w, "은", "는")} ${P.roomNames[c.room]}에 없었다.`;
    case "on": return `${josa(w, "은", "는")} ${OBJ[c.obj].verb}.`;
    case "beside": return `${josa(w, "은", "는")} ${OBJ[c.obj].name} 옆에 있었다.`;
    case "row": return `${josa(w, "은", "는")} ${rowName(c.v)}에 있었다.`;
    case "col": return `${josa(w, "은", "는")} ${colName(c.v)}에 있었다.`;
    case "north": return `${josa(w, "은", "는")} ${o}보다 위쪽에 있었다.`;
    case "west": return `${josa(w, "은", "는")} ${o}보다 왼쪽에 있었다.`;
    case "sameroom": return `${josa(w, "은", "는")} ${josa(o, "과", "와")} 같은 방에 있었다.`;
    case "alone": return `${josa(w, "은", "는")} 방에 혼자 있었다.`;
    case "edge": return `${josa(w, "은", "는")} 집 가장자리 칸에 있었다.`;
  }
  return "";
}
// every true clue about person p in the solution
function cluesAbout(P, sol, p, victim) {
  const N = P.N, i = sol[p], r = Math.floor(i / N), c = i % N, out = [];
  out.push({ who: p, kind: "room", room: P.room[i], w: 3 });
  const others = P.roomNames.map((_, k) => k).filter(k => k !== P.room[i]);
  if (others.length) out.push({ who: p, kind: "notroom", room: others[(i * 7 + p) % others.length], w: 1 });
  if (P.obj[i]) out.push({ who: p, kind: "on", obj: P.obj[i], w: 3 });
  const nearObj = [...new Set(nbrs(P, i).filter(j => P.obj[j] && P.room[j] === P.room[i]).map(j => P.obj[j]))];
  nearObj.forEach(o => out.push({ who: p, kind: "beside", obj: o, w: 2 }));
  out.push({ who: p, kind: "row", v: r, w: 1 }, { who: p, kind: "col", v: c, w: 1 });
  sol.forEach((j, q) => {
    if (q === p) return;
    if (r < Math.floor(j / N)) out.push({ who: p, kind: "north", other: q, w: 1 });
    if (c < j % N) out.push({ who: p, kind: "west", other: q, w: 1 });
    if (P.room[j] === P.room[i] && q !== victim && p !== victim) out.push({ who: p, kind: "sameroom", other: q, w: 1 });
  });
  if (sol.every((j, q) => q === p || P.room[j] !== P.room[i])) out.push({ who: p, kind: "alone", w: 1.5 });
  if (r === 0 || r === N - 1 || c === 0 || c === N - 1) out.push({ who: p, kind: "edge", w: .7 });
  return out;
}

/* solver: count placements (up to limit) that obey rows/cols, furniture, clues and the murder rule */
function solve(P, nPeople, victim, clues, limit = 2) {
  const N = P.N, pos = new Array(nPeople).fill(null), usedR = new Array(N).fill(false), usedC = new Array(N).fill(false);
  const byWho = Array.from({ length: nPeople }, () => []); clues.forEach(c => byWho[c.who].push(c));
  const rel = clues.filter(c => c.other != null || c.kind === "alone");
  // 한 사람씩: 단서에 맞는 칸 후보가 적은 사람부터
  const cand = Array.from({ length: nPeople }, (_, p) => { const o = []; for (let i = 0; i < N * N; i++) if (canStand(P, i) && byWho[p].every(c => c.other != null || c.kind === "alone" || clueTest(P, c, Object.assign([], { [p]: i })))) o.push(i); return o; });
  const order = cand.map((_, p) => p).sort((a, b) => cand[a].length - cand[b].length);
  let found = 0, sol = null;
  function rec(k) {
    if (found >= limit) return;
    if (k === nPeople) {
      // 살인 규칙: 피해자 방에는 피해자 말고 딱 한 명
      const vr = P.room[pos[victim]], with_ = pos.filter((i, q) => q !== victim && P.room[i] === vr).length;
      if (with_ !== 1) return;
      if (!clues.every(c => clueTest(P, c, pos))) return;
      found++; sol = pos.slice(); return;
    }
    const p = order[k];
    for (const i of cand[p]) {
      const r = Math.floor(i / N), c = i % N;
      if (usedR[r] || usedC[c]) continue;
      pos[p] = i; usedR[r] = usedC[c] = true;
      if (rel.every(cl => clueTest(P, cl, pos))) rec(k + 1);
      pos[p] = null; usedR[r] = usedC[c] = false;
      if (found >= limit) return;
    }
  }
  rec(0);
  return { count: found, sol };
}

/* generator */
const LEVELS = { easy: { N: 5, extra: 1 }, normal: { N: 6, extra: 0 }, hard: { N: 7, extra: 0 } };
function generate(rnd, level) {
  const L = LEVELS[level] || LEVELS.normal, N = L.N, nP = N;
  for (let tries = 0; tries < 400; tries++) {
    const P = makePlan(N, rnd); if (!P) continue;
    // 정답 배치: 줄·칸마다 한 명, 설 수 있는 칸에만
    const perm = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = rnd(i + 1); [perm[i], perm[j]] = [perm[j], perm[i]]; }
    const cells = perm.map((c, r) => r * N + c);
    if (!cells.every(i => canStand(P, i))) continue;
    const sol = cells.slice(); for (let i = nP - 1; i > 0; i--) { const j = rnd(i + 1); [sol[i], sol[j]] = [sol[j], sol[i]]; }
    const victim = rnd(nP);
    const withV = sol.map((i, q) => q).filter(q => q !== victim && P.room[sol[q]] === P.room[sol[victim]]);
    if (withV.length !== 1) continue;
    const murderer = withV[0];
    // 사람마다 단서 하나씩 (무게를 둔 무작위), 답이 하나가 될 때까지 바꿔 봐요
    const pools = sol.map((_, p) => cluesAbout(P, sol, p, victim));
    const pick = pool => { const tot = pool.reduce((a, c) => a + c.w, 0); let x = (rnd(10000) / 10000) * tot; for (const c of pool) { x -= c.w; if (x <= 0) return c; } return pool[pool.length - 1]; };
    for (let t = 0; t < 40; t++) {
      let clues = pools.map(pick);
      const extra = [];
      // 한 사람에 하나씩으로 안 풀리면 단서를 조금씩 더 붙여요
      for (let e = 0; e < L.extra + Math.floor(t / 10); e++) extra.push(pick(pools[rnd(nP)]));
      clues = clues.concat(extra);
      const s = solve(P, nP, victim, clues, 2);
      if (s.count === 1) return { plan: P, people: nP, victim, murderer, sol, clues: clues.map(c => Object.assign({}, c)) };
    }
  }
  return null;
}

/* game: same case for everyone; first to name the murderer wins */
const MAX_WRONG = 2;
// 어려움(7×7)은 미리 만들어 둔 사건(bank.js)에서 꺼내요
const BANK = () => (typeof module !== "undefined" && module.exports ? (() => { try { return require("./bank.js"); } catch (e) { return null; } })() : root.MDB);
function fromBank(g, rnd) {
  const B = BANK(), list = B && B[g.level];
  if (!list || !list.length) return null;
  g.seen = (g.seen || []).filter(i => i < list.length);
  if (g.seen.length >= list.length) g.seen = [];
  let k; do k = rnd(list.length); while (g.seen.includes(k));
  g.seen.push(k);
  const x = list[k], keys = Object.keys(OBJ), N = Math.round(Math.sqrt(x.r.length));
  const plan = { N, room: x.r.split("").map(Number), roomNames: x.n.map(i => ROOMS[i]), obj: x.o.split("").map(ch => (ch === "." ? null : keys["cbrtsp".indexOf(ch)])) };
  return { plan, people: N, victim: x.v, murderer: x.m, sol: x.s, clues: x.c };
}
function newRound(g, rnd) {
  g.round += 1;
  let pz = fromBank(g, rnd);
  while (!pz) pz = generate(rnd, g.level);
  const names = PEOPLE.slice(); for (let i = names.length - 1; i > 0; i--) { const j = rnd(i + 1); [names[i], names[j]] = [names[j], names[i]]; }
  g.plan = pz.plan; g.names = names.slice(0, pz.people); g.victim = pz.victim; g.murderer = pz.murderer; g.sol = pz.sol;
  // 같은 단서가 두 번 뽑혔으면 한 번만 보여 줘요
  g.clues = pz.clues.map(c => ({ who: c.who, text: clueText(pz.plan, c, g.names), c })).filter((c, k, all) => all.findIndex(d => d.text === c.text) === k);
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ done: null, out: false, wrong: [] }));
  g.order = []; g.phase = "solving";
  return g;
}
function setup(players, rnd, opts) {
  const g = { level: opts.level || "normal", rounds: +opts.rounds || 3, round: 0, score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
function apply(g, seat, a, N, rnd) {
  const me = g.p[seat];
  if (a.type === "accuse") {
    if (g.phase !== "solving" || a.rid !== g.rid || !me || me.done != null || me.out) return null;
    if (!(a.who >= 0 && a.who < g.names.length) || a.who === g.victim || me.wrong.includes(a.who)) return null;
    if (a.who === g.murderer) {
      me.done = Math.max(1, Math.round(+a.ms || 0)); g.order.push(seat);
      g.log.push(`${g.round}번째 사건 — ${N[seat]} 님이 범인 ${g.names[a.who]}을(를) 맞혔어요 (${Math.round(me.done / 1000)}초)`);
    } else {
      me.wrong.push(a.who);
      g.log.push(`${N[seat]} 님이 ${g.names[a.who]}을(를) 지목했지만 아니었어요`);
      if (me.wrong.length >= MAX_WRONG && !g.solo) me.out = true;
    }
  } else if (a.type === "giveup") {
    if (g.phase !== "solving" || !me || me.done != null || me.out) return null;
    me.out = true; g.log.push(`${N[seat]} 님이 ${g.round}번째 사건을 포기했어요`);
  } else if (a.type === "next") {
    if (g.phase !== "scored" || g.over) return null;
    return newRound(g, rnd);
  } else return null;
  if (g.p.every(x => x.done != null || x.out)) {
    const pay = g.p.length === 1 ? [1] : g.p.length === 2 ? [3, 1] : [3, 2, 1], award = g.p.map(() => 0);
    g.order.forEach((s, k) => { award[s] = pay[k] || 0; });
    g.score = g.score.map((v, s) => v + award[s]);
    g.history.push({ round: g.round, award, murderer: g.names[g.murderer], p: g.p.map(x => ({ done: x.done, wrong: x.wrong.length })) });
    g.phase = "scored"; if (g.round >= g.rounds) g.over = true;
  }
  return g;
}
const api = { OBJ, ROOMS, PEOPLE, makePlan, canStand, beside, nbrs, clueTest, clueText, cluesAbout, solve, generate, setup, apply, LEVELS, MAX_WRONG, josa };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.MDE = api;
})(this);
