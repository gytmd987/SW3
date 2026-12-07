/* Secret Code rules engine (shared by the page and the tests).
   26 cards A–Z; the letter and the number go together (A = 1 … Z = 26). Each card also has
   a shape and a color, which are shuffled every puzzle.
   A puzzle is a hidden set of 4 cards plus 5–6 clues that only that set satisfies. */
(function (root) {
"use strict";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SHAPES = ["별", "원", "세모", "네모"];
const COLORS = ["빨강", "파랑", "노랑", "초록"];
const CNAME = ["빨간", "파란", "노란", "초록"];          // "빨간 카드"처럼 꾸밀 때
const josaI = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? "이" : "가"; };

// every 4-card set as spot indices (14,950 of them)
const SETS = [];
for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) for (let c = b + 1; c < 26; c++) for (let d = c + 1; d < 26; d++) SETS.push([a, b, c, d]);

function makeCards(rnd) {
  // 숫자는 알파벳 순서 그대로 (A=1 … Z=26). 문양과 색만 거의 고르게 (6~7장씩) 섞어요
  const pairs = [];
  for (let k = 0; k < 26; k++) pairs.push([k % 4, Math.floor(k / 4 + k) % 4]);
  for (let i = 25; i > 0; i--) { const j = rnd(i + 1); [pairs[i], pairs[j]] = [pairs[j], pairs[i]]; }
  return pairs.map(([s, c], i) => ({ n: i + 1, s, c }));
}

/* 조합마다 필요한 값(합, 색·문양 개수 등)을 미리 계산해 두면 단서 검사가 아주 빨라요 */
function features(cards, sp) {
  const cs = sp.map(i => cards[i]), ns = cs.map(c => c.n).sort((x, y) => x - y);
  const col = [0, 0, 0, 0], shp = [0, 0, 0, 0];
  let combo = 0;
  cs.forEach(c => { col[c.c]++; shp[c.s]++; combo |= 1 << (c.c * 4 + c.s); });
  return {
    sum: ns[0] + ns[1] + ns[2] + ns[3], min: ns[0], max: ns[3], col, shp, combo,
    ck: col.filter(Boolean).length, sk: shp.filter(Boolean).length,
    odd: ns.filter(v => v % 2).length, low: ns.filter(v => v <= 13).length,
    consec: ns[1] - ns[0] === 1 || ns[2] - ns[1] === 1 || ns[3] - ns[2] === 1,
  };
}
/* 단서 종류: 고른 4장에 대한 말. 정답에 맞게 만들어요 */
function cluesFor(A, hard, rnd) {
  const out = [], add = (t, f, w = 1) => out.push({ t, f, w });
  // 숫자 합
  if (!hard) add(`네 카드의 숫자 합은 ${A.sum}이다`, F => F.sum === A.sum, 2);
  const lo = A.sum - 3 - rnd(5), hi = A.sum + 3 + rnd(5);
  add(`네 카드의 숫자 합은 ${lo} 이상 ${hi} 이하다`, F => F.sum >= lo && F.sum <= hi);
  // 색·문양 장수
  COLORS.forEach((_, k) => { const m = A.col[k]; add(m ? `${CNAME[k]} 카드는 ${m}장이다` : `${CNAME[k]} 카드는 없다`, F => F.col[k] === m); });
  SHAPES.forEach((nm, k) => { const m = A.shp[k]; add(m ? `${nm} 카드는 ${m}장이다` : `${nm} 카드는 없다`, F => F.shp[k] === m); });
  add(A.ck === 4 ? "네 카드의 색이 모두 다르다" : `색은 ${A.ck}가지다`, F => F.ck === A.ck);
  add(A.sk === 4 ? "네 카드의 문양이 모두 다르다" : `문양은 ${A.sk}가지다`, F => F.sk === A.sk);
  for (let v = 0; v < 16; v++) if (A.combo & (1 << v)) { const k = v >> 2, s = v & 3; add(`${CNAME[k]} ${SHAPES[s]} 카드가 있다`, F => !!(F.combo & (1 << v)), .8); }
  // 숫자·알파벳
  add(A.odd === 0 ? "모두 짝수다" : A.odd === 4 ? "모두 홀수다" : `홀수는 ${A.odd}장이다`, F => F.odd === A.odd);
  const big = 6 + rnd(6), small = 16 + rnd(6);
  add(A.min <= big ? `가장 작은 숫자는 ${big} 이하다` : `가장 작은 숫자는 ${big}보다 크다`, F => (F.min <= big) === (A.min <= big));
  add(A.max >= small ? `가장 큰 숫자는 ${small} 이상이다` : `가장 큰 숫자는 ${small}보다 작다`, F => (F.max >= small) === (A.max >= small));
  add(A.consec ? "알파벳이 바로 이어지는 두 장이 있다 (예: C와 D)" : "알파벳이 바로 이어지는 카드는 없다", F => F.consec === A.consec, .8);
  add(A.low ? `A~M(1~13) 카드는 ${A.low}장이다` : "모두 N~Z(14~26) 카드다", F => F.low === A.low);
  return out;
}
// 단서를 골라 답이 딱 하나 남게, 군더더기 단서는 빼고
function generate(rnd, opts) {
  opts = opts || {};
  const hard = !!opts.hard, want = hard ? [6, 6] : [5, 6], S = SETS.length;
  let cards = null, FS = null;
  for (let tries = 0; tries < 600; tries++) {
    if (tries % 20 === 0) { cards = makeCards(rnd); FS = SETS.map(sp => features(cards, sp)); }   // 판은 가끔만 새로
    const ai = rnd(S), A = FS[ai];
    const pool = cluesFor(A, hard, rnd);
    const memo = [];
    const pass = ci => memo[ci] || (memo[ci] = FS.map(F => pool[ci].f(F)));
    let alive = null, nl = S, chosen = [];
    const key = pool.map(c => (rnd(1000) + 1) / 1000 * c.w);   // 가중치를 둔 무작위 순서
    const order = pool.map((_, i) => i).sort((a, b) => key[b] - key[a]);
    for (const ci of order) {
      if (chosen.length >= want[1]) break;
      const p = pass(ci);
      const next = alive ? alive.filter(k => p[k]) : FS.map((_, k) => k).filter(k => p[k]);
      // 너무 약한 단서(거의 안 지우는 것), 첫 단서로 너무 센 것은 건너뛰어요
      if (next.length === nl || (!chosen.length && next.length < S * .1)) continue;
      chosen.push(ci); alive = next; nl = next.length;
      if (nl === 1) break;
    }
    if (nl !== 1 || chosen.length < want[0]) continue;
    const need = chosen.every(ci => {
      const others = chosen.filter(x => x !== ci).map(pass);
      let c = 0; for (let k = 0; k < S && c < 2; k++) if (others.every(p => p[k])) c++;
      return c > 1;
    });
    if (!need) continue;
    const clues = chosen.map(ci => pool[ci].t);
    for (let i = clues.length - 1; i > 0; i--) { const j = rnd(i + 1); [clues[i], clues[j]] = [clues[j], clues[i]]; }
    return { cards, answer: SETS[ai].slice(), clues, idx: chosen.map(ci => pool[ci]), tries };
  }
  return null;
}
const check = (p, sp) => p.idx.every(c => c.f(features(p.cards, sp)));
const codeOf = spots => spots.slice().sort((a, b) => a - b).map(i => LETTERS[i]).join("");

