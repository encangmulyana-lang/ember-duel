// Ember Duel — particles: hit sparks, dust, fireball trails, drifting embers.
// One file, one job: spawning, updating and drawing particles.

import { VIEW, GROUND_Y } from './config.js';
import { rng } from './combat.js';

export function spawnHitSparks(world, x, y, color, strong) {
  const n = strong ? 22 : 12;
  for (let i = 0; i < n; i += 1) {
    const a = rng(world) * Math.PI * 2;
    const sp = (strong ? 7 : 5) * (0.4 + rng(world));
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5,
      life: 16 + Math.floor(rng(world) * 12), maxLife: 28,
      size: 2 + rng(world) * 3.5, color, gravity: 0.25, ambient: false, shape: 'spark',
    });
  }
  // A bright core flash.
  world.particles.push({
    x, y, vx: 0, vy: 0, life: 6, maxLife: 6, size: strong ? 34 : 22,
    color: '#ffffff', gravity: 0, ambient: false, shape: 'flash',
  });
}

export function spawnBlockSparks(world, x, y) {
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (rng(world) - 0.5) * 2.2;
    const sp = 3 + rng(world) * 4;
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: 12 + Math.floor(rng(world) * 8), maxLife: 20,
      size: 2 + rng(world) * 2, color: '#bfe9ff', gravity: 0.1, ambient: false, shape: 'spark',
    });
  }
}

export function spawnDust(world, x, y, n = 6) {
  for (let i = 0; i < n; i += 1) {
    world.particles.push({
      x: x + (rng(world) - 0.5) * 40, y: y - rng(world) * 6,
      vx: (rng(world) - 0.5) * 2, vy: -0.5 - rng(world),
      life: 18 + Math.floor(rng(world) * 10), maxLife: 28,
      size: 3 + rng(world) * 4, color: '#8a7f9e', gravity: -0.02, ambient: false, shape: 'dust',
    });
  }
}

export function spawnBlastTrail(world, x, y, color) {
  world.particles.push({
    x, y, vx: 0, vy: 0, life: 10, maxLife: 10, size: 12,
    color, gravity: 0, ambient: false, shape: 'flash',
  });
}

/** One ambient ember drifting up through the dusk air. */
export function spawnEmber(world) {
  world.particles.push({
    x: rng(world) * VIEW.width, y: GROUND_Y + 40 + rng(world) * 40,
    vx: (rng(world) - 0.5) * 0.4, vy: -0.5 - rng(world) * 0.9,
    life: 240 + Math.floor(rng(world) * 120), maxLife: 360,
    size: 1.5 + rng(world) * 2.5, color: rng(world) < 0.7 ? '#ffb347' : '#ff7a3c',
    gravity: 0, ambient: true, shape: 'ember',
  });
}

export function updateParticles(world) {
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.gravity;
    p.life -= 1;
  }
  world.particles = world.particles.filter((p) => p.life > 0 && p.y > -20 && p.x > -20 && p.x < VIEW.width + 20);
}

export function drawParticles(ctx, world) {
  for (const p of world.particles) {
    const t = p.life / p.maxLife;
    ctx.globalAlpha = Math.max(0, Math.min(1, t * 1.4));
    if (p.shape === 'flash') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'dust') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * 0.6;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
