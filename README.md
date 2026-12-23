# SubnetLab Simulator

**Design and stress-test Bittensor subnet incentive mechanisms locally — before you spend testnet TAO.**

Zero-install, offline-first testing framework for Bittensor subnet designers.
Open `index.html` in any browser — no build step, no wallet, no API keys, no dependencies.

## Why
Subnet incentive design is usually tuned by intuition, then debugged live on
testnet/mainnet where gaming (copycat miners mirroring the top answer, sybil
farms, colluding validator/miner rings) already costs real emissions.
SubnetLab lets a team ask "what happens to honest miners if 40% of the subnet
copies?" and get a reproducible answer in seconds, before deploying anything.

## What it does
- **Scenarios:** healthy subnet, copycat attack, sybil farm, collusion ring.
- **Miner behaviours:** honest, copycat (mirrors best honest quality), sybil,
  colluding (ring self-boost), lazy.
- **Validators:** stake-weighted consensus with per-validator disagreement
  noise (simplified Yuma-like weighting).
- **Multi-epoch dynamics:** honest quality improves, lazy miners churn/reform.
- **Toggleable scoring rules:** novelty penalty, diversity bonus, sybil cap,
  collusion audit — with a built-in A/B comparison (rules off vs on, same seed).
- **Outputs:** honest-miner emission share, emission share by behaviour,
  Gini concentration, gaming-detection flags, top-miner bars, epoch trend.
- **Deterministic seeded RNG** — same seed, same result, reproducible reports
  you can attach to a subnet design proposal.

## Measured results (seed 42, 10 epochs, all rules on vs off)
| Scenario | Honest share, no rules | Honest share, all rules | Flags (no rules) |
|---|---|---|---|
| Healthy | 85.4% | 93.8% | none |
| Copycat attack | 43.0% | 68.0% | copycat-dominance |
| Sybil farm | 37.6% | 59.3% | sybil-dominance |
| Collusion ring | 55.7% | 76.6% | collusion-dominance → none |

## Run it
- Browser: open `index.html`.
- Tests: `node test.js` → 14/14 passed.
- Headless: `const {simulate, compare, SCENARIOS} = require("./sim.js")`.

## Honest limits
This is a design-time simulator, not a chain client: validator consensus is a
simplified stake-weighted model (not full Yuma), behaviours are stylised, and
it does not connect to testnet or read live subnet data. It answers relative
questions ("does this rule help honest miners under this attack?"), not
absolute emission predictions.

## Hackathon disclosure
Built new during the 2026 Bittensor Global Hackathon period with AI assistance
(Muse). Track: Developer Tools and Infrastructure. No wallet, funds, or
paid services used.
