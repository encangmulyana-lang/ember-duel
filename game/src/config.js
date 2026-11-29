// Ember Duel — shared constants: arena, physics, rounds and the move table.
// One file, one job: every number the rest of the game tunes lives here.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 600;
export const ARENA = { left: 80, right: 1200 };
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.4;
export const DASH_SPEED = 11;
export const DASH_TIME = 10;
export const JUMP_VELOCITY = -15.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const BLAST_COST = 25;
export const STEP = 1 / 60;

// A move: frames at 60fps. startup frames before the hitbox is live, active
// frames while it can hit, recovery frames before the fighter can act again.
export const MOVES = {
  jab:   { name: 'Ember Jab',    startup: 4,  active: 4,  recovery: 8,  damage: 4,  range: 82,  reach: 46, knockback: 3.5, hitstun: 11, blockstun: 7,  meter: 6,  knockdown: false },
  kick:  { name: 'Roundhouse',   startup: 8,  active: 5,  recovery: 14, damage: 7,  range: 108, reach: 58, knockback: 6,   hitstun: 15, blockstun: 10, meter: 9,  knockdown: false },
  sweep: { name: 'Cinder Sweep', startup: 12, active: 6,  recovery: 20, damage: 9,  range: 124, reach: 66, knockback: 9,   hitstun: 20, blockstun: 13, meter: 12, knockdown: true },
  blast: { name: 'Ember Blast',  startup: 14, active: 0,  recovery: 22, damage: 10, range: 0,   reach: 0,  knockback: 7,   hitstun: 16, blockstun: 11, meter: 0,  knockdown: false, cost: BLAST_COST },
};

// Colours for the two spirits and the dusk stage.
export const PALETTE = {
  kaji: { body: '#ff5a2a', bodyDark: '#c22e0e', glow: '#ffb347', light: '#ffd9a0', name: 'KAJI' },
  rin:  { body: '#2ad4c4', bodyDark: '#0e7d74', glow: '#8ef5e6', light: '#d2fff6', name: 'RIN' },
  skyTop: '#1b1440',
  skyMid: '#4a2358',
  skyLow: '#c65a2e',
  moon: '#ffe9b8',
  stone: '#4a4457',
  stoneDark: '#332e40',
  moss: '#5f9e5a',
};
