# BasedForce

BasedForce is a 2D vertical shooter that runs in the browser. Drag or swipe to fly, guns fire automatically, and waves of original enemy craft come from the top of the screen.

## Testing phase

Players sign in with a username (or Gmail) and password. Set `GMAIL_USER` and `GMAIL_APP_PASSWORD` in Vercel to require an emailed code at sign-up and to allow password reset.

This game uses **Base Sepolia testnet only** (chain id 84532). It never uses Base mainnet, real payments, or real funds.

## Admin login

Set `ADMIN_PASSWORD` in the Vercel project environment variables and redeploy. Without it the admin name cannot log in. Never commit the password.

## Run locally

```bash
npm install
npm test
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

The Vercel deploy serves the same `/api` routes as serverless functions, including nested paths such as `/api/auth/login` and `/api/admin/players`. Those functions need Upstash Redis or Vercel KV already connected to the Vercel project. The API reads `KV_REST_API_URL` and `KV_REST_API_TOKEN`, or `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. If those Redis credentials are missing, the shared leaderboard returns 503. Signing in needs this storage on Vercel. Local development still uses `data/players.json` unless the Redis environment variables are set.

```bash
npm install
npm run api
npm run dev
```

Open the Vite URL. The dev server proxies `/api` to `http://127.0.0.1:8787`.

## Personal wallets

Each username gets a personal Ethereum wallet created in the game on first sign-in. The **Wallet** screen shows the address. The private key is stored only on that player's device and is never sent to the server. The server stores the public address only.

## $BLUST on Base Sepolia

`$BLUST` is the game currency. Earnings become claimable `$BLUST`. Hangar shop prices are paid with the live token.

Longer sustainability notes live in `docs/economy-tokenomics.md`. Combat tunables live in `src/combat-config.js`; before/after notes are in `docs/combat-balance.md`.

The ERC-20 is `contracts/BLUST.sol`:

- Name: BLUST
- Symbol: BLUST
- Total supply: 1,000,000,000
- Network: Base Sepolia (chain id 84532)
- Contract: `0x14504f44F2cEb9A67038E3FDBe19399071a59871`
- Basescan: https://sepolia.basescan.org/token/0x14504f44F2cEb9A67038E3FDBe19399071a59871

Compile and deploy:

```bash
npm run compile:blust
npm run deploy:blust
```

`npm run deploy:blust` deploys only when a funded deployer key is already present as an environment secret (`BASE_SEPOLIA_DEPLOYER_KEY`, `DEPLOYER_PRIVATE_KEY`, `BASE_SEPOLIA_PRIVATE_KEY`, or `PRIVATE_KEY`). The script refuses any chain other than Base Sepolia. If no key is available, it does not create one.

Never commit a private key.

## Claim, send, and receive

The profile shows the claimable `$BLUST` amount. **Claim** asks the game server to send that amount from the deployer `0xf785015F9fC70b6B25e0AEbeB31dDDeEB02E8b4b` to the player's wallet on Base Sepolia. The deployer pays the gas. The claim uses the BLUST already held by the deployer. It does not mint a new supply. If the deployer has no BLUST, not enough BLUST, or not enough Base Sepolia ETH, the claim fails with a clear message.

The server reads the deployer key from `BASE_SEPOLIA_DEPLOYER_KEY` (or `DEPLOYER_PRIVATE_KEY` / `BASE_SEPOLIA_PRIVATE_KEY`). The key is not stored in the repo. Production claims cannot be signed until that variable is set on Vercel.

**Receive** shows the player's Base Sepolia address. **Send** transfers `$BLUST` from the player's wallet to another Base Sepolia address. The player's wallet pays that gas.

## How to play

1. Open **Launch**, pick an unlocked level (1–100), and confirm. Starting a level is free.
2. Choose a username before playing. A username is 3 to 16 letters, numbers, or underscores. Daily check-in is optional and adds 25.00 claimable $BLUST. Claim it from the profile to receive the token. See `docs/TOKENOMICS.md`.
3. Drag with mouse or touch to move. Destroying enemies earns $BLUST; most of it comes from the final boss.
4. Clear every wave and the level boss to win. Claim earned $BLUST, then spend wallet $BLUST in the **Hangar** on fighter skins, fire modes, abilities, and SAM drone levels. Hangar payments send the token to the game treasury. Each later tier stays locked until you clear the listed level. After a run, the leaderboard ranks players by points and shows username and score only.
5. The starter shot is a simple forward shot. Hangar fire modes are triple lane fire, burst lane fire, cluster fire, laser fire, missile fire, and sonic wave fire. The equipped fire mode is shown in the Hangar and in combat.
6. Two SAM drones always fly beside your fighter for free. Their shots deal less damage and home toward enemies. Upgrade them in the Hangar for faster fire, twin missiles, and heavier hits.
7. Enemy waves arrive as named patterns: Gate, Pincer, Sweep, Dive, and Crossfire. Spawns are spread across the playfield instead of bunching in one spot. Clear the pattern before the next wave starts. The starter forward shot deals 2 damage at level 1. Fighter damage rises steadily to 3x by level 100 while enemy HP rises to 2.5x. Waves grow from 2-3 to 4-5 enemies, hull gains 1 point every 20 levels, and gunboats patrol the river. Boss HP follows the named boss and rises more on later levels.
8. Each level rolls one of 15 final bosses. Stronger bosses only appear once the level's power limit allows them. The boss name is shown during the fight and on the result.
9. Destroying enemies briefly speeds up the fighter. Some enemies also drop extra pickups such as pierce shots, cloak, overdrive, nova pulse, and magnet field.
10. About 1 in 5 enemy shots aims at your jet. Aimed shots show as gold darts.
11. Use **Options** for sound, music, light or dark theme, graphics quality, difficulty, screen shake, and an FPS readout. Music and gun sounds are original audio generated in the browser. Each fighter jet type has its own shooting sound, with a different pitch, length, and tone.

Local progress, skins, fire modes, settings, username, and the $BLUST balance are stored in the browser (`localStorage`). Wallet private keys are stored separately on the device. Shared leaderboard scores are written and read through the API. On Vercel that store is the connected Upstash Redis or Vercel KV database. Local `npm run api` uses `data/players.json`, or Redis when the Redis environment variables are set. If shared storage is missing, play and the local save still work, and the leaderboard says it is unavailable.

## Test economy only

This is a **testing phase** on Base Sepolia.

- Starting a level charges nothing.
- Hangar upgrades cost $BLUST. Early levels stay playable with the starter Scout and forward shot.
- Token supply is 1,000,000,000. 30% (300,000,000) is the community pool. See `docs/TOKENOMICS.md`.
- Kills earn 30% of a level reward and the final boss 70%. Level 1 pays 300.00 and level 100 pays 700.00 in full. There is no weekly earning limit.
- The pool runs as a 40-week campaign with weekly tasks. The shop is open from the start and priced in $BLUST.
- Daily check-in adds 25.00 claimable $BLUST. Claim sends the live token to the player's wallet.
- Play starts after the player chooses a username.
- The public leaderboard shows username and score only.
- The admin panel opens only for the username `basedforce1971`. Every other username is denied, including the admin API. If shared storage is missing, the admin panel and leaderboard say they are unavailable.
- The admin username `basedforce1971` can start every level and use every hangar skin, fire mode, and upgrade. Other players keep the normal level and hangar locks.
- A planned weekly distribution of 5,000,000 $BLUST to the top 500 players is shown on the leaderboard. Nothing is paid from that plan until a later distribution step.
- Play requires a username. No real money is charged.
- No live payment processor is integrated. Base mainnet is not used.
