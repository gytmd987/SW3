/* Abandoned tower, floor 2 — pictures and screens (SPOILERS inside). index.html hands over its helpers. */
(function () {
"use strict";
const E = window.TW2;
window.TW2View = function ({ uri, esc, oldImg, timeText }) {
  /* ── 글자: 100×120. 큰 글자(P·H·J)는 작은 글자를 품어요. 모두 좌우가 달라서 거울 글씨를 알아볼 수 있어요 ── */
  const INK = "#d5f2e8";
  const BIG = { P: ["M62 13A41 41 0 1 0 88 40M76 84L94 114", 47, 53, .46], H: ["M88 44V12H12V112H74", 51, 63, .5], J: ["M34 24L6 60L50 114L94 60L52 10", 50, 61, .46] };
  const ROOT = {
    f: "M14 20H62L28 104M58 62H92", b: "M24 12V106M24 62C62 62 80 44 80 12", r: "M12 104L46 16L62 56M48 104H90",
    w: "M20 14V62H80V108M80 14V34", s: "M18 30C54 0 96 38 58 60S26 112 86 102", d: "M44 10L88 60L44 110M22 38V82", k: "M50 12V108M50 36H90M50 84H12",
  };
  const WORD = {
    T: "M12 22H90M34 22V110M68 22V70", g: "M22 108C22 48 78 72 78 14M52 100H90", h: "M16 14V104H90M54 44a13 13 0 1 0 .1 0", a: "M12 104L44 66L26 48L70 12M80 78a10 10 0 1 0 .1 0",
    e: "M12 22C12 82 88 82 88 22M50 102H86", o: "M44 10V112M44 40L88 14M44 82L88 108", n: "M22 16L76 106M54 22H90", q: "M10 44C32 0 62 82 90 32M44 84a11 11 0 1 0 .1 0",
    I: "M30 12V72C30 116 82 116 82 72M12 42H48", U: "M16 40L50 110L84 40M42 14H90",
  };
  const DIG = { 1: "M16 40H70V8", 2: "M18 8C18 52 82 52 82 8", 3: "M12 42L36 8L60 42M80 42V22", 4: "M22 8V42H84M58 12V24", 5: "M14 30H86M34 10a7 7 0 1 0 .1 0" };
  const st = (d, w = 7.5) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const body = t => {
    if (t === "=") return st("M36 38V84M62 28V74", 8); if (t === "+") return st("M32 50L48 70L70 46", 8); if (t === ".") return st("M50 62v.1", 15);
    if (t[0] === "@") return st(DIG[t[1]]).replace("<path", `<path transform="translate(0 34)"`);
    if (t[0] === "#") return st("M4 60H96", 4) + (+t[1] ? st(DIG[t[1]]).replace("<path", `<path transform="translate(0 2)"`) : "") + (+t[2] ? st(DIG[t[2]]).replace("<path", `<path transform="translate(0 70)"`) : "");
    if (BIG[t[0]]) { const [d, x, y, k] = BIG[t[0]]; return st(d) + (t[1] ? `<g transform="translate(${x} ${y}) scale(${k}) translate(-50 -60)">${st(ROOT[t[1]], 13)}</g>` : ""); }
    return st(ROOT[t.toLowerCase()] && t !== t.toLowerCase() ? ROOT[t.toLowerCase()] : WORD[t]);
  };
  const cache = {};
  function src(t, flip) {
    if (t.startsWith("1|")) return oldImg(t.slice(2));
    const k = t + (flip ? "<" : ""); if (cache[k]) return cache[k];
    const s = body(t); return cache[k] = uri(flip ? `<g transform="matrix(-1 0 0 1 100 0)">${s}</g>` : s, /^[=+.]$/.test(t) ? "20 -4 60 128" : "-4 -4 108 128");
  }
  const img = (t, f) => `<img alt="" draggable="false" src="${src(t, f)}">`;
  const note = (g, k) => g.notes[k] || "";
  const glyph = (g, t, act = "word", flip = false) => `<button class="gl ${/^[=+.]$/.test(t) ? "sg" : ""}" data-a="${act}" data-c="${esc(t)}" aria-label="글자${note(g, t) ? ", 메모 " + esc(note(g, t)) : ""}">${img(t, flip)}<span>${esc(note(g, t))}</span></button>`;
  function line(g, l, ui) {
    const f = l[0] === "<";
    return `<div class="tw-line ${f ? "rtl" : ""}">${E.tokens(l).map(t => {
      if (t[0] !== "?") return glyph(g, t, "word", f);
      const i = +t[1]; return `<button class="tw-hole" data-a="hole" data-i="${i}" aria-pressed="${!g.opened && ui.hole === i}" aria-label="빈칸">${g.slots[i] ? img(g.slots[i], f) : ""}</button>`;
    }).join("")}</div>`;
  }
  const lines = (g, a, ui) => `<div class="tw-lines">${a.map(l => line(g, l, ui)).join("")}</div>`;

  /* ── 그림 ── */
  const D = "#10262a";
  const fish = (x, y, s = 1, c = "#7fb7c9") => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-11 0C-6 -8 5 -8 9 0C5 8 -6 8 -11 0Z" fill="${c}" stroke="${D}" stroke-width="1.6"/><path d="M8 0L15 -6V6Z" fill="${c}" stroke="${D}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="-6" cy="-1.5" r="1.3" fill="${D}"/></g>`;
  const loaf = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-10 6C-14 -8 14 -8 10 6Z" fill="#d99a4e" stroke="${D}" stroke-width="1.6"/><path d="M-4 -3l2 5M2 -3l2 5" stroke="#8a5524" stroke-width="1.6"/></g>`;
  const jar = (x, y, s = 1, lit = false) => `<g transform="translate(${x} ${y}) scale(${s})">${lit ? `<circle r="17" fill="#ffcf6b" opacity=".35"/>` : ""}<path d="M-6 -10H6L5 -6C12 -2 11 10 5 11H-5C-11 10 -12 -2 -5 -6Z" fill="${lit ? "#ffe2a0" : "#b9683f"}" stroke="${D}" stroke-width="1.6" stroke-linejoin="round"/>${lit ? `<path d="M0 8C-5 5 -3 0 0 -5C3 0 5 5 0 8Z" fill="#e2571f"/>` : ""}</g>`;
  const ICON = { F: fish, B: loaf, J: jar, Jr: (x, y, s) => jar(x, y, s, true) };
  const flame = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0C-13 -4 -11 -16 -4 -24C-3 -18 1 -18 1 -30C10 -22 14 -6 0 0Z" fill="#e2622a"/>`;
  const shop = (wallC, inner) => uri(`<rect width="160" height="118" fill="#8fc1bd"/><path d="M0 100H160V118H0Z" fill="#3f7f8c"/><path d="M0 107q10 -5 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0" fill="none" stroke="#9fd6d6" stroke-width="2"/><path d="M18 102V34L80 10L142 34V102Z" fill="${wallC}" stroke="${D}" stroke-width="3" stroke-linejoin="round"/><path d="M10 38L80 9L150 38" fill="none" stroke="#a5523a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="34" y="42" width="92" height="50" rx="3" fill="#1c3b40" stroke="${D}" stroke-width="2.5"/>${inner}<path d="M28 92H132V102H28Z" fill="#7a5638" stroke="${D}" stroke-width="2.5"/>`, "0 0 160 118");
  const SHOPS = [
    ["생선이 걸린 집", shop("#d9c9a0", `<path d="M34 50H126" stroke="#c9b58a" stroke-width="2"/>${[50, 72, 94, 114].map((x, i) => `<g transform="translate(${x} ${70 + i % 2 * 3}) rotate(-90)">${fish(0, 0, 1.15, i % 2 ? "#8fc6d6" : "#6fa9bd")}</g><path d="M${x} 50v5" stroke="#c9b58a" stroke-width="1.5"/>`).join("")}`)],
    ["빵이 쌓인 집", shop("#e4c79c", [[56, 84], [80, 84], [104, 84], [68, 71], [92, 71], [80, 58]].map(([x, y]) => loaf(x, y, 1.1)).join(""))],
    ["불이 타는 집", shop("#c9a58e", `<path d="M54 92V70a26 24 0 0 1 52 0V92Z" fill="#59302a" stroke="${D}" stroke-width="2"/>${flame(80, 91, 1.25)}${flame(66, 91, .8)}${flame(94, 91, .8)}`)],
    ["물이 드나드는 집", shop("#b9c9c0", `<rect x="35" y="66" width="90" height="26" fill="#3f8fa3"/><path d="M36 71q8 -6 16 0t16 0t16 0t16 0t16 0M36 82q8 -6 16 0t16 0t16 0t16 0t16 0" fill="none" stroke="#c3ecec" stroke-width="2.4"/>`)],
    ["글이 쌓인 집", shop("#cfc3b4", `<path d="M36 66H124M36 90H124" stroke="#c9b58a" stroke-width="2.5"/>${[40, 48, 57, 66, 80, 89, 97, 110].map((x, i) => `<rect x="${x}" y="${47 + i % 3}" width="7" height="${18 - i % 3}" fill="${["#c7583f", "#e0b04b", "#6f9f8c", "#d8d0bd"][i % 4]}" stroke="${D}" stroke-width="1.2"/>`).join("")}<path d="M56 72H104V88H56Z" fill="#f1e6cd" stroke="${D}" stroke-width="1.5"/><path d="M61 77H96M61 82H88" stroke="#5a4a3a" stroke-width="1.8" stroke-dasharray="4 2"/>`)],
  ];
  function dollPic(s) {
    const row = (k, y) => Array.from({ length: s.his[k] }, (_, i) => ICON[k](26 + i * 23, y, .92)).join("");
    let o = `<rect width="360" height="222" fill="#1b3c40"/><path d="M0 222V0H360V222" fill="none"/><path d="M8 10H214V160H8Z" fill="#2b2119" stroke="#6b4c30" stroke-width="5"/>${[47, 84, 121].map(y => `<path d="M10 ${y}H212" stroke="#6b4c30" stroke-width="5"/>`).join("")}${row("F", 33)}${row("B", 74)}${row("J", 106)}${row("Jr", 145)}`;
    // 인형
    o += `<circle cx="288" cy="70" r="60" fill="#ffcf7a" opacity=".1"/><path d="M250 176L262 112Q288 98 314 112L326 176Z" fill="#8c3f3a" stroke="${D}" stroke-width="3"/><path d="M288 108V176" stroke="#e0b04b" stroke-width="2.5" stroke-dasharray="2 7" stroke-linecap="round"/><circle cx="288" cy="74" r="30" fill="#e9dcc3" stroke="${D}" stroke-width="3"/><path d="M256 62Q288 26 320 62Q288 50 256 62Z" fill="#c9973f" stroke="${D}" stroke-width="3" stroke-linejoin="round"/><circle cx="277" cy="76" r="7" fill="#6fc3cf" stroke="${D}" stroke-width="2.5"/><circle cx="300" cy="76" r="7" fill="#6fc3cf" stroke="${D}" stroke-width="2.5"/><circle cx="278" cy="75" r="2.2" fill="${D}"/><circle cx="299" cy="75" r="2.2" fill="${D}"/><path d="M279 92H297M279 92v8M297 92v8" stroke="${D}" stroke-width="2.4"/><g stroke="#c9973f" stroke-width="4" fill="none"><path d="M328 128H342"/><circle cx="348" cy="121" r="6"/><circle cx="348" cy="135" r="6"/></g>`;
    o += `<path d="M0 172H360V222H0Z" fill="#7a5638" stroke="${D}" stroke-width="3"/><path d="M0 184H360" stroke="#5b3f28" stroke-width="2"/>`;
    if (s.deal) { const [k, n] = s.deal.want; o += `<ellipse cx="200" cy="203" rx="${Math.max(30, n * 12 + 14)}" ry="14" fill="#e9dcc3" opacity=".22"/>` + Array.from({ length: n }, (_, i) => ICON[k](200 + (i - (n - 1) / 2) * 24, 200, 1.05)).join("") + `<path d="M318 150Q300 176 288 186" stroke="#8c3f3a" stroke-width="13" fill="none" stroke-linecap="round"/><ellipse cx="284" cy="189" rx="13" ry="6" fill="#e9dcc3" stroke="${D}" stroke-width="2"/>`; }
    return uri(o, "0 0 360 222");
  }
  function basketPic(s) {
    const it = ["B", "F", "J", "Jr"].flatMap(k => Array(s.mine[k]).fill(k)), step = Math.min(30, 300 / Math.max(1, it.length));
    return uri(`<rect width="360" height="70" fill="#14292c"/><path d="M14 24H346L332 64H28Z" fill="#8a6a3c" stroke="${D}" stroke-width="3" stroke-linejoin="round"/><path d="M20 38H340M25 51H335" stroke="#6b4f2a" stroke-width="2" stroke-dasharray="9 5"/>${it.map((k, i) => ICON[k](180 + (i - (it.length - 1) / 2) * step, 24, 1.15)).join("")}`, "0 0 360 70");
  }
  const doorPic = g => uri(`<defs><radialGradient id="d"><stop stop-color="#ffe9a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><rect width="360" height="160" fill="#17302f"/><g stroke="#0e2021" stroke-width="2"><path d="M0 40H360M0 80H360M0 120H360M50 0V40M310 0V40M24 40V80M336 40V80M50 80V120M310 80V120"/></g>${g.opened ? `<circle cx="180" cy="84" r="130" fill="url(#d)"/>` : ""}<circle cx="180" cy="86" r="72" fill="#456a63" stroke="${D}" stroke-width="5"/><circle cx="180" cy="86" r="56" fill="none" stroke="#7fae9f" stroke-width="3"/><path d="M180 30V142M124 86H236M140 46L220 126M220 46L140 126" stroke="#355650" stroke-width="4"/><circle cx="180" cy="86" r="19" fill="${g.opened ? "#ffe9a8" : "#24413d"}" stroke="#7fae9f" stroke-width="3"/><path d="M180 78a5 5 0 0 1 3 9l3 9h-12l3-9a5 5 0 0 1 3-9z" fill="#0d1c1c"/><path d="M0 150H360V160H0Z" fill="#3f7f8c"/>`, "0 0 360 160");
  const book = c => uri(`<path d="M6 8H50Q58 8 58 16V74H14Q6 74 6 66Z" fill="${c}" stroke="${D}" stroke-width="3"/><path d="M14 74Q6 72 8 64H58" fill="none" stroke="#f1e6cd" stroke-width="4"/><path d="M18 22H46" stroke="#f1e6cd" stroke-width="3" opacity=".6"/>`, "0 0 64 82");
  const darkPic = uri(`<defs><radialGradient id="l"><stop stop-color="#ffcf6b" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf6b" stop-opacity="0"/></radialGradient></defs><rect width="360" height="110" fill="#070d0e"/><path d="M70 86H290V98H70Z" fill="#4a3524"/><circle cx="180" cy="62" r="105" fill="url(#l)"/>${jar(180, 68, 1.6, true)}<g stroke="${D}" stroke-width="2"><path d="M96 74h44v12h-44z" fill="#a8473a"/><path d="M212 74h40v12h-40z" fill="#3f7f8c"/><path d="M218 62h38v12h-38z" fill="#7f8f4a"/></g>`, "0 0 360 110");
  const letterPic = uri(`<rect width="360" height="96" fill="#1b3c40"/><path d="M0 74q15 -8 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V96H0Z" fill="#3f7f8c"/><g transform="rotate(-4 180 48)"><path d="M110 16H250V80H110Z" fill="#efe3c6" stroke="${D}" stroke-width="3"/><path d="M110 16L180 54L250 16" fill="none" stroke="${D}" stroke-width="3"/><circle cx="180" cy="52" r="9" fill="#a8473a"/></g><path d="M118 74q12 -7 24 0t24 0t24 0t24 0t24 0" fill="none" stroke="#9fd6d6" stroke-width="3"/>`, "0 0 360 96");

  /* ── 장소 ── */
  const PLACES = [["street", "거리"], ["bridge", "다리"], ["sum", "셈 벽"], ["stele", "비석"], ["doll", "장수"], ["letter", "편지"], ["dark", "골방"], ["door", "큰 문"], ["book", "수첩"], ["hint", "힌트"]];
  const LEAD = {
    street: "계단 끝에 물길이 흐르는 거리가 나온다. 다섯 집이 나란히 서 있고, 집마다 간판이 하나씩 달려 있다. 사람은 아무도 없다.",
    bridge: "물길을 건너는 돌다리. 난간을 따라 짧은 글이 새겨져 있다.",
    sum: "아이들이 셈을 배우던 벽이다.",
    stele: "거리 한복판의 비석. 윗줄은 1층에서 보던 문자이고, 아랫줄은 이 층의 문자다. 같은 말을 두 번 적어 둔 듯하다.",
    doll: "가게를 지키는 태엽 인형. 아직 움직인다! 우리가 다가가자 이렇게 말했다.",
    letter: "다리 밑에서 건져 올린 편지. 누가 누구에게 보냈는지는 적혀 있지 않다.",
    dark: "가게 뒤의 캄캄한 골방. 등불을 비추자 책상 위에 일기장 세 권이 드러난다. 주인의 이름은 어디에도 없다.",
    door: "위층으로 가는 둥근 문. 열쇠 구멍만 덩그러니 있다. 글에 빈칸이 셋 있고, 옆에 우리말로 긁어 놓은 흔적이 있다. “알아내는 사람만 찾을 수 있다. 하나는 셀 수 있는 것이다.”",
  };
  const fresh = () => ({ box: null, in: null, hi: 0, lo: 0 });
  const codeOf = m => m.hi || m.lo ? `#${m.hi}${m.lo}` : m.box ? m.box + (m.in || "") : m.in ? m.in.toUpperCase() : null;
  function maker(g, ui, goal) {
    const m = ui.mk, c = codeOf(m), key = (a, v, t, on, label) => `<button class="tw-key" data-a="${a}" data-v="${v}" aria-pressed="${on}" aria-label="${label}">${img(t)}</button>`;
    return `<div class="tw-make"><div class="tw-made"><div class="box">${c ? img(c) : ""}</div><button class="duo-btn primary" data-a="usemade" ${c ? "" : "disabled"}><b>이 글자 끼우기</b><span>${goal}</span></button></div>
      <p class="tw-lead">글자 만들기: 큰 글자와 작은 글자</p><div class="tw-keys k10">${[...E.BOX].map(b => key("mbox", b, b, m.box === b, "큰 글자")).join("")}${[...E.IN].map(r => key("min", r, r.toUpperCase(), m.in === r, "작은 글자")).join("")}</div>
      <p class="tw-lead">숫자 만들기: 금 위와 금 아래</p><div class="tw-keys k10">${[1, 2, 3, 4, 5].map(n => key("mhi", n, `#${n}0`, m.hi === n, "금 위")).join("")}${[1, 2, 3, 4, 5].map(n => key("mlo", n, `#0${n}`, m.lo === n, "금 아래")).join("")}</div>
      <button class="duo-pill" data-a="mclear" style="align-self:flex-end">지우기</button></div>
      <h3 class="tw-h">지금까지 본 글자</h3><div class="tw-grid">${E.known(g).map(t => glyph(g, t, "put")).join("")}</div>`;
  }
  const slots = (g, ui, n, list, act) => `<div class="tw-slots ${n > 4 ? "many" : ""}">${Array.from({ length: n }, (_, i) => `<button class="tw-slot" data-a="${act}" data-i="${i}" aria-pressed="${list.length === i}" aria-label="${i + 1}번째 칸">${list[i] ? img(list[i]) + `<span>${esc(note(g, list[i]))}</span>` : ""}</button>`).join("")}</div>`;
  const said = (g, h) => `<div>${h.w.length ? `<small>우리</small><div class="tw-words">${h.w.map(w => glyph(g, w)).join("")}</div>` : ""}${h.r ? `<small>인형</small><div class="tw-words">${E.tokens(h.r).map(w => glyph(g, w)).join("")}</div>` : ""}<p>${esc(h.t)}</p></div>`;

  return {
    src, places: PLACES,
    init(ui) { ui.at = "street"; ui.words = []; ui.mk = fresh(); ui.hole = 0; ui.end = []; ui.hintArm = false; },
    locked: (g, k) => !E.open(g, k),
    title: k => (PLACES.find(p => p[0] === k) || [])[1],
    result(g) {
      const end = g.ending === "go" ? "우리가 말한 집으로 달려가 재를 헤치자, 항아리 하나가 나온다. 안에는 열쇠가 들어 있다. 문이 둥글게 말려 들어가고 위로 가는 계단이 나타난다. 뒤에서 인형이 끼릭끼릭 손을 흔든다. 계단 위쪽에서, 누군가의 노랫소리가 들린다."
        : "열쇠는 말한 집의 재 속, 항아리 안에 있었다. 문은 열렸지만 우리는 돌아서서 거리로 내려간다. 다섯 집에 하나씩 불을 켜자 물길이 환해지고, 인형이 아주 오랜만에 가게 문을 연다. 그 밤, 열린 문 너머 위층에서 노랫소리가 흘러 내려온다.";
      return { title: "2층 해독 완료!", html: `<p style="line-height:1.75">${end}</p><table class="duo-table"><tbody><tr><td>걸린 시간</td><td class="num">${timeText(g.end - g.start)}</td></tr><tr><td>말하고 답한 횟수</td><td class="num">${g.used}번</td></tr><tr><td>큰 문에 틀린 답</td><td class="num">${g.fails}번</td></tr><tr><td>연 힌트</td><td class="num">${g.hints}개</td></tr></tbody></table><p class="sub">마지막에 다른 말을 했다면 다른 끝을 봤을 거예요.</p>` };
    },
    body(g, ui, spect) {
      const k = ui.at, lead = LEAD[k] ? `<p class="tw-lead">${LEAD[k]}</p>` : "", T = E.TEXT;
      if (k === "street") return `${lead}<div class="tw-murals">${SHOPS.map(([alt, s], i) => `<div class="tw-shop"><img class="tw-pic" alt="${alt}" src="${s}">${glyph(g, T.street[i])}</div>`).join("")}</div>`;
      if (k === "bridge" || k === "sum") return lead + lines(g, T[k]);
      if (k === "letter") return `<img class="tw-pic" alt="물에 젖은 편지" src="${letterPic}">${lead}${lines(g, T.letter)}`;
      if (k === "stele") return `${lead}<div class="tw-lines">${E.OLD.map((o, i) => `<div class="tw-pair"><div class="tw-line old">${o.split(" ").map(t => glyph(g, "1|" + t)).join("")}</div>${line(g, T.stele[i])}</div>`).join("")}</div>
        <button class="duo-btn" data-a="oldmean"><b>${ui.oldArm ? "정말 볼까요? 한 번 더 누르기" : "1층 글자 뜻 보기"}</b><span>1층을 깬 사람만 누르세요. 비석 윗줄에 나온 글자의 뜻이에요</span></button>`;
      if (k === "dark") return `<img class="tw-pic" alt="등불이 놓인 어두운 방" src="${darkPic}">${lead}${T.dark.map((d, i) => `<div class="tw-book"><img alt="" src="${book(["#a8473a", "#3f7f8c", "#7f8f4a"][i])}"><b>${["붉은", "푸른", "풀빛"][i]} 일기장</b></div>${lines(g, d)}`).join("")}`;
      if (k === "doll") {
        const s = g.shop, h = g.hist.slice().reverse();
        return `<img class="tw-pic" alt="가게를 지키는 인형과 선반" src="${dollPic(s)}"><div><h3 class="tw-h" style="margin:0 0 6px">우리 바구니</h3><img class="tw-pic" alt="바구니: 빵 ${s.mine.B}, 물고기 ${s.mine.F}, 항아리 ${s.mine.J}, 등불 ${s.mine.Jr}" src="${basketPic(s)}"></div>
          ${h.length ? `<div class="tw-said">${said(g, h[0])}</div>` : ""}
          ${spect ? "" : `<h3 class="tw-h">인형에게 말하기</h3>${slots(g, ui, E.SLOTS, ui.words, "unword")}<div class="duo-row"><button class="duo-btn" data-a="reset"><b>물건 되돌리기</b><span>처음 모습으로</span></button><button class="duo-btn primary" data-a="say" ${ui.words.length ? "" : "disabled"}><b>말하기</b><span>왼쪽 칸부터 읽어요</span></button></div>`}
          <h3 class="tw-h">인형이 처음 한 말</h3>${lead}${lines(g, T.doll)}<h3 class="tw-h">벽에 붙은 값표</h3>${lines(g, T.price)}
          ${spect ? "" : maker(g, ui, "말할 칸에 들어가요")}${h.length > 1 ? `<h3 class="tw-h">나눈 말</h3><div class="tw-said">${h.slice(1).map(x => said(g, x)).join("")}</div>` : ""}`;
      }
      if (k === "door") {
        let o = `<img class="tw-pic" alt="둥근 문" src="${doorPic(g)}">${lead}${lines(g, T.door, ui)}`;
        if (g.opened) o += `<p class="tw-lead">세 글자가 빛나더니 문 아래쪽에 새 글이 떠오른다. <b style="color:var(--fg)">문이 묻는다. 글자 두 개로 대답해 보자.</b></p>${lines(g, T.last)}${spect ? "" : `${slots(g, ui, 2, ui.end, "unend")}<button class="duo-btn primary" data-a="end" ${ui.end.length === 2 ? "" : "disabled"}><b>문에게 말하기</b><span>이 말로 2층이 끝나요. 둘이 정하고 누르세요</span></button>${maker(g, ui, "대답할 칸에 들어가요")}`}`;
        else if (!spect) o += `${g.fails ? `<p class="tw-lead">문은 지금까지 ${g.fails}번 조용했다.</p>` : ""}<button class="duo-btn primary" data-a="answer" ${g.slots.every(Boolean) ? "" : "disabled"}><b>세 글자로 답하기</b><span>셋 다 맞아야 열리고, 몇 개 틀렸는지는 안 알려줘요</span></button>${maker(g, ui, "고른 빈칸에 들어가요")}`;
        return o;
      }
      if (k === "book") {
        const ks = E.known(g), grid = a => `<div class="tw-grid">${a.map(t => glyph(g, t)).join("")}</div>`;
        return `<p class="tw-lead">글자를 누르면 뜻을 적을 수 있어요. 적은 뜻은 모두에게 보이고, 새겨진 글 아래에도 나와요. 맞았는지는 아무도 알려 주지 않아요.</p>
          <h3 class="tw-h">글자 ${ks.length}개 · 메모 ${ks.filter(t => note(g, t)).length}개</h3>${grid(ks)}<h3 class="tw-h">이음표</h3>${grid(["=", "+", "."])}<h3 class="tw-h">숫자 부품</h3>${grid(["@1", "@2", "@3", "@4", "@5"])}`;
      }
      return "";
    },
    click(a, el, ctx) {                                    // true = 처리했으니 다시 그리면 돼요
      const g = ctx.g, ui = ctx.ui, m = ui.mk, i = +el.dataset.i, v = el.dataset.v;
      const put = t => {
        if (!E.isWord(t)) return false;
        if (ui.at === "doll") { if (ui.words.length >= E.SLOTS) { ctx.toast("칸이 가득 찼어요. 칸을 누르면 빠져요"); return false; } ui.words.push(t); return true; }
        if (g.opened) { if (ui.end.length >= 2) { ctx.toast("칸이 가득 찼어요. 칸을 누르면 빠져요"); return false; } ui.end.push(t); return true; }
        ctx.act({ type: "slot", i: ui.hole, w: t }); const next = [0, 1, 2].find(x => !ctx.g.slots[x] && x !== ui.hole); if (next != null) ui.hole = next; return true;
      };
      if (a === "put") put(el.dataset.c);
      else if (a === "usemade") { const c = codeOf(m); if (c && put(c)) ui.mk = fresh(); }
      else if (a === "mbox") { m.hi = m.lo = 0; m.box = m.box === v ? null : v; }
      else if (a === "min") { m.hi = m.lo = 0; m.in = m.in === v ? null : v; }
      else if (a === "mhi" || a === "mlo") { m.box = m.in = null; const s = a === "mhi" ? "hi" : "lo"; m[s] = m[s] === +v ? 0 : +v; }
      else if (a === "mclear") ui.mk = fresh();
      else if (a === "unword") { if (i < ui.words.length) ui.words.splice(i, 1); }
      else if (a === "unend") { if (i < ui.end.length) ui.end.splice(i, 1); }
      else if (a === "end") { const w = ui.end.join(" "); if (w !== "I a" && w !== "I h") ctx.toast("문이 알아듣지 못한 듯하다"); ctx.act({ type: "end", w: ui.end.slice() }); }
      else if (a === "oldmean") {
        if (!ui.oldArm) { ui.oldArm = true; return true; }
        ui.oldArm = false; ctx.sheet(`<h2>1층 글자 뜻</h2><div class="tw-grid">${Object.entries(E.OLD_MEAN).map(([k, t]) => `<div class="gl"><img alt="" src="${oldImg(k)}"><span>${t}</span></div>`).join("")}</div>`, { label: "1층 글자 뜻", keep: true });
      } else return false;
      return true;
    },
    changed(prev, g, ctx) {
      if (g.lit && !prev.lit) ctx.toast("등불을 얻었어요! 골방을 비출 수 있어요");
      else if (g.opened && !prev.opened) { ctx.toast("큰 문의 글자가 빛나요!"); ctx.ui.mk = fresh(); }
      else if (g.fails > prev.fails) ctx.toast("문은 조용하다. 어딘가 틀렸다");
      else if (g.used > prev.used && !g.opened && ctx.ui.at !== "doll") ctx.toast("누군가 인형과 이야기했어요");
    },
  };
};
})();
