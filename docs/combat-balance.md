# Combat balance

This note records the BasedForce gunplay pass: what was measured, what was inconsistent, and the safe fixes that landed with the tunables in `src/combat-config.js`.

Core design stays the same: drag to fly, guns fire automatically, waves then a boss, starter Scout with a forward shot and two SAM drones.

## Measured baseline (before this pass)

Starter Scout, Standard difficulty:

| Stat | Value |
|---|---|
| Forward shot | 2 damage, 6.25 volleys/s, 12.5 DPS, shot speed 520 |
| SAM drones | 0.6 damage, 0.62 s interval, 1.94 DPS combined |
| Starter total | 14.44 DPS if every shot hits |
| Hull | 5, +1 every 20 levels |
| Player hit radius | `22 * unit * 0.7` |
| Enemy hit radius | art radius `* scale * 0.84` (bosses use span 58) |

Enemy HP uses one life dial, `ENEMY_LIFE = 0.6`, after earlier owner nerfs. Level 1 small craft have 7 HP (~0.5 s of perfect starter fire). A level 1 Ion Marshal-class boss has 186 HP. Boss damage is also capped at `maxHp / 14` per second, so a focused fight still lasts on the order of 14 seconds.

Difficulty curve, Standard, starter gear, small craft at wave 1:

| Level | Waves | Wave sizes | Small HP | Boss HP (stat 48) | Enemy shot speed | Enemy fire interval |
|---|---|---|---|---|---|---|
| 1 | 6 | 2,3,4,3,5,6 | 7 | 186 | 184 | 1.78 s |
| 20 | 7 | 2,3,3,2,5,5,6 | 9 | 215 | 232 | 1.53 s |
| 40 | 9 | 2…7 | 11 | 246 | 282 | 1.26 s |
| 60 | 10 | 3…8 | 13 | 276 | 333 | 0.99 s |
| 80 | 12 | 3…9 | 15 | 307 | 383 | 0.73 s |
| 100 | 14 | 4…10 | 17 | 338 | 434 | 0.46 s |

Gear is supposed to matter: enemy HP scales with `power^0.78` while player DPS scales linearly, so upgrades still shorten time-to-kill.

## Problems found

1. **Squad waves ignored the wave size.** `formSquad()` padded every squad to 1 leader + 6 escorts. Level 1 wave 2 is meant to spawn 3 craft; the pad spawned 7. Wave 4 is a breather of 3 and also became 7. That erased the early ramp and the every-fourth-wave rest.
2. **Gift crates never dropped.** `dropDueGifts()` was emptied when $BLUST moved to server-side kill/boss pay. The crate magnet, HUD star, gift plan, and win hold still assumed crates existed.
3. **Follow and homing depended on frame rate.** Movement used `lerp * min(1, dt * rate)`. At 30 FPS vs 60 FPS the fighter, drones, tanks, and missiles did not travel the same path.
4. **Combat numbers lived in several files.** Shot speeds, fire intervals, life dial, and HP formulas were easy to drift apart. Hangar DPS already came from `stats.js`; the live guns did not share a single config.
5. **README drift.** Copy still said fighter damage rises to 3x by level 100. Live damage is gear-based; level mainly raises enemy HP, shot speed, fire rate, and wave count.
6. **Level 1 Standard was harsh for the starter ship.** Playtest: human drag often died in 25 to 50 seconds. Relaxed was winnable. Level 1 still planted tanks and bunkers from wave 2, plus boats and patrols, even though the air pool does not unlock ground craft until level 6. Aimed shots stayed at 20%.
7. **Player shots were thin against the ground.** Forward bolts were 4.4×16 px pale cyan with no outline, so they disappeared on valley, desert, frost, and jungle maps.

Hitboxes, starter 2-damage shot, SAM chip damage, and the 0.6 life dial were left as they are. Those are the current feel after several owner HP cuts.

## Changes in the first gunplay pass

| Item | Before | After | Why |
|---|---|---|---|
| Squad size | Always 7 craft | Same as the wave's air craft; skip if fewer than 2 air units | Restores the wave ramp and breather waves |
| Gift crates | Never spawned | Drop on the old wave/delay plan; +25 points, not $BLUST | Restores pickup play without opening a second token faucet |
| Follow / homing | `min(1, dt * rate)` | `1 - exp(-rate * dt)` | Same handling at 30, 45, and 60 FPS |
| Tunables | Spread across `game.js` / `stats.js` | `src/combat-config.js` | One place to retune shot speed, fire interval, HP, squads, dt cap |
| Simulation step | `min(0.033, raw)` inline | `MAX_DT` in config | Documents the hitch cap that stops bullets tunneling |
| HUD crates | Star showed rounded $BLUST only | `taken/total · N $B` | Players can see both pickups and live earnings |

Unchanged on purpose: fire-mode DPS ladder (forward 12.5 → sonic 76 at tier 1), boss per-second damage guard, difficulty multipliers, enemy shot patterns, player hit radius.

## Level 1 Standard and shot readability

Playtest after the squad fix: Level 1 on Standard was still harsh for a starter Scout. This pass eases **Level 1 Standard only**. Level 2+ and Relaxed/Fierce keep the previous pace. Squads still keep wave size. Enemy HP, starter DPS, hull, hitboxes, and payout math stay the same.

| Item | Before | After | Why |
|---|---|---|---|
| Level 1 Standard enemy fire interval | 1.78 s | 2.3496 s (`× 1.32`) | Gives a careful starter-ship run more time between volleys |
| Level 1 Standard enemy shot speed | 184 | 150.88 (`× 0.82`) | Incoming fire is easier to read and dodge |
| Level 1 Standard aimed-shot share | 20% | 10% | Fewer shots track the ship during the opening |
| Level 1 Standard ground fire | Tanks/bunkers from wave 2, plus boats and patrols | Air waves only; wave size unchanged | Ground aimed fire was extra pressure the level 1 pool did not intend |
| Player shot look | 4.4×16 px, no outline | 7.4×22 px, dark outline, white core, short trail | Bolts stay readable on light and dark ground |
| Player shot hit reach | 4 | 4 | Readability only; gunplay does not get a larger hitbox |

Level 1 Relaxed and Fierce still use the old ground spawns and the old 1.78 s / 184 / 20% numbers, then apply their own difficulty multipliers.

## After values to hold

- Level 1 small enemy: **7 HP**
- Level 1 boss (hp stat 48): **186 HP**
- Starter DPS: **14.435**
- Squad: **no extra spawns**
- Crate drops: **on**, score only
- Movement: **frame-rate independent**
- Level 1 Standard fire interval: **2.3496 s**
- Level 1 Standard shot speed: **150.88**
- Level 1 Standard aimed share: **0.10**
- Level 1 Standard ground fire: **off**
- Player shot look: **7.4 × 22**, hit reach **4**

`npm test` locks these numbers.

## Suggested later tuning (not in this PR)

- Phone playtest of levels 1–5 after this Level 1 ease. If later early waves feel empty, raise `waveStart` by 1 instead of padding squads.
- Consider a slightly larger player hurtbox on touch devices if deaths feel cheap; do not change it without a recorded hit-rate sample.
- README combat paragraph should be rewritten to match gear-based damage.
- If 30 FPS phones still feel late on missiles, raise homing `turn` in one config constant rather than special-casing mobile.
