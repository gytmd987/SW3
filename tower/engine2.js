/* Abandoned tower, floor 2 — engine and script (SPOILERS: this file holds every answer).
   Words: P/H/J alone or holding one small root (Pf, Hb, Jr…); F B R W K S D T nouns; g h a e o verbs;
   n, q, I, U; #hl = number (h above the line = sixes, l below = ones). Signs "=", "+", ".".
   A line starting with "<" is carved in mirror writing (right to left). "?0" is an empty hole.
   "1|x" is a glyph of the floor-1 script. Sentences are subject – receiver – object – verb – not – question. */
(function (root) {
"use strict";
const BOX = "PHJ", IN = "fbrwskd", SLOTS = 7;
const RE = /^(?:[PHJ][fbrwskd]?|[FBRWKSDTghaeonqIU]|#(?!00)[0-5][0-5])$/, SIGN = /^[=+.]$/;
const TEXT = {
  street: ["Hf", "Hb", "Hr", "Hw", "Hs"],
  bridge: ["P F h = Pf", "<H B h = Hb", "J R h = Jr", "Pf W a . Pf F h", "<Pb R h . Pb B h", "Pr J R g", "<Ps Hs h . Ps K h"],
  sum: ["#02 + #02 = #04", "<#04 + #01 = #05", "#03 + #03 = #10", "<#05 + #03 = #12", "#14 + #05 = #23"],
  stele: ["P D e", "<P P R g", "P T o", "<P T o n"],
  doll: ["U I e", "U B #12 h", "I F #05 h . I J #02 h . I Jr #03 h", "<U B g . I F g"],
  price: ["F #02 = B #03", "<J #01 = F #04", "Jr #01 = J #01 + B #02"],
  letter: ["I U K g", "<D #02 a . U P h n H a", "U J K g . T o n"],
  dark: [
    ["D #01 . I F #12 h . I Pr F #01 g", "<D #03 . I Pb F #04 g . Pb I B #10 g", "D #05 . I Pb e . Pb Pw S g", "<D #11 . I Hb a . Hb Pb h"],
    ["<D #01 . Pf I F #01 g", "D #02 . Ps I K g", "<D #04 . I Pb K g", "D #11 . I Pw e . Hw Pw h . I Hs a . Hs Ps h n"],
    ["D #01 . I K h", "<D #02 . I Pr K g", "D #04 . Pb I B #02 g . I Pb S g", "<D #11 . I Hf a . Hf Pf h n"],
  ],
  door: ["K T o", "<D ?0 . ?1 J K g", "?2 Jk h"],
  last: ["T o", "<U a q . U h q"],
};
// 비석의 윗줄: 1층 문자로 쓴 같은 말
const OLD = ["E.v P.n KF.n", "H.v P.n F.n P.n", "SM.v P.n SM.n", "SM~.v P.n SM.n"];
const OLD_MEAN = { "E.v": "보다", "P.n": "사람", "KF.n": "해", "H.v": "주다", "F.n": "불", "SM.v": "열다", "SM.n": "문", "SM~.v": "닫다" };
const ANSWERS = ["#11", "Pw", "Hr"];
const HINTS = [
  "그림이 있는 곳부터 시작하세요. 거리의 간판, 그리고 장수의 선반과 우리 바구니예요. 장수의 첫 말에는 눈에 보이는 개수가 들어 있어요.",
  "셈 벽은 뜻을 몰라도 풀 수 있어요. 같은 모양 둘을 더한 줄부터 보세요.",
  "어떤 줄은 글자들이 반대쪽을 보고 있어요. 그런 줄은 반대쪽 끝에서부터 읽어요.",
  "숫자 글자는 가운데 금의 위와 아래가 달라요. 위에 있는 하나는 아래에 있는 다섯보다 커요.",
  "큰 글자가 작은 글자를 품고 있으면 ‘무엇을 가진 무엇’이에요. 다리의 글이 그 방법을 보여 줘요.",
  "장수에게는 먼저 달라고 말하고, 장수가 부른 값을 주겠다고 답하세요. 가진 빵은 남김없이 딱 맞아떨어져요.",
  "일기를 쓴 사람은 자기를 이름으로 부르지 않아요. 같은 날의 일을 서로 맞춰 보면 누가 쓴 일기인지 드러나요.",
  "편지를 쓴 사람과 받은 사람은 일기 속에 있어요. 편지를 건넨 날부터 날짜를 세고, 그날 다섯 집에 누가 있었는지 표로 그려 보세요.",
];
const tokens = l => l.replace(/^</, "").split(" ");
const isWord = t => RE.test(t);
const isKey = k => isWord(k) || SIGN.test(k) || /^@[1-5]$/.test(k) || /^:[fbrwskd]$/.test(k) || /^1\|[PFWTSKMEH]{1,2}~?\.[nva]$/.test(k);
const num = t => +t[1] * 6 + +t[2], code = n => "#" + Math.floor(n / 6) + (n % 6);

const shop0 = () => ({ mine: { B: 8, F: 0, J: 0, Jr: 0 }, his: { B: 0, F: 5, J: 2, Jr: 3 }, deal: null });
function setup(players, opts) {
  const notes = {}; Object.entries(opts.notes1 || {}).forEach(([k, t]) => { if (/\./.test(k)) notes["1|" + k] = t; });
  return { v: 1, floor: 2, from: opts.from || null, start: opts.now, notes, seen: ["street"], used: 0, shop: shop0(), lit: false, hist: [], slots: [null, null, null], opened: false, fails: 0, hints: 0, ending: null, end: null, log: [], solo: !!opts.solo };
}

/* ── 장수 인형: 문장을 듣고 그 나라 말로 대답해요. 우리말로는 몸짓만 알려 줘요 ── */
const LOT = { F: [2, { B: 3 }], B: [3, { F: 2 }], J: [1, { F: 4 }], Jr: [1, { J: 1, B: 2 }] };
const say = o => Object.entries(o).map(([k, n]) => `${k} ${code(n)}`).join(" ");
function talk(s, words) {
  const huh = { r: "q", t: "인형의 고개가 끼릭, 옆으로 기운다." };
  let w = words.filter(x => x !== "+"), ask = false, neg = false;
  if (w[w.length - 1] === "q") { ask = true; w = w.slice(0, -1); }
  if (w[w.length - 1] === "n") { neg = true; w = w.slice(0, -1); }
  if (!w.length) return huh;
  const v = "ghaeo".includes(w[w.length - 1]) ? w.pop() : null;
  if (w.some(x => x.length === 1 && "ghaeonq".includes(x))) return huh;
  const who = []; while (w[0] === "I" || w[0] === "U") who.push(w.shift());
  const list = []; for (const x of w) { if (x[0] === "#") { const p = list[list.length - 1]; if (!p || p[1] != null) return huh; p[1] = num(x); } else if (x === "I" || x === "U") return huh; else list.push([x, null]); }
  if (who.length > 2 || (who.length === 2 && who[0] === who[1])) return huh;
  const sub = who[0], first = list[0] && list[0][0], person = first && first[0] === "P", place = first && first[0] === "H";
  if (v === "g" && list.length && !neg) {
    const items = {}; for (const [k, n] of list) { if (items[k]) return huh; items[k] = n == null ? 1 : n; }
    if (sub === "I") {                                     // 우리가 준다
      if (!s.deal) return { r: "q", t: "인형이 우리 손을 보다가, 제 선반을 돌아본다. 무엇과 바꾸려는지 모르는 눈치다." };
      const c = s.deal.cost, ks = Object.keys(c);
      if (Object.keys(items).length !== ks.length || ks.some(k => items[k] !== c[k])) return { r: `n . U ${say(c)} g`, t: "인형이 손가락을 까딱까딱 흔든다. 내민 손바닥은 그대로다." };
      if (ks.some(k => s.mine[k] < c[k])) return { r: `U ${say(c)} h n`, t: "인형이 우리 바구니를 들여다보고 고개를 젓는다." };
      ks.forEach(k => { s.mine[k] -= c[k]; s.his[k] += c[k]; });
      const got = s.deal.want; s.mine[got[0]] += got[1]; s.his[got[0]] -= got[1]; s.deal = null;
      return { r: `I U ${got[0]} ${code(got[1])} g`, t: "인형이 받은 것을 치우고, 탁자 위의 물건을 우리 쪽으로 민다.", swap: true };
    }
    if (list.length > 1) return { r: "q", t: "인형이 손가락 하나를 세워 보인다." };
    const [k] = list[0], n = items[k];
    if (!LOT[k]) return { r: `I ${k} g n`, t: "인형이 두 손을 펼쳐 보인다. 빈손이다." };
    if (n % LOT[k][0]) return { r: `n . ${k} ${code(LOT[k][0])} = ${say(LOT[k][1])}`, t: "인형이 벽에 붙은 값표를 톡톡 두드린다." };
    if (s.his[k] < n) return { r: s.his[k] ? `I ${k} ${code(s.his[k])} h` : `I ${k} h n`, t: "인형이 선반을 가리킨다." };
    const m = n / LOT[k][0], cost = {}; Object.entries(LOT[k][1]).forEach(([a, b]) => { cost[a] = b * m; });
    s.deal = { want: [k, n], cost };
    return { r: `U ${say(cost)} g`, t: "인형이 선반에서 무언가를 꺼내 탁자에 올리고, 손바닥을 내민다." };
  }
  if (v === "g") return huh;
  if (list.length === 0) {
    if (v === "e") return { r: "I U e", t: "인형의 유리 눈이 우리를 따라 움직인다." };
    if (v === "a") return sub === "U" ? { r: "I a n", t: "인형이 제 발치를 가리킨다. 바닥에 나사로 박혀 있다." } : { r: "U a . I h", t: "인형이 천천히 손을 흔든다." };
    if (v === "h") return { r: sub === "I" ? "U h . I h" : "I h", t: "인형이 고개를 끄덕인다." };
    return huh;
  }
  if (list.length > 1) return huh;
  if (v === "h") {
    if (person) return { r: first === "P" ? "U h . P h n" : `${first} h n`, t: "인형이 빈 거리를 한참 바라본다." };
    if (place) return { r: `${first} P h n`, t: "인형이 빈 거리를 한참 바라본다." };
    const side = sub === "I" ? s.mine : s.his, me = sub === "I" ? "U" : "I", c = side[first] || 0;
    return { r: c ? `${me} ${first} ${code(c)} h` : `${me} ${first} h n`, t: sub === "I" ? "인형이 우리 바구니를 들여다본다." : "인형이 제 선반을 훑어본다." };
  }
  if (v === "o" && first === "T") return { r: "K T o", t: "인형이 거리 끝의 큰 문을 돌아본다." };
  if (v === "e") return person ? { r: `I ${first} e n`, t: "인형이 빈 거리를 한참 바라본다." } : { r: `I ${first} e`, t: "인형의 유리 눈이 천천히 돌아간다." };
  if (v === "a") return place || first === "W" ? { r: "I a n", t: "인형이 제 발치를 가리킨다. 바닥에 나사로 박혀 있다." } : huh;
  if (!v && sub === "U" && first === "P") return { r: "I P n", t: "인형이 제 가슴을 두드린다. 텅, 빈 소리가 난다." };
  if (!v && ask) { const c = s.his[first]; return c ? { r: `I ${first} ${code(c)} h`, t: "인형이 제 선반을 훑어본다." } : { r: "n", t: "인형이 고개를 젓는다." }; }
  return huh;
}

const validWords = (w, n) => Array.isArray(w) && w.length > 0 && w.length <= n && w.every(x => typeof x === "string" && isWord(x));
const open = (g, k) => k !== "dark" || g.lit;
function apply(g, seat, a, N, now) {
  if (g.ending) return null;
  const who = N[seat];
  if (a.type === "note") {
    if (typeof a.k !== "string" || !isKey(a.k)) return null;
    const t = String(a.t || "").trim().slice(0, 24); if ((g.notes[a.k] || "") === t) return null;
    if (t) g.notes[a.k] = t; else delete g.notes[a.k];
    return g;
  }
  if (a.type === "see") { if (!TEXT[a.spot] || a.spot === "last" || a.spot === "price" || g.seen.includes(a.spot) || !open(g, a.spot)) return null; g.seen.push(a.spot); return g; }
  if (a.type === "say") {
    if (!validWords(a.w, SLOTS)) return null;
    g.used += 1;
    const o = talk(g.shop, a.w); g.hist.push({ s: seat, w: a.w, r: o.r, t: o.t }); if (g.hist.length > 40) g.hist.shift();
    if (o.swap) g.log.push(`${who} 님이 장수와 물건을 바꿨어요`);
    if (g.shop.mine.Jr && !g.lit) { g.lit = true; g.log.push("골방에 들어갈 수 있게 됐어요!"); }
    return g;
  }
  if (a.type === "reset") { g.shop = shop0(); g.hist.push({ s: seat, w: [], r: "", t: "인형이 태엽을 감더니 모든 물건을 처음 자리로 돌려놓았다." }); return g; }
  if (a.type === "slot") { if (g.opened || !(a.i >= 0 && a.i < 3) || (a.w && !isWord(a.w))) return null; g.slots[a.i] = a.w || null; return g; }
  if (a.type === "answer") {
    if (g.opened || g.slots.some(x => !x)) return null;
    g.used += 1;
    if (g.slots.every((x, i) => ANSWERS[i] === x)) { g.opened = true; g.seen.push("last"); g.log.push("큰 문의 세 빈칸이 모두 맞았어요!"); }
    else { g.fails += 1; g.log.push(`${who} 님이 큰 문에 답했지만 문은 조용해요`); }
    return g;
  }
  if (a.type === "end") {
    if (!g.opened || !validWords(a.w, 2)) return null;
    const k = a.w.join(" "); if (k !== "I a" && k !== "I h") return null;
    g.ending = k === "I a" ? "go" : "stay"; g.end = now; g.log.push("2층을 끝냈어요!"); return g;
  }
  if (a.type === "hint") { if (g.hints >= HINTS.length || a.n !== g.hints) return null; g.hints += 1; g.log.push(`${who} 님이 힌트 ${g.hints}번을 열었어요`); return g; }
  return null;
}
// 지금까지 본 글자 (본 순서). 장수를 만나면 값표도 같이 보여요
function known(g) {
  const out = [], add = l => tokens(l).forEach(t => { if (isWord(t) && !out.includes(t)) out.push(t); });
  g.seen.forEach(s => { TEXT[s].flat().forEach(add); if (s === "doll") TEXT.price.forEach(add); });
  g.hist.forEach(h => { if (h.r) add(h.r); });
  return out;
}
const api = { BOX, IN, SLOTS, TEXT, OLD, OLD_MEAN, ANSWERS, HINTS, tokens, isWord, isKey, num, code, setup, talk, shop0, apply, known, open };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TW2 = api;
})(this);
