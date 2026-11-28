# UseItUp

**Plan dinners around what is about to expire.** Enter what is in your kitchen and when each item stops being good; UseItUp plans your next 3-10 dinners to waste as little food as possible. Built for the Arbiter Hacks "Rethinking Waste" track.

Static page (`index.html` + `core.js`), no dependencies, no server, no data leaves your device.

## How it works
- A pantry is a list of batches: ingredient, units, and the last day it can be used.
- A plan is one recipe per day (30 hand-written 2-person recipes, `core.js`).
- Cooking a recipe on day *d* takes ingredients from the soonest-expiring batch that is still good on day *d*; anything missing goes on a shopping list.
- **Cost** = units that expire unused + 0.35 x units to buy + 0.6 x repeated dinners.
- **Simulated annealing** (3 restarts x 6000 steps, change-one-day and swap-two-days moves, geometric cooling) searches for the plan with the lowest cost. The first restart starts from an expiry-aware greedy plan.

## How we measure success
Waste = pantry units that expire within the plan window and are never used (lower is better). `node tests/benchmark.js 300 42` plans 300 random pantries for 7 dinners and compares four strategies:

| Strategy | Avg units wasted | Waste cut vs doing nothing |
|---|---|---|
| Do nothing | 22.57 | - |
| Random dinners (avg of 20 plans) | 16.21 | 28.2% |
| Expiry-aware greedy | 5.62 | 75.1% |
| **UseItUp (annealing)** | **4.89** | **78.4%** |

Annealing had lower total cost than greedy in 219 of 300 pantries and was never worse. Full output: `tests/benchmark-results.json`.

## Limits (please read)
- Pantries are **random synthetic data**, not real households. Real pantries have different structure (staples, partial packs, tastes, allergies).
- The 30 recipes and their quantities are hand-written approximations. They are not nutritionally checked.
- Units are simplified (eggs, tomatoes, cups); no weights or prices.
- The benchmark shows the optimizer beats simpler strategies **inside this model**. It does not show that real households would waste less. A real pilot has not been done.
- Plans are for planning, not food-safety advice; always use your own judgement on whether food is safe.

## Run
Open `index.html` in a browser, or use the GitHub Pages link. Tests: `node tests/benchmark.js`, UI smoke test `python3 tests/ui_test.py` (Playwright, edit paths).

## AI disclosure
Designed and written with the help of Claude (Anthropic) during the hackathon period: code, recipes, tests, README and demo script. The optimizer is classical simulated annealing; there is no machine-learning model.

## Next steps (plans, not done)
Pilot with real households; weights and prices; dietary filters; import from receipts.

MIT License
