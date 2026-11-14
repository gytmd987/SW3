/* Duo — shared shell for the two-player games on this site.
 *
 * A game page calls Duo(game) with:
 *   id, title, mark (hero HTML), tagline, rules (HTML)
 *   options       [{id, label, choices:[{v, label}], def}]  lobby settings
 *   setup(players, opts, env) -> g            env = {prev}
 *   apply(g, seat, action, env) -> g | null   pure move reducer; null = illegal
 *   render(ctx) -> HTML                       the table
 *   onClick(el, ctx)                          for elements with data-a="…"
 *   mounted(root, ctx) (optional)             after each render (drag & drop etc.)
 *   holdRender() -> bool (optional)           true while a drag is in progress; redraws wait
 *                                             until the game calls ctx.flush()
 *   changed(prev, g, ctx) (optional)          after a new state arrives (animations)
 *   result(g, ctx) -> {title, html} | null    game over summary
 *   solo (optional)                           true = the lobby offers "혼자 연습"; setup gets env.solo,
 *                                             the game runs on this phone only with one player
 *   players (optional)                        allowed player counts, e.g. [2, 3, 4]; default [2].
 *                                             setup gets one entry per seat; seat numbers are 0..n-1
 *
 * Online play: there is one table per game. Every page posts its messages to a "mailbox"
 * (a topic on public MQTT servers) and reads the others' from it, so no direct phone-to-phone
 * connection is needed. One page is the "host". Guests send their moves as actions; the host
 * applies them and sends everyone the whole state. Every page keeps the state in
 * localStorage, so if the host leaves, another page takes the table over and the game
 * goes on.
 */
(function () {
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const rnd = n => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; } catch (e) { return Math.floor(Math.random() * n); } };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
// 받침 여부로 조사 고르기: josa("지우","이","가") → "지우가"
const josa = (w, a, b) => { w = String(w); const ch = w.charCodeAt(w.length - 1); if (ch < 0xac00 || ch > 0xd7a3) return w + a; return w + (((ch - 0xac00) % 28) ? a : b); };
let toastTimer;
function toast(msg) {
  let t = $(".duo-toast");
  if (!t) { t = document.createElement("div"); t.className = "duo-toast"; t.setAttribute("role", "status"); document.body.appendChild(t); }
  t.textContent = msg; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 2600);
}
window.DuoUtil = { $, esc, clone, rnd, shuffle, store, josa, toast };

const params = new URLSearchParams(location.search);

