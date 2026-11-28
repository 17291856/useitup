// Benchmark: random plans vs expiry-aware greedy vs simulated annealing, on random synthetic pantries.
// Run: node tests/benchmark.js [nPantries] [seed]
const U = require("../core.js");
const N = +(process.argv[2] || 150), SEED = +(process.argv[3] || 42), H = 7;
const rng = U.mulberry32(SEED);
const tot = { none: 0, random: 0, greedy: 0, sa: 0 }, cost = { random: 0, greedy: 0, sa: 0 }, buy = { random: 0, greedy: 0, sa: 0 };
let saBetterThanGreedy = 0, saWorse = 0, atRisk = 0;
const t0 = Date.now();
for (let k = 0; k < N; k++) {
  const pantry = U.randomPantry(rng, H);
  tot.none += U.noPlanWaste(pantry, H);
  atRisk += pantry.filter((b) => b.exp <= H).reduce((a, b) => a + b.qty, 0);
  let rw = 0, rc = 0, rb = 0; const R = 20;
  for (let i = 0; i < R; i++) { const s = U.simulate(U.randomPlan(H, rng), pantry, H); rw += s.waste; rc += s.cost; rb += s.buy; }
  tot.random += rw / R; cost.random += rc / R; buy.random += rb / R;
  const g = U.simulate(U.greedyPlan(pantry, H), pantry, H);
  tot.greedy += g.waste; cost.greedy += g.cost; buy.greedy += g.buy;
  const a = U.anneal(pantry, H, { seed: k + 1 });
  const s = U.simulate(a.plan, pantry, H);
  tot.sa += s.waste; cost.sa += s.cost; buy.sa += s.buy;
  if (s.cost < g.cost - 1e-9) saBetterThanGreedy++; else if (s.cost > g.cost + 1e-9) saWorse++;
}
const m = (x) => +(x / N).toFixed(2);
const out = {
  pantries: N, days: H, seed: SEED, seconds: +((Date.now() - t0) / 1000).toFixed(1),
  avg_units_at_risk: m(atRisk),
  avg_wasted_units: { no_plan: m(tot.none), random_plan: m(tot.random), greedy: m(tot.greedy), annealing: m(tot.sa) },
  avg_units_to_buy: { random_plan: m(buy.random), greedy: m(buy.greedy), annealing: m(buy.sa) },
  avg_total_cost: { random_plan: m(cost.random), greedy: m(cost.greedy), annealing: m(cost.sa) },
  waste_reduction_vs_no_plan_pct: { random_plan: +(100 * (1 - tot.random / tot.none)).toFixed(1), greedy: +(100 * (1 - tot.greedy / tot.none)).toFixed(1), annealing: +(100 * (1 - tot.sa / tot.none)).toFixed(1) },
  annealing_cost_better_than_greedy_in: saBetterThanGreedy + " of " + N, annealing_cost_worse_than_greedy_in: saWorse + " of " + N,
};
console.log(JSON.stringify(out, null, 2));
require("fs").writeFileSync(__dirname + "/benchmark-results.json", JSON.stringify(out, null, 2));
