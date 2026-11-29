// Ember Duel — sound: every effect synthesized with WebAudio, no audio files.
// One file, one job: the audio context and one function per sound.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(duration) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  return buf;
}

function burst({ freq = 800, dur = 0.08, type = 'sine', gain = 0.2, slide = 0, noise = 0, noiseFreq = 1200 }) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  out.gain.setValueAtTime(gain, t);
  out.gain.exponentialRampToValueAtTime(0.001, t + dur);
  out.connect(ctx.destination);
  if (freq > 0) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide !== 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    osc.connect(out);
    osc.start(t);
    osc.stop(t + dur);
  }
  if (noise > 0) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = noiseFreq;
    filter.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(noise, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(ng);
    ng.connect(ctx.destination);
    src.start(t);
  }
}

/** One named effect. Unknown names are silent. */
export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'swing': burst({ freq: 0, dur: 0.09, noise: 0.12, noiseFreq: 2600 }); break;
    case 'hit': burst({ freq: 160, dur: 0.12, type: 'triangle', gain: 0.32, slide: -90, noise: 0.2, noiseFreq: 900 }); break;
    case 'hitStrong': burst({ freq: 120, dur: 0.2, type: 'triangle', gain: 0.4, slide: -70, noise: 0.28, noiseFreq: 700 }); break;
    case 'block': burst({ freq: 1180, dur: 0.07, type: 'square', gain: 0.1, slide: -500, noise: 0.1, noiseFreq: 3400 }); break;
    case 'blast': burst({ freq: 420, dur: 0.3, type: 'sawtooth', gain: 0.14, slide: 900, noise: 0.16, noiseFreq: 1800 }); break;
    case 'ko': burst({ freq: 70, dur: 0.6, type: 'sine', gain: 0.5, slide: -40, noise: 0.3, noiseFreq: 300 }); break;
    case 'bell': burst({ freq: 1568, dur: 0.5, type: 'sine', gain: 0.18, slide: 0 }); burst({ freq: 2093, dur: 0.4, type: 'sine', gain: 0.1 }); break;
    case 'click': burst({ freq: 880, dur: 0.05, type: 'sine', gain: 0.14 }); break;
    case 'dash': burst({ freq: 0, dur: 0.08, noise: 0.1, noiseFreq: 2000 }); break;
    case 'jump': burst({ freq: 300, dur: 0.1, type: 'sine', gain: 0.08, slide: 240 }); break;
    case 'deny': burst({ freq: 220, dur: 0.09, type: 'square', gain: 0.08, slide: -60 }); break;
    default: break;
  }
}
