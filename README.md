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
5. Before a round starts, you can spend 40 points to attach a SAM drone. Its shots deal less damage and home toward enemies. Upgrade the SAM drone in the Hangar for faster fire, twin missiles, and heavier hits.
6. Each level rolls one of 15 final bosses. Stronger bosses only appear once the level's power limit allows them.
7. Destroying enemies briefly speeds up the fighter. Some enemies also drop extra pickups such as pierce shots, cloak, overdrive, nova pulse, and magnet field.
8. About 1 in 5 enemy shots aims at your jet. Aimed shots show as gold darts.
9. Use **Options** for sound, music, graphics quality, difficulty, screen shake, and an FPS readout. Music is original audio generated in the browser.

Progress, points, skins, settings, sound, music, and the test balance are stored in the browser (`localStorage`).

## Test economy only

This is a **testing phase**.

- Starting a level deducts **5.00 test tokens** from a local test balance.
- Gift crates drop test tokens during the level (about 4–5 test tokens combined on low levels, scaling up later).
- Daily check-in adds 5.00 test tokens to the same local balance.
- Optional **Connect wallet** only reads an injected browser wallet address. It does not send a transaction.
- No real money is charged, no token is deployed, and no live payment processor is integrated.

Play works without a funded wallet.
