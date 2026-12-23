const assert = require("assert");
const { simulate, compare, gini, SCENARIOS } = require("./sim.js");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
// deterministic
ok(simulate({...SCENARIOS.healthy,seed:7}).honestShare ===
   simulate({...SCENARIOS.healthy,seed:7}).honestShare, "deterministic");
// emissions sum to 1
const r = simulate({...SCENARIOS.copycat,seed:42});
ok(Math.abs(r.miners.reduce((a,m)=>a+m.emission,0)-1) < 1e-9, "emissions sum");
// novelty penalty helps honest share under copycat attack
const c = compare({...SCENARIOS.copycat,seed:42,rules:{noveltyPenalty:true}});
ok(c.honestDelta > 0.1, "novelty penalty helps honest");
// sybil cap helps honest share in sybil farm
ok(compare({...SCENARIOS.sybil,seed:42,rules:{sybilCap:true}}).honestDelta > 0, "sybil cap");
// collusion audit helps honest share in collusion ring
ok(compare({...SCENARIOS.collusion,seed:42,rules:{collusionAudit:true}}).honestDelta > 0, "collusion audit");
// healthy subnet: honest majority, no dominance flags
const h = simulate({...SCENARIOS.healthy,seed:42});
ok(h.honestShare > 0.7 && !h.flags.some(f=>f.includes("dominance")), "healthy");
// attack scenarios raise flags without rules
ok(simulate({...SCENARIOS.copycat,seed:42}).flags.includes("copycat-dominance"), "copycat flag");
ok(simulate({...SCENARIOS.sybil,seed:42}).flags.includes("sybil-dominance"), "sybil flag");
// gini bounds
ok(gini([1,1,1,1]) === 0 && gini([0,0,0,10]) > 0.7, "gini");
// multi-epoch history + shares sum
const e = simulate({...SCENARIOS.healthy,seed:42,epochs:10});
ok(e.history.length === 10, "epochs");
ok(Math.abs(Object.values(e.shares).reduce((a,b)=>a+b,0)-1) < 1e-9, "shares sum");
// all-rules defence beats no rules in every attack scenario
for (const s of ["copycat","sybil","collusion"])
  ok(compare({...SCENARIOS[s],seed:42,rules:{noveltyPenalty:true,diversityBonus:true,
     sybilCap:true,collusionAudit:true}}).honestDelta > 0, "all rules "+s);
console.log(n + "/" + n + " tests passed; copycat honest share off/on =",
  c.off.honestShare.toFixed(3), c.on.honestShare.toFixed(3));
