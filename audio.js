const AUDIO_KEY = "obsidian_planisphere_audio_v1";

export function createAudio() {
  let muted = false;
  try {
    muted = window.localStorage.getItem(AUDIO_KEY) === "1";
  } catch (_) {}

  let ctx = null;
  let gain = null;
  const last = {};

  function ensureCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!ctx) {
      ctx = new Ctx();
      gain = ctx.createGain();
      gain.gain.value = muted ? 0 : 0.45;
      gain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, endFreq, dur, type = "sine", vol = 0.16, key = "t", minMs = 60) {
    if (muted) return;
    const nowMs = Date.now();
    if (last[key] && nowMs - last[key] < minMs) return;
    last[key] = nowMs;
    if (!ensureCtx()) return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(env);
    env.connect(gain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  return {
    unlock: () => ensureCtx(),
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (gain) gain.gain.value = muted ? 0 : 0.45;
      try {
        window.localStorage.setItem(AUDIO_KEY, muted ? "1" : "0");
      } catch (_) {}
      return muted;
    },
    playWheelRotate: () => tone(240, 300, 0.06, "triangle", 0.1, "rot", 50),
    playWheelAligned: () => tone(440, 660, 0.16, "sine", 0.16, "align", 120),
    playBridgeActive: () => tone(330, 520, 0.28, "triangle", 0.18, "bridge", 200),
    playMismatch: () => tone(190, 140, 0.14, "sawtooth", 0.12, "mismatch", 300),
    playLowTime: () => tone(520, 480, 0.08, "sine", 0.08, "lowtime", 900),
    playPause: (paused) => tone(paused ? 320 : 240, paused ? 220 : 340, 0.1, "sine", 0.1, "pause", 120),
    playHazardHit: () => tone(150, 55, 0.3, "sawtooth", 0.18, "hit", 250),
    playVictory: (isFinal) => tone(392, isFinal ? 784 : 587, 0.38, "triangle", 0.2, "win", 300),
  };
}
