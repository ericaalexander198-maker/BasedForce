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

1. Use **Daily check-in** on the menu. A level cannot start until you have checked in that day.
2. Open **Play**, pick an unlocked level (1–100), and confirm the entry.
3. Drag with mouse or touch to move. Gift crates appear at different times during the level, so finish the fight to collect the full reward.
4. Clear every wave and the level boss to win. Spend points in the **Hangar** on fighter skins and abilities.
5. Two SAM drones always fly beside your fighter for free. Their shots deal less damage and home toward enemies. Upgrade them in the Hangar for faster fire, twin missiles, and heavier hits. Hangar skins and abilities cost more points than before, so upgrades take longer.
6. Enemy waves include extra fighter types with distinct shapes and shot styles, including darts, diamonds, rings, pellets, beams, stars, shards, needles, and pulses. Some jets also fire the existing colored SAM missiles.
7. Each level rolls one of 15 final bosses. Stronger bosses only appear once the level's power limit allows them.
8. Destroying enemies briefly speeds up the fighter. Some enemies also drop extra pickups such as pierce shots, cloak, overdrive, nova pulse, and magnet field.
9. About 1 in 5 enemy shots aims at your jet. Aimed shots show as gold darts.
10. Use **Options** for sound, music, graphics quality, difficulty, screen shake, and an FPS readout. Music is original audio generated in the browser.

Progress, points, skins, settings, sound, music, and the test balance are stored in the browser (`localStorage`).

## Test economy only

This is a **testing phase**.

- Starting a level deducts **5.00 test tokens** from a local test balance.
- Planned token supply is 1,000,000,000. 10% (100,000,000) is the in-game airdrop pool, tracked only as test tokens.
- Gift crates drop test tokens during the level. Level 1 pays 12.00 and level 100 pays 28.00 if every crate is collected. The full 100-level reward path pays 2,000.00. 50,000 players × 2,000.00 = 100,000,000, so the pool covers at least 50,000 players. Each player is capped at 2,000.00 airdrop test tokens.
- Daily check-in adds 5.00 test tokens to the same local balance. Check-in is separate from the airdrop path.
- **Login with Base** connects an injected wallet and requires the Base network (chain id 8453). If the wallet is on another chain, the game asks you to switch to Base. The session stays in local storage until you disconnect. Login only requests accounts and, if needed, a switch to Base. It does not sign a message, send a transaction, approve tokens, add a network, or ask for a recovery phrase.
- Play still works without a wallet when no injected wallet is present.
- No real money is charged, no token is deployed, and no live payment processor is integrated.

Play works without a funded wallet.
