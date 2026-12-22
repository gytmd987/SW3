/* Abandoned tower, floor 1 — engine and script (SPOILERS: this file holds every answer).
   A glyph is written ROOTS[~].FOOT: one or two roots (top, bottom), ~ = turned upside down, foot n/v/a.
   ":" and ">" are the two joining signs; "?" is an empty slot. Sentences are verb – subject – object. */
(function (root) {
"use strict";
const ROOTS = "PFWTSKMEH", RE = /^[PFWTSKMEH]{1,2}~?\.[nva]$/;
const CANDLES = 6, RELIGHT = 150000, SLOTS = 4;
const TEXT = {
  mural: ["H.v P.n F.n P.n", "F.v T.n : E.v P.n F.n", "M.v P.n KM.n : M.v KM.n P.n", "W.v P.n T.n", "E.v P.n KF.n", "P~.v P.n : EW.v P.n"],
  wall: ["T.n : F.n > TF.n", "K.n : F.n > KF.n", "F.n : W.n > P~.v F.n", "E.n : W.n > EW.n", "S.n : M.n > SM.n", "T.n : W.n > T.v T.n", "K.n : M.n > KM.n"],
  stone: ["M~.v S.n : M~.v T.n", "M.v M.n : E.v E.n : H.v H.n", "F.n F.a : TF.n TF.a : W.n F~.a", "T.n W~.a > P~.v T.n", "HM.v P.n W.n > P.v P.n", "E~.v KF.n > K.n TF.a : E~.v P.n", "SM.v H.n SM.n : SM~.v H.n SM.n"],
  statue: ["P.v F.n > P.v KF.n", "T.v T.n > P.v KM.n", "E.v KM.n KF.n > M.v KM.n", "M.v KM.n > SM.v SM.n"],
  inner: ["K.n TF.a : P.n F~.a", "F.v P.n K.n > P.v KF.n", "KF.n F.a > P~.v W.n : F.v T.n", "EW.v P.n : EW~.v K.n", "SM~.v P.n SM.n", "E.v K.n P.n : M~.v K.n"],
  door: ["HM.v ? T.n : W.v P.n ? > P~.v ?", "EW.v K.n > W.v ? P.n : T.v T.n", "E~.v KF.n > E.v K.n P.n : E.v ? P.n"],
  last: ["SM.v P.n SM.n > E.v P.n KF.n : F.v P.n", "SM~.v P.n SM.n > P.v P.n : E~.v P.n"],
};
const PLATE_OF = [4, 1, 5, 0, 3, 2];              // 판마다 맞는 그림 번호 (시험용)
const ANSWERS = [["F.n"], ["KW.n"], ["KE.n", "KF~.n"]];
const HINTS = [
  "벽화 아래 판들은 그림과 순서가 달라요. 여러 판에 되풀이해서 나오는 글자부터 찾아보세요.",
  "글자 맨 아래에 달린 작은 표시를 보세요. 몸통은 같은데 그 표시만 다른 글자들이 있어요.",
  "문장 맨 앞에 오는 글자들의 공통점을 찾아보세요. 우리말과 순서가 달라요.",
  "두 글자가 위아래로 합쳐져 새 글자가 되기도 해요. 글 벽이 그 방법을 보여 줘요.",
  "거꾸로 선 글자는 뜻도 뒤집혀요.",
  "석상 받침의 글은 위에서부터 차례로 이어지는 일이에요. 첫 줄의 조건부터 만들어 보세요.",
  "큰 문의 빈칸 중 처음 보는 글자 두 개는 윗부분이 같아요.",
];
const tokens = s => s.split(" ");
const isGlyph = t => RE.test(t);

const yard0 = () => ({ tree: "dry", fire: false, day: false, bird: false });
function setup(players, opts) {
  return { v: 1, start: opts.now, notes: {}, seen: ["mural"], candles: { n: CANDLES, t: opts.now }, used: 0, yard: yard0(), gate: false, hist: [], slots: [null, null, null], opened: false, fails: 0, hints: 0, ending: null, end: null, log: [], solo: !!opts.solo };
}
// 촛불: 하나씩 다시 켜져요
function candles(g, now) {
  const add = Math.max(0, Math.floor((now - g.candles.t) / RELIGHT)), n = Math.min(CANDLES, g.candles.n + add);
  return { n, t: n >= CANDLES ? now : g.candles.t + add * RELIGHT, next: n >= CANDLES ? 0 : RELIGHT - (now - g.candles.t - add * RELIGHT) };
}
function burn(g, now) { const c = candles(g, now); if (c.n < 1) return false; g.candles = { n: c.n - 1, t: c.t }; g.used += 1; return true; }

/* 석상: 문장을 받아 마당을 바꾸고, 눈에 보이는 일만 글로 돌려줘요 */
const NAME = { P: "석상 자신", F: "화로", W: "물항아리", T: "나무", S: "바위", K: "하늘", KF: "하늘 높은 곳", KM: "나뭇가지", SM: "담장의 작은 문", TF: "바닥의 재", E: "제 눈", M: "제 입", H: "제 손", EW: "제 눈가" };
function perform(y, words, gate) {
  const huh = "석상이 고개를 갸웃한다. 아무 일도 일어나지 않는다.";
  if (!words.length || words[0].slice(-1) !== "v" || words.slice(1).some(w => w.slice(-1) !== "n")) return huh;
  const v = words[0].slice(0, -2); let o = words.slice(1).map(w => w.slice(0, -2));
  if (o.length > 1 && o[0] === "P") o = o.slice(1);
  if (o.length > 2) return huh;
  if (o.some(x => !NAME[x])) return huh;
  let a = o[0];
  if (a === "KF" && !y.day) return "석상이 하늘을 더듬지만 아무것도 잡히지 않는다.";
  if (a === "KM" && !y.bird) return "석상이 빈 나뭇가지를 바라보다 멈춘다.";
  if (a === "TF" && y.tree !== "ash") return "석상이 바닥을 더듬지만 찾지 못한다.";
  const pour = x => {
    if (x === "T") { if (y.tree === "dry") { y.tree = "green"; return "석상이 항아리를 들어 나무에 붓는다. 마른 가지에서 잎이 돋는다."; } if (y.tree === "ash") { y.tree = "dry"; return "석상이 항아리를 재 위에 붓는다. 재가 씻기고 앙상한 줄기 하나가 솟는다."; } return "석상이 항아리를 나무에 붓는다. 잎이 반짝인다."; }
    if (x === "TF") { y.tree = "dry"; return "석상이 항아리를 재 위에 붓는다. 재가 씻기고 앙상한 줄기 하나가 솟는다."; }
    if (x === "F") { if (!y.fire) return "석상이 항아리를 꺼진 화로에 붓는다. 바닥이 흥건하다."; y.fire = false; return "석상이 항아리를 화로에 붓는다. 치익, 김이 오르고 어두워진다."; }
    if (x === "K") return "석상이 항아리를 하늘로 뿌린다. 방울이 모두에게 쏟아져 내린다.";
    if (x === "KM") return "석상이 나뭇가지에 물을 끼얹는다. 푸드덕, 날개를 턴다.";
    if (x === "P") return "석상이 항아리를 제 머리에 붓는다. 돌 위로 물이 흐른다.";
    return "석상이 항아리를 기울인다. 젖은 자국이 남는다.";
  };
  const ignite = x => {
    if (x === "F") { if (y.fire) return "화로는 이미 타고 있다."; y.fire = true; return "석상이 손끝을 부딪친다. 화로에 불꽃이 인다."; }
    if (!y.fire) return "석상이 꺼진 화로에 손을 넣었다 뺀다. 빈손이다.";
    if (x === "T") { if (y.tree === "ash") return "석상이 불꽃을 재 위에 던진다. 더 탈 것이 없다."; y.tree = "ash"; return "석상이 불꽃을 나무에 옮긴다. 순식간에 타올라 까만 가루만 남는다."; }
    if (x === "K" || x === "KF") { if (y.day) return "하늘은 이미 환하다."; y.day = true; return "석상이 불꽃을 하늘로 던진다. 불꽃이 높이 떠올라 둥글게 멈추고, 사방이 환해진다."; }
    if (x === "KM") { y.tree = "ash"; return "석상이 나뭇가지에 불꽃을 옮긴다. 순식간에 타올라 까만 가루만 남는다."; }
    if (x === "W") return "석상이 불꽃을 항아리에 넣는다. 치익, 김만 오른다.";
    return "석상이 불꽃을 갖다 댄다. 그을음만 남는다.";
  };
  const quench = x => {
    if (x === "F") { if (!y.fire) return "화로는 이미 꺼져 있다."; y.fire = false; return "석상이 손바닥으로 화로를 덮는다. 불꽃이 사라진다."; }
    if (x === "K" || x === "KF") { if (!y.day) return "하늘은 이미 어둡다."; y.day = false; return "석상이 하늘로 손을 뻗어 움켜쥔다. 사방이 어두워진다."; }
    return huh;
  };
  if (v === "H") {
    if (!a) return "석상이 두 손을 내민다.";
    const b = o[1]; if (!b) return "석상이 우리에게 무언가를 건네려다 만다.";
    if (a === "W") return pour(b); if (a === "F" || a === "KF") return ignite(b);
    return "석상이 건네려 하지만 떼어 낼 수 없다.";
  }
  if (o.length > 1) return huh;
  if (v === "H~") return a === "F" || a === "KF" || a === "K" ? quench(a) : a ? "석상이 움켜쥐려다 놓는다." : "석상이 두 손을 거두어 감춘다.";
  if (v === "W") return a ? pour(a) : "석상이 몸을 부르르 떤다. 물에서 나온 사람 같다.";
  if (v === "F") return a ? ignite(a) : "석상이 온몸을 일렁이며 팔을 위로 흔든다.";
  if (v === "F~" || (v === "P~" && (a === "F" || a === "KF"))) return a ? quench(a) : "석상이 팔을 내리고 조용히 움츠러든다.";
  if (v === "P" && a === "F") return ignite("F");
  if (v === "P" && a === "T" && y.tree === "dry") return "석상이 나무를 어루만진다. 그것만으로는 부족한 듯하다.";
  if (a && v === "E") return { P: "석상이 제 몸을 내려다본다.", F: "석상의 눈이 왼쪽 아래를 향한다.", W: "석상의 눈이 왼쪽을 향한다.", T: "석상의 눈이 오른쪽을 향한다.", TF: "석상의 눈이 오른쪽 바닥을 향한다.", KM: "석상의 눈이 오른쪽 위를 향한다.", K: "석상의 눈이 위를 향한다.", KF: "석상의 눈이 위를 향한다. 눈이 부신 듯하다.", S: "석상의 눈이 앞쪽 바닥을 향한다.", SM: "석상의 눈이 뒤쪽 담장을 향한다." }[a] || "석상이 자기 얼굴을 더듬는다.";
  if (v === "SM" && (a === "SM")) return gate ? "작은 문은 이미 열려 있다." : "석상이 담장의 작은 문을 밀어 본다. 꿈쩍도 하지 않는다. 안에서 무언가를 기다리는 것 같다.";
  if (v === "SM~" && (a === "SM")) return gate ? "석상이 작은 문을 당겨 보지만 닫히지 않는다." : "작은 문은 이미 닫혀 있다.";
  if (v === "HM") return a === "W" ? "석상이 항아리를 입으로 가져간다. 꿀꺽, 소리가 난다." : a === "TF" ? "석상이 재를 입에 넣고 한참 켁켁거린다." : a ? "석상이 그것을 입에 넣어 보려다 그만둔다." : "석상이 손을 입에 가져가 우물거린다.";
  const MIME = { E: "석상이 눈을 크게 뜨고 두리번거린다.", "E~": "석상이 눈을 감고 고개를 떨군다. 잠시 뒤 다시 든다.", M: "석상의 입이 벌어진다. 낮은 울림이 마당을 채운다.", "M~": "석상이 손가락을 입술에 댄다. 마당이 고요해진다.", T: "석상이 웅크렸다가 천천히 팔을 벌리며 일어선다.", "T~": "석상이 팔을 늘어뜨리며 천천히 주저앉는다.", P: "석상이 가슴에 손을 얹고 숨을 크게 들이쉰다.", "P~": "석상이 쓰러져 움직이지 않는다. 한참 뒤에야 다시 일어난다.", EW: "석상이 얼굴을 감싸고 어깨를 들썩인다.", "EW~": "석상이 눈가를 훔치고 고개를 든다." };
  return MIME[v] && (!a || a === "P") ? MIME[v] : huh;
}
// 마당의 법칙: 잎이 있으면 새가 오고, 새가 해를 보면 울고, 그 소리에 작은 문이 열려요
function settle(g) {
  const y = g.yard, out = [];
  if (y.tree !== "green") { if (y.bird) out.push("무언가 나무에서 날아가 버린다."); y.bird = false; }
  else if (!y.bird) { y.bird = true; out.push(y.day ? "어디선가 새 한 마리가 날아와 앉는다." : "어둠 속에서 새 한 마리가 날아와 앉더니 꾸벅꾸벅 존다."); }
  if (y.bird && y.day && !g.gate) { g.gate = true; out.push("새가 고개를 들고 길게 운다. 그 소리에 담장의 작은 문이 스르르 열린다!"); }
  else if (y.bird && y.day && g.lastDay === false) out.push("새가 길게 운다.");
  g.lastDay = y.day;
  return out.join(" ");
}
const validWords = (w, n) => Array.isArray(w) && w.length > 0 && w.length <= n && w.every(x => typeof x === "string" && isGlyph(x));
function apply(g, seat, a, N, now) {
  if (g.ending) return null;
  const who = N[seat];
  if (a.type === "note") {
    if (typeof a.k !== "string" || !(isGlyph(a.k) || /^(:|>|#[PFWTSKMEHnva~])$/.test(a.k))) return null;
    const t = String(a.t || "").trim().slice(0, 24); if ((g.notes[a.k] || "") === t) return null;
    if (t) g.notes[a.k] = t; else delete g.notes[a.k];
    return g;
  }
  if (a.type === "see") { if (!TEXT[a.spot] || g.seen.includes(a.spot) || (a.spot === "inner" && !g.gate) || a.spot === "last") return null; g.seen.push(a.spot); return g; }
  if (a.type === "say") {
    if (!validWords(a.w, SLOTS) || !burn(g, now)) return null;
    const had = g.gate, txt = perform(g.yard, a.w, g.gate), more = settle(g);
    g.hist.push({ s: seat, w: a.w, t: more ? txt + " " + more : txt }); if (g.hist.length > 60) g.hist.shift();
    g.log.push(`${who} 님이 석상에게 말을 걸었어요`); if (g.gate && !had) g.log.push("작은 문이 열렸어요!");
    return g;
  }
  if (a.type === "reset") { g.yard = yard0(); g.lastDay = false; g.hist.push({ s: seat, w: [], t: "마당을 처음 모습으로 되돌렸다." }); return g; }
  if (a.type === "slot") { if (g.opened || !(a.i >= 0 && a.i < 3) || (a.w && !isGlyph(a.w))) return null; g.slots[a.i] = a.w || null; return g; }
  if (a.type === "answer") {
    if (g.opened || g.slots.some(x => !x) || !burn(g, now)) return null;
    if (g.slots.every((x, i) => ANSWERS[i].includes(x))) { g.opened = true; g.seen.push("last"); g.log.push("큰 문의 세 글자가 모두 맞았어요!"); }
    else { g.fails += 1; g.log.push(`${who} 님이 큰 문에 답했지만 문은 조용해요`); }
    return g;
  }
  if (a.type === "end") {
    if (!g.opened || !validWords(a.w, 3)) return null;
    let w = a.w; if (w.length === 3 && w[1] === "P.n") w = [w[0], w[2]];
    const k = w.join(" "); if (k !== "SM.v SM.n" && k !== "SM~.v SM.n") return null;
    g.ending = k[2] === "~" ? "close" : "open"; g.end = now; g.log.push("1층을 끝냈어요!"); return g;
  }
  if (a.type === "hint") { if (g.hints >= HINTS.length || a.n !== g.hints) return null; g.hints += 1; g.log.push(`${who} 님이 힌트 ${g.hints}번을 열었어요`); return g; }
  return null;
}
// 지금까지 본 글자 (본 순서)
function known(g) { const out = []; g.seen.forEach(s => TEXT[s].forEach(l => tokens(l).forEach(t => { if (isGlyph(t) && !out.includes(t)) out.push(t); }))); return out; }
const api = { ROOTS, TEXT, PLATE_OF, ANSWERS, HINTS, CANDLES, RELIGHT, SLOTS, tokens, isGlyph, setup, candles, perform, apply, known };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TWR = api;
})(this);
