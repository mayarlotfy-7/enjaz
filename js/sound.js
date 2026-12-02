(function (global) {
  "use strict";

  const SOUND_KEY = "injaz_sound_enabled";
  let audioCtx = null;

  function isSoundEnabled() {
    const stored = localStorage.getItem(SOUND_KEY);
    return stored === null ? true : stored === "true";
  }

  function setSoundEnabled(enabled) {
    localStorage.setItem(SOUND_KEY, String(Boolean(enabled)));
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const AudioContextClass = global.AudioContext || global.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  /**
   * Plays a gentle 3-note chime using Web Audio API without external audio dependencies.
   */
  function playGentleChime() {
    if (!isSoundEnabled()) return;

    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5 warm major chord arpeggio

    notes.forEach((freq, index) => {
      const startTime = now + index * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.14, startTime + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.85);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 0.9);
    });
  }

  global.InjazSound = {
    isSoundEnabled,
    setSoundEnabled,
    ensureAudioContext,
    playGentleChime,
  };
})(window);
