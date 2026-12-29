/* ==========================================================================
   砚山手记 — Procedural Web Audio API Soundscape Mixer & Companion Pomodoro
   Zero External Audio Files · Rain, Fireplace Hearth, Pine Breeze & Chime
   ========================================================================== */

(function () {
  let ctx = null;
  const channels = {
    rain: { gainNode: null, level: 0, active: false },
    fire: { gainNode: null, level: 0, active: false },
    wind: { gainNode: null, level: 0, active: false }
  };
  let crackleTimer = null;

  function ensureAudioContext() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    // Generate 3-second seamless pink/brown noise buffers
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;

    // 1. Rain on Window (Pink-ish noise shaped through bandpass + lowpass)
    const rainBuf = ctx.createBuffer(1, length, sampleRate);
    const rainData = rainBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      rainData[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = "lowpass";
    rainFilter.frequency.value = 1850;
    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(ctx.destination);
    rainSrc.start();
    channels.rain.gainNode = rainGain;

    // 2. Hearth Fireplace Base Warm Rumble (Brown noise)
    const fireBuf = ctx.createBuffer(1, length, sampleRate);
    const fireData = fireBuf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      fireData[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = fireData[i];
      fireData[i] *= 1.4;
    }
    const fireSrc = ctx.createBufferSource();
    fireSrc.buffer = fireBuf;
    fireSrc.loop = true;
    const fireFilter = ctx.createBiquadFilter();
    fireFilter.type = "lowpass";
    fireFilter.frequency.value = 340;
    const fireGain = ctx.createGain();
    fireGain.gain.value = 0;
    fireSrc.connect(fireFilter);
    fireFilter.connect(fireGain);
    fireGain.connect(ctx.destination);
    fireSrc.start();
    channels.fire.gainNode = fireGain;

    // Stochastic fireplace crackle bursts
    crackleTimer = window.setInterval(() => {
      if (!ctx || channels.fire.level <= 0.02 || ctx.state !== "running") return;
      if (Math.random() < 0.48) {
        const osc = ctx.createBufferSource();
        const snapLen = Math.floor(ctx.sampleRate * 0.018);
        const snapBuf = ctx.createBuffer(1, snapLen, ctx.sampleRate);
        const d = snapBuf.getChannelData(0);
        for (let i = 0; i < snapLen; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (snapLen * 0.25));
        }
        osc.buffer = snapBuf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1400 + Math.random() * 1600;
        const g = ctx.createGain();
        g.gain.value = channels.fire.level * (0.12 + Math.random() * 0.16);
        osc.connect(bp);
        bp.connect(g);
        g.connect(ctx.destination);
        osc.start();
      }
    }, 240);

    // 3. Pine Breeze (Slow LFO-swept gentle wind)
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = rainBuf;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.frequency.value = 420;
    windFilter.Q.value = 2.6;

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13; // 7.7s gentle breath cycle
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(windFilter.frequency);
    lfo.start();

    const windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windSrc.start();
    channels.wind.gainNode = windGain;

    return ctx;
  }

  function setTrackVolume(track, value0to100) {
    const level = Math.max(0, Math.min(1, Number(value0to100) / 100));
    if (!channels[track]) return;
    if (level > 0) ensureAudioContext();
    channels[track].level = level;
    if (channels[track].gainNode && ctx) {
      channels[track].gainNode.gain.setTargetAtTime(level * 0.45, ctx.currentTime, 0.08);
    }
  }

  function isAnyPlaying() {
    return Object.values(channels).some((c) => c.level > 0.01);
  }

  function stopAll() {
    for (const key of Object.keys(channels)) {
      setTrackVolume(key, 0);
    }
  }

  function playSingingBowlChime() {
    const c = ensureAudioContext();
    if (!c) return;
    const now = c.currentTime;
    [432, 864, 1298].forEach((freq, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.11 / (idx + 1), now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6 - idx * 0.4);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 2.7);
    });
  }

  window.BlogAudio = {
    setTrackVolume,
    isAnyPlaying,
    stopAll,
    playSingingBowlChime
  };
})();
