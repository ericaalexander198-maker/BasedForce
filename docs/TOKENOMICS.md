# $BLUST community pool (Base Sepolia test phase)

`$BLUST` is the BasedForce game currency. The ERC-20 is live on Base Sepolia (chain id 84532) at `0x14504f44F2cEb9A67038E3FDBe19399071a59871`, with name BLUST, symbol BLUST, and total supply 1,000,000,000. Game balances and shop prices use `$BLUST`. This is testnet only.

Total supply 1,000,000,000. Community pool 30% = 300,000,000, planned for 2,000 to 3,000 players.

Released over 40 weeks, 7,500,000 per week. Start date is `CAMPAIGN_START` in `src/campaign.js`.

| Part | 40-week pool | Per week | Max per player per week | In the game now |
|---|---|---|---|---|
| Play levels (30% kills, 70% final boss) | 150,000,000 | 3,750,000 | No limit | Yes |
| Weekly tasks and daily check-in | 75,000,000 | 1,875,000 | 625 | Yes |
| Referrals | 45,000,000 | 1,125,000 | 375 | No, needs server work |
| Weekly leaderboard (top 500) | 30,000,000 | 750,000 | by rank | Plan text only |

**The per-player weekly limit on level earnings was removed on request.** A few heavy players or bots can now take far more than the weekly budget, and nothing stops the total at 300,000,000. Add a server-side pool limit before a real token.

## Shop
Everything can be bought from the start, by price only. The whole shop costs about 40,000, so spending lowers what a player can later claim.

## Proposed anti-dump rules (not built)
- To claim: clear level 20, with one wallet per player.
- Claim amount = balance left after shop spending, computed by the server.
- At launch 20% unlocks. The other 80% unlocks evenly over 6 months, enforced by an audited vesting contract.
- Referral counts only after the invited player clears level 10.

These slow selling. They cannot prevent it.

## Required before a real token
- Done: the server calculates rewards and claims, and the browser can only report spending. Still open: kills and wins are reported by the browser, within time and count limits, so a modified client or a good bot can still earn up to the weekly cap. Signed wallet login and a CAPTCHA would raise the bar.
- Enforce weekly pool totals, the player count and the week number on the server. Today only per-player limits exist, and they use the browser and its clock.
- Reset all test balances.
- Get legal advice on the airdrop.
