# BasedForce economy and tokenomics

Design proposal for the owner. This document does not change contracts, wallets, claims, or live payouts.

The repo token is **$BLUST**, not Blast. `$BLUST` is an ERC-20 on **Base Sepolia** (`0x14504f44F2cEb9A67038E3FDBe19399071a59871`), fixed supply **1,000,000,000**. There is no separate Blast token in the code. If a future “Blast” brand is wanted, treat it as a rename of BLUST, not a second asset.

Related live notes: `docs/TOKENOMICS.md`. This file is the longer sustainability plan.

## Goals

1. A new pilot can play for free, feel progress in the first session, and understand earn vs spend.
2. Daily and weekly loops bring people back without printing unlimited tokens.
3. The hangar is the main sink. Cosmetics and power both cost $BLUST, with power gated so paying cannot skip the campaign.
4. Bots and alt farms cannot drain the community pool.
5. The in-game balance and the onchain token stay reconcilable: one unit of account, two pockets (claimable vs wallet).

## Current live loop (as built)

Two pockets:

| Pocket | Where it lives | How it goes up | How it goes down |
|---|---|---|---|
| Claimable $BLUST | Game server | Level clears, check-in, weekly tasks | Claim sends tokens to the player wallet |
| Wallet $BLUST | Base Sepolia wallet | Claim, receive | Hangar spend (transfer to treasury), Send |

Faucets today:

- First clear of a level: 300.00 at level 1 to 700.00 at level 100. 30% from kills, 70% from the boss. Replay pays 0.
- Daily check-in: 25.00 claimable.
- Weekly tasks: 200 + 150 + 100 = 450, plus 7 × 25 check-in = 625, matching the old weekly task cap.
- Full 100-level path: about **50,000** $BLUST if every level is first-cleared.

Sinks today:

- Hangar catalog totals **43,550** $BLUST (skins, fire modes, abilities, wingmen, quantum, allies).
- Optional send to another wallet.

What is missing for a long-lived economy:

- No server-side weekly pool cap. The 300,000,000 community pool is a plan, not a hard stop.
- Level earnings have **no per-player weekly cap**.
- Hangar spend requires wallet $BLUST, but new pilots start at 0 wallet and 0 claimable, so the shop is visible and unusable until a claim succeeds.
- Check-in uses the browser date on the client and UTC on the server.
- Kills and wins are still reported by the browser, with only coarse time/count checks.
- Referrals and the weekly top-500 payout are text only.
- Gift crates no longer paid $BLUST (correct); this PR restores them as score pickups only.

## Proposed structure

Keep **one currency: $BLUST**. Do not add a second soft coin unless a later season needs a non-claimable practice balance. Two names for the same unit already confuse people; a third would be worse.

Keep **claimable vs wallet**. Claimable is the game ledger. Wallet is the testnet token. Hangar spends wallet tokens so the sink is real. Until claim works in production, the shop should say so in plain language (this PR adds that hangar line).

### Supply and distribution (1,000,000,000)

| Bucket | Amount | Share | Role |
|---|---|---|---|
| Community play pool | 300,000,000 | 30% | 40-week campaign faucets |
| Treasury / hangar float | 150,000,000 | 15% | Receives shop spend; funds claims if the deployer is the treasury |
| Liquidity / listings (later) | 100,000,000 | 10% | Only after legal review; unused in test phase |
| Team / development (vested) | 150,000,000 | 15% | 12-month vest, 3-month cliff |
| Ecosystem / creators / tournaments | 100,000,000 | 10% | Seasonal events, not daily play |
| Reserve | 200,000,000 | 20% | Inflation buffer, bug bounties, future sinks |

Test phase: continue using the existing fixed-supply Sepolia token. Do not mint. Claims transfer from the deployer/treasury. Reset test balances before any public season.

### 40-week community pool (300,000,000)

Release **7,500,000 per week**, hard-capped on the server.

| Faucet | Per week | 40-week total | Per player cap / week | Notes |
|---|---|---|---|---|
| Level first-clears | 3,750,000 | 150,000,000 | 2,400 | About 4–6 first clears, not endless farm |
| Check-in + weekly tasks | 1,875,000 | 75,000,000 | 625 | Already designed this way |
| Referrals | 1,125,000 | 45,000,000 | 375 | Pay only after the invitee clears level 10 |
| Weekly leaderboard top 500 | 750,000 | 30,000,000 | by rank | Use `plannedWeeklyShare` already in `src/weekly.js` |

When a weekly bucket is empty, later claims that week pay 0 and the UI says the week's pool is spent. Unspent weekly amounts roll into the next week, not into a player’s pocket.

### Reward rates

Keep the published level curve. It is easy to explain and the full path (~50,000) is close to the full hangar (~43,550), so a completionist can buy the catalog once and still have a small remainder.

| Action | Claimable $BLUST | Cap |
|---|---|---|
| Level 1 first clear, full kills + boss | ~296 | once |
| Level 100 first clear | ~698 | once |
| Failed run | 30% of budget × kill share | once per uncleared level attempt still pays partial; keep this, it respects time spent |
| Replay | 0 | score and leaderboard only |
| Check-in | 25 | 1 / UTC day, streak cosmetic only |
| Win 5 levels | 200 | weekly |
| Destroy 300 enemies | 150 | weekly |
| Defeat 5 bosses | 100 | weekly |
| Gift crate | 0 tokens, +25 score | per plan |

