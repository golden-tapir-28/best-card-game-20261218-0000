// Synthesized WebAudio sound: no audio files, every effect is oscillators
// and filtered noise shaped by short envelopes. M toggles mute.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain = 0.08, freq = 1200, delay = 0) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noiseBurst(0.09, 0.05, 2400); },
  select() { tone(660, 0.06, 'triangle', 0.05); },
  playCard(suit) {
    noiseBurst(0.12, 0.07, 1800);
    const base = { ember: 220, thorn: 330, aegis: 262, bloom: 392 }[suit] || 300;
    tone(base, 0.16, 'triangle', 0.1, base * 1.5);
  },
  hit(big = false) {
    noiseBurst(0.14, big ? 0.16 : 0.1, 500);
    tone(big ? 90 : 130, 0.18, 'sine', 0.16, 45);
  },
  blocked() { tone(880, 0.1, 'square', 0.04, 660); noiseBurst(0.06, 0.04, 3200); },
  poison() { tone(520, 0.22, 'sine', 0.07, 240); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.09); },
  shield() { tone(392, 0.14, 'triangle', 0.09); tone(587, 0.18, 'triangle', 0.07, null, 0.07); },
  bell() { tone(1244, 0.5, 'sine', 0.1); tone(1866, 0.4, 'sine', 0.05, null, 0.02); },
  endTurn() { tone(330, 0.1, 'triangle', 0.07, 262); },
  reward() { [523, 659, 784].forEach((f, i) => tone(f, 0.2, 'triangle', 0.09, null, i * 0.1)); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.11, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'sine', 0.1, null, i * 0.17)); },
};
