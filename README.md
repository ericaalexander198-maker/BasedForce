# BasedForce

BasedForce is a 2D vertical shooter that runs in the browser. Drag or swipe to fly, guns fire automatically, and waves of original enemy craft come from the top of the screen.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://127.0.0.1:5173`).

Production build:

```bash
npm run build
npm run preview
```

## How to play

1. Open **Launch**, pick an unlocked level (1–100), and confirm. Starting a level is free.
2. Daily check-in is optional and adds 25.00 test tokens. It is not required to start a level.
3. Drag with mouse or touch to move. Gift crates appear at different times during the level, so finish the fight to collect the full reward.
4. Clear every wave and the level boss to win. Spend test tokens in the **Hangar** on fighter skins, fire modes, abilities, and SAM drone levels. Each later tier stays locked until you clear the listed level.
5. The starter shot is a simple forward shot. Hangar fire modes are triple lane fire, burst lane fire, cluster fire, laser fire, missile fire, and sonic wave fire. The equipped fire mode is shown in the Hangar and in combat.
6. Two SAM drones always fly beside your fighter for free. Their shots deal less damage and home toward enemies. Upgrade them in the Hangar for faster fire, twin missiles, and heavier hits.
7. Enemy waves arrive as named patterns: Gate, Pincer, Sweep, Dive, and Crossfire. Clear the pattern before the next wave starts. The starter forward shot deals 2 damage. Early light enemies have 6 HP, mid enemies 12 HP, and heavy enemies 18 HP, and later levels raise that HP. Boss HP follows the named boss and rises a little on later levels.
8. Each level rolls one of 15 final bosses. Stronger bosses only appear once the level's power limit allows them. The boss name is shown during the fight and on the result.
9. Destroying enemies briefly speeds up the fighter. Some enemies also drop extra pickups such as pierce shots, cloak, overdrive, nova pulse, and magnet field.
10. About 1 in 5 enemy shots aims at your jet. Aimed shots show as gold darts.
11. Use **Options** for sound, music, graphics quality, difficulty, screen shake, and an FPS readout. Music is original audio generated in the browser.

Progress, skins, fire modes, settings, sound, music, and the test balance are stored in the browser (`localStorage`). Saved points from earlier builds convert at 10 points to 1.00 test token.

## Test economy only

This is a **testing phase**.

- Starting a level charges nothing.
- Hangar upgrades cost test tokens, not points. Early levels stay playable with the starter Scout and forward shot.
- Planned token supply is 1,000,000,000. 10% (100,000,000) is the in-game airdrop pool, tracked only as test tokens.
- Gift crates drop test tokens during the level. Level 1 pays 60.00 and level 100 pays 140.00 if every crate is collected. The full 100-level reward path pays 10,000.00. Each player is capped at 10,000.00 airdrop test tokens.
- 50,000 full-path players would need 500,000,000 test tokens. The 100,000,000 airdrop pool covers 10,000 full-path players, not the 50,000 player target. Rewards were not reduced to fit that target.
- Daily check-in adds 25.00 test tokens to the same local balance. Check-in is separate from the airdrop path.
- **Login with Base** connects an injected wallet and requires the Base network (chain id 8453). If the wallet is on another chain, the game asks you to switch to Base. The session stays in local storage until you disconnect. Login only requests accounts and, if needed, a switch to Base. It does not sign a message, send a transaction, approve tokens, add a network, or ask for a recovery phrase.
- Play still works without a wallet when no injected wallet is present.
- No real money is charged, no token is deployed, and no live payment processor is integrated.

Play works without a funded wallet.
