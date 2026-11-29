// Ember Duel — the fight itself: stepping the simulation one 60Hz frame.
// One file, one job: inputs, physics, hits, blocks, projectiles, rounds, KO.

import {
  ARENA, BLAST_COST, GRAVITY, JUMP_VELOCITY, MAX_HP, MAX_METER,
  MOVES, ROUND_TIME, ROUNDS_TO_WIN, STEP, VIEW, WALK_SPEED, DASH_SPEED, DASH_TIME, GROUND_Y,
} from './config.js';
import { STATE, canAct, isBlocking, makeFighter } from './fighters.js';
import { attackBox, boxesOverlap, hurtBox, moveData } from './moves.js';

export const PHASE = { INTRO: 'intro', FIGHT: 'fight', ROUND_END: 'roundEnd', MATCH_END: 'matchEnd' };

export function makeWorld(seed) {
  return {
    rngState: seed >>> 0,
    phase: PHASE.INTRO,
    phaseTimer: 0,
    round: 1,
    timer: ROUND_TIME,
    timerAcc: 0,
    hitstop: 0,
    shake: 0,
    slowmo: 0,
    banner: '',
    bannerTimer: 0,
    fighters: [makeFighter(0, 380, 1), makeFighter(1, 900, -1)],
    projectiles: [],
    particles: [],
    events: [], // { type: 'hit'|'block'|'ko'|'bell'|'blast'|'whiff'|'round'|'win', x, y }
    winner: null,
    roundWinner: null,
  };
}

export function resetRound(world) {
  world.fighters = [makeFighter(0, 380, 1), makeFighter(1, 900, -1)];
  world.fighters[0].wins = world._wins0 ?? 0;
  world.fighters[1].wins = world._wins1 ?? 0;
  world.projectiles = [];
  world.particles = world.particles.filter((p) => p.ambient);
  world.phase = PHASE.INTRO;
  world.phaseTimer = 0;
  world.timer = ROUND_TIME;
  world.timerAcc = 0;
  world.hitstop = 0;
  world.slowmo = 0;
  world.banner = `ROUND ${world.round}`;
  world.bannerTimer = 90;
  world.roundWinner = null;
}

