// Builds bank.js: 7×7 ("어려움") cases made ahead of time, so phones never wait for the search.
// Run: node murdoku/make-bank.js [count]
const E = require("./engine.js");
const fs = require("fs");
const N = +process.argv[2] || 150;
// mulberry32: 같은 씨앗이면 같은 문제 모음이 나와요
let seed = 20261213;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = n => Math.floor(rand() * n);
const OBJ_KEYS = Object.keys(E.OBJ);
const out = []; const t0 = Date.now();
while (out.length < N) {
  const pz = E.generate(rnd, "hard"); if (!pz) continue;
  if (E.solve(pz.plan, pz.people, pz.victim, pz.clues, 2).count !== 1) throw new Error("not unique");
  const P = pz.plan;
  // 방은 숫자 한 글자씩, 가구는 글자 한 개씩(없으면 .), 방 이름은 목록 번호
  out.push({ r: P.room.join(""), o: P.obj.map(k => (k ? "cbrtsp"[OBJ_KEYS.indexOf(k)] : ".")).join(""), n: P.roomNames.map(x => E.ROOMS.indexOf(x)), v: pz.victim, m: pz.murderer, s: pz.sol, c: pz.clues.map(({ w, ...c }) => c) });
  if (out.length % 25 === 0) console.log(out.length, ((Date.now() - t0) / 1000).toFixed(0) + "s");
}
fs.writeFileSync(__dirname + "/bank.js", "/* Murdoku 7×7 cases made by make-bank.js (each has exactly one answer) */\n(this.MDB = " + JSON.stringify({ hard: out }) + ");\nif (typeof module !== \"undefined\") module.exports = this.MDB;\n");
console.log("done", out.length);
