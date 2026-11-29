// Ember Duel — rendering: the dusk stage, the flame spirits, the HUD, the screens.
// One file, one job: everything drawn on the canvas, nothing about rules.

import { ARENA, GROUND_Y, MAX_HP, MAX_METER, PALETTE, ROUNDS_TO_WIN, VIEW } from './config.js';
import { STATE } from './fighters.js';
import { drawParticles } from './particles.js';
import { PHASE } from './combat.js';

// Displayed HP eases toward real HP so the bar visibly drains after a hit.
const displayHp = [MAX_HP, MAX_HP];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(0.82, PALETTE.skyLow);
  g.addColorStop(1, '#2a1a33');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Moon and stars.
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(1050, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,233,184,0.25)';
  ctx.beginPath();
  ctx.arc(1050, 110, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const stars = [[120, 70], [260, 130], [420, 60], [640, 90], [820, 50], [1180, 190], [80, 220], [560, 160]];
  for (const [x, y] of stars) {
    const tw = 0.5 + 0.5 * Math.sin(time * 0.002 + x);
    ctx.globalAlpha = 0.25 + 0.5 * tw;
    ctx.fillRect(x, y, 2.5, 2.5);
  }
  ctx.globalAlpha = 1;
  // Distant mountains.
  ctx.fillStyle = '#241a3d';
  ctx.beginPath();
  ctx.moveTo(0, 470);
  ctx.lineTo(180, 330); ctx.lineTo(360, 460); ctx.lineTo(560, 320);
  ctx.lineTo(760, 470); ctx.lineTo(960, 350); ctx.lineTo(1150, 460);
  ctx.lineTo(1280, 380); ctx.lineTo(1280, 470);
  ctx.closePath();
  ctx.fill();
  // Torii gate silhouette on the horizon.
  ctx.fillStyle = '#170f2b';
  ctx.fillRect(560, 400, 160, 14);
  ctx.fillRect(580, 414, 120, 10);
  ctx.fillRect(596, 424, 12, 62);
  ctx.fillRect(672, 424, 12, 62);
}