/** Deterministic RNG (mulberry32) so staged screenshots repeat exactly. */
export function rng(world) {
  world.rngState = (world.rngState + 0x6d2b79f5) >>> 0;
  let t = world.rngState;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function startAttack(f, moveId) {
  const m = MOVES[moveId];
  if (moveId === 'blast' && f.meter < (m.cost ?? 0)) return false;
  if (moveId === 'blast') f.meter -= m.cost;
  f.state = STATE.ATTACK;
  f.moveId = moveId;
  f.attackPhase = 0;
  f.moveHitDone = false;
  f.vx = 0;
  return true;
}

function applyHit(world, attacker, defender, moveId, x, y) {
  const m = MOVES[moveId];
  const blocked = isBlocking(defender) && defender.facing === -attacker.facing;
  const dmg = blocked ? 1 : m.damage;
  defender.hp = Math.max(0, defender.hp - dmg);
  defender.flash = blocked ? 0 : 6;
  defender.blockFlash = blocked ? 8 : 0;
  const dir = attacker.facing;
  if (blocked) {
    defender.state = STATE.BLOCKSTUN;
    defender.stateTimer = m.blockstun;
    defender.vx = dir * 2;
    attacker.meter = Math.min(MAX_METER, attacker.meter + 3);
    defender.meter = Math.min(MAX_METER, defender.meter + 5);
    world.events.push({ type: 'block', x, y });
    world.hitstop = 3;
  } else {
    defender.state = m.knockdown ? STATE.DOWN : STATE.HITSTUN;
    defender.stateTimer = m.knockdown ? 42 : m.hitstun;
    defender.vx = dir * m.knockback;
    if (!defender.onGround) defender.vy = -3;
    attacker.meter = Math.min(MAX_METER, attacker.meter + m.meter);
    defender.meter = Math.min(MAX_METER, defender.meter + 4);
    world.events.push({ type: 'hit', x, y, strong: m.damage >= 9 });
    world.hitstop = m.damage >= 9 ? 7 : 5;
    world.shake = Math.max(world.shake, m.damage >= 9 ? 9 : 5);
  }
  if (defender.hp <= 0) endRound(world, attacker, defender);
}

function endRound(world, winner, loser) {
  if (world.phase !== PHASE.FIGHT) return;
  winner.wins += 1;
  world._wins0 = world.fighters[0].wins;
  world._wins1 = world.fighters[1].wins;
  world.roundWinner = winner;
  loser.state = STATE.KO;
  loser.stateTimer = 9999;
  loser.hp = 0;
  winner.state = STATE.WIN;
  winner.stateTimer = 9999;
  world.phase = PHASE.ROUND_END;
  world.phaseTimer = 0;
  world.banner = 'K.O.!';
  world.bannerTimer = 130;
  world.slowmo = 40;
  world.shake = 14;
  world.events.push({ type: 'ko', x: loser.x, y: GROUND_Y - 60 });
  if (winner.wins >= ROUNDS_TO_WIN) {
    world.winner = winner;
    world.phase = PHASE.MATCH_END;
    world.banner = `${winner.name} WINS!`;
    world.bannerTimer = 9999;
  }
}

function endRoundTimeout(world) {
  if (world.phase !== PHASE.FIGHT) return;
  const [a, b] = world.fighters;
  if (a.hp === b.hp) {
    world.banner = 'DRAW';
    world.bannerTimer = 110;
    world.phase = PHASE.ROUND_END;
    world.phaseTimer = 0;
    world.roundWinner = null;
    return;
  }
  endRound(world, a.hp > b.hp ? a : b, a.hp > b.hp ? b : a);
  world.banner = 'TIME!';
}

/** Spawn a fireball projectile from the attacker. */
function spawnBlast(world, f) {
  const dir = f.facing;
  world.projectiles.push({
    x: f.x + dir * (f.width / 2 + 18),
    y: GROUND_Y - f.y - 82,
    vx: dir * 9.5,
    owner: f.id,
    damage: MOVES.blast.damage,
    life: 130,
    r: 16,
  });
  world.events.push({ type: 'blast', x: f.x + dir * 60, y: GROUND_Y - f.y - 82 });
}

function stepFighter(world, f, foe, input) {
  const m = f.moveId ? MOVES[f.moveId] : null;
  f.flash = Math.max(0, f.flash - 1);
  f.blockFlash = Math.max(0, f.blockFlash - 1);
  if (f.stateTimer > 0 && f.state !== STATE.KO && f.state !== STATE.WIN) f.stateTimer -= 1;

  switch (f.state) {
    case STATE.INTRO:
      if (f.stateTimer <= 0) f.state = STATE.IDLE;
      break;
    case STATE.HITSTUN:
    case STATE.BLOCKSTUN:
      if (f.stateTimer <= 0) { f.state = STATE.IDLE; f.vx = 0; }
      break;
    case STATE.DOWN:
      if (f.stateTimer <= 0) { f.state = STATE.IDLE; f.vx = 0; }
      break;
    case STATE.ATTACK: {
      f.attackPhase += 1;
      const total = m.startup + m.active + m.recovery;
      if (f.moveId === 'blast' && f.attackPhase === m.startup) spawnBlast(world, f);
      if (f.attackPhase >= total) {
        f.state = STATE.IDLE;
        f.moveId = null;
        f.attackPhase = 0;
      }
      break;
    }
    case STATE.KO:
    case STATE.WIN:
      break;
    default: {
      // Neutral: walk, jump, dash, block, or start an attack.
      const wantBlock = input.block && f.onGround;
      if (wantBlock) {
        f.state = STATE.BLOCK;
        f.vx = 0;
      } else {
        if (f.dashTimer > 0) {
          // Mid-dash: keep the burst velocity, steer nothing.
          f.dashTimer -= 1;
        } else if (input.dash && f.onGround) {
          f.dashTimer = DASH_TIME;
          f.vx = (input.left || input.right ? (input.right ? 1 : -1) : f.facing) * DASH_SPEED;
          world.events.push({ type: 'dash', x: f.x, y: GROUND_Y - 6 });
        } else if (input.left || input.right) {
          f.state = STATE.WALK;
          f.vx = (input.right ? 1 : 0) * WALK_SPEED + (input.left ? -1 : 0) * WALK_SPEED;
          f.walkCycle += 1;
        } else {
          f.state = STATE.IDLE;
          f.vx = 0;
        }
        // A jump can start from a walk or a dash (a dash-jump crosses the
        // stage fast); it is separate from the horizontal choice above.
        if (input.jump && f.onGround) {
          f.vy = JUMP_VELOCITY;
          f.onGround = false;
          f.state = STATE.JUMP;
        }
      }
      // Attacks (grounded or jumping jab only).
      if (input.jab) startAttack(f, 'jab');
      else if (input.kick && f.onGround) startAttack(f, 'kick');
      else if (input.sweep && f.onGround) startAttack(f, 'sweep');
      else if (input.blast && f.onGround) {
        if (!startAttack(f, 'blast')) world.events.push({ type: 'nometer', x: f.x, y: GROUND_Y - f.y - 130 });
      }
      break;
    }
  }

  // Face the foe while neutral.
  if (canAct(f) || f.state === STATE.IDLE || f.state === STATE.WALK) {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  // Physics.
  if (!f.onGround) {
    f.vy += GRAVITY;
    if (f.vy > 0 && f.state === STATE.JUMP) f.state = STATE.JUMP;
  }
  f.x += f.vx;
  f.y += f.vy;
  if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; if (f.state === STATE.JUMP) f.state = STATE.IDLE; }
  else f.onGround = false;
  // Friction on the ground while stunned or idle.
  if (f.onGround && (f.state === STATE.HITSTUN || f.state === STATE.BLOCKSTUN || f.state === STATE.DOWN)) {
    f.vx *= 0.82;
    if (Math.abs(f.vx) < 0.3) f.vx = 0;
  }
  f.x = Math.max(ARENA.left + f.width / 2, Math.min(ARENA.right - f.width / 2, f.x));

  // Body push: fighters cannot pass through each other.
  const foeBox = hurtBox(foe);
  const myBox = hurtBox(f);
  if (boxesOverlap(myBox, foeBox) && f.onGround && foe.onGround) {
    const overlap = (myBox.x + myBox.w / 2) - (foeBox.x + foeBox.w / 2);
    const push = overlap >= 0 ? 1.5 : -1.5;
    f.x += push;
    f.x = Math.max(ARENA.left + f.width / 2, Math.min(ARENA.right - f.width / 2, f.x));
  }
}

function stepProjectiles(world) {
  for (const p of world.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    const target = world.fighters[1 - p.owner];
    if (target.state !== STATE.KO) {
      const tb = hurtBox(target);
      if (p.x + p.r > tb.x && p.x - p.r < tb.x + tb.w && p.y > tb.y && p.y < tb.y + tb.h) {
        const atk = world.fighters[p.owner];
        applyHit(world, atk, target, 'blast', p.x, p.y);
        p.life = 0;
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.life > 0 && p.x > 0 && p.x < VIEW.width);
}

function stepMelee(world) {
  for (let i = 0; i < 2; i += 1) {
    const f = world.fighters[i];
    const foe = world.fighters[1 - i];
    if (f.state !== STATE.ATTACK || f.moveHitDone || f.moveId === 'blast') continue;
    const box = attackBox(f);
    if (!box) continue;
    const hb = hurtBox(foe);
    if (foe.state === STATE.KO) continue;
    if (boxesOverlap(box, hb)) {
      f.moveHitDone = true;
      applyHit(world, f, foe, f.moveId, foe.x - foe.facing * 20, GROUND_Y - foe.y - 80);
    }
  }
}

/** One fixed step. `inputs` is [p1input, p2input]; each is {left,right,jump,block,jab,kick,sweep,blast,dash}. */
export function stepWorld(world, inputs) {
  world.events = [];
  if (world.bannerTimer > 0) world.bannerTimer -= 1;
  if (world.shake > 0) world.shake -= 1;

  if (world.phase === PHASE.INTRO) {
    world.phaseTimer += 1;
    if (world.phaseTimer > 110) {
      world.phase = PHASE.FIGHT;
      world.banner = 'FIGHT!';
      world.bannerTimer = 55;
      world.events.push({ type: 'bell', x: VIEW.width / 2, y: 200 });
      world.fighters.forEach((f) => { f.state = STATE.IDLE; });
    }
    return;
  }
  if (world.phase === PHASE.ROUND_END) {
    world.phaseTimer += 1;
    if (world.phaseTimer > 150) {
      if (world.winner) { world.phase = PHASE.MATCH_END; return; }
      // A draw replays the same round number; a decided round advances it.
      if (world.roundWinner) world.round += 1;
      resetRound(world);
    }
    return;
  }
  if (world.phase === PHASE.MATCH_END) return;

  // FIGHT phase.
  if (world.slowmo > 0) { world.slowmo -= 1; return; }
  if (world.hitstop > 0) { world.hitstop -= 1; return; }

  world.timerAcc += STEP;
  if (world.timerAcc >= 1) {
    world.timerAcc -= 1;
    world.timer -= 1;
    if (world.timer <= 0) { endRoundTimeout(world); return; }
  }

  stepFighter(world, world.fighters[0], world.fighters[1], inputs[0]);
  stepFighter(world, world.fighters[1], world.fighters[0], inputs[1]);
  // Body separation: grounded fighters cannot stand inside each other, but a
  // jumping fighter can cross over the other one (a cross-up).
  const a = world.fighters[0];
  const b = world.fighters[1];
  if (a.onGround && b.onGround) {
    const overlap = 44 - Math.abs(a.x - b.x);
    if (overlap > 0) {
      const push = overlap / 2;
      if (a.x < b.x) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
    }
  }
  stepMelee(world);
  stepProjectiles(world);
}

export { STEP };
