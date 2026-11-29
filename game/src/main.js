// Ember Duel — the game loop: screens, fixed-timestep simulation, events to
// sound and particles, and the staged screenshot mode behind ?shot=.
// One file, one job: wiring everything together, no rules and no drawing.

import { VIEW } from './config.js';
import { makeWorld, resetRound, stepWorld, PHASE, STEP } from './combat.js';
import { render } from './render.js';
import { attachInput, createInput, readInputs, takeClick, takeUiKey } from './input.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { spawnEmber, updateParticles } from './particles.js';
import { handleWorldEvents } from './events.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;

const input = createInput();
attachInput(input, canvas);

let screen = 'title';
let world = makeWorld(seed);
let paused = false;
let lastTime = 0;
let acc = 0;

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

function startMatch() {
  world = makeWorld((Math.random() * 0xffffffff) >>> 0);
  resetRound(world);
  screen = 'game';
  paused = false;
  setStatus('Round 1. Kaji versus Rin. Fight!');
}

function setButtons() {
  if (screen === 'title') {
    input.buttons = [{ id: 'start', x: VIEW.width / 2 - 130, y: 540, w: 260, h: 58 }];
  } else if (screen === 'matchEnd') {
    input.buttons = [{ id: 'rematch', x: VIEW.width / 2 - 130, y: 420, w: 260, h: 58 }];
  } else {
    input.buttons = [];
  }
}

function handleUi() {
  const key = takeUiKey(input);
  if (key === 'KeyM') toggleMute();
  if (key === 'Enter' && screen === 'title') { ensureAudio(); sfx('click'); startMatch(); return; }
  if (key === 'KeyR' && (screen === 'matchEnd' || screen === 'game')) { ensureAudio(); sfx('click'); startMatch(); return; }
  if (key === 'KeyP' && screen === 'game') { paused = !paused; return; }
  const click = takeClick(input);
  if (click === 'start' && screen === 'title') { ensureAudio(); sfx('click'); startMatch(); return; }
  if (click === 'rematch' && screen === 'matchEnd') { ensureAudio(); sfx('click'); startMatch(); return; }
  if (click === 'stage') ensureAudio();
}

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  handleUi();
  setButtons();
  if (screen === 'title') {
    // Title fighters idle on the stage; embers drift.
    if (Math.random() < 0.1) spawnEmber(world);
    updateParticles(world);
    render(ctx, world, 'title', time);
    return;
  }
  if (paused) {
    world.paused = true;
    render(ctx, world, 'game', time);
    return;
  }
  world.paused = false;
  acc += dt;
  while (acc >= STEP) {
    acc -= STEP;
    const inputs = readInputs(input);
    stepWorld(world, inputs);
    handleWorldEvents(world, { sound: true });
    updateParticles(world);
    if (Math.random() < 0.12) spawnEmber(world);
    if (world.phase === PHASE.MATCH_END) screen = 'matchEnd';
  }
  render(ctx, world, screen, time);
}

// Staged screenshot mode: render one frozen frame and stop.
if (shotName) {
  const staged = stageShot(shotName, seed);
  world = staged.world;
  screen = staged.screen;
  render(ctx, world, screen, 1000);
  setStatus(`Ember Duel screenshot scene: ${shotName}`);
  window.__shotDone = true;
} else {
  setStatus('Ember Duel. Press Enter or click Start Fight.');
  requestAnimationFrame(frame);
}
