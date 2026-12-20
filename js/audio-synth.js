/* ==========================================================================
   Generative Winter Music-Box & Celesta Synthesizer (Web Audio API)
   Zero dependencies, muted by default, smooth fade-in/out.
   Exposes window.ChristmasApp.createAudioSynth()
   ========================================================================== */
window.ChristmasApp = window.ChristmasApp || {};

window.ChristmasApp.createAudioSynth = function createAudioSynth() {
  'use strict';

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let delayL = null;
  let delayR = null;
  let playing = false;
  let timerId = null;
  let stepIdx = 0;

  // Gentle music-box arpeggio in D major / B minor (warm, nostalgic, crystalline)
  const melody = [
    587.33, 0, 739.99, 880.00,   // D5, F#5, A5
    1174.66, 0, 1108.73, 880.00, // D6, C#6, A5
    987.77, 0, 739.99, 587.33,   // B5, F#5, D5
    659.25, 0, 739.99, 880.00,   // E5, F#5, A5
    783.99, 0, 987.77, 1174.66,  // G5, B5, D6
    1108.73, 0, 880.00, 739.99,  // C#6, A5, F#5
    659.25, 0, 587.33, 493.88,   // E5, D5, B4
    587.33, 0, 0, 0              // D5 rest
  ];

  const bassChords = [
    [146.83, 220.00, 293.66], // Dmaj
    [123.47, 185.00, 246.94], // Bmin
    [196.00, 246.94, 293.66], // Gmaj
    [164.81, 220.00, 277.18]  // A7sus/A
  ];

  function ensureContext() {
    if (ctx) return true;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();

    master = ctx.createGain();
    master.gain.value = 0.0001;

    // Warm low-pass filter to keep bells silky rather than harsh
    const toneFilter = ctx.createBiquadFilter();
    toneFilter.type = 'lowpass';
    toneFilter.frequency.value = 3400;
    toneFilter.Q.value = 0.6;

    // Subtle stereo ping-pong delay reverb
    delayL = ctx.createDelay(1.0);
    delayR = ctx.createDelay(1.0);
    delayL.delayTime.value = 0.36;
    delayR.delayTime.value = 0.52;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.34;
    fbR.gain.value = 0.30;

    const wet = ctx.createGain();
    wet.gain.value = 0.32;

    toneFilter.connect(master);
    toneFilter.connect(delayL);
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);
    delayL.connect(wet);
    delayR.connect(wet);
    wet.connect(master);

    master.connect(ctx.destination);
    ensureContext.target = toneFilter;
    return true;
  }

  function playBell(freq, duration = 2.6, vol = 0.14) {
    if (!ctx || !playing) return;
    const now = ctx.currentTime;
    const out = ensureContext.target;

    // Fundamental sine
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    // Subtle celesta overtone (2x harmonic)
    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();

    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.exponentialRampToValueAtTime(vol, now + 0.015);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.exponentialRampToValueAtTime(vol * 0.24, now + 0.008);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(out);
    g2.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration * 0.5 + 0.05);
  }

  function playPadChord(freqs, duration = 4.6) {
    if (!ctx || !playing) return;
    const now = ctx.currentTime;
    const out = ensureContext.target;

    freqs.forEach(freq => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.022, now + 1.2);
      g.gain.linearRampToValueAtTime(0.0001, now + duration);

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.1);
    });
  }

  function tick() {
    if (!playing || document.hidden) return;
    const note = melody[stepIdx % melody.length];
    if (note > 0) {
      playBell(note, 2.7, 0.11);
    }
    if (stepIdx % 8 === 0) {
      const chordIdx = Math.floor(stepIdx / 8) % bassChords.length;
      playPadChord(bassChords[chordIdx], 5.1);
    }
    stepIdx += 1;
  }

  function start() {
    if (!ensureContext()) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    playing = true;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.linearRampToValueAtTime(0.88, now + 0.9);
    if (!timerId) {
      tick();
      timerId = window.setInterval(tick, 560);
    }
    return true;
  }

  function stop() {
    playing = false;
    if (timerId) {
      window.clearInterval(timerId);
      timerId = null;
    }
    if (ctx && master) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  function toggle() {
    if (playing) {
      stop();
      return false;
    }
    return start();
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    if (document.hidden && playing) {
      master.gain.cancelScheduledValues(now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.2);
    } else if (!document.hidden && playing) {
      master.gain.cancelScheduledValues(now);
      master.gain.linearRampToValueAtTime(0.88, now + 0.5);
    }
  });

  return { start, stop, toggle, isPlaying: () => playing };
};
