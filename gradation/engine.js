/* Gradation engine (shared by the page and the tests).
   Each side hides 7 numbers (0-9, at most two of each, total at most 30) in 7 boxes in ascending
   order. Box shades run dark → light → dark, so a shade never tells which end it came from.
   7 rounds: the leader puts out a box, the other answers knowing only its shade, both open.
   Higher number = 1 point and the next lead; a draw keeps the lead. Most points wins the duel;
   a tied duel is played again. With 3+ people the winner stays and meets the next in line. */
(function (root) {
"use strict";
const N = 7, CAP = 30;
const shade = i => Math.min(i, 6 - i);                     // 0 검정 · 1 진회색 · 2 연회색 · 3 흰색
const SHADES = ["검정", "진회색", "연회색", "흰색"];
const sum = a => a.reduce((x, y) => x + y, 0);
const legal = v => Array.isArray(v) && v.length === N && v.every((x, i) => Number.isInteger(x) && x >= 0 && x <= 9 && (!i || v[i - 1] <= x) && (i < 2 || v[i - 2] < x)) && sum(v) <= CAP;

let ALL = null;
function all() {
  if (ALL) return ALL;
  ALL = [];
  (function rec(cur, v, s) {
    if (cur.length === N) { ALL.push(cur); return; }
    if (v > 9 || s + v > CAP) return;
    for (let k = 0; k <= 2 && cur.length + k <= N && s + k * v <= CAP; k++) rec(cur.concat(Array(k).fill(v)), v + 1, s + k * v);
  })([], 0, 0);
  return ALL;
}
const pick = (a, r) => a[Math.floor(r() * a.length)];
// 시간이 다 됐을 때: 이미 고른 숫자를 살려서 나머지를 채워요
function complete(part, r) {
  const has = v => { const c = v.slice(); return part.every(x => { const i = c.indexOf(x); if (i < 0) return false; c.splice(i, 1); return true; }); };
  let ok = all().filter(has); if (!ok.length) ok = all();
  const full = ok.filter(v => sum(v) === CAP);
  return pick(full.length ? full : ok, r || Math.random).slice();
}

function newDuel(g, pair, lead) {
  g.duel = { pair, first: lead, lead, fills: [null, null], used: [[], []], score: [0, 0], out: null, rounds: [] };
  g.phase = "fill"; g.no++;
}
function setup(n, opts, solo) {
  const seats = solo ? 2 : n, goal = Math.max(+((opts && opts.goal) || 2), seats > 2 ? 2 : 1);
  const order = Array.from({ length: seats }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const g = { id: Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), seats, streak: seats > 2, goal, wins: Array(seats).fill(0), line: order.slice(2), past: [], no: 0, phase: "fill", winner: null, bot: solo ? 1 : null, level: (opts && opts.bot) || "hard", limit: +((opts && opts.time) || 0), log: [] };
  newDuel(g, order.slice(0, 2), order[0]);
  if (g.bot != null) g.duel.fills[g.duel.pair.indexOf(g.bot)] = botFill(g);
  return g;
}
const side = (g, seat) => g.duel.pair.indexOf(seat);
const turn = g => g.phase !== "play" ? -1 : g.duel.out ? g.duel.pair[1 - g.duel.pair.indexOf(g.duel.lead)] : g.duel.lead;

function apply(g, seat, a, names) {
  const d = g.duel, s = side(g, seat), nm = i => names[i] || "컴퓨터";
  if (g.phase === "over") return null;
  if (a.type === "next") {
    if (g.phase !== "end" || seat < 0 || seat >= g.seats || a.no !== g.no) return null;
    const L = g.past[g.past.length - 1];
    if (L.winner == null) newDuel(g, d.pair, d.first);       // 비긴 대결은 같은 둘이 다시
    else {
      const lose = d.pair.find(p => p !== L.winner);
      g.line.push(lose); newDuel(g, [L.winner, g.line.shift()], L.winner);
    }
    if (g.bot != null) g.duel.fills[side(g, g.bot)] = botFill(g);
    return g;
  }
  if (s < 0) return null;
  if (a.type === "fill") {
    if (g.phase !== "fill" || a.no !== g.no || d.fills[s] || !legal(a.v)) return null;
    d.fills[s] = a.v.slice();
    if (d.fills[0] && d.fills[1]) { g.phase = "play"; g.log.push(`${g.no}번째 대결: ${nm(d.pair[0])} 대 ${nm(d.pair[1])}. 선공 ${nm(d.lead)}`); }
    return g;
  }
  if (a.type === "unfill") {
    if (g.phase !== "fill" || !d.fills[s] || d.fills[1 - s]) return null;
    d.fills[s] = null; return g;
  }
  if (a.type !== "put" || turn(g) !== seat) return null;
  if (!Number.isInteger(a.i) || a.i < 0 || a.i >= N || d.used[s].includes(a.i) || a.no !== g.no || a.r !== d.rounds.length) return null;
  d.used[s].push(a.i);
  if (!d.out) { d.out = { side: s, i: a.i }; return g; }
  const at = []; at[s] = a.i; at[1 - s] = d.out.i;
  const v = at.map((i, k) => d.fills[k][i]), sh = at.map(shade), win = v[0] === v[1] ? null : v[0] > v[1] ? 0 : 1;
  d.rounds.push({ lead: d.out.side, v, sh, win });
  d.out = null;
  if (win != null) { d.score[win]++; d.lead = d.pair[win]; }
  g.log.push(`${d.rounds.length}라운드: ${nm(d.pair[0])} ${SHADES[sh[0]]} ${v[0]} · ${nm(d.pair[1])} ${SHADES[sh[1]]} ${v[1]} → ${win == null ? "비김" : nm(d.pair[win]) + " 1점"}`);
  if (d.rounds.length === N) finish(g, nm);
  return g;
}
function finish(g, nm) {
  const d = g.duel, w = d.score[0] === d.score[1] ? null : d.pair[d.score[0] > d.score[1] ? 0 : 1];
  g.past.push({ no: g.no, pair: d.pair.slice(), fills: d.fills.map(f => f.slice()), score: d.score.slice(), winner: w, before: g.wins.slice() });
  g.phase = "end";
  g.log.push(`${g.no}번째 대결 끝: ${d.score[0]} 대 ${d.score[1]}, ${w == null ? "비겨서 다시 해요" : nm(w) + " 승리"}`);
  if (w == null) return;
  if (g.streak) g.wins = g.wins.map((x, i) => (i === w ? x + 1 : 0)); else g.wins[w]++;
  if (g.wins[w] >= g.goal) { g.phase = "over"; g.winner = w; }
}

/* ── 컴퓨터 상대: 사람과 똑같이 통 색과 이미 공개된 숫자만 보고 골라요 ── */
let BEST = null;
function pool() {                                           // 아무 통이나 맞붙었을 때 잘 버티는 배치들
  if (BEST) return BEST;
  const F = all().filter(v => sum(v) === CAP), cnt = Array(10).fill(0);
  F.forEach(v => v.forEach(x => cnt[x]++));
  const tot = sum(cnt), val = cnt.map((_, x) => cnt.reduce((s, c, y) => s + c * Math.sign(x - y), 0) / tot);
  const sc = F.map(v => [sum(v.map(x => val[x])), v]).sort((a, b) => b[0] - a[0]);
  return (BEST = sc.slice(0, Math.ceil(sc.length * .3)).map(x => x[1]));
}
const botFill = (g, r) => pick(g.level === "easy" ? all().filter(v => sum(v) >= 24) : pool(), r || Math.random).slice();
function beliefs(d, me) {                                   // 상대가 했을 수 있는 배치 전부
  const op = 1 - me, need = [[], [], [], []];
  d.rounds.forEach(r => need[r.sh[op]].push(r.v[op]));
  const fit = v => need.every((l, s) => {
    if (!l.length) return true;
    const a = v[s], b = v[6 - s];
    return l.length === 2 ? (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a) : l[0] === a || l[0] === b;
  });
  const ok = all().filter(fit), hi = ok.filter(v => sum(v) >= 28);
  return hi.length > 5 ? hi : ok;
}
function botMove(g, r) {
  r = r || Math.random;
  const d = g.duel, me = side(g, g.bot), op = 1 - me, mine = d.fills[me], free = [0, 1, 2, 3, 4, 5, 6].filter(i => !d.used[me].includes(i));
  if (g.level === "easy" && r() < .6 || free.length === 1) return pick(free, r);
  const B = beliefs(d, me), lead = d.out ? null : 1, T = 900, pts = free.map(() => 0);
  const gone = [0, 0, 0, 0]; d.rounds.forEach(x => gone[x.sh[op]]++);
  for (let t = 0; t < T; t++) {
    const v = pick(B, r), left = [];                       // 상대의 남은 숫자와 색
    for (let s = 0; s < 4; s++) {
      let two = s === 3 ? [v[3]] : [v[s], v[6 - s]];
      d.rounds.forEach(x => { if (x.sh[op] === s) { const k = two.indexOf(x.v[op]); if (k >= 0) two.splice(k, 1); } });
      two.forEach(x => left.push([x, s]));
    }
    let outV = null;
    if (!lead) { const c = left.filter(x => x[1] === shade(d.out.i)), o = pick(c.length ? c : left, r); outV = o[0]; left.splice(left.indexOf(o), 1); }
    const L = left.map(x => x[0]); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    free.forEach((f, k) => {
      let mv = outV, rest = L, diff = d.score[me] - d.score[op];
      if (lead) {                                          // 상대는 색을 보고 어림해서 이길 만한 가장 작은 수로 답한다고 봐요
        const guess = [1, 3, 4, 4.3][shade(f)] + (shade(f) < 2 && r() < .5 ? 6 - shade(f) * 1.5 : 0), up = L.filter(x => x > guess).sort((a, b) => a - b);
        mv = r() < .6 ? (up.length ? up[0] : Math.min(...L)) : L[0]; rest = L.slice(); rest.splice(rest.indexOf(mv), 1);
      }
      diff += Math.sign(mine[f] - mv);
      const M = free.filter(x => x !== f); let q = 0;
      for (const x of M) diff += Math.sign(mine[x] - rest[q++]);
      pts[k] += Math.sign(diff) + diff * .05;
    });
  }
  const top = Math.max(...pts), good = free.filter((_, k) => pts[k] >= top - T * .015);
  return pick(good, r);
}
const api = { N, CAP, SHADES, shade, sum, legal, all, complete, setup, apply, side, turn, botFill, botMove, beliefs, pool };
if (typeof module !== "undefined") module.exports = api; else root.GRE = api;
})(typeof window !== "undefined" ? window : globalThis);
