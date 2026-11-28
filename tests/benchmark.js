// node tests/benchmark.js [handsPerRun=2000000] [runs=8]
const C = require("../core.js"), fs = require("fs");
const H = +process.argv[2] || 2000000, R = +process.argv[3] || 8;
// unit checks
const assert = (c, m) => { if (!c) { console.error("FAIL", m); process.exit(1); } };
assert(C.RANKS.reduce((s, r) => s + 4 * C.hiLo(r), 0) === 0, "deck sums to 0");
assert(C.total(["A", "K"]).t === 21 && C.total(["A", "A", "9"]).t === 21 && C.total(["K", "Q", "5"]).t === 25, "totals");
assert(C.basic(["10", "6"], "10") === "H" && C.basic(["10", "6"], "6") === "S" && C.basic(["5", "6"], "6") === "D", "basic strategy");
assert(C.decide(["10", "6"], "10", 1, true) === "S" && C.decide(["10", "6"], "10", -1, true) === "H", "index play 16 vs 10");
const sh = C.newShoe(6, C.mulberry32(1)); assert(sh.length === 312 && sh.filter((x) => x === "A").length === 24, "shoe");
const flat = [], cnt = [], se = [];
for (let i = 0; i < R; i++) {
  const f = C.simulate({ hands: H, seed: 100 + i, mode: "flat" }), k = C.simulate({ hands: H, seed: 200 + i, mode: "count" });
  flat.push(f.perHand); cnt.push(k.edgePerUnitBet); se.push(k.avgBet);
  console.log(`run ${i + 1}: flat ${(100 * f.perHand).toFixed(3)}%  counter ${(100 * k.edgePerUnitBet).toFixed(3)}% (avg bet ${k.avgBet.toFixed(2)})`);
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const res = { handsPerRun: H, runs: R, flatEdgeMean: mean(flat), flatEdgeSE: sd(flat) / Math.sqrt(R), counterEdgeMean: mean(cnt), counterEdgeSE: sd(cnt) / Math.sqrt(R), counterAvgBet: mean(se), flat, counter: cnt };
const big = C.simulate({ hands: H, seed: 999, mode: "count" }); res.byTrueCount = big.byTrueCount;
console.log(`\nflat    ${(100 * res.flatEdgeMean).toFixed(3)}% ± ${(196 * res.flatEdgeSE).toFixed(3)}% (95%)`);
console.log(`counter ${(100 * res.counterEdgeMean).toFixed(3)}% ± ${(196 * res.counterEdgeSE).toFixed(3)}% (95%), avg bet ${res.counterAvgBet.toFixed(2)}`);
fs.writeFileSync(__dirname + "/benchmark-results.json", JSON.stringify(res, null, 1));
