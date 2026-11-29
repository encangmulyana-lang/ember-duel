// Ember Duel — staged screenshot scenes behind ?shot=fight|special|block|ko.
// One file, one job: drive the real simulation with scripted inputs so each
// screenshot is a real render of the game's own code, the same every run.

import { makeWorld, resetRound, stepWorld, PHASE } from './combat.js';
import { updateParticles, spawnEmber } from './particles.js';
import { handleWorldEvents } from './events.js';

const EMPTY = { left: false, right: false, jump: false, block: false, jab: false, kick: false, sweep: false, blast: false, dash: false };

/** One simulation frame for a staged scene: step, sparks, drift. */
function stepShot(world, inputs) {
  stepWorld(world, inputs);
  handleWorldEvents(world, { sound: false });
  updateParticles(world);
  if (world.particles.filter((p) => p.ambient).length < 14) spawnEmber(world);
}

/** Let the sparks from the frozen frame spread for a few frames first. */
function settle(world) {
  for (let i = 0; i < 4; i += 1) updateParticles(world);
}

/** The fight scene: walk in, trade blows, freeze the frame a hit lands. */
function stageFight(world) {
  const script = (frame) => {
    const p1 = { ...EMPTY };
    const p2 = { ...EMPTY };
    if (frame < 55) { p1.right = true; p2.left = true; }
    else if (frame === 60) p1.jab = true;
    else if (frame === 78) p2.kick = true;
    else if (frame === 100) p1.kick = true;
    else if (frame === 122) p2.jab = true;
    else if (frame === 140) p1.jab = true;
    else if (frame === 160) p2.sweep = true;
    else if (frame === 185) p1.kick = true;
    return [p1, p2];
  };
  for (let frame = 0; frame < 400; frame += 1) {
    stepShot(world, script(frame, world));
    if (world.events.some((e) => e.type === 'hit') && world.phase === PHASE.FIGHT) {
      settle(world);
      return 'game';
    }
  }
  return 'game';
}

/** The special scene: Kaji fires his Ember Blast and it lands on Rin. */
function stageSpecial(world) {
  const script = (frame) => {
    const p1 = { ...EMPTY };
    const p2 = { ...EMPTY };
    if (frame < 40) { p1.right = true; p2.left = true; }
    else if (frame === 48) p1.blast = true;
    else if (frame > 60) p2.left = true;
    return [p1, p2];
  };
  for (let frame = 0; frame < 500; frame += 1) {
    stepShot(world, script(frame, world));
    if (world.events.some((e) => e.type === 'hit') && world.phase === PHASE.FIGHT) {
      settle(world);
      return 'game';
    }
  }
  return 'game';
}

/** The block scene: Rin holds block and turns Kaji's roundhouse aside. */
function stageBlock(world) {
  const script = (frame) => {
    const p1 = { ...EMPTY };
    const p2 = { ...EMPTY };
    if (frame < 45) { p1.right = true; p2.left = true; }
    if (frame >= 50) p2.block = true;
    if (frame === 58) p1.kick = true;
    return [p1, p2];
  };
  for (let frame = 0; frame < 400; frame += 1) {
    stepShot(world, script(frame, world));
    if (world.events.some((e) => e.type === 'block')) {
      settle(world);
      return 'game';
    }
  }
  return 'game';
}

/** The KO scene: Kaji beats Rin down twice and takes the match. */
function stageKo(world) {
  const script = (frame) => {
    const p1 = { ...EMPTY };
    const p2 = { ...EMPTY };
    // Relentless pressure, jabs and kicks only: sweeps shove Rin to the wall,
    // and the winner screen reads better with her near the middle.
    const foe = world.fighters[1];
    const me = world.fighters[0];
    if (world.phase === PHASE.FIGHT) {
      const gap = Math.abs(foe.x - me.x);
      const nearWall = foe.x > 980 || foe.x < 300;
      // Only cross over from the centre side of her: once on the wall side,
      // attack from there and shove her back toward the middle instead.
      const centreSide = (foe.x > 980 && me.x < foe.x) || (foe.x < 300 && me.x > foe.x);
      if (nearWall && centreSide && gap < 130 && me.onGround) {
        // Dash-jump over her and switch sides, so the next hits push her
        // back toward the middle instead of pinning her against the wall.
        if (foe.x > me.x) p1.right = true; else p1.left = true;
        p1.jump = true;
        p1.dash = true;
      } else if (gap > 110) { if (foe.x > me.x) p1.right = true; else p1.left = true; }
      else if (frame % 40 === 0) p1.jab = true;
      else if (frame % 40 === 16) p1.kick = true;
      else if (frame % 40 === 28) p1.jab = true;
    }
    return [p1, p2];
  };
  for (let frame = 0; frame < 3600; frame += 1) {
    stepShot(world, script(frame, world));
    if (world.phase === PHASE.MATCH_END) {
      settle(world);
      return 'matchEnd';
    }
  }
  return 'game';
}

/**
 * Set the world to the named scene and return the screen to render.
 * Names: fight | special | block | ko | anything else = title.
 */
export function stageShot(name, seed = 1) {
  const world = makeWorld(seed);
  resetRound(world);
  // Skip the intro banner so the fight is already underway.
  world.phase = PHASE.FIGHT;
  world.banner = '';
  world.bannerTimer = 0;
  world.fighters.forEach((f) => { f.state = 'idle'; });
  if (name === 'fight') return { world, screen: stageFight(world) };
  if (name === 'special') return { world, screen: stageSpecial(world) };
  if (name === 'block') return { world, screen: stageBlock(world) };
  if (name === 'ko') return { world, screen: stageKo(world) };
  return { world, screen: 'title' };
}
