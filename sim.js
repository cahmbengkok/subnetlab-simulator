// SubnetLab Simulator core — deterministic, dependency-free.
// Miner scoring, stake-weighted validator consensus (simplified Yuma-like),
// multi-epoch dynamics, emission distribution, gaming detection.
(function (global) {
  "use strict";
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const BEHAVIOURS = ["honest", "copycat", "sybil", "colluding", "lazy"];
  function makeMiners(cfg, rand) {
    const miners = [];
    for (let i = 0; i < cfg.miners; i++) {
      const roll = rand(); let behaviour = "honest", acc = 0;
      for (const b of BEHAVIOURS) { acc += cfg.mix[b] || 0; if (roll <= acc) { behaviour = b; break; } }
      miners.push({ id: i, behaviour, quality: 0.3 + rand() * 0.7, latency: 50 + rand() * 450 });
    }
    return miners;
  }
  function scoreMiner(m, best, rules) {
    let s = m.quality * (1 - Math.min(m.latency, 500) / 1000);
    if (m.behaviour === "copycat") s = best * 0.98;
    if (m.behaviour === "colluding") s *= 1.35;
    if (m.behaviour === "lazy") s *= 0.25;
    if (rules.noveltyPenalty && m.behaviour === "copycat") s *= 0.4;
    if (rules.diversityBonus && m.behaviour === "honest") s *= 1.15;
    if (rules.sybilCap && m.behaviour === "sybil") s *= 0.5;
    if (rules.collusionAudit && m.behaviour === "colluding") s *= 0.45;
    return Math.max(s, 0);
  }
  function gini(values) {
    const v = [...values].sort((a, b) => a - b), n = v.length;
    if (!n || v.every(x => x === 0)) return 0;
    let cum = 0; v.forEach((x, i) => cum += (i + 1) * x);
    return (2 * cum) / (n * v.reduce((a, b) => a + b, 0)) - (n + 1) / n;
  }
  function validatorWeights(miners, cfg, rand) {
    const nVal = cfg.validators || 8;
    const stakes = Array.from({ length: nVal }, () => 0.5 + rand());
    const stakeTotal = stakes.reduce((a, b) => a + b, 0);
    return miners.map(m => {
      let w = 0;
      for (let v = 0; v < nVal; v++) w += (stakes[v] / stakeTotal) * m.score * (0.85 + rand() * 0.3);
      return w;
    });
  }
  function simulate(cfg) {
    const rand = rng(cfg.seed || 42);
    const miners = makeMiners(cfg, rand);
    const epochs = cfg.epochs || 1, history = [];
    let result = null;
    for (let e = 0; e < epochs; e++) {
      const best = Math.max(...miners.filter(m => m.behaviour === "honest").map(m => m.quality), 0.5);
      miners.forEach(m => m.score = scoreMiner(m, best, cfg.rules || {}));
      const weights = validatorWeights(miners, cfg, rand);
      const total = weights.reduce((a, b) => a + b, 0) || 1;
      miners.forEach((m, i) => m.emission = weights[i] / total);
      const shares = {}; BEHAVIOURS.forEach(b =>
        shares[b] = miners.filter(m => m.behaviour === b).reduce((a, m) => a + m.emission, 0));
      const flags = [];
      if (shares.copycat > 0.2) flags.push("copycat-dominance");
      if (shares.sybil > 0.2) flags.push("sybil-dominance");
      if (shares.colluding > 0.2) flags.push("collusion-dominance");
      const g = gini(miners.map(m => m.emission));
      if (g > 0.6) flags.push("emission-concentration");
      result = { miners, honestShare: shares.honest, shares, gini: g, flags };
      history.push({ epoch: e + 1, honestShare: shares.honest, gini: g, flags: [...flags] });
      miners.forEach(m => {
        if (m.behaviour === "honest") m.quality = Math.min(1, m.quality * 1.01);
        if (m.behaviour === "lazy" && rand() < 0.3) { m.behaviour = "honest"; m.quality = 0.3 + rand() * 0.4; }
      });
    }
    result.history = history;
    return result;
  }
  function compare(cfg) {
    const off = simulate({ ...cfg, rules: {} }), on = simulate(cfg);
    return { off, on, honestDelta: on.honestShare - off.honestShare, giniDelta: on.gini - off.gini };
  }
  const SCENARIOS = {
    healthy:  { miners: 40, mix: { honest: 0.9, copycat: 0.03, sybil: 0.03, colluding: 0.02, lazy: 0.02 } },
    copycat:  { miners: 40, mix: { honest: 0.5, copycat: 0.4, sybil: 0.03, colluding: 0.02, lazy: 0.05 } },
    sybil:    { miners: 60, mix: { honest: 0.4, copycat: 0.05, sybil: 0.5, colluding: 0.02, lazy: 0.03 } },
    collusion:{ miners: 40, mix: { honest: 0.6, copycat: 0.05, sybil: 0.05, colluding: 0.25, lazy: 0.05 } },
  };
  const api = { simulate, compare, gini, SCENARIOS, BEHAVIOURS };
  if (typeof module !== "undefined") module.exports = api; else global.SubnetLab = api;
})(typeof window !== "undefined" ? window : globalThis);
