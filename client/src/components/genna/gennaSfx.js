/**
 * Short sound effects for the Genna game and the village interactions.
 *
 * The effects are synthesised with the Web Audio API, so there are no extra
 * files to download. The audio context is created only after a visitor acts
 * (a click or a tap), and the module closes it when the experience unmounts.
 * Effects are muted separately from the background song.
 */
let ctx = null;
let master = null;
let muted = false;

export function setGennaSfxMuted(next) {
  muted = Boolean(next);
  if (master && ctx) {
    try {
      master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.02);
    } catch {
      /* context already closed */
    }
  }
}

function getContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!ctx || ctx.state === 'closed') {
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch {
    ctx = null;
    master = null;
    return null;
  }
}

function tone(c, freq, start, duration, { type = 'sine', gain = 0.2, endFreq = null } = {}) {
  try {
    const osc = c.createOscillator();
    const env = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    env.gain.setValueAtTime(0.0001, start);
    env.gain.exponentialRampToValueAtTime(gain, start + Math.min(0.03, duration / 3));
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  } catch {
    /* audio context already closed */
  }
}

/** A wooden knock for a stick hit. */
function knock(c, time) {
  try {
    const length = Math.max(1, Math.floor(c.sampleRate * 0.09));
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 820;
    filter.Q.value = 1.1;
    const env = c.createGain();
    env.gain.setValueAtTime(0.55, time);
    env.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    src.connect(filter);
    filter.connect(env);
    env.connect(master);
    src.start(time);
  } catch {
    /* ignore */
  }
  tone(c, 230, time, 0.09, { type: 'triangle', gain: 0.34, endFreq: 130 });
}

function arpeggio(c, time, notes, step, { type = 'sine', gain = 0.16, length = 0.32 } = {}) {
  notes.forEach((frequency, index) => {
    tone(c, frequency, time + index * step, length, { type, gain });
  });
}

/**
 * Play one named effect: click, start, gift, treasure, goal, rival, whistle,
 * win or lose.
 */
export function playGennaSfx(name = 'click') {
  if (muted) return;
  const c = getContext();
  if (!c) return;
  const time = c.currentTime + 0.02;

  switch (name) {
    case 'click':
      tone(c, 680, time, 0.07, { gain: 0.1 });
      break;
    case 'start':
    case 'whistle':
      tone(c, 1250, time, 0.16, { type: 'triangle', gain: 0.12, endFreq: 1750 });
      if (name === 'start') {
        arpeggio(c, time + 0.14, [392, 523.25, 659.25], 0.09, { gain: 0.14 });
      }
      break;
    case 'gift':
      arpeggio(c, time, [523.25, 659.25, 783.99, 1046.5], 0.085);
      break;
    case 'treasure':
      arpeggio(c, time, [880, 1174.66, 1567.98], 0.07, { gain: 0.13, length: 0.26 });
      break;
    case 'goal':
      knock(c, time);
      arpeggio(c, time + 0.08, [523.25, 659.25, 783.99, 1046.5], 0.1, { gain: 0.18, length: 0.4 });
      tone(c, 130.81, time + 0.08, 0.5, { type: 'triangle', gain: 0.2 });
      break;
    case 'rival':
      arpeggio(c, time, [392, 329.63, 261.63], 0.11, { type: 'triangle', gain: 0.13 });
      break;
    case 'win':
      arpeggio(c, time, [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5], 0.13, {
        gain: 0.18,
        length: 0.55,
      });
      tone(c, 261.63, time, 1.1, { type: 'triangle', gain: 0.16 });
      break;
    case 'lose':
      arpeggio(c, time, [329.63, 293.66, 246.94], 0.18, { type: 'triangle', gain: 0.13 });
      break;
    default:
      tone(c, 600, time, 0.06, { gain: 0.08 });
  }
}

/** Close the audio context when the visitor leaves the experience. */
export function disposeGennaSfx() {
  if (ctx) {
    try {
      if (ctx.state !== 'closed') ctx.close().catch(() => {});
    } catch {
      /* ignore */
    }
  }
  ctx = null;
  master = null;
}
