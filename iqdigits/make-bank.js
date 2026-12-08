// Builds bank.js: puzzles made ahead of time, so phones never have to search.
// Run: node iqdigits/make-bank.js [count per level]
const E = require("./engine.js");
const fs = require("fs");
const N = +process.argv[2] || 150;
// mulberry32: 같은 씨앗이면 같은 문제 모음이 나와요
let seed = 20261208;
const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rnd = n => Math.floor(rand() * n);
const bank = {};
for (const lv of ["starter", "junior", "expert", "master"]) {
  bank[lv] = []; const seen = new Set(); const t0 = Date.now();
  while (bank[lv].length < N) {
    const p = E.generate(rnd, lv); if (!p) continue;
    if (E.solve(p.fixed, p.sums, 2).count !== 1) throw new Error("not unique");
    const key = p.solution.join(",") + "|" + p.sums.map(s => s.r + "" + s.c).join("");
    if (seen.has(key)) continue; seen.add(key);
    // [시작 숫자 [d, 놓는 위치]…], [합 칸 [r, c, 합, 개수, 네 변 표시]…], 정답 위치 10개
    bank[lv].push([p.fixed.map(f => [f.d, f.p]), p.sums.map(s => [s.r, s.c, s.sum, s.k, s.marks.join("")]), p.solution]);
    if (bank[lv].length % 25 === 0) console.log(lv, bank[lv].length, ((Date.now() - t0) / 1000).toFixed(0) + "s");
  }
}
fs.writeFileSync(__dirname + "/bank.js", "/* IQ Digits puzzles made by make-bank.js (each has exactly one answer) */\n(this.IQDB = " + JSON.stringify(bank) + ");\nif (typeof module !== \"undefined\") module.exports = this.IQDB;\n");
console.log("done", Object.entries(bank).map(([k, v]) => k + " " + v.length).join(", "));
