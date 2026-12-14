/* 스트레스방 — synthesized punch / glass / metal / paper sounds (no audio files). */
window.Sound = (function () {
  'use strict';

  let ctx = null;
  let master = null;
  let comp = null;
  let noiseBuf = null;
  let enabled = true;
  let lastHitAt = 0;
  let voices = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 22;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.22;
    master = ctx.createGain();
    master.gain.value = 0.82;
    comp.connect(master);
    master.connect(ctx.destination);
    noiseBuf = makeNoise(2);
    return ctx;
  }

  function makeNoise(seconds) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function now() {
    return ctx.currentTime;
  }

  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    // silence tick: some mobile browsers need a real buffer played in the gesture
    const b = c.createBuffer(1, 1, c.sampleRate);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(master);
    s.start(0);
  }

  function track(node, dur) {
    voices++;
    setTimeout(() => {
      voices = Math.max(0, voices - 1);
      try {
        node.disconnect();
      } catch (e) {}
    }, dur * 1000 + 120);
  }

  function noise(dur, opt) {
    opt = opt || {};
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = opt.rate || 1;
    const flt = ctx.createBiquadFilter();
    flt.type = opt.type || 'bandpass';
    flt.frequency.value = opt.freq || 1200;
    flt.Q.value = opt.q != null ? opt.q : 1;
    if (opt.sweepTo) {
      flt.frequency.setValueAtTime(opt.freq || 1200, now());
      flt.frequency.exponentialRampToValueAtTime(Math.max(80, opt.sweepTo), now() + dur);
    }
    const g = ctx.createGain();
    const t0 = now() + (opt.delay || 0);
    const peak = opt.gain != null ? opt.gain : 0.3;
    const atk = opt.attack != null ? opt.attack : 0.004;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(opt.dest || comp);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
    track(g, dur + (opt.delay || 0));
    return g;
  }

  function tone(freq, dur, opt) {
    opt = opt || {};
    const osc = ctx.createOscillator();
    osc.type = opt.type || 'sine';
    const g = ctx.createGain();
    const t0 = now() + (opt.delay || 0);
    const peak = opt.gain != null ? opt.gain : 0.22;
    osc.frequency.setValueAtTime(freq, t0);
    if (opt.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opt.to), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (opt.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = osc;
    if (opt.filter) {
      const f = ctx.createBiquadFilter();
      f.type = opt.filter;
      f.frequency.value = opt.filterFreq || 1000;
      f.Q.value = opt.q || 1;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    g.connect(opt.dest || comp);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
    track(g, dur + (opt.delay || 0));
    return osc;
  }

  function ok(gapMs) {
    if (!enabled) return null;
    const c = ensure();
    if (!c) return null;
    if (c.state === 'suspended') c.resume();
    if (voices > 26) return null;
    if (gapMs) {
      const t = performance.now();
      if (t - lastHitAt < gapMs) return null;
      lastHitAt = t;
    }
    return c;
  }

  /* ---- weapons ------------------------------------------------------- */

  const HITS = {
    bat(boost) {
      // "깡!" metallic clang + crisp crack
      const p = 1 + (boost || 0) * 0.18;
      noise(0.09, { freq: 3200 * p, q: 1.6, gain: 0.34, sweepTo: 1700 * p });
      noise(0.05, { freq: 700, q: 0.8, gain: 0.2 });
      tone(1180 * p, 0.16, { type: 'square', gain: 0.09, to: 860 * p });
      tone(2380 * p, 0.11, { type: 'sine', gain: 0.07, to: 1900 * p });
      tone(150, 0.12, { type: 'sine', gain: 0.16, to: 70 });
    },
    hammer(boost) {
      // deep boom + rock crack
      const p = 1 + (boost || 0) * 0.1;
      tone(160 * p, 0.42, { type: 'sine', gain: 0.5, to: 42 * p, attack: 0.006 });
      tone(82, 0.5, { type: 'triangle', gain: 0.34, to: 38 });
      noise(0.3, { type: 'lowpass', freq: 900, q: 0.7, gain: 0.34, sweepTo: 180 });
      noise(0.07, { freq: 2600, q: 1.2, gain: 0.16 });
    },
    glove(boost) {
      // tight thump, rapid
      const p = 1 + (boost || 0) * 0.12;
      tone(190 * p, 0.1, { type: 'sine', gain: 0.3, to: 86 * p });
      noise(0.07, { freq: 1100 * p, q: 0.9, gain: 0.22, sweepTo: 500 });
      noise(0.025, { freq: 3000, q: 1, gain: 0.1 });
    },
    pan(boost) {
      // comic "탱!" clang
      const p = 1 + (boost || 0) * 0.15;
      noise(0.08, { freq: 2600, q: 2, gain: 0.24, sweepTo: 1400 });
      tone(760 * p, 0.34, { type: 'triangle', gain: 0.16, to: 620 * p });
      tone(1540 * p, 0.24, { type: 'sine', gain: 0.09, to: 1220 });
      tone(2410 * p, 0.14, { type: 'sine', gain: 0.06, to: 2100 });
      tone(180, 0.1, { type: 'sine', gain: 0.14, to: 90 });
    },
  };

  function hit(weapon, boost) {
    if (!ok(28)) return;
    (HITS[weapon] || HITS.bat)(boost || 0);
  }

  /* ---- shatter ------------------------------------------------------- */

  const SHATTER = {
    glass() {
      for (let i = 0; i < 9; i++) {
        const d = Math.random() * 0.16;
        noise(0.09 + Math.random() * 0.1, {
          freq: 2800 + Math.random() * 4200,
          q: 1.4,
          gain: 0.1 + Math.random() * 0.1,
          delay: d,
          sweepTo: 1600,
        });
      }
      for (let i = 0; i < 5; i++) {
        tone(2200 + Math.random() * 3000, 0.18 + Math.random() * 0.2, {
          type: 'sine',
          gain: 0.032,
          delay: 0.03 + Math.random() * 0.2,
          to: 1400,
        });
      }
      noise(0.16, { type: 'highpass', freq: 1400, q: 0.7, gain: 0.18 });
    },
    ceramic() {
      for (let i = 0; i < 7; i++) {
        noise(0.12, {
          freq: 1500 + Math.random() * 2200,
          q: 3,
          gain: 0.09,
          delay: Math.random() * 0.14,
          sweepTo: 900,
        });
      }
      tone(1150, 0.5, { type: 'sine', gain: 0.07, to: 620 });
      tone(1730, 0.36, { type: 'sine', gain: 0.05, to: 900 });
      noise(0.22, { type: 'lowpass', freq: 700, gain: 0.16 });
    },
    plastic() {
      noise(0.2, { freq: 1500, q: 1.1, gain: 0.24, sweepTo: 400 });
      noise(0.1, { freq: 4200, q: 1.5, gain: 0.12 });
      for (let i = 0; i < 5; i++) {
        noise(0.06, {
          freq: 900 + Math.random() * 1800,
          q: 2,
          gain: 0.08,
          delay: Math.random() * 0.18,
        });
      }
      tone(300, 0.2, { type: 'square', gain: 0.05, to: 120 });
      tone(90, 0.35, { type: 'sine', gain: 0.22, to: 45 });
    },
    metal() {
      tone(240, 0.8, { type: 'triangle', gain: 0.13, to: 180 });
      tone(560, 0.6, { type: 'sine', gain: 0.07, to: 420 });
      noise(0.26, { freq: 1800, q: 1.2, gain: 0.2, sweepTo: 600 });
      tone(70, 0.45, { type: 'sine', gain: 0.24, to: 40 });
    },
    paper() {
      for (let i = 0; i < 6; i++) {
        noise(0.16 + Math.random() * 0.16, {
          type: 'highpass',
          freq: 2200 + Math.random() * 2000,
          q: 0.8,
          gain: 0.07,
          delay: Math.random() * 0.22,
          rate: 0.6 + Math.random() * 0.7,
        });
      }
      noise(0.3, { type: 'bandpass', freq: 1200, q: 0.6, gain: 0.12, sweepTo: 600 });
    },
    leather() {
      noise(0.32, { type: 'lowpass', freq: 420, gain: 0.3, sweepTo: 110 });
      tone(110, 0.4, { type: 'sine', gain: 0.28, to: 45 });
      noise(0.2, { freq: 800, q: 0.8, gain: 0.1, delay: 0.05 });
    },
  };

  function shatter(material) {
    if (!ok(40)) return;
    (SHATTER[material] || SHATTER.plastic)();
  }

  /* ---- meta ---------------------------------------------------------- */

  function combo(count) {
    if (!ok(45)) return;
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
    const step = Math.min(scale.length - 1, Math.max(1, Math.floor(count / 3)));
    const base = 430 * Math.pow(2, scale[step] / 12);
    tone(base, 0.1, { type: 'triangle', gain: 0.075, to: base * 1.04 });
  }

  function fever() {
    if (!ok(120)) return;
    [0, 4, 7, 12, 16].forEach((semi, i) => {
      tone(300 * Math.pow(2, semi / 12), 0.36, {
        type: 'sawtooth',
        gain: 0.055,
        delay: i * 0.045,
        to: 400 * Math.pow(2, semi / 12),
        filter: 'lowpass',
        filterFreq: 2400,
      });
    });
    noise(0.5, { type: 'highpass', freq: 600, q: 0.7, gain: 0.1, sweepTo: 4000 });
  }

  function finisher() {
    if (!ok(0)) return;
    noise(0.9, { type: 'lowpass', freq: 200, q: 0.8, gain: 0.5, sweepTo: 60, attack: 0.03 });
    tone(70, 1.1, { type: 'sine', gain: 0.5, to: 30, attack: 0.02 });
    tone(120, 0.7, { type: 'triangle', gain: 0.24, to: 40 });
    noise(0.5, { type: 'bandpass', freq: 2400, q: 0.9, gain: 0.3, sweepTo: 500 });
    for (let i = 0; i < 5; i++) {
      noise(0.5, {
        freq: 3000 + Math.random() * 3000,
        q: 1.4,
        gain: 0.09,
        delay: 0.1 + i * 0.06,
      });
    }
  }

  function ui(kind) {
    if (!ok(60)) return;
    if (kind === 'tap') tone(620, 0.05, { type: 'sine', gain: 0.06, to: 720 });
    else if (kind === 'switch') {
      tone(420, 0.07, { type: 'triangle', gain: 0.07, to: 620 });
      noise(0.05, { freq: 2400, q: 1.4, gain: 0.05 });
    } else if (kind === 'ready') {
      tone(520, 0.2, { type: 'triangle', gain: 0.08, to: 780 });
      tone(780, 0.26, { type: 'sine', gain: 0.05, delay: 0.06, to: 1040 });
    } else if (kind === 'pop') {
      tone(880, 0.09, { type: 'sine', gain: 0.05, to: 1400 });
    }
  }

  /* ---- glass & impact detail ---------------------------------------- */

  function glassHit(power) {
    if (!ok(18)) return;
    const p = power ? 1.35 : 1;
    noise(0.06, { freq: 5200 * p, q: 2.4, gain: 0.16, sweepTo: 2600 });
    noise(0.03, { freq: 3200, q: 1.2, gain: 0.12 });
    tone(2800 * p, 0.12, { type: 'sine', gain: 0.05, to: 2100 });
    tone(140 * p, 0.1, { type: 'sine', gain: 0.1, to: 70 });
  }

  function crack() {
    if (!ok(9)) return;
    for (let i = 0; i < 3; i++) {
      noise(0.03 + Math.random() * 0.03, {
        freq: 3600 + Math.random() * 3200,
        q: 2.2,
        gain: 0.09 + Math.random() * 0.06,
        delay: Math.random() * 0.03,
      });
    }
  }

  function whoosh(power) {
    if (!ok(40)) return;
    const p = power ? 1.25 : 1;
    noise(0.19, {
      type: 'bandpass',
      freq: 360 * p,
      q: 1.1,
      gain: 0.1 * p,
      sweepTo: 1500 * p,
      attack: 0.03,
    });
  }

  function crit() {
    if (!ok(30)) return;
    tone(1568, 0.12, { type: 'triangle', gain: 0.08, to: 2350 });
    tone(2349, 0.2, { type: 'sine', gain: 0.06, delay: 0.04, to: 3136 });
    noise(0.12, { freq: 6200, q: 2.6, gain: 0.07 });
  }

  function ko() {
    if (!ok(0)) return;
    tone(720, 0.5, { type: 'triangle', gain: 0.12, to: 130 });
    noise(0.45, { type: 'bandpass', freq: 1600, q: 0.8, gain: 0.14, sweepTo: 240 });
    tone(70, 0.35, { type: 'sine', gain: 0.28, to: 38, delay: 0.34 });
    noise(0.16, { type: 'lowpass', freq: 500, gain: 0.18, delay: 0.34 });
  }

  function breakthrough() {
    if (!ok(0)) return;
    noise(0.14, { type: 'highpass', freq: 900, q: 0.8, gain: 0.22, sweepTo: 5200 });
    tone(180, 0.3, { type: 'sine', gain: 0.32, to: 60 });
    for (let i = 0; i < 5; i++) {
      noise(0.1 + Math.random() * 0.1, {
        freq: 2200 + Math.random() * 2600,
        q: 1.4,
        gain: 0.08,
        delay: 0.02 + i * 0.045,
      });
    }
  }

  function stageClear() {
    if (!ok(0)) return;
    [0, 4, 7, 12].forEach((semi, i) => {
      tone(523.25 * Math.pow(2, semi / 12), 0.22, {
        type: 'triangle',
        gain: 0.07,
        delay: i * 0.07,
        to: 523.25 * Math.pow(2, semi / 12) * 1.01,
      });
    });
  }

  /* ---- body sounds: heartbeat, breath, room drone -------------------- */

  let amb = null;
  let ambStage = 0;

  function ensureAmb() {
    if (amb || !ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 54;
    const filt = ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 240;
    const g = ctx.createGain();
    g.gain.value = 0;
    osc.connect(filt);
    filt.connect(g);
    g.connect(master);
    osc.start();

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = 'bandpass';
    nf.frequency.value = 620;
    nf.Q.value = 0.55;
    const ng = ctx.createGain();
    ng.gain.value = 0;
    src.connect(nf);
    nf.connect(ng);
    ng.connect(master);
    src.start();
    amb = { osc, filt, g, src, nf, ng };
  }

  function setStress(stage) {
    const c = ensure();
    if (!c) return;
    ensureAmb();
    ambStage = stage;
    const now = c.currentTime;
    const drones = [0, 0.012, 0.024, 0.038, 0.055];
    const airs = [0, 0.006, 0.012, 0.02, 0.028];
    amb.g.gain.cancelScheduledValues(now);
    amb.g.gain.linearRampToValueAtTime(drones[stage] || 0, now + 1.1);
    amb.ng.gain.cancelScheduledValues(now);
    amb.ng.gain.linearRampToValueAtTime(airs[stage] || 0, now + 1.1);
    amb.osc.frequency.cancelScheduledValues(now);
    amb.osc.frequency.linearRampToValueAtTime(46 + stage * 6, now + 1.1);
    amb.nf.frequency.cancelScheduledValues(now);
    amb.nf.frequency.linearRampToValueAtTime(520 + stage * 130, now + 1.1);
  }

  function heartbeat(stage) {
    if (stage < 2) return;
    if (!ok(0)) return;
    const p = stage >= 4 ? 1.25 : stage === 3 ? 1.1 : 0.9;
    tone(62 * p, 0.14, { type: 'sine', gain: 0.16 + stage * 0.03, to: 40, attack: 0.012 });
    tone(52 * p, 0.12, { type: 'sine', gain: 0.1 + stage * 0.02, to: 34, delay: 0.19, attack: 0.012 });
    noise(0.08, { type: 'lowpass', freq: 180, q: 0.7, gain: 0.04 + stage * 0.012 });
  }

  function breath(stage) {
    if (stage < 3) return;
    if (!ok(0)) return;
    const strong = stage >= 4 ? 1.4 : 1;
    noise(0.55, {
      type: 'bandpass',
      freq: 620,
      q: 0.8,
      gain: 0.035 * strong,
      attack: 0.22,
      sweepTo: 380,
    });
  }

  function setEnabled(v) {
    enabled = !!v;
    if (master) master.gain.value = enabled ? 0.82 : 0;
  }

  return {
    unlock,
    hit,
    shatter,
    combo,
    fever,
    finisher,
    ui,
    glassHit,
    crack,
    whoosh,
    crit,
    ko,
    breakthrough,
    stageClear,
    heartbeat,
    breath,
    setStress,
    setEnabled,
    isEnabled: () => enabled,
  };
})();

window.Vibe = (function () {
  'use strict';
  let enabled = true;
  const supported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

  const PATTERNS = {
    bat: [14],
    hammer: [34, 18, 46],
    glove: [9],
    pan: [16, 10, 16],
    shatter: [22, 34, 26, 60],
    fever: [12, 30, 12, 30, 70],
    finisher: [45, 30, 90, 40, 180],
    combo: [10, 20, 14],
    crit: [8, 16, 22],
    power: [26, 14, 42],
    ko: [40, 32, 120],
    breakthrough: [30, 12, 60, 20, 90],
  };

  function buzz(kind) {
    if (!enabled || !supported) return;
    try {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    } catch (e) {}
    const p = PATTERNS[kind] || PATTERNS.bat;
    try {
      navigator.vibrate(p);
    } catch (e) {}
  }

  return {
    buzz,
    supported,
    setEnabled(v) {
      enabled = !!v;
      if (enabled) buzz('combo');
    },
    isEnabled: () => enabled,
  };
})();
