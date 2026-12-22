/* Orbito engine (shared by the page and the tests).
   4×4 board, 8 marbles each. A turn: (optional) slide one opponent marble to an orthogonally
   adjacent empty cell, place one of your own on any empty cell, press the button — every marble
   moves one step counter-clockwise along its ring (outer 12 cells, inner 4 cells).
   Lines are only checked after the button. Four in a row wins; both at once is a draw.
   With a full board and no line, the button is pressed up to 5 more times; first line wins.
   Cells are r*4 + c. A marble is a number: owner = id % 2, so it can be followed as it moves. */
(function (root) {
"use strict";
const EMPTY = -1, MARBLES = 8, EXTRA = 5;
const owner = id => id % 2;
// 반시계 방향으로 한 칸: 바깥 고리 12칸, 안쪽 고리 4칸
function nextCell(i) {
  const r = i >> 2, c = i & 3;
  if (r === 0 && c > 0) return i - 1;
  if (c === 0 && r < 3) return i + 4;
  if (r === 3 && c < 3) return i + 1;
  if (c === 3 && r > 0) return i - 4;
  return { 5: 9, 9: 10, 10: 6, 6: 5 }[i];
}
const orbit = b => { const n = new Array(16).fill(EMPTY); b.forEach((id, i) => { n[nextCell(i)] = id; }); return n; };
const adj = i => { const r = i >> 2, c = i & 3, o = []; if (r) o.push(i - 4); if (r < 3) o.push(i + 4); if (c) o.push(i - 1); if (c < 3) o.push(i + 1); return o; };
const LINES = [];
for (let k = 0; k < 4; k++) { LINES.push([0, 1, 2, 3].map(j => k * 4 + j)); LINES.push([0, 1, 2, 3].map(j => j * 4 + k)); }
LINES.push([0, 5, 10, 15], [3, 6, 9, 12]);
const linesOf = (b, s) => LINES.filter(l => l.every(i => b[i] !== EMPTY && owner(b[i]) === s));

function setup(first) {
  return { board: new Array(16).fill(EMPTY), left: [MARBLES, MARBLES], turn: first, first, moves: 0, winner: null, lines: [], extra: 0, last: null, frames: [], log: [] };
}
// 버튼을 누르기 전까지의 판. mv = {from, to} 또는 null, put = 칸. 안 되는 수면 null
function stage(g, seat, mv, put) {
  const b = g.board.slice();
  if (mv) {
    const { from, to } = mv;
    if (!(from >= 0 && from < 16) || b[from] === EMPTY || owner(b[from]) === seat || !adj(from).includes(to) || b[to] !== EMPTY) return null;
    b[to] = b[from]; b[from] = EMPTY;
  }
  if (put != null) {
    if (!(put >= 0 && put < 16) || b[put] !== EMPTY || g.left[seat] <= 0) return null;
    b[put] = (MARBLES - g.left[seat]) * 2 + seat;
  }
  return b;
}
// 줄이 있으면 승패를 정해요 (둘 다면 무승부)
function judge(g) {
  const a = linesOf(g.board, 0), b = linesOf(g.board, 1);
  if (!a.length && !b.length) return false;
  g.winner = a.length && b.length ? "tie" : a.length ? 0 : 1;
  g.lines = a.concat(b);
  return true;
}
function apply(g, seat, a, N) {
  if (g.winner != null || seat !== g.turn || a.type !== "turn" || a.put == null) return null;
  const mv = a.mv || null, staged = stage(g, seat, mv, a.put);
  if (!staged) return null;
  g.frames = [g.board.slice(), staged.slice()];         // 화면에서 움직임을 보여 줄 때 써요
  g.board = orbit(staged); g.frames.push(g.board.slice());
  g.left[seat] -= 1; g.moves += 1;
  g.last = { seat, mv, id: staged[a.put] };
  g.log.push(`${N[seat]} 님이 ${mv ? `${N[1 - seat]} 님의 구슬을 한 칸 옮기고 ` : ""}구슬을 놓고 돌렸어요`);
  if (!judge(g) && g.left[0] + g.left[1] === 0) {
    g.log.push("판이 가득 찼어요. 버튼을 다섯 번까지 더 눌러요");
    while (g.extra < EXTRA && g.winner == null) { g.extra += 1; g.board = orbit(g.board); g.frames.push(g.board.slice()); judge(g); }
    if (g.winner == null) g.winner = "tie";
  }
  if (g.winner != null) g.log.push(g.winner === "tie" ? "무승부예요" : `${N[g.winner]} 님이 네 개를 한 줄로 만들었어요!`);
  g.turn = 1 - seat;
  return g;
}
const api = { EMPTY, MARBLES, EXTRA, owner, nextCell, orbit, adj, LINES, linesOf, setup, stage, apply };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.OBE = api;
})(this);
