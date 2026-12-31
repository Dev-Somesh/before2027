/* Before 2027 — Synthesized Web Audio paper page-turn sound */

/* ---------- Realistic Paper Page-Turn Sound (Web Audio API) ---------- */

let lastFlipSoundAt = 0;
let localAudioCtx = null;
let cachedPaperBuffer = null;
let cachedSampleRate = 0;

function isSoundEnabled() {
  return typeof prefs !== "undefined" && Boolean(prefs && prefs.sound);
}

function ensureAudioCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!localAudioCtx) {
    localAudioCtx = (typeof audioCtx !== "undefined" && audioCtx) ? audioCtx : new AudioCtx();
  }
  if (typeof audioCtx !== "undefined" && !audioCtx) {
    try { audioCtx = localAudioCtx; } catch (_) {}
  }
  return localAudioCtx;
}

function getPaperNoiseBuffer(ctx, duration) {
  const sampleRate = ctx.sampleRate;
  if (cachedPaperBuffer && cachedSampleRate === sampleRate) {
    return cachedPaperBuffer;
  }
  const frameCount = Math.floor(sampleRate * duration);
  const buffer = ctx.createBuffer(1, frameCount, sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, maxAbs = 0.001;
  for (let i = 0; i < frameCount; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    const sample = b0 + b1 + b2 + white * 0.34;
    data[i] = sample;
    const abs = Math.abs(sample);
    if (abs > maxAbs) maxAbs = abs;
  }
  for (let i = 0; i < frameCount; i++) data[i] /= maxAbs;
  cachedPaperBuffer = buffer;
  cachedSampleRate = sampleRate;
  return buffer;
}

function unlockAudio() {
  try {
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
  } catch (_) {}
}

function renderPaperTurn(ctx) {
  const now = ctx.currentTime;
  const duration = 0.42;

  // Cached normalized soft pink-white noise buffer for authentic paper grain
  const buffer = getPaperNoiseBuffer(ctx, duration);

  // Soft master limiter/gain so audio is clearly audible on laptop/phone speakers
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.75, now);
  master.connect(ctx.destination);

  // Layer 1: Paper lift & airy mid-frequency swoosh
  const swoosh = ctx.createBufferSource();
  swoosh.buffer = buffer;

  const swooshFilter = ctx.createBiquadFilter();
  swooshFilter.type = "bandpass";
  swooshFilter.Q.value = 0.72;
  swooshFilter.frequency.setValueAtTime(950, now);
  swooshFilter.frequency.exponentialRampToValueAtTime(2700, now + 0.14);
  swooshFilter.frequency.exponentialRampToValueAtTime(520, now + duration);

  const swooshGain = ctx.createGain();
  swooshGain.gain.setValueAtTime(0.0001, now);
  swooshGain.gain.linearRampToValueAtTime(0.62, now + 0.06);
  swooshGain.gain.exponentialRampToValueAtTime(0.28, now + 0.18);
  swooshGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  swoosh.connect(swooshFilter);
  swooshFilter.connect(swooshGain);
  swooshGain.connect(master);
  swoosh.start(now);
  swoosh.stop(now + duration + 0.02);

  // Layer 2: Soft low paper settle as the page lands
  const settle = ctx.createBufferSource();
  settle.buffer = buffer;

  const settleFilter = ctx.createBiquadFilter();
  settleFilter.type = "lowpass";
  settleFilter.frequency.setValueAtTime(680, now + 0.16);
  settleFilter.frequency.exponentialRampToValueAtTime(260, now + 0.36);

  const settleGain = ctx.createGain();
  settleGain.gain.setValueAtTime(0.0001, now + 0.16);
  settleGain.gain.linearRampToValueAtTime(0.32, now + 0.21);
  settleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.39);

  settle.connect(settleFilter);
  settleFilter.connect(settleGain);
  settleGain.connect(master);
  settle.start(now + 0.16);
  settle.stop(now + 0.41);
}

function playPageTurnSound() {
  if (!isSoundEnabled()) return;
  const nowMs = Date.now();
  if (nowMs - lastFlipSoundAt < 260) return;
  lastFlipSoundAt = nowMs;
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().then(() => {
        if (isSoundEnabled()) renderPaperTurn(ctx);
      }).catch(() => {});
    } else {
      renderPaperTurn(ctx);
    }
  } catch (_) {}
}

document.addEventListener("pointerdown", unlockAudio, { passive: true, once: true });
document.addEventListener("keydown", unlockAudio, { passive: true, once: true });

