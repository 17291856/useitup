/* CountSense core: Hi-Lo counting, simplified basic strategy, Monte Carlo shoe simulator. No dependencies. */
(function (root) {
  "use strict";
  const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  const SUITS = ["♠", "♥", "♦", "♣"];
  const hiLo = (r) => (["2", "3", "4", "5", "6"].includes(r) ? 1 : ["7", "8", "9"].includes(r) ? 0 : -1);
  const val = (r) => (r === "A" ? 11 : ["10", "J", "Q", "K"].includes(r) ? 10 : +r);

  function mulberry32(a) { return function () { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  function newShoe(decks, rng) {
    const s = [];
    for (let d = 0; d < decks; d++) for (const r of RANKS) for (let k = 0; k < 4; k++) s.push(r);
    for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); const t = s[i]; s[i] = s[j]; s[j] = t; }
    return s;
  }

  function total(cards) {
    let t = 0, aces = 0;
    for (const c of cards) { t += val(c); if (c === "A") aces++; }
    while (t > 21 && aces > 0) { t -= 10; aces--; }
    return { t, soft: aces > 0 };
  }

  // Basic strategy for 6 decks, dealer stands on soft 17, double on any two cards (also after split), one split per round
  // (no re-splitting, split aces get one card), no surrender. Returns "H", "S" or "D" (D only on two cards).
  function basic(cards, up) {
    const { t, soft } = total(cards), u = val(up), two = cards.length === 2;
    if (soft) {
      if (t >= 19) return "S";
      if (t === 18) return two && u >= 3 && u <= 6 ? "D" : u <= 8 ? "S" : "H";
      if (t === 17) return two && u >= 3 && u <= 6 ? "D" : "H";
      if (t === 16 || t === 15) return two && u >= 4 && u <= 6 ? "D" : "H";
      return two && u >= 5 && u <= 6 ? "D" : "H";
    }
    if (t >= 17) return "S";
    if (t >= 13) return u <= 6 ? "S" : "H";
    if (t === 12) return u >= 4 && u <= 6 ? "S" : "H";
    if (t === 11) return two && u <= 10 ? "D" : "H";
    if (t === 10) return two && u <= 9 ? "D" : "H";
    if (t === 9) return two && u >= 3 && u <= 6 ? "D" : "H";
    return "H";
  }
  // A subset of well-known Hi-Lo index plays (the "Illustrious 18" family). Returns an action or null (use basic).
  function indexPlay(cards, up, tc) {
    const { t, soft } = total(cards), u = val(up), two = cards.length === 2;
    if (soft) return null;
    if (t === 16 && u === 10) return tc >= 0 ? "S" : null;
    if (t === 16 && u === 9) return tc >= 5 ? "S" : null;
    if (t === 15 && u === 10) return tc >= 4 ? "S" : null;
    if (t === 13 && u === 2) return tc < -1 ? "H" : null;
    if (t === 12 && u === 2) return tc >= 3 ? "S" : null;
    if (t === 12 && u === 3) return tc >= 2 ? "S" : null;
    if (t === 12 && u === 4) return tc < 0 ? "H" : null;
    if (t === 12 && u === 5) return tc < -2 ? "H" : null;
    if (t === 12 && u === 6) return tc < -1 ? "H" : null;
    if (two && t === 11 && u === 11) return tc >= 1 ? "D" : null;
    if (two && t === 10 && u === 10) return tc >= 4 ? "D" : null;
    if (two && t === 10 && u === 11) return tc >= 4 ? "D" : null;
    if (two && t === 9 && u === 2) return tc >= 1 ? "D" : null;
    if (two && t === 9 && u === 7) return tc >= 3 ? "D" : null;
    return null;
  }
  function decide(cards, up, tc, idx) {
    if (idx) { const a = indexPlay(cards, up, tc); if (a) return a; }
    return basic(cards, up);
  }
  function shouldSplit(c, up, tc, idx) {
    const v = val(c), u = val(up);
    if (v === 11 || v === 8) return true;
    if (v === 10) return idx && ((u === 5 && tc >= 5) || (u === 6 && tc >= 4));
    if (v === 9) return (u >= 2 && u <= 6) || u === 8 || u === 9;
    if (v === 7) return u >= 2 && u <= 7;
    if (v === 6) return u >= 2 && u <= 6;
    if (v === 4) return u === 5 || u === 6;
    if (v === 3 || v === 2) return u >= 2 && u <= 7;
    return false;
  }

  // Bet ramp in units by (floored) true count: a typical 1-8 spread.
  function betFor(tc) { const f = Math.floor(tc); return f <= 1 ? 1 : f === 2 ? 2 : f === 3 ? 4 : f === 4 ? 6 : 8; }

  // Plays one round for a 1-unit bet. opt: {tc, index}. Returns {r, seen}: r = net units; seen = cards revealed.
  function playRound(shoe, pos, opt) {
    opt = opt || {}; const tc = opt.tc || 0, idx = !!opt.index;
    const draw = () => shoe[pos.i++];
    const p = [draw()], d = [draw()]; p.push(draw()); const hole = draw();
    const seen = [p[0], d[0], p[1]], dealer = [d[0], hole];
    const ins = d[0] === "A" && idx && tc >= 3;   // insurance (costs 0.5, pays 2:1)
    const dbj = total(dealer).t === 21, pbj = total(p).t === 21;
    if (dbj) { seen.push(hole); return { r: (pbj ? 0 : -1) + (ins ? 1 : 0), seen }; }
    const insLoss = ins ? -0.5 : 0;
    if (pbj) { seen.push(hole); return { r: 1.5 + insLoss, seen }; }
    const done = []; const q = [{ c: p, st: 1, fromSplit: false, aces: false }]; let didSplit = false;
    while (q.length) {
      const h = q.shift();
      if (!didSplit && !h.fromSplit && h.c.length === 2 && val(h.c[0]) === val(h.c[1]) && shouldSplit(h.c[0], d[0], tc, idx)) {
        didSplit = true; const ace = h.c[0] === "A";
        const c1 = draw(), c2 = draw(); seen.push(c1, c2);
        q.unshift({ c: [h.c[1], c2], st: 1, fromSplit: true, aces: ace });
        q.unshift({ c: [h.c[0], c1], st: 1, fromSplit: true, aces: ace });
        continue;
      }
      if (!h.aces) {
        for (;;) {
          let a = decide(h.c, d[0], tc, idx);
          if (a === "D" && h.c.length !== 2) a = "H";
          if (a === "S") break;
          const c = draw(); h.c.push(c); seen.push(c);
          if (a === "D") { h.st = 2; break; }
          if (total(h.c).t > 21) break;
        }
      }
      done.push(h);
    }
    seen.push(hole);
    let r = insLoss;
    const live = done.some((h) => total(h.c).t <= 21);
    let dt = total(dealer);
    if (live) while (dt.t < 17) { const c = draw(); dealer.push(c); seen.push(c); dt = total(dealer); }
    for (const h of done) {
      const pt = total(h.c).t;
      if (pt > 21) r -= h.st; else if (dt.t > 21 || pt > dt.t) r += h.st; else if (pt < dt.t) r -= h.st;
    }
    return { r, seen };
  }

  // Monte Carlo of ONE strategy. mode "flat": 1 unit, basic strategy only. mode "count": Hi-Lo bet ramp + index plays + insurance.
  function simulate(opt) {
    const o = Object.assign({ hands: 200000, decks: 6, penetration: 0.75, seed: 1, mode: "flat", ramp: betFor }, opt || {});
    const rng = mulberry32(o.seed), counting = o.mode === "count";
    let n = 0, s = 0, s2 = 0, sb = 0, sr = 0;
    const buckets = {};
    while (n < o.hands) {
      const shoe = newShoe(o.decks, rng), pos = { i: 0 };
      let rc = 0; const limit = Math.floor(shoe.length * o.penetration);
      while (pos.i < limit && n < o.hands) {
        const tc = rc / Math.max(0.5, (shoe.length - pos.i) / 52), bet = counting ? o.ramp(tc) : 1;
        const { r, seen } = playRound(shoe, pos, { tc, index: counting });
        for (const c of seen) rc += hiLo(c);
        n++; const pl = r * bet; s += pl; s2 += pl * pl; sb += bet; sr += r;
        const k = Math.max(-3, Math.min(6, Math.floor(tc)));
        const b = buckets[k] || (buckets[k] = { n: 0, sum: 0 }); b.n++; b.sum += r;
      }
    }
    return {
      mode: o.mode, hands: n,
      perHand: s / n, se: Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2) / n),
      avgBet: sb / n, edgePerUnitBet: s / sb,
      byTrueCount: Object.fromEntries(Object.entries(buckets).map(([k, b]) => [k, { hands: b.n, perHand: b.sum / b.n }])),
    };
  }

  // Bankroll path (units) for one strategy, for the variance chart.
  function path(opt) {
    const o = Object.assign({ hands: 3000, decks: 6, penetration: 0.75, seed: 5, mode: "flat", ramp: betFor }, opt || {});
    const rng = mulberry32(o.seed), counting = o.mode === "count", out = [0]; let n = 0;
    while (n < o.hands) {
      const shoe = newShoe(o.decks, rng), pos = { i: 0 }; let rc = 0; const limit = Math.floor(shoe.length * o.penetration);
      while (pos.i < limit && n < o.hands) {
        const tc = rc / Math.max(0.5, (shoe.length - pos.i) / 52), bet = counting ? o.ramp(tc) : 1, { r, seen } = playRound(shoe, pos, { tc, index: counting });
        for (const c of seen) rc += hiLo(c);
        out.push(out[out.length - 1] + r * bet); n++;
      }
    }
    return out;
  }

  const api = { RANKS, SUITS, hiLo, val, mulberry32, newShoe, total, basic, decide, shouldSplit, betFor, playRound, simulate, path };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.CountSense = api;
})(typeof window !== "undefined" ? window : globalThis);
