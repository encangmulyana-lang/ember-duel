// Ember Duel — input: keyboard for both fighters, mouse for the on-screen buttons.
// One file, one job: turning key and click events into per-frame player inputs.
// Attack keys are edge-triggered (pressed this frame); movement keys are held.
// Dash is a double-tap of a direction, like a real fighting game.

const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  jab: 'KeyF', kick: 'KeyG', sweep: 'KeyH', blast: 'KeyJ',
};
const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  jab: 'Comma', kick: 'Period', sweep: 'Slash', blast: 'ShiftRight',
};

const DASH_WINDOW_MS = 260;

export function createInput() {
  return {
    held: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: null },
    buttons: [], // { id, x, y, w, h } in canvas coordinates
    lastTap: { p1: { dir: null, t: 0 }, p2: { dir: null, t: 0 } },
    dash: { p1: false, p2: false },
    uiPressed: new Set(), // Enter, KeyR, KeyP, KeyM
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    if (!input.held.has(e.code)) input.pressed.add(e.code);
    input.held.add(e.code);
    if (['Enter', 'KeyR', 'KeyP', 'KeyM'].includes(e.code)) input.uiPressed.add(e.code);
    // Double-tap dash detection.
    for (const [who, map] of [['p1', P1_KEYS], ['p2', P2_KEYS]]) {
      for (const dir of ['left', 'right']) {
        if (e.code === map[dir]) {
          const last = input.lastTap[who];
          if (last.dir === dir && performance.now() - last.t < DASH_WINDOW_MS) {
            input.dash[who] = true;
            last.dir = null;
          } else {
            last.dir = dir;
            last.t = performance.now();
          }
        }
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    input.held.delete(e.code);
  });
  window.addEventListener('blur', () => {
    input.held.clear();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 1280;
    const y = ((e.clientY - r.top) / r.height) * 720;
    for (const b of input.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        input.mouse.clicked = b.id;
        return;
      }
    }
    input.mouse.clicked = 'stage';
  });
}

function readPlayer(input, map, who) {
  const held = input.held;
  const pressed = input.pressed;
  const out = {
    left: held.has(map.left),
    right: held.has(map.right),
    jump: pressed.has(map.jump),
    block: held.has(map.block),
    jab: pressed.has(map.jab),
    kick: pressed.has(map.kick),
    sweep: pressed.has(map.sweep),
    blast: pressed.has(map.blast),
    dash: input.dash[who],
  };
  input.dash[who] = false;
  return out;
}

/** Read both players' inputs for this frame and clear the edge-triggered keys. */
export function readInputs(input) {
  const p1 = readPlayer(input, P1_KEYS, 'p1');
  const p2 = readPlayer(input, P2_KEYS, 'p2');
  input.pressed.clear();
  return [p1, p2];
}

/** A UI key pressed since the last read ('Enter' | 'KeyR' | 'KeyP' | 'KeyM'). */
export function takeUiKey(input) {
  for (const k of ['Enter', 'KeyR', 'KeyP', 'KeyM']) {
    if (input.uiPressed.has(k)) {
      input.uiPressed.delete(k);
      return k;
    }
  }
  return null;
}

/** A clicked button id since the last read, or null. */
export function takeClick(input) {
  const c = input.mouse.clicked;
  input.mouse.clicked = null;
  return c;
}