window.Duo = function (game) {
  const K = k => "duo-" + game.id + "-" + k;
  const PLAYERS = (game.players || [2]).slice().sort((a, b) => a - b);
  const countLabel = () => PLAYERS.length === 1 ? PLAYERS[0] + "명" : PLAYERS[PLAYERS.length - 1] - PLAYERS[0] === PLAYERS.length - 1 ? `${PLAYERS[0]}~${PLAYERS[PLAYERS.length - 1]}명` : PLAYERS.join("명이나 ") + "명";
  const defaults = {};
  (game.options || []).forEach(o => { defaults[o.id] = o.def; });

  const ui = {
    name: store.get("duo-name", "") || store.get("hanabi-name", ""),
    myId: (() => { let id = store.get("hanabi-id", null); if (!id) { id = "p" + Date.now().toString(36) + rnd(1e9).toString(36); store.set("hanabi-id", id); } return id; })(),
    net: window.RTCPeerConnection ? "peer" : null,
    room: null, isHost: false, conn: null, peerStatus: "idle",
    pending: [], aid: 0, lastByEp: {},
    inSolo: false, solo: game.solo ? store.get(K("solo"), null) : null,
    online: null,
    sheet: null, armed: null, error: "",
    opts: Object.assign({}, defaults, store.get(K("opts"), {})),
    g: {},                          // per-game transient UI state (selection etc.)
  };

  /* ───── state helpers ───── */
  const current = () => (ui.inSolo ? ui.solo : ui.online);
  const names = s => (s && s.players ? s.players.map(p => p.name) : ["", ""]);
  function mySeat(s) {
    if (!s || !s.players) return -1;
    return s.players.findIndex(p => p.id === ui.myId);
  }
  function env(s) { return { players: s ? s.players : [], names: names(s) }; }

  const saveState = () => { if (ui.room) store.set(K("room-main"), ui.online); };
  function setState(next) {
    const prev = current();
    ui.online = next; saveState();
    sendSync();
    afterChange(prev, next);
  }
  function afterChange(prev, next) {
    if (ui.sheet && ui.sheet.kind === "game" && prev && next && prev.seq !== next.seq && !ui.sheet.keep) ui.sheet = null;
    render();
    if (next !== current()) return;                    // 혼자 연습 중에 온 온라인 상태 → 애니메이션은 생략
    if (game.changed && prev && next && prev.game && next.game && prev.seq !== next.seq && next.status === "playing") {
      try { game.changed(prev.game, next.game, ctxFor(next)); } catch (e) { console.error(e); }
    }
  }

  /* moves
   손님의 행동은 번호(aid)를 붙여 방장에게 보내고, 방장이 "aid까지 받았다(ack)"고 알려 줄 때까지
   2초마다 다시 보낸다. 방장은 이미 처리한 번호는 다시 처리하지 않는다. 메시지가 중간에
   사라져도 결국 한 번만 반영된다. */
  function act(action) {
    const s = current();
    if (!s || s.status !== "playing") return false;
    const seat = mySeat(s);
    if (seat < 0) return false;
    let g2 = null;
    try { g2 = game.apply(clone(s.game), seat, action, env(s)); } catch (e) { console.error(e); }
    if (!g2) return false;
    if (ui.inSolo) { const next = Object.assign({}, s, { game: g2, seq: s.seq + 1 }); ui.solo = next; store.set(K("solo"), next); afterChange(s, next); return true; }
    if (!ui.isHost) {
      if (!ui.conn) { toast("방장과 연결이 끊겨 있어요. 다시 연결되면 해 주세요."); return false; }
      queue({ kind: "act", action });
      // 화면에는 바로 반영하고, 방장이 보낸 상태가 오면 그걸로 맞춘다
      const next = Object.assign({}, s, { game: g2, seq: s.seq + 1 });
      ui.online = next; saveState(); afterChange(s, next);
    } else setState(Object.assign({}, s, { game: g2, seq: s.seq + 1 }));
    return true;
  }
  function hostApply(seat, action) {
    const s = ui.online;
    let g2 = null;
    if (s && s.status === "playing" && seat >= 0) { try { g2 = game.apply(clone(s.game), seat, action, env(s)); } catch (e) { console.error(e); } }
    if (g2) setState(Object.assign({}, s, { game: g2, seq: s.seq + 1 }));
    else sendSync();                                   // 받아들일 수 없는 행동이면 지금 상태로 되돌려 준다
  }

  /* lobby commands: start / again / lobby / opts */
  function command(cmd, arg) {
    if (ui.inSolo) { soloCommand(cmd); return; }
    if (!ui.isHost) { if (!ui.conn) { toast("방장과 연결이 끊겨 있어요"); return; } queue({ kind: "cmd", cmd, arg }); return; }
    runCommand(cmd, arg);
  }
  function runCommand(cmd, arg) {
    const s = current();
    if (!s) return;
    const n = clone(s);
    n.seq = s.seq + 1;
    if (cmd === "start" || cmd === "again") {
      if (!n.players || !PLAYERS.includes(n.players.length)) { sendSync(); return; }
      n.status = "playing";
      n.game = game.setup(n.players, n.opts || ui.opts, { prev: cmd === "again" ? s.game : null });
      ui.g = {};
    } else if (cmd === "lobby") { n.status = "lobby"; n.game = null; }
    else if (cmd === "opts") { if (n.status !== "lobby") return; n.opts = Object.assign({}, n.opts, arg); }
    else { sendSync(); return; }
    ui.sheet = null;
    setState(n);
  }

  /* ───── one table per game: a mailbox on public MQTT servers ─────
     폰끼리 직접 연결하지 않아요. 모든 폰이 인터넷의 "우체통"(공용 MQTT 서버의 주제 하나)에
     편지를 넣고, 거기서 다른 폰들의 편지를 받아요. 통신사·와이파이가 들어오는 연결을 막아도
     나가는 연결만 쓰니까 어디서든 돼요. 서버 하나가 느리거나 죽어도 되도록 같은 편지를 여러
     서버에 동시에 넣고, 받는 쪽은 겹친 편지를 하나만 써요.
     모든 폰은 1.5초마다 "여기 있어요"(here)를 알려요. 살아 있는 폰들 중 번호(myId+inst)가
     가장 작은 폰이 방장이고, 나머지는 손님이에요. 손님은 방장에게만 행동을 보내고, 방장은
     모두에게 상태를 보내요. 2~4명이 같은 방식으로 돼요. */
  const TOPIC = "gytmd987-sw3/v2/" + game.id + (params.get("table") ? "-" + params.get("table").replace(/[^a-z0-9]/gi, "") : "");
  const BROKERS = params.get("mqtt") ? params.get("mqtt").split(",") : [
    "wss://broker.emqx.io:8084/mqtt",
    "wss://broker.hivemq.com:8884/mqtt",
    "wss://test.mosquitto.org:8081/mqtt",
    "wss://mqtt.eclipseprojects.io:443/mqtt",                  // 일반 웹 포트(443) — 다른 포트를 막는 망에서도 통해요
  ];
  const ROOM = "main";
  const RK = k => K("room-" + ROOM + (k ? "-" + k : ""));
  ui.inst = "i" + Date.now().toString(36) + rnd(1e9).toString(36);   // 이 페이지(탭) 한 번의 번호
  ui.clients = []; ui.mailN = 0; ui.seen = new Set(); ui.seenQ = []; ui.byed = new Set();
  ui.peers = new Map();                                        // inst → {inst, uid, name, lastRx, away, t0}
  ui.hostInst = null;
  function loadMqttLib() {
    if (window.mqtt) return Promise.resolve();
    const tryLoad = src => new Promise((res, rej) => { const sc = document.createElement("script"); sc.src = src; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
    return tryLoad("../vendor/mqtt.min.js").catch(() => tryLoad("https://unpkg.com/mqtt@5.16.1/dist/mqtt.min.js"));
  }
  function lobbyState() { return { v: 1, status: "lobby", players: [{ id: ui.myId, name: ui.name }], opts: Object.assign({}, ui.opts), seq: 1, game: null }; }

  async function join() {
    ui.room = ROOM; ui.error = "";
    ui.online = store.get(RK(), null);
    ui.peerStatus = "opening"; render();
    try { await loadMqttLib(); } catch (e) { ui.peerStatus = "error"; ui.error = "연결 모듈을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요."; render(); return; }
    openMail();
  }
  function becomeHost() {
    ui.isHost = true; ui.roled = true;
    ui.pending = []; store.set(RK("pend"), []);                 // 내 행동은 이미 내 상태에 들어 있다
    ui.lastByEp = store.get(RK("lastmap"), {});
    let st = store.get(RK(), null) || ui.online;
    if (!st) st = lobbyState();
    ui.online = st; saveState();
    refreshLobby();
    render();
  }
  function becomeGuest() {
    ui.isHost = false; ui.roled = true;
    ui.pending = store.get(RK("pend"), []);
    ui.aid = store.get(RK("aid"), 0);
    ui.ep = store.get(RK("myep"), null);
    if (!ui.ep) { ui.ep = "e" + Date.now().toString(36) + rnd(1e6).toString(36); store.set(RK("myep"), ui.ep); store.set(RK("aid"), 0); ui.aid = 0; }
  }
  const dbg = params.get("debug") ? (...a) => console.log("[duo]", ...a) : () => {};
  const upCount = () => ui.clients.filter(c => c.connected).length;
  const alive = () => [...ui.peers.values()];
  window.__duoIds = () => ({ inst: ui.inst, host: ui.isHost, status: ui.peerStatus, up: upCount(), peers: alive().map(p => p.name), hostInst: ui.hostInst });

  function openMail() {
    closeMail();
    BROKERS.forEach((url, i) => {
      let c;   // clientId는 20자: MQTT 3.1.1 서버가 반드시 받아 주는 길이(23자 이하)
      try { c = mqtt.connect(url, { clientId: ("sw" + i + rnd(1e9).toString(36) + rnd(1e9).toString(36)).slice(0, 20), clean: true, keepalive: 20, reconnectPeriod: 2500, connectTimeout: 8000, protocolVersion: 4 }); } catch (e) { return; }
      ui.clients.push(c);
      c.on("connect", () => {
        dbg("up", url);
        c._err = ""; c._ok = true;
        c.subscribe(TOPIC, { qos: 0 });
        if (!ui.upT) ui.upT = Date.now();
        if (ui.peerStatus === "opening" || ui.peerStatus === "lost") { ui.peerStatus = "waiting"; relink(); render(); }
        sayHere();
      });
      c.on("message", (topic, payload) => { let env; try { env = JSON.parse(payload.toString()); } catch (e) { return; } onMail(env); });
      c.on("close", () => { if (!upCount() && ui.room && ui.peerStatus !== "error") { ui.peerStatus = "lost"; paintConn(); } });
      c.on("error", e => { c._err = String((e && e.message) || e || "오류").slice(0, 60); });
    });
  }
  function closeMail() { ui.clients.forEach(c => { try { c.end(true); } catch (e) {} }); ui.clients = []; }
  // 편지 넣기: 연결된 서버 전부에. to가 있으면 그 페이지만 읽어요.
  function pub(m, to) {
    if (ui.leaving) return false;
    if ((DROP && Math.random() < DROP) || window.__duoStall) return false;
    if (document.hidden) m = Object.assign({ away: 1 }, m);      // 다른 앱에 가 있는 동안 보내는 건 "자리 비움" 표시를 달아요
    const env = { s: ui.inst, u: ui.myId, n: ++ui.mailN, m };
    if (to) env.to = to;
    const data = JSON.stringify(env);
    let ok = false;
    ui.clients.forEach(c => { if (c.connected) { try { c.publish(TOPIC, data, { qos: 0 }); ok = true; } catch (e) {} } });
    return ok;
  }
  const sayHere = () => pub({ t: "here", name: ui.name, seq: seqOf(), host: ui.isHost && ui.roled ? 1 : 0 });
  const keyOf = (uid, inst) => uid + inst;
  function onMail(env) {
    if (!env || typeof env !== "object" || env.s === ui.inst || !env.m) return;
    if (env.to && env.to !== ui.inst) return;
    const key = env.s + ":" + env.n;                           // 여러 서버에서 같은 편지가 와요 → 한 번만
    if (ui.seen.has(key)) return;
    ui.seen.add(key); ui.seenQ.push(key); if (ui.seenQ.length > 1500) ui.seen.delete(ui.seenQ.shift());
    if (window.__duoStall || ui.byed.has(env.s)) return;      // 떠난다고 한 페이지의 늦은 편지는 무시
    const m = env.m, now = Date.now();
    if (m.t === "bye") { ui.byed.add(env.s); if (env.s === ui.hostInst) ui.byeHost = true; if (ui.peers.delete(env.s)) relink(); return; }
    let p = ui.peers.get(env.s), fresh = false;
    if (!p) { p = { inst: env.s, uid: env.u, name: "", lastRx: now, away: false, t0: now }; ui.peers.set(env.s, p); fresh = true; }
    p.lastRx = now;
    if (m.name) p.name = String(m.name).slice(0, 12);
    const away = !!(m.t === "away" || m.away);
    if (away !== p.away) { p.away = away; paintConn(); }
    if (fresh) { dbg("peer", env.s, p.name); sayHere(); relink(); }
    else if (m.t === "here" && ui.isHost && m.name && ui.online && ui.online.status !== "playing") refreshLobby();
    if (m.t === "here") {
      // 방장은 상태 번호가 다른 손님에게 바로 상태를 보내요. 손님은 방장 번호가 다르면 다시 달라고 해요.
      if (ui.isHost && m.seq !== seqOf()) sendSync();
      else if (!ui.isHost && env.s === ui.hostInst && !ui.pending.length && m.seq !== seqOf()) send({ t: "need" });
      return;
    }
    if (m.t === "away") return;
    onMsg(m, env);
  }
  // 살아 있는 폰들로 방장을 다시 정해요
  function relink() {
    const now = Date.now();
    let best = keyOf(ui.myId, ui.inst), host = null;
    alive().forEach(p => { const k = keyOf(p.uid, p.inst); if (k < best) { best = k; host = p.inst; } });
    const was = ui.hostInst, wasHost = ui.isHost && ui.roled;
    ui.hostInst = host;
    if (!host) {
      if (!wasHost && (alive().length || !ui.roled || ui.byeHost || now - (ui.goneT || 0) > 15000 || !ui.online)) { ui.byeHost = false; becomeHost(); }
      else if (wasHost) refreshLobby();
    } else if (wasHost || !ui.roled) becomeGuest();
    if (host && host !== was) sayHello();
    ui.conn = host ? { inst: host } : alive().length ? { inst: "*" } : null;
    ui.peerStatus = !upCount() ? "lost" : ui.conn ? "connected" : ui.isHost ? "waiting" : "lost";
    render();
  }
  function sayHello() {
    if (!ui.hostInst) return;
    pub({ t: "hello", id: ui.myId, name: ui.name, state: ui.online, seq: seqOf() }, ui.hostInst);
    flushPending();
  }
  // 방장: 대기 화면이면 지금 들어와 있는 사람들로 자리를 채워요 (들어온 순서, 최대 인원까지)
  function refreshLobby() {
    if (!ui.isHost || !ui.online || ui.online.status === "playing") return;
    const s = ui.online, maxN = Math.max(...PLAYERS);
    const here = new Map([[ui.myId, ui.name]]);
    alive().sort((a, b) => a.t0 - b.t0).forEach(p => { if (!here.has(p.uid) && p.name) here.set(p.uid, p.name); });
    const want = [];
    s.players.forEach(p => { if (here.has(p.id)) want.push({ id: p.id, name: here.get(p.id) }); });
    here.forEach((name, id) => { if (!want.some(p => p.id === id)) want.push({ id, name }); });
    if (want[0].id !== ui.myId) { const i = want.findIndex(p => p.id === ui.myId); want.unshift(want.splice(i, 1)[0]); }
    const next = want.slice(0, maxN);
    if (JSON.stringify(next) === JSON.stringify(s.players)) return;
    setState(Object.assign(clone(s), { players: next, seq: s.seq + 1 }));
  }
  const DROP = +(params.get("droptest") || 0);          // 시험용: 메시지를 일부러 이 비율만큼 버린다
  // 손님은 방장에게, 방장은 모두에게
  function send(m) {
    if (ui.isHost) return alive().length ? pub(m) : false;
    return ui.hostInst ? pub(m, ui.hostInst) : false;
  }
  const seqOf = () => (ui.online ? ui.online.seq : 0);

  /* 손님 쪽: 아직 방장이 확인하지 않은 행동 */
  const pendKey = () => RK("pend");
  function queue(item) {
    ui.aid = (ui.aid || store.get(RK("aid"), 0)) + 1;
    store.set(RK("aid"), ui.aid);
    item.aid = ui.aid;
    ui.pending.push(item); store.set(pendKey(), ui.pending);
    sendItem(item);
  }
  // ep: 이 손님 브라우저의 번호 묶음. 손님이 기록을 잃고 번호를 1부터 다시 세면 방장도 처음부터 센다.
  function sendItem(it) { send(it.kind === "act" ? { t: "act", ep: ui.ep, aid: it.aid, action: it.action } : { t: "cmd", ep: ui.ep, aid: it.aid, cmd: it.cmd, arg: it.arg }); }
  function flushPending() { ui.pending.forEach(sendItem); }
  function prune(acks) {
    const ack = acks && typeof acks === "object" ? acks[ui.ep] : undefined;
    if (typeof ack !== "number") return;
    const before = ui.pending.length;
    ui.pending = ui.pending.filter(it => it.aid > ack);
    if (ui.pending.length !== before) store.set(pendKey(), ui.pending);
  }

  /* 방장 쪽: 손님마다(ep) 행동을 어디까지 처리했는지 */
  function sendSync() { send({ t: "sync", state: ui.online, acks: ui.lastByEp || {} }); }

  function adopt(st) {
    // 손님만 쓴다: 방장 상태가 기준이다. 아직 확인 안 된 내 행동이 있으면 그게 반영된 상태를 기다린다.
    if (!st || typeof st !== "object" || typeof st.seq !== "number") return false;
    if (ui.pending.length) return false;
    const cur = ui.online;
    if (cur && JSON.stringify(st) === JSON.stringify(cur)) return false;
    ui.online = clone(st); saveState();
    if (ui.peerStatus === "full" && mySeat(ui.online) >= 0) ui.peerStatus = "connected";
    afterChange(cur, ui.online);
    return true;
  }
  function onMsg(m, env) {
    if (!m || typeof m !== "object") return;
    if (ui.isHost) {
      if (m.t === "hello") {
        // 손님이 그동안 판을 이어 갔다면 그쪽 상태가 더 새것이다
        if (m.state && typeof m.state.seq === "number" && m.state.status === "playing" && (!ui.online || m.state.seq > ui.online.seq)) {
          const prev = ui.online; ui.online = clone(m.state); saveState(); afterChange(prev, ui.online);
        }
        if (!ui.online) { ui.online = lobbyState(); saveState(); }
        const p = ui.peers.get(env.s); if (p && m.name) p.name = String(m.name).slice(0, 12);
        if (ui.online.status !== "playing") refreshLobby();
        else if (mySeatOf(ui.online, env.u) < 0) pub({ t: "full", seq: ui.online.seq }, env.s);
        sendSync();
      } else if (m.t === "act" || m.t === "cmd") {
        const map = ui.lastByEp = ui.lastByEp || {};
        if (typeof m.aid !== "number" || !m.ep || m.aid <= (map[m.ep] || 0)) { sendSync(); return; }   // 이미 처리한 것
        map[m.ep] = m.aid;
        const keys = Object.keys(map); if (keys.length > 12) delete map[keys[0]];
        store.set(RK("lastmap"), map);
        if (m.t === "act") hostApply(ui.online ? mySeatOf(ui.online, env.u) : -1, m.action);
        else if (m.cmd === "reset") {
          const n = clone(ui.online || lobbyState()); n.status = "lobby"; n.game = null; n.players = [{ id: ui.myId, name: ui.name }]; n.seq += 1;
          ui.online = n; saveState(); refreshLobby(); sendSync(); render();
        }
        else runCommand(m.cmd, m.arg);
      }
      if (m.t === "need") sendSync();
    } else if (env.s === ui.hostInst) {
      if (m.t === "sync") { prune(m.acks); adopt(m.state); }
      else if (m.t === "full") { ui.peerStatus = "full"; render(); }
    }
  }
  const mySeatOf = (s, uid) => (s && s.players ? s.players.findIndex(p => p.id === uid) : -1);

  /* 1.5초마다: 있다고 알리기, 못 받은 행동 다시 보내기, 소식이 끊긴 폰 정리 */
  const DEAD = 8000, AWAY_DEAD = 90000;                       // 다른 앱에 가 있는 폰은 넉넉히 기다려요
  setInterval(() => {
    if (!ui.room || !ui.clients.length) return;
    const now = Date.now();
    let changed = false;
    alive().forEach(p => { if (now - p.lastRx > (p.away ? AWAY_DEAD : DEAD)) { ui.peers.delete(p.inst); changed = true; if (p.inst === ui.hostInst) ui.goneT = now; } });
    if (upCount()) sayHere();
    // 서버에 붙고 3초가 지나도 아무도 없으면 내가 판을 맡아요. 손님이던 쪽은 방장이 15초 넘게 없을 때만.
    if (changed || (!ui.roled && ui.upT && now - ui.upT > 3000) || (!ui.isHost && !ui.hostInst && now - (ui.goneT || 0) > 15000)) relink();
    if (!ui.isHost && ui.hostInst) {
      if (!ui.online || mySeat(ui.online) < 0) sayHello();      // 아직 자리에 안 들어갔으면 인사 다시
      flushPending();
    }
    paintConn();
  }, 1500);
  // 다른 앱(카톡 등)에 갔다가 돌아오거나, 사파리가 뒤로 가기로 페이지를 되살리면 바로 다시 맞춘다
  const resume = () => {
    if (!ui.room || !ui.clients.length) return;
    if (document.hidden) { pub({ t: "away" }); return; }       // 잠깐 자리 비움을 알려요
    ui.clients.forEach(c => { if (!c.connected && !c.reconnecting) { try { c.reconnect(); } catch (e) {} } });
    sayHere();
    if (ui.isHost) sendSync(); else { flushPending(); send({ t: "need" }); }
  };
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("pagehide", () => { if (!ui.room) return; pub({ t: "bye" }); ui.leaving = true; setTimeout(closeMail, 0); });
  window.addEventListener("pageshow", e => { if (e.persisted && ui.room) { ui.leaving = false; ui.peers.clear(); ui.hostInst = null; ui.conn = null; ui.inst = "i" + Date.now().toString(36) + rnd(1e9).toString(36); openMail(); } });
  // 연결 버튼의 "다시 연결하기": 서버 연결부터 새로
  function reconnectNow() {
    if (!ui.room) return;
    ui.peers.clear(); ui.hostInst = null; ui.conn = null; ui.peerStatus = "opening"; render();
    openMail();
  }

  /* ───── rendering ───── */
  function connInfo() {
    const st = ui.peerStatus, ps = alive(), now = Date.now();
    if (st === "connected" && ui.conn) {
      const awayP = ps.filter(p => p.away), slow = ps.filter(p => !p.away && now - p.lastRx > 3500);
      const who = l => l.map(p => p.name || "상대").join(", ");
      if (awayP.length) return { cls: "away", txt: ps.length > 1 ? `${awayP.length}명 자리 비움` : "상대 자리 비움", why: `${who(awayP)} 님이 다른 앱이나 홈 화면에 가 있어요. 돌아오면 바로 이어져요.` };
      if (slow.length) return { cls: "slow", txt: "응답 느림", why: `${who(slow)} 님 폰에서 몇 초째 소식이 없어요. 8초가 넘으면 나간 걸로 봐요.` };
      return { cls: "ok", txt: ps.length > 1 ? `${ps.length + 1}명 연결` : "연결됨", why: ps.length > 1 ? `${who(ps)} 님과 잘 연결돼 있어요.` : "상대와 잘 연결돼 있어요." };
    }
    if (st === "waiting") return { cls: "", txt: "상대 기다리는 중", why: "이 폰이 판을 열어 두고 기다려요. 다른 폰에서 이 게임을 열면 자동으로 붙어요." };
    if (st === "lost") return upCount()
      ? { cls: "bad", txt: "상대 소식 없음", why: "우체통 서버엔 붙어 있는데 판을 맡던 폰에서 소식이 없어요. 그 폰이 게임을 다시 열면 바로 이어져요." }
      : { cls: "bad", txt: "다시 연결 중", why: "인터넷이나 우체통 서버와 연결이 끊겨서 다시 붙는 중이에요." };
    if (st === "full") return { cls: "bad", txt: "구경 중", why: "다른 사람들이 하던 판이 진행 중이라 구경만 하고 있어요." };
    if (st === "error") return { cls: "bad", txt: "연결 안 됨", why: ui.error || "연결할 수 없어요." };
    return { cls: "", txt: "준비 중", why: "우체통 서버에 접속하는 중이에요." };
  }
  const connPill = () => {
    if (!ui.room) return "";
    const c = connInfo();
    return `<button class="duo-conn ${c.cls}" data-duo="conn" role="status" aria-label="연결 상태: ${c.txt}">${c.txt}</button>`;
  };
  // 1.5초 점검 때 연결 표시만 살짝 고쳐요 (화면 전체를 다시 그리지 않음)
  function paintConn() {
    if (ui.inSolo) return;
    const el = $(".duo-conn[data-duo=conn]"); if (!el) return;
    const c = connInfo();
    if (el.textContent !== c.txt) { el.textContent = c.txt; el.className = "duo-conn " + c.cls; el.setAttribute("aria-label", "연결 상태: " + c.txt); }
    if (ui.sheet && ui.sheet.kind === "conn") { const w = $("#duo-conn-why"); if (w && w.textContent !== c.why) w.textContent = c.why; }
  }
  const hero = () => `<a class="duo-pill" href="../" style="align-self:flex-start">← 다른 게임</a>
    <div class="duo-hero"><div class="mark">${game.mark}</div><h1>${esc(game.title)}</h1><p>${game.tagline}</p></div>`;
  const rulesBtn = `<button class="duo-btn" data-duo="rules"><b>규칙 보기</b><span>처음이라면 먼저 읽어 보세요</span></button>`;

  function optsHTML(opts, editable) {
    if (!game.options || !game.options.length) return "";
    return `<div class="duo-opts">${game.options.map(o => `<label class="duo-fld" for="opt-${o.id}">${esc(o.label)}
      <select id="opt-${o.id}" data-duo-opt="${o.id}" ${editable ? "" : "disabled"}>${o.choices.map(c => `<option value="${esc(c.v)}" ${String(opts[o.id]) === String(c.v) ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select></label>`).join("")}</div>`;
  }
  function nameHTML() {
    return `<div class="duo-lobby">${hero()}
      <div class="duo-panel">
        <h2>이름을 알려 주세요</h2>
        <label class="duo-fld" for="name-in">내 이름<input type="text" id="name-in" maxlength="12" placeholder="예: 지우" value="${esc(ui.name)}"></label>
        <div class="duo-row"><button class="duo-btn primary" data-duo="name-save"><b>들어가기</b><span>상대도 이 게임을 열면 자동으로 같은 판에 앉아요</span></button></div>
        <p class="duo-note">이름은 이 폰에 기억돼요. 다른 게임에서도 다시 묻지 않아요.</p>
      </div>
      <div class="duo-row">${rulesBtn}</div></div>`;
  }
  function noNetHTML() {
    return `<div class="duo-lobby">${hero()}<div class="duo-panel"><h2>이 브라우저에서는 연결할 수 없어요</h2>
      <p class="duo-note">이 브라우저는 폰끼리 연결하는 기능(WebRTC)을 지원하지 않아요. 크롬이나 사파리 최신 버전으로 열어 주세요.</p></div></div>`;
  }
  function lobbyHTML(s) {
    const players = (s && s.players) || [];
    const linked = ui.peerStatus === "connected";
    const maxN = PLAYERS[PLAYERS.length - 1], n = players.length;
    const seatList = players.map(p => ({ tag: p.id === ui.myId ? "나" : "함께", who: p.id === ui.myId ? ui.name : p.name }));
    if (!seatList.length) seatList.push({ tag: "나", who: ui.name });
    if (n >= maxN && !players.some(p => p.id === ui.myId)) seatList.forEach(p => { p.tag = "자리"; });
    const shown = maxN > 2 ? Math.max(2, Math.min(maxN, seatList.length + 1)) : 2;
    const seats = seatList.map(p => `<div class="duo-seat filled"><div class="tag">${p.tag}</div><div class="who">${esc(p.who)}</div></div>`).join("")
      + Array.from({ length: Math.max(0, shown - seatList.length) }, () => `<div class="duo-seat"><div class="tag">${maxN > 2 ? "자리" : "상대"}</div><div class="who">기다리는 중…</div></div>`).join("");
    let action;
    if (ui.peerStatus === "full") action = `<p class="duo-note">다른 사람들이 하던 판이 진행 중이에요.</p>
      <div class="duo-row"><button class="duo-btn warn" data-duo="reset" data-key="reset"><b>${ui.armed === "reset" ? "정말 그 판을 끝낼까요? 한 번 더 누르기" : "그 판 끝내고 새로 모이기"}</b><span>진행 중이던 판은 사라져요</span></button></div>`;
    else if (linked && n && !players.some(p => p.id === ui.myId)) action = `<p class="duo-note">자리가 다 찼어요 (이 게임은 ${countLabel()}). 시작하면 구경할 수 있어요.</p>`;
    else if (n >= 2 && linked && PLAYERS.includes(n)) action = `<div class="duo-row"><button class="duo-btn primary" data-duo="start"><b>게임 시작 (${n}명)</b><span>${n < maxN ? `${maxN}명까지 할 수 있어요. 더 올 사람이 있으면 기다려요` : "모두 준비됐어요"}</span></button></div>`;
    else if (n >= 2 && linked) action = `<p class="duo-note">이 게임은 ${countLabel()}이 할 수 있어요. 지금 ${n}명이에요.</p>`;
    else action = `<p class="duo-note">${linked ? "자리 정보를 받는 중…" : `다른 폰에서도 이 게임을 열면 자동으로 연결돼요${maxN > 2 ? ` (최대 ${maxN}명)` : ""}. 오래 안 되면 위의 연결 표시를 누르거나 <a href="../check/" style="color:inherit">연결 점검</a>을 열어 보세요.`}</p>`;
    return `<div class="duo-lobby">${hero()}
      <div class="duo-panel">
        <div class="duo-head"><h2>같이 할 사람${maxN > 2 ? ` <small style="font-weight:400;opacity:.7">${countLabel()}</small>` : ""}</h2>${connPill()}</div>
        <div class="duo-seats">${seats}</div>
        ${optsHTML((s && s.opts) || ui.opts, true)}
        ${action}
        ${ui.error ? `<p class="duo-err">${esc(ui.error)}</p>` : ""}
      </div>
      ${game.solo ? `<div class="duo-row">${ui.solo && ui.solo.game && ui.solo.game.phase !== "over" ? `<button class="duo-btn" data-duo="solo-resume"><b>혼자 연습 이어서</b><span>하던 연습 판으로</span></button>` : ""}
        <button class="duo-btn" data-duo="solo"><b>혼자 연습</b><span>위 설정으로 새 연습 판 · 상대가 오면 같이 할 수 있어요</span></button></div>` : ""}
      <div class="duo-row">${rulesBtn}
        <button class="duo-btn" data-duo="rename"><b>이름 바꾸기</b><span>지금: ${esc(ui.name)}</span></button></div></div>`;
  }
  /* 혼자 연습: 이 폰에서만 도는 1인 판. 온라인 연결은 뒤에서 그대로 유지돼요. */
  function soloCommand(cmd) {
    ui.sheet = null;
    if (cmd === "start" || cmd === "again") {
      const opts = Object.assign({}, (ui.online && ui.online.opts) || ui.opts);
      const prev = ui.solo;
      ui.solo = { v: 1, status: "playing", solo: true, players: [{ id: ui.myId, name: ui.name }], opts, seq: ((prev && prev.seq) || 0) + 1, game: null };
      try { ui.solo.game = game.setup(ui.solo.players, opts, { prev: null, solo: true }); } catch (e) { console.error(e); ui.solo = null; toast("연습 판을 만들지 못했어요"); render(); return; }
      store.set(K("solo"), ui.solo); ui.g = {}; ui.inSolo = true;
      afterChange(prev, ui.solo);
    } else if (cmd === "resume") { if (ui.solo && ui.solo.game) { ui.inSolo = true; ui.g = {}; render(); } }
    else if (cmd === "lobby") { ui.inSolo = false; ui.g = {}; render(); }
  }
  function ctxFor(s) {
    const me = mySeat(s);
    return {
      s, g: s.game, me, names: names(s), opts: s.opts || ui.opts,
      ui: ui.g, act, esc, toast, josa,
      rerender: render,
      flush() { if (renderPending) render(); },
      connected: ui.peerStatus === "connected", isHost: ui.isHost, solo: ui.inSolo,
      sheet(html, opts) { ui.sheet = Object.assign({ kind: "game", html }, opts || {}); render(); },
      closeSheet() { ui.sheet = null; render(); },
    };
  }
  function tableHTML(s, ctx) {
    const log = s.game && Array.isArray(s.game.log);
    return `<div class="duo-bar"><a class="duo-pill" href="../" aria-label="게임 목록">←</a><span class="duo-title">${esc(game.title)}</span><span class="sp"></span>
        ${ui.inSolo ? `<span class="duo-conn solo">혼자 연습</span>` : connPill()}${log ? `<button class="duo-pill" data-duo="log">기록</button>` : ""}<button class="duo-pill" data-duo="rules">규칙</button><button class="duo-pill" data-duo="menu" aria-label="메뉴">⋯</button></div>
      ${ui.inSolo && ui.online && ui.online.status === "playing" && mySeat(ui.online) >= 0 ? `<button class="duo-banner" data-duo="solo-exit">상대와 하는 판이 열려 있어요 — 그쪽으로 가기</button>` : ""}
      <main id="duo-game">${game.render(ctx)}</main>
      ${ctx.me < 0 ? `<p class="duo-wait">다른 사람들이 하던 판이라 구경만 하고 있어요.</p>
        <div class="duo-row"><button class="duo-btn warn" data-duo="reset" data-key="reset"><b>${ui.armed === "reset" ? "정말 그 판을 끝낼까요? 한 번 더 누르기" : "그 판 끝내고 새로 모이기"}</b><span>진행 중이던 판은 사라져요</span></button></div>` : ""}`;
  }

  let renderPending = false;
  function render() {
    if (game.holdRender && game.holdRender()) { renderPending = true; return; }
    renderPending = false;
    const app = $("#app");
    const s = current();
    let html, ctx = null;
    if (!ui.net) html = noNetHTML();
    else if (!ui.name || !ui.room || ui.renaming) html = nameHTML();
    else if (!s || s.status !== "playing" || !s.game) html = lobbyHTML(s);
    else { ctx = ctxFor(s); html = tableHTML(s, ctx); }
    app.innerHTML = html;
    $("#layer").innerHTML = layerHTML(s, ctx);
    if (ctx && game.mounted) { try { game.mounted($("#duo-game"), ctx); } catch (e) { console.error(e); } }
  }
  function layerHTML(s, ctx) {
    const sh = ui.sheet;
    let h = "";
    const res = ctx && game.result ? game.result(s.game, ctx) : null;
    if (res && (!sh || sh.kind === "menu")) {
      const canAct = ctx.me >= 0;
      if (ui.inSolo) {
        h += `<div class="duo-scrim center"><div class="duo-sheet duo-result" role="dialog" aria-modal="true" aria-label="연습 결과">
        <div class="big">${res.title}</div>${res.html || ""}
        <div class="duo-row"><button class="duo-btn primary" data-duo="again"><b>새 연습 판</b><span>같은 설정으로 다시</span></button>
        <button class="duo-btn" data-duo="lobby"><b>처음 화면</b><span>설정을 바꾸거나 상대와 하기</span></button></div>
        <button class="duo-pill duo-close" data-duo="peek" style="align-self:center">판 다시 보기</button></div></div>`;
        return h + (sh ? sheetHTML(sh, s) : "");
      }
      h += `<div class="duo-scrim center"><div class="duo-sheet duo-result" role="dialog" aria-modal="true" aria-label="게임 결과">
        <div class="big">${res.title}</div>${res.html || ""}
        ${canAct ? `<div class="duo-row"><button class="duo-btn primary" data-duo="again"><b>한 판 더</b><span>${ctx.names.length > 2 ? "같은 사람들끼리" : "같은 둘이서"} 바로 다시</span></button>
        <button class="duo-btn" data-duo="lobby"><b>처음 화면</b><span>설정을 바꾸거나 이름을 바꿔요</span></button></div>` : ""}
        <button class="duo-pill duo-close" data-duo="peek" style="align-self:center">판 다시 보기</button></div></div>`;
    }
    if (sh) h += sheetHTML(sh, s);
    return h;
  }
  function wrapSheet(inner, label, center) {
    return `<div class="duo-scrim ${center ? "center" : ""}" data-duo="close" data-scrim="1"><div class="duo-sheet" role="dialog" aria-modal="true" aria-label="${label}" data-stop="1">
      <button class="duo-pill duo-close" data-duo="close">닫기</button>${inner}</div></div>`;
  }
  function sheetHTML(sh, s) {
    if (sh.kind === "rules") return wrapSheet(`<h2>${esc(game.title)} 규칙</h2>${game.rules}`, "규칙");
    if (sh.kind === "log") return wrapSheet(`<h2>지금까지의 기록</h2><div class="duo-log">${((s && s.game && s.game.log) || []).slice().reverse().map(t => `<div>${esc(t)}</div>`).join("") || "<div>아직 기록이 없어요.</div>"}</div>`, "기록");
    if (sh.kind === "peek") return "";
    if (sh.kind === "conn") {
      const c = connInfo();
      return wrapSheet(`<h2>연결 상태 — ${esc(c.txt)}</h2><p id="duo-conn-why">${esc(c.why)}</p>
        <p class="duo-note">우체통 서버 ${upCount()}/${BROKERS.length}곳에 연결됨 · 이 폰: ${ui.isHost ? "방장" : "손님"}. 하던 판은 모든 폰에 저장돼 있어서 다시 연결해도 사라지지 않아요.</p>
        <ul class="duo-note" style="margin:0;padding-left:18px">${ui.clients.map((c, i) => `<li>${esc(BROKERS[i].replace(/^wss?:\/\//, "").replace(/\/.*$/, ""))}: ${c.connected ? "✓ 연결됨" : c._err ? "✗ " + esc(c._err) : "… 시도 중"}</li>`).join("")}</ul>
        <p class="duo-note">계속 안 되면 <a href="../check/" style="color:inherit">연결 점검 페이지</a>를 열어 결과 화면을 캡처해 주세요.</p>
        <div class="duo-row"><button class="duo-btn primary" data-duo="reconnect"><b>다시 연결하기</b><span>표시가 이상하거나 오래 안 붙으면 눌러 보세요</span></button></div>
        <p class="duo-note">그래도 안 되면 두 폰 모두 와이파이나 데이터가 켜져 있는지 확인하고, 두 폰에서 이 페이지를 새로고침해 주세요.</p>`, "연결 상태");
    }
    if (sh.kind === "game") return wrapSheet(sh.html, sh.label || "선택", sh.center);
    if (sh.kind === "menu") {
      const k = ui.armed;
      return wrapSheet(`<h2>메뉴</h2><div class="duo-row" style="flex-direction:column">
        <button class="duo-btn warn" data-duo="again" data-key="again"><b>${k === "again" ? "정말 새로 시작할까요? 한 번 더 누르기" : "이 판 그만두고 새 게임"}</b><span>같은 사람들로 처음부터</span></button>
        <button class="duo-btn warn" data-duo="lobby" data-key="lobby"><b>${k === "lobby" ? "정말 나갈까요? 한 번 더 누르기" : "처음 화면으로"}</b><span>${ui.inSolo ? "연습 판은 저장돼요. 나중에 이어서 할 수 있어요" : "설정 화면으로 (모두 함께 이동)"}</span></button>
      </div>`, "메뉴");
    }
    return "";
  }

  /* ───── events ───── */
  document.addEventListener("click", e => {
    const d = e.target.closest("[data-duo]");
    const a = e.target.closest("[data-a]");
    if (a && (!d || d.contains(a))) {
      const s = current();
      if (s && s.status === "playing" && s.game && game.onClick) { try { game.onClick(a, ctxFor(s), e); } catch (err) { console.error(err); } }
      return;
    }
    if (!d) return;
    const cmd = d.dataset.duo;
    if (cmd === "close" && d.dataset.scrim && e.target.closest("[data-stop]")) return;
    const key = d.dataset.key;
    if (key && ui.armed !== key) { ui.armed = key; render(); setTimeout(() => { if (ui.armed === key) { ui.armed = null; render(); } }, 4000); return; }
    ui.armed = null;
    const s = current();
    switch (cmd) {
      case "rules": ui.sheet = { kind: "rules" }; render(); break;
      case "log": ui.sheet = { kind: "log" }; render(); break;
      case "menu": ui.sheet = { kind: "menu" }; render(); break;
      case "close": ui.sheet = null; render(); break;
      case "peek": ui.sheet = { kind: "peek" }; render(); toast("다 봤으면 메뉴(⋯)에서 새 게임을 시작하세요"); break;
      case "name-save": {
        const nm = ($("#name-in").value || "").trim().slice(0, 12);
        if (!nm) { toast("이름을 먼저 적어 주세요"); $("#name-in").focus(); return; }
        const changed = ui.room && nm !== ui.name;
        ui.renaming = false;
        ui.name = nm; store.set("duo-name", nm);
        if (!ui.room) join();
        else { render(); if (changed) { sayHere(); sayHello(); } }
        if (changed && ui.isHost && ui.online && ui.online.status !== "playing") { const n = clone(ui.online); n.players = n.players.map(p => p.id === ui.myId ? { id: p.id, name: nm } : p); n.seq += 1; setState(n); }
        break;
      }
      case "rename": ui.renaming = true; render(); break;
      case "reset": command("reset", ui.name); break;
      case "start": command("start"); break;
      case "again": ui.sheet = null; command("again"); break;
      case "lobby": ui.sheet = null; command("lobby"); break;
      case "solo": soloCommand("start"); break;
      case "solo-resume": soloCommand("resume"); break;
      case "solo-exit": soloCommand("lobby"); break;
      case "conn": ui.sheet = { kind: "conn" }; render(); break;
      case "reconnect": ui.sheet = null; reconnectNow(); break;
    }
  });
  document.addEventListener("change", e => {
    const sel = e.target.closest("[data-duo-opt]");
    if (!sel) return;
    const id = sel.dataset.duoOpt;
    const o = (game.options || []).find(x => x.id === id);
    const raw = sel.value;
    const v = o && typeof o.def === "number" ? +raw : raw;
    ui.opts[id] = v; store.set(K("opts"), ui.opts);
    if (ui.online && ui.online.status === "lobby") command("opts", { [id]: v });
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && ui.sheet) { ui.sheet = null; render(); }
    if (e.key === "Enter" && e.target.id === "name-in") { const b = $('[data-duo="name-save"]'); if (b) b.click(); }
  });

  /* ───── boot ───── */
  if (ui.net && ui.name) join();
  render();
  return { render, current, act };
};
})();
