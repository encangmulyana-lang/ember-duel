// Ember Duel — moves: what each attack is and where its hitbox sits.
// One file, one job: move data lookups and hitbox geometry, nothing about rules.

import { MOVES, GROUND_Y } from './config.js';

export function moveData(moveId) {
  return MOVES[moveId];
}

/**
 * The attack hitbox while a move is in its active frames: a rectangle reaching
 * out from the fighter's front. Returns null outside the active window.
 * x/y are the fighter's feet position; the box is centred on the torso.
 */
export function attackBox(f) {
  if (!f.moveId) return null;
  const m = MOVES[f.moveId];
  const phase = f.attackPhase;
  if (phase < m.startup || phase >= m.startup + m.active) return null;
  const front = f.x + (f.facing * f.width) / 2;
  const x0 = f.facing === 1 ? front : front - m.range;
  const height = f.moveId === 'sweep' ? 46 : 62;
  const top = GROUND_Y - f.y - 96;
  return { x: x0, y: top, w: m.range, h: height };
}

/** The hurtbox: the fighter's body, used for being hit and for projectiles. */
export function hurtBox(f) {
  const crouch = f.state === 'block' || f.moveId === 'sweep';
  const height = f.state === 'down' ? 44 : crouch ? 84 : f.height;
  const top = GROUND_Y - f.y - height;
  return { x: f.x - f.width / 2, y: top, w: f.width, h: height };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
