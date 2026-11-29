# Ember Duel

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/encangmulyana-lang/ember-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/encangmulyana-lang/ember-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

Two ember spirits — Kaji, the Forge Flame, and Rin, the Frost Wisp — duel on a
floating shrine platform at dusk. A complete two-player fighting game that plays
offline in a desktop browser from its own static files: health bars, a 60-second
round clock, best of three rounds, and a winner screen.

**Moves, each with its own reach and recovery:** Ember Jab (fast, short), Roundhouse
(medium), Cinder Sweep (long, knocks down), Ember Blast (a fireball that costs
meter), plus block, jump, and double-tap dash. Hits freeze the action for a frame,
blocks flash a guard, and a KO slows time before the winner poses.

**Controls**

- Player 1: A/D move · W jump · S block · F jab · G kick · H sweep · J blast · double-tap ←/→ to dash
- Player 2: ←/→ move · ↑ jump · ↓ block · , jab · . kick · / sweep · Right Shift blast
- Mouse: click START / REMATCH. Enter starts, R rematches, P pauses, M mutes.

All art is drawn on the canvas and every sound is synthesized with WebAudio —
no assets, no network requests. Serve it with `node serve.ts` and open
http://localhost:8080, or run `MAKEFUN_OUTPUT_DIR=out node main.ts` to hand it in.
