# BasedForce

BasedForce is a 2D vertical shooter that runs in the browser. Drag or swipe to fly, guns fire automatically, and waves of original enemy craft come from the top of the screen.

## Run locally

```bash
npm install
npm run api
npm run dev
```

Run the API and the Vite dev server in separate terminals. Open the URL Vite prints (usually `http://127.0.0.1:5173`). Vite proxies `/api` to the local player store.

Production build, served with the same API:

```bash
npm run build
npm start
```

## Run with the player server

The Vercel deploy serves the same `/api` routes as serverless functions, including nested paths such as `/api/login/nonce` and `/api/admin/players`. Those functions need a store already connected to the Vercel project: Vercel KV (`KV_REST_API_URL` and `KV_REST_API_TOKEN`), Upstash Redis (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`), or Vercel Blob (`BLOB_READ_WRITE_TOKEN`). If that store is missing, the API returns 503. Local development still uses `data/players.json`.

```bash
npm install
npm run api
npm run dev
```

Open the Vite URL. The dev server proxies `/api` to `http://127.0.0.1:8787`.

## How to play

1. Open **Launch**, pick an unlocked level (1–100), and confirm. Starting a level is free.
2. Sign in with a Base wallet and a login signature, then choose a username before playing. Daily check-in is optional and adds 25.00 $BLUST.
3. Drag with mouse or touch to move. Gift crates appear at different times during the level, so finish the fight to collect the full reward.
4. Clear every wave and the level boss to win. Spend $BLUST in the **Hangar** on fighter skins, fire modes, abilities, and SAM drone levels. Each later tier stays locked until you clear the listed level. After a run, the leaderboard ranks players by points and shows username and score only.
5. The starter shot is a simple forward shot. Hangar fire modes are triple lane fire, burst lane fire, cluster fire, laser fire, missile fire, and sonic wave fire. The equipped fire mode is shown in the Hangar and in combat.
6. Two SAM drones always fly beside your fighter for free. Their shots deal less damage and home toward enemies. Upgrade them in the Hangar for faster fire, twin missiles, and heavier hits.
7. Enemy waves arrive as named patterns: Gate, Pincer, Sweep, Dive, and Crossfire. Clear the pattern before the next wave starts. The starter forward shot deals 2 damage. Early light enemies have 6 HP, mid enemies 12 HP, and heavy enemies 18 HP, and later levels raise that HP. Boss HP follows the named boss and rises a little on later levels.
8. Each level rolls one of 15 final bosses. Stronger bosses only appear once the level's power limit allows them. The boss name is shown during the fight and on the result.
9. Destroying enemies briefly speeds up the fighter. Some enemies also drop extra pickups such as pierce shots, cloak, overdrive, nova pulse, and magnet field.
10. About 1 in 5 enemy shots aims at your jet. Aimed shots show as gold darts.
11. Use **Options** for sound, music, graphics quality, difficulty, screen shake, and an FPS readout. Music is original audio generated in the browser.

Local progress, skins, fire modes, settings, and the $BLUST balance are stored in the browser (`localStorage`). A one-time migration resets cleared levels so every player starts again from level 1. Saved wallet addresses are kept so the player can sign in again. Leaderboard and admin records are stored by the API. On Vercel that store is the connected KV, Redis, or Blob database. Local `npm run api` uses `data/players.json`.

## Test economy only

This is a **testing phase**.

- Starting a level charges nothing.
- Hangar upgrades cost $BLUST. Early levels stay playable with the starter Scout and forward shot.
- Planned token supply is 1,000,000,000. 10% (100,000,000) is the in-game airdrop pool, tracked only as $BLUST accounting.
- Gift crates drop $BLUST during the level. Level 1 pays 60.00 and level 100 pays 140.00 if every crate is collected. The full 100-level reward path pays 10,000.00. Each player is capped at 10,000.00 airdrop $BLUST.
- 50,000 full-path players would need 500,000,000 $BLUST. The 100,000,000 airdrop pool covers 10,000 full-path players, not the 50,000 player target. Rewards were not reduced to fit that target.
- Daily check-in adds 25.00 $BLUST to the same local balance. Check-in is separate from the airdrop path.
- **Login with Base** connects an injected wallet, requires Base (chain id 8453), and asks the wallet to sign a login message. The signature is not a transaction, token approval, payment, or recovery-phrase request. After sign-in, a username is required before play.
- The public leaderboard shows username and score only. It does not show wallet addresses.
- The admin wallet can open the admin panel after the same Base sign-in. The API rejects admin reads and edits from any other wallet.
- A planned weekly distribution of 5,000,000 $BLUST to the top 500 players is shown on the leaderboard and in the admin panel. Nothing is paid and no tokens are sent.
- $BLUST is still in-game accounting. No token contract is deployed.
- Play requires a signed Base login and a username. A wallet with no funds is enough. No real money is charged.
- No token is deployed, and no live payment processor is integrated.
