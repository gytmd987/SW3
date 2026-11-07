/* Qomet rules engine (shared by the page and the tests).
   Board: three nested squares (corners + side midpoints) and the centre, 25 points, joined by
   the square sides, the cross through the centre and the two long diagonals. */
(function (root) {
"use strict";
const PTS = [[0, 0]];
for (let s = 1; s <= 3; s++) for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]]) PTS.push([dx * s, dy * s]);
const AT = new Map(PTS.map(([x, y], i) => [x + "," + y, i]));
const at = (x, y) => (AT.has(x + "," + y) ? AT.get(x + "," + y) : -1);
const LINES = [];
for (let s = 1; s <= 3; s++) {                     // the four sides of each square
  LINES.push([at(-s, -s), at(0, -s), at(s, -s)], [at(s, -s), at(s, 0), at(s, s)], [at(s, s), at(0, s), at(-s, s)], [at(-s, s), at(-s, 0), at(-s, -s)]);
}
for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {   // the long lines through the centre
  const l = []; for (let k = -3; k <= 3; k++) l.push(at(dx * k, dy * k)); LINES.push(l);
}
// every one-step move along a line: from i to j, and the point after j in the same direction (-1 = off the board)
const STEPS = PTS.map(() => []);
LINES.forEach(l => l.forEach((p, k) => [-1, 1].forEach(d => {
  const q = l[k + d]; if (q === undefined) return;
  const r = l[k + 2 * d]; STEPS[p].push({ to: q, beyond: r === undefined ? -1 : r });
})));
const sameLine = (a, b) => LINES.some(l => l.includes(a) && l.includes(b));
// squares whose four sides all run along lines (any size)
const SQUARES = [];
{
  const seen = new Set();
  for (let a = 0; a < 25; a++) for (let b = 0; b < 25; b++) {
    if (a === b || !sameLine(a, b)) continue;
    const [ax, ay] = PTS[a], [bx, by] = PTS[b], vx = bx - ax, vy = by - ay;
    const c = at(bx - vy, by + vx), d = at(ax - vy, ay + vx);
    if (c < 0 || d < 0 || !sameLine(b, c) || !sameLine(c, d) || !sameLine(d, a)) continue;
    const sq = [a, b, c, d], key = sq.slice().sort((x, y) => x - y).join(",");
    if (!seen.has(key)) { seen.add(key); SQUARES.push(sq); }
  }
}
const STARS = 7;
const posKey = g => g.board.join("") + "|" + g.reserve.join(",");
function moves(g, seat) {
  const out = [];
  g.board.forEach((v, i) => {
    if (v !== seat) return;
    STEPS[i].forEach(s => {
      const o = g.board[s.to];
      if (o === -1) out.push({ from: i, to: s.to, push: null });
      else if (s.beyond === -1) out.push({ from: i, to: s.to, push: { from: s.to, to: -1 } });
      else if (g.board[s.beyond] === -1) out.push({ from: i, to: s.to, push: { from: s.to, to: s.beyond } });
    });
  });
  return out;
}
function doAction(g, seat, a) {                        // returns the moved/pushed info, or null if illegal (ignores the repeat rule)
  if (a.type === "place") {
    if (!(g.reserve[seat] > 0) || !(a.at >= 0 && a.at < 25) || g.board[a.at] !== -1) return null;
    g.board[a.at] = seat; g.reserve[seat] -= 1;
    return { type: "place", seat, at: a.at };
  }
  if (a.type === "move") {
    const m = moves(g, seat).find(x => x.from === a.from && x.to === a.to);
    if (!m) return null;
    if (m.push) {
      const who = g.board[m.push.from];
      if (m.push.to === -1) g.reserve[who] += 1; else g.board[m.push.to] = who;
    }
    g.board[m.to] = seat; g.board[m.from] = -1;
    return { type: "move", seat, from: m.from, to: m.to, push: m.push, pushed: m.push ? (m.push.to === -1 ? "off" : "on") : null };
  }
  return null;
}
const squareOf = (g, seat) => SQUARES.find(sq => sq.every(p => g.board[p] === seat)) || null;
// all actions that are legal right now, the repeat rule included
function legal(g, seat) {
  const list = [];
  if (g.reserve[seat] > 0) g.board.forEach((v, i) => { if (v === -1) list.push({ type: "place", at: i }); });
  moves(g, seat).forEach(m => list.push({ type: "move", from: m.from, to: m.to }));
  return list.filter(a => !repeats(g, seat, a));
}
// 바로 앞 상대 수를 그대로 되돌려 같은 판으로 만드는 수는 안 돼요 (무한 반복 방지)
function repeats(g, seat, a) {
  if (!g.before) return false;
  const t = { board: g.board.slice(), reserve: g.reserve.slice() };
  if (!doAction(t, seat, a)) return false;
  return posKey(t) === g.before;
}
function setup(first) {
  return { board: Array(25).fill(-1), reserve: [STARS, STARS], turn: first, first, winner: null, square: null, last: null, before: null, moves: 0, log: [] };
}
function apply(g, seat, a, N) {
  if (g.winner != null || seat !== g.turn) return null;
  if (a.type === "pass") {
    if (legal(g, seat).length) return null;
    g.log.push(`${N[seat]} 님은 둘 수 있는 수가 없어 넘겼어요`);
  } else {
    if (repeats(g, seat, a)) return null;
    const before = posKey(g);
    const info = doAction(g, seat, a);
    if (!info) return null;
    g.before = before; g.last = info; g.moves += 1;
    g.log.push(info.type === "place" ? `${N[seat]} 님이 별을 놓았어요` : `${N[seat]} 님이 별을 옮겼어요${info.pushed === "off" ? " — 별 하나를 판 밖으로 밀어냈어요" : info.pushed ? " — 별 하나를 밀었어요" : ""}`);
    // 내 정사각형이 먼저, 내 수로 상대 정사각형만 생기면 상대 승리
    const mine = squareOf(g, seat), theirs = squareOf(g, 1 - seat);
    if (mine || theirs) {
      g.winner = mine ? seat : 1 - seat; g.square = mine || theirs;
      g.log.push(`${N[g.winner]} 님이 별 네 개로 정사각형을 만들었어요!`);
      return g;
    }
  }
  g.turn = 1 - seat;
  return g;
}
const api = { PTS, LINES, STEPS, SQUARES, STARS, moves, legal, apply, setup, squareOf, repeats };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.QME = api;
})(this);