Do **not** put $BLUST back on crates. Server pay from kills/boss is the ledger; crates are a skill pickup.

Partial fails should stay. A pilot who dies on the boss still earned the kill share. That is fair and reduces rage-quit.

### Sinks and pricing

Hangar prices can stay. They already form a ladder: triple 175 → sonic 1,150–2,000, comet 2,675, wingmen 2,575.

Add sinks that do not inflate power:

| Sink | Price | Why |
|---|---|---|
| Existing hangar | 43,550 catalog | Power + identity |
| Continue / repair token (optional) | 15–40 | Soft retry, weekly buy limit 3 |
| Callsign change | 50 | Vanity |
| Profile banner / trail color | 80–200 | Cosmetic, no DPS |
| Tournament entry (later) | 25–100 | Recycled to prize pool minus 10% burn/treasury |

Rule: **no sink may sell a level skip**. TEST_MODE currently opens every level; turn that off before a real season.

Power purchases should stay gated by `highestCleared` even if TEST_MODE is on for QA. Suggested gates: triple at level 2, burst at 5, cluster at 8, laser at 12, missile at 16, sonic at 20. Prices can stay; gates slow bot shops.

### Inflation control

1. Server weekly pool counters per faucet.
2. Per-player weekly level cap **2,400** (restore a cap; 2,400 is about level 1–6 first clears plus a mid-level).
3. First-clear only for level $BLUST (already live).
4. Hangar spend is a real transfer, so circulating wallet supply drops until the treasury recycles slowly.
5. Recycle rule: at most **40%** of weekly shop inflow may be added back to the next week's play pool. The rest stays in treasury/reserve. That stops a spend-and-earn loop from minting velocity.
6. No play-to-earn on replays, practice, or idle.

Target for a healthy week, 2,000 active pilots:

- Average first clears: 4 levels × ~350 ≈ 1,400
- Check-in + tasks: ~400 if they show up most days
- Mean earn ≈ 1,800, median lower
- Mean hangar spend ≈ 600–1,000 once they claim
- Net new claimable stays inside 7,500,000 / 2,000 ≈ 3,750 per pilot theoretical max, with the 2,400 level cap binding whales and bots

### Anti-bot and anti-farming

Already live, keep:

- Server computes pay; client cannot set the reward.
- One payout per run id.
- 3 s gap between starts.
- Win rejected if faster than `waves * 3` seconds.
- Kill rate cap 4/s + 3.
- Kill count cap `expectedKills * 6`.
- Automated browsers (`navigator.webdriver`) earn 0.
- Replay pays 0.
- Password accounts, Gmail uniqueness, rate limits.

Add before a real token:

1. **Server weekly pool + per-player weekly cap** (highest priority).
2. Claim gate: clear level 10 in test, level 20 before any mainnet talk. Stops throwaway wallets.
3. One wallet per account; wallet change cooldown 7 days.
4. Signed run summary: hash of level, kills, duration, input entropy. Not perfect, raises bot cost.
5. Device / IP velocity limits on check-in and run finish.
6. CAPTCHA or Base/Passkey step at claim, not at first launch.
7. Referral pays only after invitee level 10 and a 48 h account age.
8. Leaderboard uses server points only (already mostly true).
9. Hide TEST_MODE unlocks for normal pilots.
10. Do not grant 1,000,000 $BLUST test balances in production.

Browser-reported combat will never be perfect. Caps and claim gates matter more than client obfuscation.

### Token utility

$BLUST should be useful even if a player never thinks about markets:

- Hangar power and cosmetics
- Optional continues
- Tournament entry
- Name / banner
- Later: clan creation, seasonal battle pass paid in earned $BLUST (not fiat)

Avoid: staking for yield, idle interest, or pay-to-skip. Those inflate supply or sell the campaign.

Onchain $BLUST is the same unit as claimable. The game should always show both numbers: **Claimable** (not yet in the wallet) and **Wallet** (spendable in the hangar). This PR updates the menu readout when claimable > 0.

### Onboarding money path (first hour)

1. Sign up, play level 1, earn ~300 claimable.
2. Check-in +25.
3. Claim once (needs deployer key and a little Sepolia ETH on the server, not the player).
4. Buy triple fire (175) or a cheap hull/SAM step.
5. Feel stronger on level 2.

If claim is down, keep a **practice hangar** that can equip the starter kit only, and say earnings are saved as claimable. Do not silently grant wallet tokens.

### Seasoning and survival

- 40-week campaign, then a new season with a fresh play pool from reserve, not a new mint.
- Reset leaderboards each season; keep cosmetics.
- If weekly pools empty too fast, lower the per-player level cap before cutting level rewards. New players should still feel a first clear.
- If nobody spends, add cosmetics before raising faucet rates.
- Legal review before any mainnet, listing, or paid entry.

## What this PR does not do

- No contract deploy, no wallet change, no claim/payout change, no treasury move.
- No new token.
- Gift crates restored as score pickups only.

## Implementation order for the owner

1. Server weekly pool + per-player weekly cap.
2. Claim gate and production claim key.
3. Hangar gates by level; TEST_MODE off for the public build.
4. Referral and weekly top-500, paid from their buckets only.
5. Cosmetic sinks.
6. Season reset plan and legal review.
