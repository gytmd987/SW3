/* Abandoned tower, floor 1 — engine and script (SPOILERS: this file holds every answer).
   A glyph is written ROOTS[~].FOOT: one or two roots (top, bottom), ~ = turned upside down, foot n/v/a.
   ":" and ">" are the two joining signs; "?" is an empty slot. Sentences are verb – subject – object. */
(function (root) {
"use strict";
const ROOTS = "PFWTSKMEH", RE = /^[PFWTSKMEH]{1,2}~?\.[nva]$/;
const SLOTS = 4;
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
// 장소별 힌트: 뒤로 갈수록 직접적이고 마지막은 답이에요. {글자}는 그림으로 보여요
const TOPICS = [
  { k: "mural", t: "벽화와 돌판", h: ["돌판 여섯 개에 모두 나오는 글자가 하나 있어요. 벽화 여섯 폭에도 모두 나오는 것이 하나 있지요.", "첫째 돌판은 다섯째 벽화, 둘째 돌판은 둘째 벽화 이야기예요.", "나머지 짝은 이래요. 셋째 돌판은 여섯째 벽화, 넷째는 첫째, 다섯째는 넷째, 여섯째는 셋째."] },
  { k: "mix", t: "두 개가 쌓인 글자", h: ["위와 아래를 따로 읽고 이어 보세요. ‘하늘의 무엇’, ‘돌의 무엇’처럼요. 글 벽이 그 방법을 보여 줘요.", "예를 들면 나무와 불이 만나 재 {TF.n}, 돌에 난 입은 문 {SM.n}이에요.", "하늘의 불은 해 {KF.n}, 하늘의 입은 새 {KM.n}, 눈의 물은 울다 {EW.v}, 손과 입은 먹다 {HM.v}예요."] },
  { k: "statue", t: "석상과 작은 문", h: ["‘하는 일’ 글자를 먼저, 그다음 ‘이름’ 글자를 끼우면 석상이 그 일을 해요. 받침의 글은 작은 문이 열리기까지의 순서예요.", "나무에 잎이 나면 새가 와요. 새는 세상이 환해야 울고, 그 소리에 작은 문이 열려요.", "순서대로 말해 보세요. 불을 붙이고 {F.v}{F.n}, 나무에 물을 주고 {W.v}{T.n}, 하늘에 불을 붙여요 {F.v}{K.n}."] },
  { k: "inner", t: "작은 방의 글", need: "gate", h: ["이 탑 사람들에게 있었던 일을 차례로 적은 이야기예요. 날씨 이야기라고 생각하고 읽어 보세요.", "앞의 세 줄: 하늘은 잿빛이고 사람은 추웠어요. 사람이 하늘에 불을 붙여 해가 생겼어요. 그런데 해가 너무 뜨거워 물이 마르고 나무가 탔어요.", "뒤의 세 줄: 사람은 우는데 하늘은 울지 않아요. 사람이 문을 닫았어요. 하늘은 사람을 보기만 하고 말이 없어요."] },
  { k: "d1", t: "큰 문 첫째 줄", h: ["빈칸에는 이 층에서 이미 본 글자가 들어가요. 나무를 먹어 치우고, 물을 만나면 죽는 것은?", "풀면 이런 글이에요. “__이(가) 나무를 먹는다. 사람이 __에 물을 붓는다. 그러면 __이(가) 죽는다.”", "답은 불 {F.n}이에요."] },
  { k: "d2", t: "큰 문 둘째 줄", h: ["처음 보는 글자를 직접 만들어야 해요. 부품 두 개를 쌓아요. 작은 방에 적힌 ‘하늘은 울지 않는다’와 반대되는 장면이에요.", "풀면 이런 글이에요. “하늘이 운다. 그러면 __이(가) 사람을 적시고, 나무가 자란다.”", "답은 비 {KW.n}예요. 위에 하늘, 아래에 물을 쌓고 ‘이름’ 표시를 달아요."] },
  { k: "d3", t: "큰 문 셋째 줄", h: ["이것도 만드는 글자예요. 해가 눈을 감으면 어떤 때가 될까요?", "풀면 이런 글이에요. “해가 눈을 감는다. 그러면 하늘이 사람을 본다. __이(가) 사람을 본다.” 그때 하늘에서 우리를 내려다보는 것은?", "답은 별 {KE.n}이에요. 위에 하늘, 아래에 눈을 쌓아요. 해를 거꾸로 세운 달 {KF~.n}도 맞아요."] },
  { k: "last", t: "문에게 할 말", need: "opened", h: ["새로 나온 두 줄은 갈림길이에요. 한 줄은 문을 열면, 한 줄은 문을 닫으면 어떻게 되는지 적혀 있어요.", "문을 연다 {SM.v}{SM.n}, 또는 문을 닫는다 {SM~.v}{SM.n}. 둘 다 1층이 끝나고, 이야기만 달라져요."] },
];
// 뜻 맞추기: 셋 이상 맞으면 맞은 것이 확정돼요
const MEAN = { P: "사람", F: "불", W: "물", T: "나무", S: "돌", K: "하늘", M: "입", E: "눈", H: "손" }, FEETMEAN = { n: "이름", v: "하는 일", a: "어떤 모습" };
const WORDS = ["나무", "눈", "돌", "물", "불", "사람", "손", "입", "하늘"], FWORDS = ["어떤 모습", "이름", "하는 일"];
const meanOf = k => MEAN[k] || FEETMEAN[k];
// 길잡이: 지금 어디까지 왔고 다음에 무엇을 하면 되는지 (뜻은 말하지 않아요)
function guide(g) {
  const moved = g.gate || g.hist.some(h => h.w.length && !/갸웃/.test(h.t)), inner = g.seen.includes("inner");
  const steps = [["벽화와 글 벽에서 글자 뜻 짐작하기", moved], ["석상에게 말을 걸어 작은 문 열기", g.gate], ["작은 문 안의 글 읽기", g.opened || (inner && g.seen.includes("door"))], ["큰 문의 빈칸 세 개 채우기", g.opened], ["문에게 할 말 정하기", !!g.ending]];
  const now = g.opened ? "빈칸 세 개를 모두 맞혔어요! 큰 문에 새로 나온 두 줄을 읽고, 문에게 할 말을 글자 두 개로 쓰면 1층이 끝나요."
    : g.gate ? "맞는 방향이에요. 작은 문을 열었다면 그때 석상에게 쓴 글자들은 뜻을 제대로 안 거예요. 석상이 할 큰일은 끝났어요. 이제 ‘작은 문’ 안의 글을 읽고, ‘큰 문’의 빈칸 세 개를 채우면 돼요. 작은 방의 글은 큰 문을 푸는 단서예요. 한 글자는 이미 본 글자, 두 글자는 부품을 쌓아 새로 만드는 글자예요."
    : moved ? "석상이 글자대로 움직였다면 그 글자들의 뜻은 맞게 안 거예요. 받침에 새겨진 글의 순서대로 마당을 바꿔서 담장의 작은 문을 열어 보세요."
    : "벽화마다 어울리는 돌판을 짝지어 보세요. 그러면 그림 속의 사람과 물건이 어느 글자인지 보이기 시작해요. 짐작이 서면 석상에게 말을 걸어 보세요.";
  return { steps, now };
}
const tokens = s => s.split(" ");
const isGlyph = t => RE.test(t);

const yard0 = () => ({ tree: "dry", fire: false, day: false, bird: false });
function setup(players, opts) {
  return { v: 1, start: opts.now, notes: {}, seen: ["mural"], used: 0, yard: yard0(), gate: false, hist: [], slots: [null, null, null], opened: false, fails: 0, hints: 0, ending: null, end: null, log: [], solo: !!opts.solo };
}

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
    if (!validWords(a.w, SLOTS)) return null;
    g.used += 1;
    const had = g.gate, txt = perform(g.yard, a.w, g.gate), more = settle(g);
    g.hist.push({ s: seat, w: a.w, t: more ? txt + " " + more : txt }); if (g.hist.length > 60) g.hist.shift();
    g.log.push(`${who} 님이 석상에게 말을 걸었어요`); if (g.gate && !had) g.log.push("작은 문이 열렸어요!");
    return g;
  }
  if (a.type === "reset") { g.yard = yard0(); g.lastDay = false; g.hist.push({ s: seat, w: [], t: "마당을 처음 모습으로 되돌렸다." }); return g; }
  if (a.type === "slot") { if (g.opened || !(a.i >= 0 && a.i < 3) || (a.w && !isGlyph(a.w))) return null; g.slots[a.i] = a.w || null; return g; }
  if (a.type === "answer") {
    if (g.opened || g.slots.some(x => !x)) return null;
    g.used += 1;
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
  if (a.type === "th") {
    const t = TOPICS.find(x => x.k === a.k), th = g.th || (g.th = {}), n = th[a.k] || 0; if (!t || (t.need && !g[t.need]) || a.n !== n || n >= t.h.length) return null;
    th[a.k] = n + 1; g.log.push(`${who} 님이 ‘${t.t}’ 힌트를 열었어요`); return g;
  }
  if (a.type === "mopen") { if (g.match) return null; g.match = {}; g.sure = []; g.log.push(`${who} 님이 뜻 맞추기를 열었어요`); return g; }
  if (a.type === "match") {
    if (!g.match || !meanOf(a.k) || g.sure.includes(a.k)) return null; const pool = MEAN[a.k] ? WORDS : FWORDS, same = k => !MEAN[k] === !MEAN[a.k];
    if (a.w === null) { if (!g.match[a.k]) return null; delete g.match[a.k]; return g; }
    if (!pool.includes(a.w) || g.match[a.k] === a.w || g.sure.some(k => same(k) && g.match[k] === a.w)) return null;
    Object.keys(g.match).forEach(k => { if (same(k) && g.match[k] === a.w) delete g.match[k]; }); g.match[a.k] = a.w; return g;
  }
  if (a.type === "mcheck") {
    if (!g.match) return null; let add = [];
    for (const all of [Object.keys(MEAN), Object.keys(FEETMEAN)]) { const left = all.filter(k => !g.sure.includes(k)), ok = left.filter(k => g.match[k] === meanOf(k)); if (ok.length && ok.length >= Math.min(3, left.length)) add = add.concat(ok); }
    g.sure = g.sure.concat(add); g.mres = { n: add.length, k: ((g.mres && g.mres.k) || 0) + 1 }; return g;
  }
  if (a.type === "hint") { if (g.hints >= HINTS.length || a.n !== g.hints) return null; g.hints += 1; g.log.push(`${who} 님이 힌트 ${g.hints}번을 열었어요`); return g; }
  return null;
}
// 지금까지 본 글자 (본 순서)
function known(g) { const out = []; g.seen.forEach(s => TEXT[s].forEach(l => tokens(l).forEach(t => { if (isGlyph(t) && !out.includes(t)) out.push(t); }))); return out; }
const api = { ROOTS, TEXT, PLATE_OF, ANSWERS, HINTS, TOPICS, MEAN, FEETMEAN, WORDS, FWORDS, guide, SLOTS, tokens, isGlyph, setup, perform, apply, known };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TWR = api;
})(this);
