// Emberfall Vale — every sound is synthesized with WebAudio: no audio files, no
// network. A tiny helper builds short blips and filtered noise bursts.
export function createAudio() {
  return { ctx: null, muted: false, master: null, padNodes: null };
}

function ensureCtx(audio) {
  if (audio.ctx) return audio.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
  } catch {
    audio.ctx = null;
  }
  return audio.ctx;
}

export function unlockAudio(audio) {
  const ctx = ensureCtx(audio);
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(gain);
  gain.connect(audio.master);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

function noiseBurst(audio, dur, vol, filterFreq, type = 'lowpass') {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const now = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.master);
  src.start(now);
}

export const sfx = {
  chop(audio) { noiseBurst(audio, 0.09, 0.5, 900); tone(audio, 140, 0.08, 'triangle', 0.25, 70); },
  treeFall(audio) { noiseBurst(audio, 0.5, 0.4, 400); tone(audio, 90, 0.4, 'sine', 0.3, 40); },
  rockHit(audio) { tone(audio, 220, 0.07, 'square', 0.12, 160); noiseBurst(audio, 0.06, 0.3, 2400, 'highpass'); },
  pickup(audio) { tone(audio, 660, 0.09, 'sine', 0.22, 990); },
  eat(audio) { tone(audio, 300, 0.1, 'triangle', 0.25, 180); tone(audio, 420, 0.08, 'triangle', 0.18, 240); },
  build(audio) { tone(audio, 180, 0.12, 'triangle', 0.25, 120); noiseBurst(audio, 0.12, 0.25, 700); tone(audio, 520, 0.14, 'sine', 0.18, 780); },
  fireLight(audio) { noiseBurst(audio, 0.35, 0.35, 1200, 'bandpass'); tone(audio, 196, 0.3, 'sawtooth', 0.06, 392); },
  swing(audio) { noiseBurst(audio, 0.12, 0.2, 3000, 'bandpass'); },
  hitWolf(audio) { tone(audio, 110, 0.12, 'sawtooth', 0.3, 60); noiseBurst(audio, 0.1, 0.3, 800); },
  hurt(audio) { tone(audio, 220, 0.2, 'sawtooth', 0.3, 90); },
  wolfHowl(audio) { tone(audio, 520, 0.9, 'sine', 0.12, 780); tone(audio, 780, 0.9, 'sine', 0.06, 1040); },
  wolfDie(audio) { tone(audio, 160, 0.35, 'sawtooth', 0.25, 50); },
  dawn(audio) { tone(audio, 523, 0.3, 'sine', 0.15); tone(audio, 659, 0.3, 'sine', 0.15); tone(audio, 784, 0.5, 'sine', 0.15); },
  win(audio) { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(audio, f, 0.4, 'sine', 0.2), i * 140)); },
  lose(audio) { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(audio, f, 0.45, 'triangle', 0.2), i * 180)); },
};

/** A quiet two-note night pad that loops while the game runs. */
export function startPad(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.padNodes) return;
  const gain = ctx.createGain();
  gain.gain.value = 0.045;
  gain.connect(audio.master);
  const o1 = ctx.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 110;
  const o2 = ctx.createOscillator();
  o2.type = 'sine';
  o2.frequency.value = 164.8;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  o1.connect(gain);
  o2.connect(gain);
  o1.start();
  o2.start();
  lfo.start();
  audio.padNodes = { o1, o2, lfo, gain };
}
