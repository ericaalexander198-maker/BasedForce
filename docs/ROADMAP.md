# BasedForce roadmap

Updated 2027-01-01 after merged PR #61. Assessment: `/cursor/stores/bc-3d7de41b-a93b-56a3-a226-066f7a7f43ae/internal/post-pr58-assessment.md`.

Priority: stability and security, then balance, then UX polish, then features.

Economy rule: live token, claim, and payout amounts stay unchanged unless the owner asks. Caps and gates below stay proposals until then.

Usage rule: keep work lean. From the Jan 3 weekly reset, leave at least half of the owner's weekly agent limit free. Prefer fewer, well-batched threads. At most 2 open PRs waiting on the owner.

## Done

- PR #58 on `main`: squad waves keep wave size; gift crates drop as +25 score; movement uses frame-rate independent `approach()`; menu shows claimable $BLUST; check-in uses UTC and follows the account.
- Combat tunables in `src/combat-config.js`. Notes in `docs/combat-balance.md`.
- Economy proposal in `docs/economy-tokenomics.md` (no live payout change).
- `npm test` on main after PR #58: 21 passing. `npm run build`: OK.
- Server already computes run rewards, rejects replay pay, rate-limits run starts, and pays claims from the deployer on Base Sepolia when the key is set.
- PR #59 merged: stale runs expire after 30 minutes, and `/api/run/finish` is rate-limited. Honest first-clear pay stayed the same.
- PR #60 merged: store compare-and-swap and a claim lock so overlapping claims cannot pay twice. Honest claim amounts stayed the same.
- PR #61 merged: claim errors no longer show the deployer key name; the result screen shows the run score; check-in streak counts UTC days; moving tasks say In progress.

## In flight

1. **Loadout spend check.** `/api/progress` may save the current selection. It must not unlock skins, fire modes, abilities, wingmen, quantum, or allies the server has not recorded as paid. `/api/blust/spend` stays the path that grants paid gear after a verified transfer.

## Needs owner approval before a code change

- **Claim completion can wipe credit earned during payout.** After a successful claim, `lib/player-api.js` sets `claimableBlust = 0`. A check-in or finish that lands while the payout is in flight is erased. The proposed fix subtracts only the paid amount, or holds finish and check-in while a claim is pending. Honest sequential claim amounts stay the same. This touches claim completion, so it waits for the owner.

## After that, still before new features

Stability:

- HTTP tests for auth, finish, and the claim lock.

Balance (one playtest-driven PR):

- Level 1 on Standard is harsh for the starter ship. Human drag often dies in 25 to 50 seconds. Relaxed is winnable. Ease Level 1 Standard without undoing the squad-size fix.
- Player shots are thin and easy to lose against the ground. Make shots readable.
- Phone playtest of levels 1–5 after the squad fix. If early waves feel empty, raise `waveStart` by 1. Do not pad squads again.
- HUD `$B` stalls at 90 then jumps at the boss. That is the 30/70 kill/boss split. Explain it on the HUD or result screen. Do not change the split unless the owner asks.
- HUD crate line still reads like `$B` even though crates are score pickups.

UX polish (batch with the balance PR only if the diff stays small; otherwise its own PR):

- Result screen shows anti-cheat lines to every player. Hide them from normal play.
- Light theme barely changes. Make a real light theme, or drop the toggle.
- Profile sits alone on the last menu row. Use a 3x3 grid with readable labels.
- Toasts shove the menu down. Overlay them.
- Wallet address wraps. Keep it on one line or truncate with a copy control.
- Pause overlay is thin, and `PAUSED` shows through. Make the overlay opaque enough.
- Orbitron's slashed zero makes scores look like `19Ø5`. Use a font or feature that keeps a plain zero in scores.
- Hangar disabled buttons say why (`Claim first`, `Need wallet $BLUST`).
- Mobile HUD wrap so loadout, boss bar, and gifts stay on screen at about 390px.
- Stronger hit and pickup feedback.

Docs drift, fold into the next docs touch:

- README combat paragraph still says fighter damage rises to 3x. Live damage is gear-based.
- `docs/economy-tokenomics.md` check-in timezone line is stale after PR #58.
- `docs/TOKENOMICS.md` still mentions a weekly cap that is not in code.

## Later features

After stability, balance, and the UX batch:

- Tutorial, daily sortie, boss practice, cosmetic sinks, share card.
- Referrals and weekly top-500 payouts, only after pool accounting exists.

Ops, only when a thread is already open for nearby work:

- Add CI for `npm test` and `npm run build`.
- Review `npm audit` highs in `ethers`/`ws` (runtime) and `solc`/`tmp` (compile/deploy only). Do not deploy as part of that review.

## Needs an owner decision

Do not implement these until the owner says so. Several change who can earn or claim.

| Decision | Why it matters | Current code |
|---|---|---|
| Failed-run kill share on every retry vs once per uncleared level | Unbounded 30% farm | `finishRun` pays losses until the level is cleared |
| Per-player weekly level cap and server weekly pool | Docs already propose 2,400 / week and 7,500,000 pool | No cap; `week.levels` is unused as a limit |
| Claim gate (clear level 10 in test, 20 later) | Stops throwaway claim wallets | Claim pays any positive claimable balance |
| Turn `TEST_MODE` off for normal pilots | All 100 levels are open | `src/campaign.js` `TEST_MODE = true` |
| Restore hangar level gates | README says tiers lock; gates are `0` | `src/save.js` |
| Fail closed if Gmail codes are unset in production | Signup skips email proof when mail env is missing | `lib/player-api.js` signup |
| When to set the production claim key | Claims 503 until `BASE_SEPOLIA_DEPLOYER_KEY` is set | `lib/blust-payout.js` |
| Change the 30/70 kill/boss $BLUST split | HUD looks stuck at 90, then jumps at the boss | Kill share and boss share in reward math |

Hold weekly caps, claim gates, failed-run pay, `TEST_MODE`, and the 30/70 split until the owner decides.
