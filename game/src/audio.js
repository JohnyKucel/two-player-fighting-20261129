// Night Market Duel — synthesized sound effects (WebAudio, no audio files).
// Every sound is built from oscillators and filtered noise at run time.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination);
  src.start(t);
}

export function playSound(name) {
  ensureAudio();
  if (!ctx || muted) return;
  switch (name) {
    case 'jab':     noise(0.08, 0.5, 1800); tone(180, 0.07, 'square', 0.18, 90); break;
    case 'kick':    noise(0.12, 0.6, 900);  tone(120, 0.12, 'square', 0.25, 55); break;
    case 'sweep':   noise(0.14, 0.5, 700);  tone(95, 0.14, 'triangle', 0.25, 45); break;
    case 'block':   tone(660, 0.06, 'square', 0.12, 520); noise(0.05, 0.25, 3200); break;
    case 'special': tone(320, 0.35, 'sawtooth', 0.2, 980); noise(0.3, 0.3, 2400); break;
    case 'hit':     noise(0.1, 0.55, 1200); tone(150, 0.09, 'square', 0.2, 70); break;
    case 'ko':      tone(70, 0.7, 'sine', 0.5, 30); noise(0.5, 0.6, 500); tone(440, 0.25, 'square', 0.12, 110); break;
    case 'bell':    tone(880, 0.5, 'sine', 0.25, 870); tone(1320, 0.4, 'sine', 0.12, 1310); break;
    case 'jump':    tone(240, 0.12, 'sine', 0.12, 480); break;
    case 'select':  tone(520, 0.08, 'sine', 0.18, 780); break;
    case 'round':   tone(392, 0.18, 'square', 0.15, 392); tone(523, 0.3, 'square', 0.15, 523); break;
    default: break;
  }
}
