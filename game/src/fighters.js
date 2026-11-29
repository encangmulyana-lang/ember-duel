// Ember Duel — the two fighters: who they are and the state each one carries.
// One file, one job: fighter identity and per-fighter state, nothing about rules.

import { MAX_HP, MAX_METER, PALETTE } from './config.js';

// Fighter states. 'attack' carries moveId + phase in attackTimer; 'down' is a
// knockdown; 'ko' and 'win' are the match-end poses.
export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  ATTACK: 'attack',
  HITSTUN: 'hitstun',
  BLOCKSTUN: 'blockstun',
  DOWN: 'down',
  KO: 'ko',
  WIN: 'win',
  INTRO: 'intro',
};

export function makeFighter(id, x, facing) {
  const palette = id === 0 ? PALETTE.kaji : PALETTE.rin;
  return {
    id,
    name: palette.name,
    palette,
    x,
    y: 0, // feet offset above ground; 0 = standing on the platform
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    width: 62,
    height: 118,
    hp: MAX_HP,
    meter: 30,
    wins: 0,
    state: STATE.INTRO,
    stateTimer: 0,
    moveId: null,
    moveHitDone: false,
    attackPhase: 0, // frames spent in the current attack
    dashTimer: 0,
    onGround: true,
    walkCycle: 0,
    flash: 0, // white flash frames after being hit
    blockFlash: 0,
  };
}

/** A fighter is free to take a new action only in these states. */
export function canAct(f) {
  return f.state === STATE.IDLE || f.state === STATE.WALK || f.state === STATE.JUMP;
}

/** A fighter counts as blocking when holding block, grounded and facing the foe. */
export function isBlocking(f) {
  return f.state === STATE.BLOCK && f.onGround;
}
