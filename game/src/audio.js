// BLOOMHOLLOW — tiny synthesized sounds, WebAudio only, no audio files.
// A soft pluck for planting, a splashy noise for watering, a bright chime
// for harvest, a low thud for the day ending. Silent until the first click
// (browsers block audio before a gesture), and never required to play.

let ctx = null;

function audioCtx() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A short sine blip that slides from f0 to f1.
export function blip(f0, f1, dur, vol) {
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  gain.gain.setValueAtTime(vol || 0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered noise burst, for water and digging.
export function noiseBurst(dur, vol, freq) {
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq || 1200;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol || 0.15, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  plant() { blip(320, 520, 0.12, 0.12); },
  water() { noiseBurst(0.35, 0.16, 900); blip(500, 300, 0.25, 0.05); },
  harvest() { blip(660, 660, 0.09, 0.12); setTimeout(() => blip(880, 880, 0.12, 0.12), 70); },
  weed() { noiseBurst(0.12, 0.12, 500); },
  coin() { blip(990, 1320, 0.1, 0.1); },
  error() { blip(180, 120, 0.15, 0.1); },
  night() { blip(220, 110, 0.5, 0.1); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => blip(f, f, 0.18, 0.12), i * 110)); },
};
