# BasedForce roadmap

Draft after merged PR #58 (`47d4f21`, 2027-01-01). Assessment: post-PR #58 review of `ericaalexander198-maker/BasedForce`.

Priority: stability and security, then balance, then UX polish, then features.

Economy rule: live token, claim, and payout amounts stay unchanged unless the owner asks. Caps and gates below stay proposals until then.

## Done

- PR #58 on `main`: squad waves keep wave size; gift crates drop as +25 score; movement uses frame-rate independent `approach()`; menu shows claimable $BLUST; check-in uses UTC and follows the account.
- Combat tunables in `src/combat-config.js`. Notes in `docs/combat-balance.md`.
- Economy proposal in `docs/economy-tokenomics.md` (no live payout change).
- `npm test`: 21 passing. `npm run build`: OK.
- Server already computes run rewards, rejects replay pay, rate-limits run starts, and pays claims from the deployer on Base Sepolia when the key is set.

## In progress

1. **Store and claim write safety.** Concurrent `/api/blust/claim` can pass `claimPending` twice because the player store is one JSON blob with last-write-wins (`lib/player-store.js`, `lib/player-api.js`). This PR adds a revision/CAS, takes the claim lock in the same successful write that starts payout, retries finish and check-in on conflict, and adds tests so one overlapping claim pays once. Honest claim amounts stay the same.
2. **Finish-run session hardening.** Expire stale `player.run`, rate-limit `/api/run/finish`, keep current first-clear pay, add tests. Why: runs never expire today (`lib/economy.js`). This PR is in progress separately and does not change failed-run pay, weekly caps, claim gates, or `TEST_MODE`.

## Next (and why)

Do these as small PRs against `main`, with tests.

1. **Loadout writes require a verified spend.** `/api/progress` currently saves any shaped loadout. Why: a client can grant unpaid hangar gear.
2. **HTTP tests for auth, finish, and claim lock.** Why: the original 21 tests never hit the API. The store/claim PR adds overlap tests for claim, finish, and check-in.

## Later

Balance / playtest:

- Phone playtest of levels 1–5 after the squad-size fix. If early waves feel empty, raise `waveStart` by 1. Do not pad squads again.
- Rewrite the README combat paragraph to gear-based damage.
- HUD crate line: show score pickups, keep $BLUST on the result screen.

UX polish:

- Hangar disabled buttons say why (`Claim first`, `Need wallet $BLUST`).
- Real light theme, or drop the Light toggle until it exists. Cyber CSS paints both themes dark.
- Menu tools as a 3x3 grid with readable labels.
- Mobile HUD wrap so loadout, boss bar, and gifts stay on screen at ~390px.
- Stronger hit and pickup feedback.
- Check-in streak: either count it or stop showing `Streak 0`.

Features (after stability):

- Tutorial, daily sortie, boss practice, cosmetic sinks, share card.
- Referrals and weekly top-500 payouts, only after pool accounting exists.

Ops:

- Add CI for `npm test` and `npm run build`.
- Review `npm audit` highs in `ethers`/`ws` (runtime) and `solc`/`tmp` (compile/deploy only). Do not deploy as part of that review.

## Needs an owner decision

Do not implement these until the owner says so. Several change who can earn or claim. These stay proposals only.

| Decision | Why it matters | Current code |
|---|---|---|
| Failed-run kill share on every retry vs once per uncleared level | Unbounded 30% farm | `finishRun` pays losses until the level is cleared |
| Per-player weekly level cap and server weekly pool | Docs already propose 2,400 / week and 7,500,000 pool | No cap; `week.levels` is unused as a limit |
| Claim gate (clear level 10 in test, 20 later) | Stops throwaway claim wallets | Claim pays any positive claimable balance |
| Turn `TEST_MODE` off for normal pilots | All 100 levels are open | `src/campaign.js` `TEST_MODE = true` |
| Restore hangar level gates | README says tiers lock; gates are `0` | `src/save.js` |
| Fail closed if Gmail codes are unset in production | Signup skips email proof when mail env is missing | `lib/player-api.js` signup |
| When to set the production claim key | Claims 503 until `BASE_SEPOLIA_DEPLOYER_KEY` is set | `lib/blust-payout.js` |

## First PRs

1. Store/claim CAS so overlapping claims cannot double-pay. Tests. No payout-amount change. **In progress.**
2. Expire stale runs and rate-limit finish. Tests that honest first-clear pay is unchanged. **In progress.**

Hold weekly caps, claim gates, failed-run pay, and `TEST_MODE` until the owner decides.
