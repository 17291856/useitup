/* UseItUp core: expiry-aware meal planning by simulated annealing. No dependencies. */
(function (root) {
  "use strict";
  // Recipes for 2 people. Quantities are in simple "units" (eggs, tomatoes, cups, handfuls...).
  // Written by hand for this project (not scraped, not nutritionally verified).
  const RECIPES = [
    ["Tomato egg stir-fry", { tomato: 3, egg: 3, rice: 2 }],
    ["Veggie fried rice", { rice: 3, egg: 2, carrot: 1, onion: 1 }],
    ["Spinach omelette", { egg: 3, spinach: 2, cheese: 1 }],
    ["Chicken & potato bake", { chicken: 2, potato: 3, onion: 1 }],
    ["Creamy mushroom pasta", { pasta: 2, mushroom: 3, milk: 1, onion: 1 }],
    ["Tofu & pepper stir-fry", { tofu: 2, pepper: 2, rice: 2, onion: 1 }],
    ["Bean & cheese quesadilla", { beans: 2, cheese: 2, tortilla: 2, pepper: 1 }],
    ["Potato & carrot soup", { potato: 2, carrot: 2, onion: 1, milk: 1 }],
    ["Cabbage noodle stir-fry", { noodles: 2, cabbage: 3, egg: 1, carrot: 1 }],
    ["Chicken fried noodles", { chicken: 1, noodles: 2, cabbage: 2, onion: 1 }],
    ["Cheese toast & tomato", { bread: 3, cheese: 1, tomato: 2 }],
    ["Banana pancakes", { banana: 2, egg: 1, milk: 1, flour: 2 }],
    ["French toast", { bread: 4, egg: 2, milk: 1, banana: 1 }],
    ["Yogurt chicken wraps", { chicken: 2, yogurt: 1, tortilla: 2, cabbage: 1 }],
    ["Spinach & tofu soup", { spinach: 3, tofu: 1, onion: 1, carrot: 1 }],
    ["Mushroom omelette", { egg: 3, mushroom: 2, cheese: 1 }],
    ["Pepper & bean chili", { beans: 3, pepper: 2, tomato: 2, onion: 1, rice: 1 }],
    ["Tomato pasta", { pasta: 2, tomato: 3, onion: 1, cheese: 1 }],
    ["Potato pancakes", { potato: 3, egg: 1, flour: 1, onion: 1 }],
    ["Carrot & bean stew", { carrot: 2, beans: 2, potato: 1, onion: 1 }],
    ["Banana yogurt bowl", { banana: 2, yogurt: 2, bread: 1 }],
    ["Chicken rice bowl", { chicken: 2, rice: 2, spinach: 1, egg: 1 }],
    ["Cabbage & egg pancake", { cabbage: 3, egg: 2, flour: 2 }],
    ["Mushroom tofu pot", { mushroom: 2, tofu: 2, cabbage: 2, noodles: 1 }],
    ["Cheesy potato mash & spinach", { potato: 3, cheese: 1, milk: 1, spinach: 1 }],
    ["Egg & tomato noodle soup", { noodles: 2, egg: 2, tomato: 2, spinach: 1 }],
    ["Pepper chicken fajita", { chicken: 2, pepper: 2, tortilla: 2, onion: 1 }],
    ["Bean burrito rice bowl", { beans: 2, rice: 2, cheese: 1, tomato: 1 }],
    ["Veggie pasta bake", { pasta: 2, carrot: 1, pepper: 1, cheese: 1, milk: 1 }],
    ["Yogurt carrot salad & toast", { yogurt: 1, carrot: 2, bread: 2, cabbage: 1 }],
  ].map(([name, need]) => ({ name, need }));

  const INGREDIENTS = Array.from(new Set(RECIPES.flatMap((r) => Object.keys(r.need)))).sort();

  const DEFAULTS = { lambdaBuy: 0.35, repeatPenalty: 0.6 };

  // pantry: [{name, qty, exp}] where exp = last day (1-based) the item can still be used. exp > H means it will not spoil in the window.
  function simulate(plan, pantry, H, opt) {
    const o = Object.assign({}, DEFAULTS, opt || {});
    const stock = pantry.map((b) => ({ name: b.name, qty: b.qty, exp: b.exp }));
    let buy = 0, used = 0;
    const log = [];
    for (let d = 0; d < plan.length; d++) {
      const day = d + 1, r = RECIPES[plan[d]], fromPantry = {}, bought = {};
      for (const [ing, q] of Object.entries(r.need)) {
        let need = q;
        const batches = stock.filter((b) => b.name === ing && b.qty > 0 && b.exp >= day).sort((a, b) => a.exp - b.exp);
        for (const b of batches) {
          if (need <= 0) break;
          const t = Math.min(b.qty, need);
          b.qty -= t; need -= t; used += t;
          fromPantry[ing] = (fromPantry[ing] || 0) + t;
        }
        if (need > 0) { buy += need; bought[ing] = need; }
      }
      log.push({ day, recipe: r.name, fromPantry, bought });
    }
    let waste = 0; const wastedItems = {};
    for (const b of stock) if (b.qty > 0 && b.exp <= H) { waste += b.qty; wastedItems[b.name] = (wastedItems[b.name] || 0) + b.qty; }
    const counts = {};
    plan.forEach((p) => (counts[p] = (counts[p] || 0) + 1));
    const repeats = Object.values(counts).reduce((a, c) => a + (c > 1 ? c - 1 : 0), 0);
    const cost = waste + o.lambdaBuy * buy + o.repeatPenalty * repeats;
    return { cost, waste, buy, used, repeats, log, wastedItems };
  }

  function noPlanWaste(pantry, H) {
    return pantry.reduce((a, b) => a + (b.exp <= H ? b.qty : 0), 0);
  }

  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function randomPlan(H, rng) { return Array.from({ length: H }, () => Math.floor(rng() * RECIPES.length)); }

  // Expiry-aware greedy baseline: pick, day by day, the recipe with the best urgency-weighted use of the pantry.
  function greedyPlan(pantry, H, opt) {
    const o = Object.assign({}, DEFAULTS, opt || {});
    const plan = [];
    for (let d = 0; d < H; d++) {
      let best = -1, bestScore = -1e9;
      for (let r = 0; r < RECIPES.length; r++) {
        const trial = plan.concat([r]);
        const s = simulate(trial, pantry, H, o);
        // reward urgency-weighted pantry use, punish purchases and repeats
        let score = 0;
        const stock = pantry.map((b) => ({ ...b }));
        for (let k = 0; k < trial.length; k++) {
          for (const [ing, q] of Object.entries(RECIPES[trial[k]].need)) {
            let need = q;
            for (const b of stock.filter((b) => b.name === ing && b.qty > 0 && b.exp >= k + 1).sort((a, b) => a.exp - b.exp)) {
              if (need <= 0) break;
              const t = Math.min(b.qty, need); b.qty -= t; need -= t;
              score += t * (b.exp <= H ? 1 + 3 / Math.max(1, b.exp - k) : 0.1);
            }
          }
        }
        score -= o.lambdaBuy * 3 * s.buy + o.repeatPenalty * 2 * s.repeats;
        if (score > bestScore) { bestScore = score; best = r; }
      }
      plan.push(best);
    }
    return plan;
  }

  // Simulated annealing over plans (one recipe per day).
  function anneal(pantry, H, opt) {
    const o = Object.assign({ iters: 6000, restarts: 3, seed: 1, T0: 2.0, T1: 0.02 }, DEFAULTS, opt || {});
    const rng = mulberry32(o.seed);
    let best = null, bestCost = Infinity, history = [];
    for (let rs = 0; rs < o.restarts; rs++) {
      let cur = rs === 0 ? greedyPlan(pantry, H, o) : randomPlan(H, rng);
      let curCost = simulate(cur, pantry, H, o).cost;
      for (let it = 0; it < o.iters; it++) {
        const T = o.T0 * Math.pow(o.T1 / o.T0, it / o.iters);
        const nxt = cur.slice();
        if (rng() < 0.7) nxt[Math.floor(rng() * H)] = Math.floor(rng() * RECIPES.length);
        else { const a = Math.floor(rng() * H), b = Math.floor(rng() * H); const t = nxt[a]; nxt[a] = nxt[b]; nxt[b] = t; }
        const c = simulate(nxt, pantry, H, o).cost;
        if (c <= curCost || rng() < Math.exp((curCost - c) / T)) { cur = nxt; curCost = c; }
        if (curCost < bestCost) { bestCost = curCost; best = cur.slice(); }
        if (rs === 0 && it % 200 === 0) history.push(bestCost);
      }
    }
    return { plan: best, cost: bestCost, history };
  }

  function randomPantry(rng, H) {
    const n = 8 + Math.floor(rng() * 7), out = [];
    for (let i = 0; i < n; i++) out.push({ name: INGREDIENTS[Math.floor(rng() * INGREDIENTS.length)], qty: 1 + Math.floor(rng() * 5), exp: 1 + Math.floor(rng() * (H + 3)) });
    return out;
  }

  const api = { RECIPES, INGREDIENTS, DEFAULTS, simulate, noPlanWaste, mulberry32, randomPlan, greedyPlan, anneal, randomPantry };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.UseItUp = api;
})(typeof window !== "undefined" ? window : globalThis);
