/* Secret Code rules engine (shared by the page and the tests).
   26 cards sit in spots A–Z. Each card has a number 1–26, a shape and a color.
   A puzzle is a hidden set of 4 cards plus 5–6 clues that only that set satisfies. */
(function (root) {
"use strict";
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const SHAPES = ["별", "원", "세모", "네모"];
const COLORS = ["빨강", "파랑", "노랑", "초록"];
const CNAME = ["빨간", "파란", "노란", "초록"];          // "빨간 카드"처럼 꾸밀 때
const VOWELS = new Set([0, 4, 8, 14, 20]);              // A E I O U
const josaI = w => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c < 11172 && c % 28 ? "이" : "가"; };

// every 4-card set as spot indices (14,950 of them)
const SETS = [];
for (let a = 0; a < 26; a++) for (let b = a + 1; b < 26; b++) for (let c = b + 1; c < 26; c++) for (let d = c + 1; d < 26; d++) SETS.push([a, b, c, d]);

function makeCards(rnd) {
  const nums = Array.from({ length: 26 }, (_, i) => i + 1);
  for (let i = 25; i > 0; i--) { const j = rnd(i + 1); [nums[i], nums[j]] = [nums[j], nums[i]]; }
  // 문양과 색은 거의 고르게 (6~7장씩), 같은 문양·색 짝도 고루 섞이게
  const pairs = [];
  for (let k = 0; k < 26; k++) pairs.push([k % 4, Math.floor(k / 4 + k) % 4]);
  for (let i = 25; i > 0; i--) { const j = rnd(i + 1); [pairs[i], pairs[j]] = [pairs[j], pairs[i]]; }
  return nums.map((n, i) => ({ n, s: pairs[i][0], c: pairs[i][1] }));
}

/* 조합마다 필요한 값(합, 색·문양 개수 등)을 미리 계산해 두면 단서 검사가 아주 빨라요 */
function features(cards, sp) {
  const cs = sp.map(i => cards[i]), ns = cs.map(c => c.n).sort((x, y) => x - y);
  const col = [0, 0, 0, 0], shp = [0, 0, 0, 0];
  let combo = 0, same = false, red = 0;
  cs.forEach(c => { col[c.c]++; shp[c.s]++; const bit = 1 << (c.c * 4 + c.s); if (combo & bit) same = true; combo |= bit; if (c.c === 0) red += c.n; });
  return {
    sum: ns[0] + ns[1] + ns[2] + ns[3], min: ns[0], max: ns[3], col, shp, combo, same, red,
    ck: col.filter(Boolean).length, sk: shp.filter(Boolean).length,
    odd: ns.filter(v => v % 2).length, tens: ns.filter(v => v >= 10 && v <= 19).length,
    consec: ns[1] - ns[0] === 1 || ns[2] - ns[1] === 1 || ns[3] - ns[2] === 1,
    vow: sp.filter(i => VOWELS.has(i)).length, half: sp.filter(i => i < 13).length,
  };
}
/* clue kinds: each is a predicate over a set's features, built so that it is true for the answer */
function cluesFor(A, hard, rnd) {
  const out = [], add = (t, f, w = 1) => out.push({ t, f, w });
  if (!hard) add(`네 카드의 숫자 합은 ${A.sum}이다`, F => F.sum === A.sum, 2);
  const lo = A.sum - 3 - rnd(5), hi = A.sum + 3 + rnd(5);
  add(`네 카드의 숫자 합은 ${lo} 이상 ${hi} 이하다`, F => F.sum >= lo && F.sum <= hi);
  add(`네 카드의 숫자 합은 ${A.sum % 2 ? "홀수" : "짝수"}다`, F => F.sum % 2 === A.sum % 2);
  COLORS.forEach((_, k) => {
    const m = A.col[k];
    add(m ? `${CNAME[k]} 카드는 정확히 ${m}장이다` : `${CNAME[k]} 카드는 한 장도 없다`, F => F.col[k] === m);
    if (m >= 1) add(`${CNAME[k]} 카드가 적어도 ${m}장 있다`, F => F.col[k] >= m, .6);
  });
  SHAPES.forEach((nm, k) => { const m = A.shp[k]; add(m ? `${nm} 카드는 정확히 ${m}장이다` : `${nm} 카드는 한 장도 없다`, F => F.shp[k] === m); });
  add(`색은 모두 ${A.ck}가지다`, F => F.ck === A.ck);
  add(`문양은 모두 ${A.sk}가지다`, F => F.sk === A.sk);
  for (let v = 0; v < 16; v++) if (A.combo & (1 << v)) { const k = v >> 2, s = v & 3; add(`${CNAME[k]} ${SHAPES[s]} 카드가 있다`, F => !!(F.combo & (1 << v)), .8); }
  add(A.same ? "색과 문양이 모두 같은 카드 두 장이 있다" : "색과 문양이 모두 같은 카드는 없다", F => F.same === A.same, .7);
  add(A.odd ? `홀수 카드는 ${A.odd}장이다` : "모두 짝수다", F => F.odd === A.odd);
  const big = 6 + rnd(6), small = 15 + rnd(8);
  add(A.min <= big ? `가장 작은 숫자는 ${big} 이하다` : `가장 작은 숫자는 ${big}보다 크다`, F => (F.min <= big) === (A.min <= big));
  add(A.max >= small ? `가장 큰 숫자는 ${small} 이상이다` : `가장 큰 숫자는 ${small}보다 작다`, F => (F.max >= small) === (A.max >= small));
  const gap = A.max - A.min;
  add(`가장 큰 숫자와 가장 작은 숫자의 차는 ${gap}이다`, F => F.max - F.min === gap, hard ? .7 : 1.2);
  add(A.consec ? "1 차이 나는 두 숫자가 있다" : "1 차이 나는 숫자는 없다", F => F.consec === A.consec);
  add(`10~19인 카드는 ${A.tens}장이다`, F => F.tens === A.tens);
  add(A.vow ? `모음 자리(A·E·I·O·U) 카드가 ${A.vow}장 있다` : "모음 자리(A·E·I·O·U) 카드는 없다", F => F.vow === A.vow, .8);
  add(`A~M 자리 카드는 ${A.half}장이다`, F => F.half === A.half);
  if (A.col[0]) add(`${CNAME[0]} 카드 숫자의 합은 ${A.red}이다`, F => F.red === A.red, .7);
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
