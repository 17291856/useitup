# CountSense

A browser tool that teaches the **math of Hi-Lo card counting** in three steps: drill the running count, convert it to a true count, then test the idea in a Monte Carlo blackjack simulator. Everything runs offline in one HTML page (`index.html` + `core.js`). No server, no sign-up, no data collected.

> **Educational only.** This is a probability and statistics teaching tool. It is not gambling advice, and it does not predict real casino results. Casinos can refuse service to counters, rules vary, and the simulation uses simplified rules.

## Problem

Blackjack card counting is a well-known example of how information changes probabilities, but most explanations are either hand-wavy or buried in forum posts. Learners can't easily *feel* the count or see *why* it shifts the odds. CountSense makes the idea hands-on and checkable.

## What it does

1. **Running count drill.** Cards appear one at a time at a speed you pick (0.3 to 1.5 s). Hi-Lo values: 2-6 = +1, 7-9 = 0, 10/J/Q/K/A = -1. A learning mode shows the count live. After the deal you enter your count and see every card's value.
2. **True count.** Running count divided by decks remaining (rounded down), with instant feedback and a streak counter. It explains why +6 with one deck left differs from +6 with six decks left.
3. **Simulator.** Plays up to 2,000,000 hands in the browser for two strategies on identical rules and shows the player edge, the edge by true count at the deal, and a sample 3,000-hand bankroll path.

## Simulator rules and strategies

- 6 decks, 75% dealt before reshuffle, dealer stands on soft 17, blackjack pays 3:2, double on any two cards, one split per round (split aces get one card), no surrender.
- **Flat bettor:** 1 unit every hand, basic strategy.
- **Counter:** bet ramp of 1-8 units by true count (1 unit at TC <= 1, 2 at 2, 4 at 3, 6 at 4, 8 at 5+), a subset of well-known Hi-Lo index plays (for example stand on 16 vs 10 at TC >= 0), and insurance at TC >= 3.
- The basic strategy is a compact approximation written for this project, not a full published chart, so absolute numbers can differ from published figures.

## How we measured it

`node tests/benchmark.js 2000000 8` runs unit checks (a full deck sums to 0, hand totals, strategy spots, shoe composition) and then 8 independent runs of 2,000,000 hands per strategy with different seeds.

| Strategy | Player edge per unit wagered (mean of 8 runs) | 95% margin |
|---|---|---|
| Flat 1 unit, basic strategy | **-0.50%** | about ±0.08% |
| Hi-Lo bet ramp + indices + insurance | **+0.44%** (average bet 1.46 units) | about ±0.08% |

Raw results: `tests/benchmark-results.json`, log: `tests/bench.log`. The edge by true count rises with the count, which is the mechanism behind the effect.

`tests/ui_test.py` drives the page with Playwright (drill, true count, simulator) and checks for page errors. `tests/record_demo.py` records the demo video.

## Limits (honest ones)

- Simulated rules are simplified, and the strategy tables are approximations.
- A positive edge per unit wagered is small, and short sessions are dominated by luck (see the bankroll chart). Real-world use also faces bet-spread detection, table limits and bankroll risk that this tool does not model.
- Results change slightly with the random seed because this is sampling.

## Run it

Open `index.html` in any modern browser (keep `core.js` next to it). Tests: `node tests/benchmark.js`.

## AI assistance

This project was designed and built with the help of Claude (Anthropic's AI assistant), with the author directing the work. The author is an electrical engineering undergraduate interested in probability and digital systems.

## Possible next steps (plans, not features)

- Full published basic-strategy chart and more rule options (number of decks, dealer hits soft 17).
- Risk-of-ruin and bankroll estimates.
- A speed-test mode with several cards shown at once.

## License

MIT. See `LICENSE`.
