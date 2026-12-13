// Procedural sound: every effect and the ambient score are synthesized
// with WebAudio, so the game ships no audio files and loads offline.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startMusic();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function isMuted() { return muted; }

function tone(freq, dur, { type = 'sine', gain = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.15, freq = 1200, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'slash': noise(0.12, { gain: 0.25, freq: 2600 }); tone(220, 0.1, { type: 'sawtooth', gain: 0.08, slide: -140 }); break;
    case 'skill': tone(520, 0.14, { type: 'triangle', gain: 0.14, slide: 160 }); break;
    case 'power': tone(330, 0.3, { type: 'triangle', gain: 0.16 }); tone(495, 0.34, { type: 'triangle', gain: 0.12, delay: 0.07 }); break;
    case 'hurt': tone(140, 0.18, { type: 'sawtooth', gain: 0.18, slide: -70 }); noise(0.1, { gain: 0.12, freq: 500 }); break;
    case 'block': tone(180, 0.12, { type: 'square', gain: 0.07 }); noise(0.06, { gain: 0.08, freq: 900 }); break;
    case 'heal': tone(523, 0.25, { type: 'sine', gain: 0.12 }); tone(784, 0.35, { type: 'sine', gain: 0.1, delay: 0.1 }); break;
    case 'draw': noise(0.08, { gain: 0.06, freq: 3200 }); break;
    case 'coin': tone(988, 0.09, { type: 'square', gain: 0.06 }); tone(1319, 0.16, { type: 'square', gain: 0.06, delay: 0.07 }); break;
    case 'death': tone(300, 0.4, { type: 'sawtooth', gain: 0.14, slide: -240 }); noise(0.3, { gain: 0.14, freq: 700 }); break;
    case 'roar': tone(82, 0.7, { type: 'sawtooth', gain: 0.3, slide: 60 }); noise(0.6, { gain: 0.2, freq: 300 }); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, { type: 'triangle', gain: 0.14, delay: i * 0.12 })); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.14, delay: i * 0.16 })); break;
    case 'click': tone(700, 0.05, { type: 'triangle', gain: 0.07 }); break;
    case 'select': tone(880, 0.08, { type: 'triangle', gain: 0.09 }); break;
  }
}

// A slow ember drone with sparse plucked notes in D minor pentatonic.
const SCALE = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
function startMusic() {
  if (musicTimer) return;
  const drone = () => {
    tone(73.42, 4.2, { type: 'sine', gain: 0.055 });
    tone(110.0, 4.2, { type: 'sine', gain: 0.035 });
    tone(146.83, 4.2, { type: 'triangle', gain: 0.02 });
  };
  drone();
  musicTimer = setInterval(() => {
    if (!ctx || muted) return;
    step++;
    if (step % 8 === 0) drone();
    if (Math.random() < 0.55) {
      const note = SCALE[Math.floor(Math.random() * SCALE.length)];
      tone(note, 1.1, { type: 'triangle', gain: 0.045 });
      if (Math.random() < 0.3) tone(note * 2, 0.7, { type: 'sine', gain: 0.018, delay: 0.22 });
    }
  }, 620);
}
