# $BLUST community pool (draft, test phase)

Total supply 1,000,000,000. Community pool 30% = 300,000,000, planned for 2,000 to 3,000 players.

Released over 40 weeks, 7,500,000 per week. Start date is `CAMPAIGN_START` in `src/campaign.js`.

| Part | 40-week pool | Per week | Max per player per week | In the game now |
|---|---|---|---|---|
| Play levels (gift crates) | 150,000,000 | 3,750,000 | 1,250 | Yes |
| Weekly tasks and daily check-in | 75,000,000 | 1,875,000 | 625 | Yes |
| Referrals | 45,000,000 | 1,125,000 | 375 | No, needs server work |
| Weekly leaderboard (top 500) | 30,000,000 | 750,000 | by rank | Plan text only |

With 3,000 active players at the maximum, the weekly pool is exactly used. A player can earn 90,000 over the campaign, plus any leaderboard share. With fewer players, the unused part stays in the treasury.

## Shop
Everything can be bought from the start, by price only. The whole shop costs about 40,000, so spending lowers what a player can later claim.

## Proposed anti-dump rules (not built)
- To claim: clear level 20, with one wallet per player.
- Claim amount = balance left after shop spending, computed by the server.
- At launch 20% unlocks. The other 80% unlocks evenly over 6 months, enforced by an audited vesting contract.
- Referral counts only after the invited player clears level 10.

These slow selling. They cannot prevent it.

## Required before a real token
- The server currently accepts whatever balance the browser sends, so anyone can give themselves tokens. Earnings, purchases and task claims must be calculated and checked on the server.
- Enforce weekly pool totals, the player count and the week number on the server. Today only per-player limits exist, and they use the browser and its clock.
- Reset all test balances.
- Get legal advice on the airdrop.