/* game */
function newRound(g, rnd) {
  g.round += 1;
  let pz = null;
  while (!pz) pz = generate(rnd, { hard: g.hard });
  g.cards = pz.cards; g.clues = pz.clues; g.code = codeOf(pz.answer); g.answer = pz.answer;
  g.rid = g.round + ":" + rnd(1e9);
  g.p = g.p.map(() => ({ wrong: 0, done: null, out: false, tries: [] }));
  g.order = []; g.phase = "solving";
  return g;
}
function setup(players, rnd, opts) {
  const g = { rounds: +opts.rounds || 3, hard: opts.level === "hard", round: 0, score: players.map(() => 0), p: players.map(() => null), history: [], log: [], over: false, solo: !!opts.solo };
  return newRound(g, rnd);
}
const MAX_WRONG = 3;
function apply(g, seat, a, N, rnd) {
  if (a.type === "submit") {
    if (g.phase !== "solving" || a.rid !== g.rid) return null;
    const me = g.p[seat];
    if (!me || me.done != null || me.out) return null;
    const pick = Array.isArray(a.spots) ? [...new Set(a.spots)].filter(i => Number.isInteger(i) && i >= 0 && i < 26) : [];
    if (pick.length !== 4) return null;
    const code = codeOf(pick);
    me.tries.push(code);
    if (code === g.code) {
      me.done = Math.max(1, Math.round(+a.ms || 0)); g.order.push(seat);
      g.log.push(`${g.round}번째 코드 — ${N[seat]} 님이 ${g.order.length}등으로 풀었어요 (${(me.done / 1000).toFixed(0)}초)`);
    } else {
      me.wrong += 1;
      g.log.push(`${N[seat]} 님의 ${code} — 틀렸어요 (${me.wrong}/${MAX_WRONG})`);
      if (me.wrong >= MAX_WRONG && !g.solo) me.out = true;
    }
    if (g.p.every(x => x.done != null || x.out)) scoreRound(g, N);
    return g;
  }
  if (a.type === "giveup") {
    if (g.phase !== "solving") return null;
    const me = g.p[seat]; if (!me || me.done != null || me.out) return null;
    me.out = true; g.log.push(`${N[seat]} 님이 이번 코드를 포기했어요`);
    if (g.p.every(x => x.done != null || x.out)) scoreRound(g, N);
    return g;
  }
  if (a.type === "next") {
    if (g.phase !== "scored" || g.over) return null;
    return newRound(g, rnd);
  }
  return null;
}
function scoreRound(g, N) {
  const pay = g.p.length === 1 ? [1] : g.p.length === 2 ? [3, 1] : [3, 2, 1];
  const award = g.p.map(() => 0);
  g.order.forEach((s, k) => { award[s] = pay[k] || 0; });
  g.score = g.score.map((v, s) => v + award[s]);
  g.history.push({ round: g.round, code: g.code, award, p: g.p.map(x => ({ done: x.done, wrong: x.wrong })) });
  g.phase = "scored";
  if (g.round >= g.rounds) g.over = true;
}
const api = { LETTERS, SHAPES, COLORS, CNAME, SETS, makeCards, generate, check, features, codeOf, setup, apply, MAX_WRONG, josaI };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SCE = api;
})(this);
