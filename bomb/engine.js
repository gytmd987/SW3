/* 폭탄 해체 — 규칙 엔진. 한 사람은 폭탄만, 다른 사람은 설명서만 본다.
 * 폭탄과 설명서는 씨앗 숫자에서 만들어지므로 모든 폰에서 같은 결과가 나온다. */
(function (root) {
"use strict";
const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const tools = r => ({
  n: k => Math.floor(r() * k),
  pick: a => a[Math.floor(r() * a.length)],
  mix: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
});

const WIRE = ["빨강", "파랑", "노랑", "하양", "검정"];
const BTN = ["빨강", "파랑", "노랑", "하양"], LABEL = ["폭발", "취소", "누름", "대기"];
const STRIP = ["빨강", "파랑", "노랑", "하양"];
const PAD = ["빨강", "파랑", "노랑", "초록"];
const PORTS = ["전화선", "프린터", "이어폰", "모니터"], LAMPS = ["KIM", "LEE", "PAK", "CHO", "JUN"];
const SYMBOLS = 26;
const SHOW = ["네", "내", "예", "얘", "애", "에", "넷", "냇", "없음", "빈칸", "", "읽어", "일거", "잃어"];
const SAY = ["빗", "빚", "빛", "낫", "낮", "낯", "잎", "입", "응", "음", "으음", "어", "아", "어?"];
const PASS = ["무당벌레", "사슴벌레", "딱정벌레", "개구쟁이", "욕심쟁이", "고집쟁이", "소금쟁이", "전자시계", "모래시계", "손목시계", "알람시계", "김치찌개", "된장찌개", "부대찌개", "비빔국수", "잔치국수", "메밀국수", "볶음국수", "고슴도치", "고무장갑", "해바라기", "줄다리기", "보물찾기", "오토바이", "헬리콥터", "텔레비전", "카스텔라", "스파게티", "샌드위치", "비눗방울", "숨바꼭질", "미끄럼틀", "달맞이꽃", "사다리차"];
const KINDS = ["wire", "button", "symbol", "maze", "simon", "pass", "memory", "word", "lamp"];
const NAME = { wire: "전선", button: "버튼", symbol: "기호", maze: "미로", simon: "불빛", pass: "암호", memory: "기억", word: "말귀", lamp: "신호" };
const W = 6;                                                  // 미로 한 변

// 단계마다 새 장치가 조금씩 나와요. [장치 후보, 개수, 초]
const STAGES = [
  { must: ["wire", "button", "symbol"], n: 3, sec: 300 },
  { must: ["maze", "simon"], n: 3, sec: 300 },
  { must: ["pass", "memory"], n: 4, sec: 330 },
  { must: ["word", "lamp"], n: 4, sec: 330 },
  { must: [], n: 5, sec: 360 }, { must: [], n: 5, sec: 300 }, { must: [], n: 6, sec: 360 }, { must: [], n: 7, sec: 360 },
];
const SEC = { easy: 1.5, real: 1, none: 0 };

/* ── 옆면 조건 ── */
const caseConds = t => [{ k: "odd" }, { k: "even" }, { k: "vowel" }, { k: "bat", n: 2 }, { k: "bat", n: 3 }, { k: "port", v: t.pick(PORTS) }, { k: "lamp", v: t.pick(LAMPS) }];
function caseOk(b, c) {
  switch (c.k) {
    case "odd": return +b.serial.slice(-1) % 2 === 1;
    case "even": return +b.serial.slice(-1) % 2 === 0;
    case "vowel": return /[AEIOU]/.test(b.serial);
    case "bat": return b.bat >= c.n;
    case "port": return b.ports.includes(c.v);
    case "lamp": return b.lamps.some(l => l.v === c.v && l.on);
  }
}

/* ── 설명서 ── */
let memo = null;
const manual = seed => (memo && memo.seed === seed ? memo.m : (memo = { seed, m: makeManual(seed) }).m);
function makeManual(seed) {
  const t = tools(rng(seed ^ 0x51ab)), m = { wire: {}, button: [], strip: {}, columns: [], simon: {}, memory: [], mazes: [], show: {}, say: {}, lamp: [], pass: PASS };
  for (let n = 3; n <= 6; n++) {
    const rules = [], used = new Set();
    let guard = 0;
    while (rules.length < (n === 3 ? 3 : 4) && guard++ < 200) {
      const c = t.pick(WIRE), kind = t.pick(["none", "one", "many", "last", "lastcase", "manycase", "first"]);
      const key = kind.slice(0, 4) + c; if (used.has(key)) continue; used.add(key);
      let act = { k: "nth", i: t.n(n) };
      if (/^many/.test(kind) && t.n(3)) act = { k: t.pick(["lastof", "firstof"]), c };
      if (kind === "one" && !t.n(3)) act = { k: "lastof", c };
      const extra = /case$/.test(kind) ? t.pick(caseConds(t)) : null;
      rules.push({ k: kind.replace("case", ""), c, extra, act });
    }
    rules.push({ k: "else", act: { k: "nth", i: t.n(n) } });
    m.wire[n] = rules;
  }
  // 버튼: 위에서부터 처음 맞는 줄
  const bc = t.mix(BTN), lb = t.mix(LABEL), cc = t.mix(caseConds(t));
  m.button = [
    { c: bc[0], l: lb[0], hold: true }, { l: lb[1], extra: cc[0], hold: false }, { c: bc[1], extra: cc[1], hold: true },
    { c: bc[2], l: lb[2], hold: false }, { c: bc[3], extra: cc[2], hold: false }, { l: lb[3], extra: cc[3], hold: true }, { hold: !!t.n(2) },
  ];
  const digits = t.mix([1, 2, 3, 4, 5]); STRIP.forEach((c, i) => { m.strip[c] = digits[i]; });
  // 기호: 여섯 줄. 이웃한 줄끼리 기호를 여럿 나눠 가져서 헷갈려요
  const pool = t.mix([...Array(SYMBOLS).keys()]);
  for (let i = 0; i < 6; i++) { const own = pool.slice(i * 4, i * 4 + 4), prev = i ? m.columns[i - 1] : pool.slice(20, 26); m.columns.push(t.mix([...own, ...t.mix(prev.filter(x => !own.includes(x))).slice(0, 3)])); }
  for (const v of [0, 1]) m.simon[v] = [0, 1, 2].map(() => { let p; do p = t.mix(PAD); while (p.every((c, i) => c === PAD[i])); return p; });
  for (let s = 0; s < 4; s++) m.memory.push([1, 2, 3, 4].map(() => {
    const opts = [{ k: "pos", i: t.n(4) }, { k: "num", n: 1 + t.n(4) }];
    if (s) { const o = t.n(s); opts.push({ k: "samepos", s: o }, { k: "samenum", s: o }, { k: t.pick(["samepos", "samenum"]), s: t.n(s) }); }
    return s > 1 ? t.pick(opts.slice(1)) : t.pick(opts);
  }));
  // 미로 여섯 개: 동그라미 두 개의 자리로 구별해요
  const marks = new Set();
  while (m.mazes.length < 6) {
    const a = t.n(W * W), b = t.n(W * W); if (a === b) continue;
    const id = [a, b].sort((x, y) => x - y); if (marks.has("" + id) || [...marks].some(z => z.split(",").some(q => id.includes(+q)))) continue; marks.add("" + id);
    const open = {}, seen = new Set([0]), stack = [t.n(W * W)]; seen.clear(); seen.add(stack[0]);
    while (stack.length) {
      const c = stack[stack.length - 1], nb = t.mix(near(c)).filter(x => !seen.has(x));
      if (!nb.length) { stack.pop(); continue; }
      open[edge(c, nb[0])] = 1; seen.add(nb[0]); stack.push(nb[0]);
    }
    m.mazes.push({ marks: id, open });
  }
  SHOW.forEach(w => { m.show[w] = t.n(6); });
  SAY.forEach(w => { const rest = t.mix(SAY.filter(x => x !== w)); m.say[w] = [...rest.slice(0, 4 + t.n(5)), w]; });
  // 신호: 짧게(0) 길게(1) 다섯에서 여섯 번
  const pats = new Set(); while (pats.size < 12) { const len = 5 + t.n(2); let p = ""; for (let i = 0; i < len; i++) p += t.n(2); if (/01|10/.test(p)) pats.add(p); }
  const ch = t.mix([...Array(16).keys()]).slice(0, 12).sort((a, b) => a - b);
  m.lamp = t.mix([...pats]).map((p, i) => ({ p, ch: ch[i] }));
  return m;
}
const edge = (a, b) => (a < b ? a + "-" + b : b + "-" + a);
const near = c => { const x = c % W, y = Math.floor(c / W), o = []; if (y) o.push(c - W); if (x < W - 1) o.push(c + 1); if (y < W - 1) o.push(c + W); if (x) o.push(c - 1); return o; };

/* ── 정답 ── */
function wireAnswer(m, b, ws) {
  for (const r of m.wire[ws.length]) {
    const n = ws.filter(c => c === r.c).length;
    let ok = r.k === "else" || (r.k === "none" && !n) || (r.k === "one" && n === 1) || (r.k === "many" && n > 1) || (r.k === "last" && ws[ws.length - 1] === r.c) || (r.k === "first" && ws[0] === r.c);
    if (ok && r.extra) ok = caseOk(b, r.extra);
    if (ok) return r.act.k === "nth" ? r.act.i : r.act.k === "lastof" ? ws.lastIndexOf(r.act.c) : ws.indexOf(r.act.c);
  }
}
const buttonHold = (m, b, x) => m.button.find(r => (!r.c || r.c === x.c) && (!r.l || r.l === x.l) && (!r.extra || caseOk(b, r.extra))).hold;
const symbolOrder = (m, x) => m.columns[x.col].filter(s => x.keys.includes(s));
const simonWant = (m, b, strikes, c) => m.simon[caseOk(b, { k: "vowel" }) ? 1 : 0][Math.min(2, strikes)][PAD.indexOf(c)];
function memoryAnswer(m, x) {
  const r = m.memory[x.step][x.show - 1];
  return r.k === "pos" ? r.i : r.k === "num" ? x.keys.indexOf(r.n) : r.k === "samepos" ? x.did[r.s].i : x.keys.indexOf(x.did[r.s].n);
}
const wordAnswer = (m, x) => { const w = m.say[x.keys[m.show[x.show]]].find(s => x.keys.includes(s)); return x.keys.indexOf(w); };
const passAnswers = x => PASS.filter(w => [...w].every((c, i) => x.cols[i].includes(c)));

/* ── 폭탄 ── */
const rollMemory = (t, x) => { x.show = 1 + t.n(4); x.keys = t.mix([1, 2, 3, 4]); };
const rollWord = (t, x) => { x.show = t.pick(SHOW); x.keys = t.mix(SAY).slice(0, 6); };
function makeMod(t, m, kind) {
  const x = { kind, done: false };
  if (kind === "wire") { const n = 3 + t.n(4), few = t.mix(WIRE).slice(0, 3 + t.n(2)); x.w = Array.from({ length: n }, () => t.pick(few)); x.cut = []; }
  if (kind === "button") { x.c = t.pick(BTN); x.l = t.pick(LABEL); x.strip = t.pick(STRIP); x.held = false; }
  if (kind === "symbol") {
    do { x.col = t.n(6); x.keys = t.mix(m.columns[x.col]).slice(0, 4); } while (m.columns.some((c, i) => i !== x.col && x.keys.every(k => c.includes(k))));
    x.hit = [];
  }
  if (kind === "maze") { x.z = t.n(6); const d = dist(m.mazes[x.z], x.goal = t.n(W * W)); const far = [...Array(W * W).keys()].filter(c => d[c] >= 7); x.at = t.pick(far.length ? far : [d.indexOf(Math.max(...d))]); }
  if (kind === "simon") { x.seq = Array.from({ length: 4 }, () => t.pick(PAD)); x.step = 1; x.pos = 0; }
  if (kind === "pass") {
    x.word = t.pick(PASS);
    do x.cols = [...x.word].map((c, i) => { const o = t.mix([...new Set(PASS.map(w => w[i]))].filter(s => s !== c)).slice(0, 4); return t.mix([c, ...o]); }); while (passAnswers(x).length !== 1 || x.cols.some((c, i) => c[0] === x.word[i]));
    x.at = [0, 0, 0, 0];
  }
  if (kind === "memory") { x.step = 0; x.did = []; rollMemory(t, x); }
  if (kind === "word") { x.step = 0; rollWord(t, x); }
  if (kind === "lamp") { const p = t.pick(m.lamp); x.p = p.p; x.ch = p.ch; x.at = t.n(16); }
  return x;
}
function dist(z, from) { const d = Array(W * W).fill(-1); d[from] = 0; const q = [from]; while (q.length) { const c = q.shift(); for (const n of near(c)) if (d[n] < 0 && z.open[edge(c, n)]) { d[n] = d[c] + 1; q.push(n); } } return d; }
function bomb(g) {
  const t = tools(rng(g.seed + g.tries * 7919 + g.stage * 104729)), m = manual(g.seed), s = STAGES[g.stage];
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ", con = "BCDFGHJKLMNPQRSTVWXZ";
  const letters = t.n(2) ? con : L;
  const b = { serial: t.pick([...letters]) + t.pick([...letters]) + t.n(10) + t.pick([...letters]) + t.pick([...con]) + t.n(10), bat: t.n(5), ports: t.mix(PORTS).slice(0, t.n(4)), lamps: t.mix(LAMPS).slice(0, 1 + t.n(3)).map(v => ({ v, on: !!t.n(2) })) };
  const kinds = s.must.slice(); let bag = t.mix(KINDS.slice(0, s.must.length && g.stage < 4 ? [3, 5, 7, 9][g.stage] : 9).filter(k => !kinds.includes(k)));
  while (kinds.length < s.n) { if (!bag.length) bag = t.mix(KINDS); kinds.push(bag.pop()); }
  b.mods = t.mix(kinds).map(k => makeMod(t, m, k));
  return b;
}

/* ── 판 ── */
function setup(players, o) {
  const g = { v: 1, seed: o.seed >>> 0, n: players.length, stage: Math.min(7, Math.max(0, o.stage || 0)), time: SEC[o.time] === undefined ? "easy" : o.time, def: o.solo ? 0 : o.seed % players.length, solo: !!o.solo, tries: 0, booms: 0, phase: "ready" };
  g.bomb = bomb(g); g.strikes = 0; g.limit = Math.round(STAGES[g.stage].sec * SEC[g.time]);
  return g;
}
const fresh = g => { g.tries++; g.bomb = bomb(g); g.strikes = 0; g.phase = "ready"; g.limit = Math.round(STAGES[g.stage].sec * SEC[g.time]); delete g.t0; delete g.end; delete g.why; };
const spent = (g, now) => Math.max(0, Math.floor((now - g.t0) / 1000));
const clockText = (g, now) => { const s = g.limit ? Math.max(0, g.limit - spent(g, now)) : spent(g, now); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

function apply(g, seat, a) {
  if (g.phase === "over") return null;
  if (a.type === "swap") { if (g.phase !== "ready" || g.n < 2) return null; g.def = (g.def + 1) % g.n; return g; }
  if (a.type === "next") { if (g.phase !== "won" && g.phase !== "boom") return null; if (g.phase === "won") { if (g.stage === 7) { g.phase = "over"; return g; } g.stage++; } if (g.n > 1) g.def = (g.def + 1) % g.n; fresh(g); return g; }
  if (seat !== g.def) return null;                            // 나머지는 폭탄에 손댈 수 없어요
  if (a.type === "go") { if (g.phase !== "ready") return null; g.phase = "live"; g.t0 = a.now; return g; }
  if (g.phase !== "live") return null;
  const stop = (phase, why) => { g.phase = phase; g.end = spent(g, a.now); g.why = why; if (phase === "boom") g.booms++; return g; };
  if (a.type === "time") return g.limit && spent(g, a.now) >= g.limit ? stop("boom", "시간이 다 됐어요") : null;
  const x = g.bomb.mods[a.m], M = manual(g.seed), b = g.bomb;
  if (!x || x.done) return null;
  if (g.limit && spent(g, a.now) >= g.limit) return stop("boom", "시간이 다 됐어요");
  // 틀린 뒤 다시 나오는 숫자·단어도 모든 폰에서 같아야 해요
  g.roll = (g.roll || 0) + 1; const t = tools(rng(g.seed ^ (g.tries * 31 + g.roll * 2654435 + a.m * 97)));
  let bad = false;
  const solve = () => { x.done = true; };
  if (a.type === "cut" && x.kind === "wire") { if (x.cut.includes(a.i) || !(a.i in x.w)) return null; if (a.i === wireAnswer(M, b, x.w)) solve(); else bad = true; x.cut.push(a.i); }
  else if (a.type === "tap" && x.kind === "button" && !x.held) { if (buttonHold(M, b, x)) bad = true; else solve(); }
  else if (a.type === "hold" && x.kind === "button" && !x.held) x.held = true;
  else if (a.type === "release" && x.kind === "button" && x.held) { x.held = false; if (buttonHold(M, b, x) && String(a.clock).includes(M.strip[x.strip])) solve(); else { bad = true; x.strip = t.pick(STRIP); } }
  else if (a.type === "sym" && x.kind === "symbol") { const o = symbolOrder(M, x); if (x.hit.includes(a.s) || !x.keys.includes(a.s)) return null; if (o[x.hit.length] === a.s) { x.hit.push(a.s); if (x.hit.length === 4) solve(); } else bad = true; }
  else if (a.type === "move" && x.kind === "maze") { const d = near(x.at); if (!d.includes(a.to)) return null; if (M.mazes[x.z].open[edge(x.at, a.to)]) { x.at = a.to; if (x.at === x.goal) solve(); } else bad = true; }
  else if (a.type === "pad" && x.kind === "simon") { if (!PAD.includes(a.c)) return null; if (a.c === simonWant(M, b, g.strikes, x.seq[x.pos])) { x.pos++; if (x.pos === x.step) { x.pos = 0; x.step++; if (x.step > 4) solve(); } } else { bad = true; x.pos = 0; } }
  else if (a.type === "pass" && x.kind === "pass") { if (!Array.isArray(a.at) || a.at.length !== 4) return null; x.at = a.at.map(i => ((i % 5) + 5) % 5); if (x.cols.map((c, i) => c[x.at[i]]).join("") === x.word) solve(); else bad = true; }
  else if (a.type === "mem" && x.kind === "memory") { if (!(a.i in x.keys)) return null; if (a.i === memoryAnswer(M, x)) { x.did.push({ i: a.i, n: x.keys[a.i] }); x.step++; if (x.step === 4) solve(); else rollMemory(t, x); } else { bad = true; x.step = 0; x.did = []; rollMemory(t, x); } }
  else if (a.type === "word" && x.kind === "word") { if (!(a.i in x.keys)) return null; if (a.i === wordAnswer(M, x)) { x.step++; if (x.step === 3) solve(); else rollWord(t, x); } else { bad = true; rollWord(t, x); } }
  else if (a.type === "send" && x.kind === "lamp") { x.at = a.ch; if (a.ch === x.ch) solve(); else bad = true; }
  else return null;
  if (bad) { g.strikes++; g.last = { m: a.m, k: g.roll }; if (g.strikes >= 3) return stop("boom", `${NAME[x.kind]} 장치에서 세 번째 실수를 했어요`); }
  if (b.mods.every(q => q.done)) return stop("won");
  return g;
}
const API = { setup, apply, manual, bomb, near, edge, dist, clockText, spent, wireAnswer, buttonHold, symbolOrder, simonWant, memoryAnswer, wordAnswer, passAnswers, caseOk, WIRE, BTN, LABEL, STRIP, PAD, PORTS, LAMPS, SHOW, SAY, PASS, KINDS, NAME, STAGES, SYMBOLS, W };
if (typeof module === "object" && module.exports) module.exports = API; else root.BOMB = API;
})(typeof window === "object" ? window : this);