function drawLantern(ctx, x, y, time, phase) {
  const sway = Math.sin(time * 0.0012 + phase) * 4;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.strokeStyle = '#1c1426';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.lineTo(0, -30);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
  glow.addColorStop(0, 'rgba(255,170,80,0.55)');
  glow.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  roundRect(ctx, -16, -26, 32, 52, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd9a0';
  roundRect(ctx, -10, -20, 20, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#c22e0e';
  ctx.fillRect(-18, -30, 36, 6);
  ctx.fillRect(-18, 24, 36, 6);
  ctx.restore();
}

function drawStage(ctx, time) {
  drawSky(ctx, time);
  drawLantern(ctx, 150, 470, time, 0);
  drawLantern(ctx, 1130, 460, time, 2.1);
  drawLantern(ctx, 330, 500, time, 4.2);
  drawLantern(ctx, 950, 505, time, 1.2);
  // Floating stone platform.
  ctx.fillStyle = PALETTE.stoneDark;
  ctx.beginPath();
  ctx.moveTo(ARENA.left - 30, GROUND_Y);
  ctx.lineTo(ARENA.right + 30, GROUND_Y);
  ctx.lineTo(ARENA.right - 10, GROUND_Y + 52);
  ctx.lineTo(ARENA.left + 10, GROUND_Y + 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.stone;
  ctx.fillRect(ARENA.left - 30, GROUND_Y - 6, ARENA.right - ARENA.left + 60, 10);
  ctx.fillStyle = PALETTE.moss;
  ctx.fillRect(ARENA.left - 30, GROUND_Y - 8, ARENA.right - ARENA.left + 60, 4);
  // Slab seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const x of [300, 540, 780, 1020]) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 4);
    ctx.lineTo(x - 8, GROUND_Y + 48);
    ctx.stroke();
  }
  // Under-platform glow: the platform floats over the dusk.
  ctx.fillStyle = 'rgba(255,120,60,0.10)';
  ctx.beginPath();
  ctx.ellipse(VIEW.width / 2, GROUND_Y + 78, 520, 16, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Draw one flame spirit. All drawing faces right; the caller flips for -1. */
function drawFighter(ctx, f, time) {
  const p = f.palette;
  const tall = f.id === 0 ? 1.06 : 0.97;
  const wide = f.id === 0 ? 1.0 : 1.08;
  ctx.save();
  ctx.translate(f.x, GROUND_Y - f.y);
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Aura.
  const pulse = 0.5 + 0.1 * Math.sin(time * 0.004 + f.id * 2);
  const aura = ctx.createRadialGradient(0, -60, 10, 0, -60, 95);
  aura.addColorStop(0, p.glow + '55');
  aura.addColorStop(1, p.glow + '00');
  ctx.globalAlpha = pulse;
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, -60, 95, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.scale(f.facing * wide, tall);
  const down = f.state === STATE.DOWN || f.state === STATE.KO;
  if (down) {
    ctx.rotate(1.35);
    ctx.translate(0, -6);
  } else if (f.state === STATE.HITSTUN) {
    ctx.rotate(-0.12);
  } else if (f.state === STATE.BLOCK) {
    ctx.translate(-4, 0);
  }

  // Body: a flame teardrop.
  const bob = f.state === STATE.IDLE ? Math.sin(time * 0.004 + f.id * 3) * 2 : 0;
  const bodyGrad = ctx.createLinearGradient(0, -118, 0, 0);
  bodyGrad.addColorStop(0, p.light);
  bodyGrad.addColorStop(0.45, p.body);
  bodyGrad.addColorStop(1, p.bodyDark);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(0, -122 + bob);
  ctx.bezierCurveTo(26, -108 + bob, 34, -72, 30, -44);
  ctx.bezierCurveTo(28, -22, 20, -6, 0, -4);
  ctx.bezierCurveTo(-20, -6, -28, -22, -30, -44);
  ctx.bezierCurveTo(-34, -72, -26, -108 + bob, 0, -122 + bob);
  ctx.fill();
  // Horn tips for Kaji, frost crown for Rin.
  ctx.fillStyle = p.bodyDark;
  if (f.id === 0) {
    ctx.beginPath();
    ctx.moveTo(-14, -108);
    ctx.lineTo(-26, -132);
    ctx.lineTo(-6, -114);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14, -108);
    ctx.lineTo(26, -132);
    ctx.lineTo(6, -114);
    ctx.closePath();
    ctx.fill();
  } else {
    for (const [sx, sy, h] of [[-18, -104, 16], [0, -116, 20], [18, -104, 16]]) {
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy);
      ctx.lineTo(sx, sy - h);
      ctx.lineTo(sx + 6, sy);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Belly glow.
  ctx.fillStyle = p.light + 'aa';
  ctx.beginPath();
  ctx.ellipse(0, -34, 13, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Face: eyes look toward the foe.
  const lookX = 3;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(-8 + lookX, -84 + bob, 6.5, 0, Math.PI * 2);
  ctx.arc(10 + lookX, -84 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c1426';
  const angry = f.state === STATE.ATTACK;
  ctx.beginPath();
  ctx.arc(-6 + lookX, -84 + bob, 3, 0, Math.PI * 2);
  ctx.arc(12 + lookX, -84 + bob, 3, 0, Math.PI * 2);
  ctx.fill();
  if (angry) {
    ctx.strokeStyle = '#1c1426';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -94 + bob);
    ctx.lineTo(-2, -90 + bob);
    ctx.moveTo(18, -94 + bob);
    ctx.lineTo(6, -90 + bob);
    ctx.stroke();
  }
  // Mouth.
  ctx.strokeStyle = '#1c1426';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (f.state === STATE.WIN) {
    ctx.arc(2, -70 + bob, 7, 0.15 * Math.PI, 0.85 * Math.PI);
  } else {
    ctx.moveTo(-4, -68 + bob);
    ctx.lineTo(8, -68 + bob);
  }
  ctx.stroke();

  // Arms. The front arm stretches with the attack's reach.
  const reach = attackReach(f);
  ctx.strokeStyle = p.bodyDark;
  ctx.lineCap = 'round';
  // Back arm.
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-12, -58 + bob);
  ctx.lineTo(-26, -34);
  ctx.stroke();
  // Front arm.
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(10, -60 + bob);
  ctx.lineTo(26 + reach, -64 + bob + (f.moveId === 'sweep' ? 22 : 0));
  ctx.stroke();
  // Fist.
  ctx.fillStyle = p.light;
  ctx.beginPath();
  ctx.arc(28 + reach, -64 + bob + (f.moveId === 'sweep' ? 22 : 0), 9, 0, Math.PI * 2);
  ctx.fill();
  // Block guard: crossed glow in front.
  if (f.state === STATE.BLOCK || f.state === STATE.BLOCKSTUN) {
    ctx.strokeStyle = f.blockFlash > 0 ? '#ffffff' : '#9fdcff';
    ctx.lineWidth = f.blockFlash > 0 ? 7 : 4;
    ctx.beginPath();
    ctx.arc(34, -62 + bob, 30, -1.1, 1.1);
    ctx.stroke();
  }
  // Legs: two flame wisps.
  const step = f.state === STATE.WALK ? Math.sin(f.walkCycle * 0.35) * 7 : 0;
  ctx.fillStyle = p.bodyDark;
  ctx.beginPath();
  ctx.moveTo(-16, -6);
  ctx.quadraticCurveTo(-20 + step, 12, -12, 4);
  ctx.quadraticCurveTo(-8, 10, -6, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, -6);
  ctx.quadraticCurveTo(10 - step, 12, 18, 4);
  ctx.quadraticCurveTo(14, 10, 10, -4);
  ctx.closePath();
  ctx.fill();
  // Win pose: arm raised.
  if (f.state === STATE.WIN) {
    ctx.strokeStyle = p.bodyDark;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(10, -60 + bob);
    ctx.lineTo(30, -108 + bob);
    ctx.stroke();
    ctx.fillStyle = p.glow;
    ctx.beginPath();
    ctx.arc(32, -112 + bob, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  // Hit flash.
  if (f.flash > 0) {
    ctx.globalAlpha = Math.min(0.8, f.flash / 6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -122 + bob);
    ctx.bezierCurveTo(26, -108 + bob, 34, -72, 30, -44);
    ctx.bezierCurveTo(28, -22, 20, -6, 0, -4);
    ctx.bezierCurveTo(-20, -6, -28, -22, -30, -44);
    ctx.bezierCurveTo(-34, -72, -26, -108 + bob, 0, -122 + bob);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Dizzy stars when down or KO'd.
  if (down) {
    ctx.fillStyle = '#ffe9b8';
    for (let i = 0; i < 3; i += 1) {
      const a = time * 0.004 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 26, -128 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** How far the front fist reaches out right now (attack extension). */
function attackReach(f) {
  if (f.state !== STATE.ATTACK || !f.moveId) return 0;
  const m = { jab: 30, kick: 44, sweep: 52, blast: 26 }[f.moveId] ?? 0;
  const total = f.moveId === 'blast' ? 36 : 30;
  const p = Math.min(1, f.attackPhase / 8);
  const out = p < 0.5 ? p * 2 : 1 - (p - 0.5) * 1.2;
  return Math.max(0, m * out);
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const owner = world.fighters[p.owner];
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 12);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, owner.palette.glow);
    g.addColorStop(1, owner.palette.body + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = owner.palette.body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHealthBar(ctx, f, x, y, w, flip) {
  ctx.fillStyle = 'rgba(10,8,20,0.72)';
  roundRect(ctx, x - 3, y - 3, w + 6, 26, 6);
  ctx.fill();
  const frac = Math.max(0, f.hp / MAX_HP);
  const ghost = Math.max(0, displayHp[f.id] / MAX_HP);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, f.palette.body);
  grad.addColorStop(1, f.palette.glow);
  // Ghost (recent damage, white) drains behind the live bar.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const gx = flip ? x + w * (1 - ghost) : x;
  roundRect(ctx, gx, y, w * ghost, 20, 4);
  ctx.fill();
  ctx.fillStyle = grad;
  const fx = flip ? x + w * (1 - frac) : x;
  roundRect(ctx, fx, y, w * frac, 20, 4);
  ctx.fill();
  // Meter pips at the bar ends.
  ctx.fillStyle = '#ffe9b8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(f.name, flip ? x + w : x, y + 44);
}

function drawHud(ctx, world) {
  const [a, b] = world.fighters;
  displayHp[0] += (a.hp - displayHp[0]) * 0.06;
  displayHp[1] += (b.hp - displayHp[1]) * 0.06;
  if (Math.abs(displayHp[0] - a.hp) < 0.3) displayHp[0] = a.hp;
  if (Math.abs(displayHp[1] - b.hp) < 0.3) displayHp[1] = b.hp;
  drawHealthBar(ctx, a, 40, 28, 470, false);
  drawHealthBar(ctx, b, 770, 28, 470, true);
  // Round pips.
  for (let i = 0; i < ROUNDS_TO_WIN; i += 1) {
    ctx.fillStyle = i < a.wins ? '#ffd24a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(56 + i * 26, 66, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < b.wins ? '#ffd24a' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(1224 - i * 26, 66, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(10,8,20,0.72)';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd24a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 52, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = world.timer <= 10 ? '#ff6a4a' : '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.max(0, world.timer)), VIEW.width / 2, 54);
  ctx.textBaseline = 'alphabetic';
  // Meters.
  for (const [f, x] of [[a, 40], [b, 770]]) {
    ctx.fillStyle = 'rgba(10,8,20,0.6)';
    roundRect(ctx, x, VIEW.height - 34, 470, 14, 7);
    ctx.fill();
    const frac = f.meter / MAX_METER;
    ctx.fillStyle = f.meter >= 25 ? f.palette.glow : f.palette.bodyDark;
    roundRect(ctx, x, VIEW.height - 34, 470 * frac, 14, 7);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('METER  •  BLAST READY', x + 4, VIEW.height - 40);
  }
}

/** Big centre banner text with a pop-in scale. */
function drawBanner(ctx, text, sub, scale) {
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.85)';
  ctx.strokeText(text, 0, 0);
  const g = ctx.createLinearGradient(0, -60, 0, 10);
  g.addColorStop(0, '#ffe9b8');
  g.addColorStop(0.5, '#ffb347');
  g.addColorStop(1, '#ff5a2a');
  ctx.fillStyle = g;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = 'bold 24px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(20,10,40,0.85)';
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 44);
    ctx.fillText(sub, 0, 44);
  }
  ctx.restore();
}

function drawTitle(ctx, time) {
  ctx.fillStyle = 'rgba(12,8,28,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 96px sans-serif';
  const g = ctx.createLinearGradient(0, 150, 0, 250);
  g.addColorStop(0, '#ffe9b8');
  g.addColorStop(0.5, '#ff8a3c');
  g.addColorStop(1, '#ff3d2e');
  ctx.fillStyle = g;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  ctx.strokeText('EMBER DUEL', VIEW.width / 2, 210);
  ctx.fillText('EMBER DUEL', VIEW.width / 2, 210);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Two ember spirits. One floating shrine. Best of three rounds.', VIEW.width / 2, 258);
  // Fighter name plates.
  ctx.font = '900 34px sans-serif';
  ctx.fillStyle = '#ff5a2a';
  ctx.fillText('KAJI', 380, 470);
  ctx.fillStyle = '#2ad4c4';
  ctx.fillText('RIN', 900, 470);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('the Forge Flame', 380, 496);
  ctx.fillText('the Frost Wisp', 900, 496);
  // Start button.
  const pulse = 0.75 + 0.25 * Math.sin(time * 0.005);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd24a';
  roundRect(ctx, VIEW.width / 2 - 130, 540, 260, 58, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#241a10';
  ctx.font = '900 26px sans-serif';
  ctx.fillText('START FIGHT', VIEW.width / 2, 578);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press ENTER  •  P pause  •  M mute', VIEW.width / 2, 630);
}

function drawMatchEnd(ctx, world, time) {
  const w = world.winner;
  ctx.fillStyle = 'rgba(12,8,28,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 88px sans-serif';
  ctx.fillStyle = w.palette.glow;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(20,10,40,0.9)';
  ctx.strokeText(`${w.name} WINS!`, VIEW.width / 2, 280);
  ctx.fillText(`${w.name} WINS!`, VIEW.width / 2, 280);
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${w.wins} — ${world.fighters[1 - w.id].wins}   •   The shrine keeps its champion.`, VIEW.width / 2, 330);
  const pulse = 0.75 + 0.25 * Math.sin(time * 0.005);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd24a';
  roundRect(ctx, VIEW.width / 2 - 130, 420, 260, 58, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#241a10';
  ctx.font = '900 26px sans-serif';
  ctx.fillText('REMATCH', VIEW.width / 2, 458);
  ctx.font = '15px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('or press R', VIEW.width / 2, 510);
}

/** Draw the whole frame. `screen` is 'title' | 'game' | 'matchEnd'; `time` is ms. */
export function render(ctx, world, screen, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  if (world.shake > 0) {
    const s = world.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, time);
  if (screen === 'title') {
    drawFighter(ctx, world.fighters[0], time);
    drawFighter(ctx, world.fighters[1], time);
    drawTitle(ctx, time);
    ctx.restore();
    return;
  }
  drawProjectiles(ctx, world);
  // Draw the loser first so the winner overlaps on KO.
  const order = world.fighters[0].state === STATE.KO ? [0, 1] : world.fighters[1].state === STATE.KO ? [1, 0] : [0, 1];
  for (const i of order) drawFighter(ctx, world.fighters[i], time);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.bannerTimer > 0 && world.banner) {
    const age = 130 - world.bannerTimer;
    const scale = Math.min(1, age / 8) * (world.bannerTimer < 20 ? world.bannerTimer / 20 : 1);
    const sub = world.phase === PHASE.INTRO ? `${world.fighters[0].name}  vs  ${world.fighters[1].name}` : '';
    drawBanner(ctx, world.banner, sub, Math.max(0.01, scale));
  }
  if (screen === 'matchEnd') drawMatchEnd(ctx, world, time);
  else if (world.paused) {
    ctx.fillStyle = 'rgba(12,8,28,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 64px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.font = '18px sans-serif';
    ctx.fillText('Press P to resume', VIEW.width / 2, 370);
  }
  ctx.restore();
}
