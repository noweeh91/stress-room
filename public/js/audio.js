/* 스트레스방 — Web Audio 합성 타격음.
   무기마다 확실히 다른 소리: 주먹 "퍽퍽", 오함마 "꽝꽝", 방망이 "딱빡", 프라이팬 "땡깡".
   대상 재질(유리/도자기/가죽/플라스틱/종이/금속)을 그 위에 레이어링한다. */
window.Sound = (function () {
  'use strict';

  let ctx = null;
  let master = null;
  let comp = null;
  let reverb = null;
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
    comp.threshold.value = -14;
    comp.knee.value = 20;
    comp.ratio.value = 5;
    comp.attack.value = 0.002;
    comp.release.value = 0.2;
    master = ctx.createGain();
    master.gain.value = 0.8;
    comp.connect(master);
    master.connect(ctx.destination);

    // small room so metal tails feel like a real room
    const conv = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 0.55);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
    }
    conv.buffer = ir;
    reverb = ctx.createGain();
    reverb.gain.value = 0.16;
    reverb.connect(conv);
    conv.connect(comp);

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

  const now = () => ctx.currentTime;

  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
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
    }, dur * 1000 + 150);
  }

  function noise(dur, opt) {
    opt = opt || {};
    const t0 = now() + (opt.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    src.playbackRate.value = opt.rate || 1;
    const flt = ctx.createBiquadFilter();
    flt.type = opt.type || 'bandpass';
    flt.frequency.setValueAtTime(opt.freq || 1200, t0);
    flt.Q.value = opt.q != null ? opt.q : 1;
    if (opt.sweepTo) flt.frequency.exponentialRampToValueAtTime(Math.max(60, opt.sweepTo), t0 + dur);
    const g = ctx.createGain();
    const peak = opt.gain != null ? opt.gain : 0.28;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (opt.attack != null ? opt.attack : 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(opt.wet ? reverb : comp);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
    track(g, dur + (opt.delay || 0));
    return g;
  }

  function tone(freq, dur, opt) {
    opt = opt || {};
    const t0 = now() + (opt.delay || 0);
    const osc = ctx.createOscillator();
    osc.type = opt.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opt.to) osc.frequency.exponentialRampToValueAtTime(Math.max(18, opt.to), t0 + dur);
    if (opt.detune) osc.detune.value = opt.detune;
    if (opt.wobble) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = opt.wobble;
      const lg = ctx.createGain();
      lg.gain.value = opt.wobbleDepth || 6;
      lfo.connect(lg);
      lg.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t0 + dur + 0.1);
    }
    const g = ctx.createGain();
    const peak = opt.gain != null ? opt.gain : 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + (opt.attack || 0.004));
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
    g.connect(opt.wet ? reverb : comp);
    osc.start(t0);
    osc.stop(t0 + dur + 0.06);
    track(g, dur + (opt.delay || 0));
    return osc;
  }

  function ok(gapMs) {
    if (!enabled) return null;
    const c = ensure();
    if (!c) return null;
    if (c.state === 'suspended') c.resume();
    if (voices > 30) return null;
    if (gapMs) {
      const t = performance.now();
      if (t - lastHitAt < gapMs) return null;
      lastHitAt = t;
    }
    return c;
  }

  /* ══════════════ 무기 소리 ══════════════ */

  // 글러브: "퍽! 퍽!" — 80~140Hz 급격한 피치 드롭 + 짧은 가죽 마찰. 금속 없음.
  function gloveSound(p) {
    tone(148 * p, 0.16, { type: 'sine', gain: 0.62, to: 74 * p, attack: 0.004 });
    tone(92 * p, 0.2, { type: 'triangle', gain: 0.34, to: 52 * p, attack: 0.006 });
    tone(210 * p, 0.07, { type: 'sine', gain: 0.18, to: 120 * p });
    noise(0.075, { freq: 1050 * p, q: 1.1, gain: 0.3, sweepTo: 320, attack: 0.002 });
    noise(0.03, { freq: 2600, q: 0.9, gain: 0.11, sweepTo: 1400 });
    noise(0.13, { type: 'lowpass', freq: 420, q: 0.8, gain: 0.24, sweepTo: 180, delay: 0.012 });
  }

  // 오함마: "꽝! 꽝!" — 45~90Hz 서브베이스 붐 + 둔탁한 쇠 울림과 긴 여운.
  function hammerSound(p) {
    tone(88 * p, 0.62, { type: 'sine', gain: 0.78, to: 41 * p, attack: 0.005 });
    tone(58 * p, 0.72, { type: 'triangle', gain: 0.42, to: 33 * p, attack: 0.008 });
    tone(140 * p, 0.28, { type: 'sine', gain: 0.22, to: 70 * p });
    noise(0.34, { type: 'lowpass', freq: 780, q: 0.8, gain: 0.44, sweepTo: 120, attack: 0.004 });
    noise(0.06, { freq: 2800, q: 1.3, gain: 0.16, sweepTo: 1700 });
    // dull steel ring, long tail
    tone(196, 0.85, { type: 'triangle', gain: 0.1, to: 150, wet: true });
    tone(402, 0.7, { type: 'sine', gain: 0.055, to: 330, wet: true, delay: 0.01 });
    tone(268, 0.5, { type: 'sine', gain: 0.04, to: 210, wet: true, delay: 0.02 });
    // debris trickle
    for (let i = 0; i < 4; i++) {
      noise(0.09, { freq: 1400 + Math.random() * 2200, q: 2.4, gain: 0.045, delay: 0.1 + i * 0.06 });
    }
  }

  // 야구방망이: "딱! 빡!" — 900~1800Hz 밴드패스 크랙 + 짧은 우드 공명.
  function batSound(p) {
    noise(0.045, { freq: 1550 * p, q: 0.9, gain: 0.5, sweepTo: 900, attack: 0.0015 });
    noise(0.09, { freq: 950 * p, q: 2.4, gain: 0.3, sweepTo: 1400, delay: 0.004 });
    noise(0.03, { freq: 3200, q: 1.1, gain: 0.12 });
    tone(430 * p, 0.17, { type: 'triangle', gain: 0.24, to: 250 * p });
    tone(760 * p, 0.13, { type: 'sine', gain: 0.14, to: 540 * p });
    tone(118 * p, 0.1, { type: 'sine', gain: 0.16, to: 78 });
  }

  // 프라이팬: "땡! 깡!" — 인하모닉 금속 배음 + 살짝 피치 흔들림.
  function panSound(p) {
    const partials = [680, 1140, 1780, 2380];
    const gains = [0.24, 0.17, 0.11, 0.07];
    const durs = [0.55, 0.44, 0.3, 0.22];
    partials.forEach((f, i) => {
      tone(f * p, durs[i], {
        type: i === 0 ? 'triangle' : 'sine',
        gain: gains[i],
        to: f * p * 0.96,
        wobble: 5 + i,
        wobbleDepth: 7 + i * 2,
        wet: true,
        detune: i % 2 ? 6 : -5,
      });
    });
    noise(0.07, { freq: 2900, q: 1.8, gain: 0.26, sweepTo: 1600, attack: 0.002 });
    tone(130 * p, 0.14, { type: 'sine', gain: 0.2, to: 82 });
    noise(0.16, { type: 'highpass', freq: 3800, q: 0.7, gain: 0.08, delay: 0.02 });
  }

  // 골프채: "깡!" — 짧고 날카로운 메탈릭 임팩트, 샤프트 휘적임, 공이 날아가는 "휙"
  function golfSound(p) {
    noise(0.035, { freq: 4200 * p, q: 1.1, gain: 0.42, sweepTo: 2600, attack: 0.001 });
    tone(1480 * p, 0.2, { type: 'triangle', gain: 0.2, to: 1120, wet: true });
    tone(2320 * p, 0.14, { type: 'sine', gain: 0.12, to: 1900, delay: 0.006, wet: true });
    tone(3160 * p, 0.1, { type: 'sine', gain: 0.07, to: 2600, delay: 0.01 });
    noise(0.16, { type: 'bandpass', freq: 700 * p, q: 1.2, gain: 0.16, sweepTo: 1800, attack: 0.02 });
    tone(112 * p, 0.13, { type: 'sine', gain: 0.2, to: 70 });
    noise(0.2, { type: 'highpass', freq: 3200, q: 0.8, gain: 0.07, delay: 0.03, sweepTo: 6200 });
  }

  const WEAPON_SOUND = { glove: gloveSound, hammer: hammerSound, bat: batSound, pan: panSound, golf: golfSound };

  /* ══════════════ 대상 재질 레이어 ══════════════ */

  const MATERIAL_SOUND = {
    glass() {
      noise(0.055, { freq: 5200, q: 2.6, gain: 0.2, sweepTo: 2600 });
      tone(2860, 0.12, { type: 'sine', gain: 0.09, to: 2100, wet: true });
      tone(3920, 0.1, { type: 'sine', gain: 0.05, to: 3200 });
      tone(150, 0.09, { type: 'sine', gain: 0.1, to: 90 });
    },
    ceramic() {
      tone(1180, 0.22, { type: 'sine', gain: 0.09, to: 980, wet: true });
      tone(1760, 0.16, { type: 'sine', gain: 0.06, to: 1420 });
      noise(0.09, { freq: 2600, q: 3, gain: 0.09, sweepTo: 1200 });
    },
    plastic() {
      noise(0.06, { freq: 1500, q: 1.4, gain: 0.16, sweepTo: 500 });
      tone(300, 0.1, { type: 'square', gain: 0.05, to: 140 });
      tone(92, 0.18, { type: 'sine', gain: 0.12, to: 55 });
    },
    metal() {
      tone(240, 0.4, { type: 'triangle', gain: 0.1, to: 190, wet: true });
      tone(560, 0.3, { type: 'sine', gain: 0.05, to: 430 });
      noise(0.12, { freq: 1900, q: 1.3, gain: 0.1, sweepTo: 700 });
    },
    paper() {
      for (let i = 0; i < 3; i++) {
        noise(0.12, { type: 'highpass', freq: 2400 + Math.random() * 1800, q: 0.9, gain: 0.055, delay: Math.random() * 0.12 });
      }
      tone(180, 0.16, { type: 'sine', gain: 0.1, to: 90 });
    },
    leather() {
      tone(110, 0.24, { type: 'sine', gain: 0.24, to: 52 });
      noise(0.16, { type: 'lowpass', freq: 380, gain: 0.18, sweepTo: 110 });
    },
  };

  // 저음 타격 부스트 — 폰이 진동하지 못하는 순간에도 손에 남는 낮은 울림
  function thump(weapon, power, strong) {
    if (!ok(0)) return;
    const p = power ? 1.08 : 1;
    const base = weapon === 'hammer' ? 44 : weapon === 'glove' ? 58 : weapon === 'pan' ? 62 : 54;
    tone(base * p, 0.26, { type: 'sine', gain: strong ? 0.5 : 0.3, to: base * 0.62, attack: 0.006 });
    tone(base * 1.5 * p, 0.16, { type: 'triangle', gain: strong ? 0.2 : 0.12, to: base * 0.9 });
    noise(0.14, { type: 'lowpass', freq: 220, q: 0.7, gain: strong ? 0.26 : 0.14, sweepTo: 90 });
  }

  function hit(weapon, material, opt) {
    opt = opt || {};
    if (!ok(opt.gap != null ? opt.gap : 24)) return;
    const p = 1 + (opt.power ? 0.09 : 0) + (opt.crit ? 0.05 : 0);
    (WEAPON_SOUND[weapon] || batSound)(p);
    // always a little extra sub-body so every hit has weight (iPhone especially)
    thump(weapon, opt.power, !!opt.ios);
    const layer = MATERIAL_SOUND[material];
    if (layer) {
      // material colour under the weapon, quieter so the weapon identity stays clear
      setTimeout(() => {
        if (!enabled || !ctx) return;
        layer();
      }, 8);
    }
  }

  /* ══════════════ 파괴 ══════════════ */

  const SHATTER = {
    glass() {
      for (let i = 0; i < 12; i++) {
        noise(0.07 + Math.random() * 0.12, {
          freq: 3000 + Math.random() * 4200,
          q: 1.5,
          gain: 0.08 + Math.random() * 0.09,
          delay: Math.random() * 0.24,
          sweepTo: 1500,
        });
      }
      for (let i = 0; i < 7; i++) {
        tone(2400 + Math.random() * 3200, 0.16 + Math.random() * 0.22, {
          type: 'sine',
          gain: 0.028,
          delay: 0.03 + Math.random() * 0.3,
          to: 1500,
          wet: true,
        });
      }
      noise(0.24, { type: 'highpass', freq: 1600, q: 0.7, gain: 0.2 });
      tone(120, 0.2, { type: 'sine', gain: 0.24, to: 60 });
    },
    ceramic() {
      for (let i = 0; i < 9; i++) {
        noise(0.1, { freq: 1600 + Math.random() * 2400, q: 3, gain: 0.08, delay: Math.random() * 0.2, sweepTo: 900 });
      }
      tone(1150, 0.45, { type: 'sine', gain: 0.06, to: 640, wet: true });
      tone(1730, 0.32, { type: 'sine', gain: 0.045, to: 900 });
      noise(0.26, { type: 'lowpass', freq: 720, gain: 0.16 });
    },
    plastic() {
      noise(0.2, { freq: 1500, q: 1.1, gain: 0.22, sweepTo: 400 });
      noise(0.1, { freq: 4200, q: 1.5, gain: 0.1 });
      for (let i = 0; i < 5; i++) {
        noise(0.06, { freq: 900 + Math.random() * 1800, q: 2, gain: 0.07, delay: Math.random() * 0.2 });
      }
      tone(300, 0.2, { type: 'square', gain: 0.045, to: 120 });
      tone(88, 0.34, { type: 'sine', gain: 0.2, to: 45 });
    },
    metal() {
      tone(240, 0.8, { type: 'triangle', gain: 0.12, to: 180, wet: true });
      tone(560, 0.6, { type: 'sine', gain: 0.07, to: 420, wet: true });
      noise(0.26, { freq: 1800, q: 1.2, gain: 0.18, sweepTo: 600 });
      tone(70, 0.45, { type: 'sine', gain: 0.22, to: 40 });
    },
    paper() {
      for (let i = 0; i < 6; i++) {
        noise(0.16 + Math.random() * 0.16, {
          type: 'highpass',
          freq: 2200 + Math.random() * 2000,
          q: 0.8,
          gain: 0.06,
          delay: Math.random() * 0.24,
          rate: 0.6 + Math.random() * 0.7,
        });
      }
      noise(0.3, { type: 'bandpass', freq: 1200, q: 0.6, gain: 0.1, sweepTo: 600 });
    },
    leather() {
      noise(0.32, { type: 'lowpass', freq: 420, gain: 0.26, sweepTo: 110 });
      tone(108, 0.4, { type: 'sine', gain: 0.24, to: 45 });
      noise(0.2, { freq: 800, q: 0.8, gain: 0.08, delay: 0.05 });
    },
  };

  function shatter(material) {
    if (!ok(40)) return;
    (SHATTER[material] || SHATTER.plastic)();
  }

  /* ══════════════ 대상별 특화 사운드 ══════════════ */

  /* 모니터 타격: "빡! 콰직! 치지직!" — 플라스틱 외장 + 액정 크런치 + 전기 스파크 */
  function monitorHit(power) {
    if (!ok(10)) return;
    const p = power ? 1.12 : 1;
    // 플라스틱 외장 타격
    noise(0.05, { freq: 1450 * p, q: 1.1, gain: 0.34, sweepTo: 420, attack: 0.0015 });
    tone(280 * p, 0.12, { type: 'square', gain: 0.09, to: 120 });
    // 내부 액정/패널 깨지는 크런치
    for (let i = 0; i < 5; i++) {
      noise(0.03 + Math.random() * 0.04, {
        freq: 2800 + Math.random() * 3400,
        q: 2.2,
        gain: 0.09 + Math.random() * 0.06,
        delay: 0.004 + Math.random() * 0.06,
        sweepTo: 1800,
      });
    }
    // 전기 지지직
    tone(1950 * p, 0.09, { type: 'sawtooth', gain: 0.05, to: 180, filter: 'bandpass', filterFreq: 2600, q: 2 });
    noise(0.11, { freq: 5600, q: 3.4, gain: 0.07, sweepTo: 2200, delay: 0.03 });
    noise(0.2, { type: 'lowpass', freq: 300, q: 0.8, gain: 0.2, sweepTo: 90, delay: 0.01 });
  }

  /* 모니터 파괴: "콰과광! 쨍그랑!" — 전자기 폭발 + 유리 패널 산산조각 */
  function monitorBreak() {
    if (!ok(0)) return;
    noise(0.42, { type: 'lowpass', freq: 1400, q: 0.9, gain: 0.42, sweepTo: 90, attack: 0.004 });
    tone(96, 0.6, { type: 'sine', gain: 0.44, to: 32, attack: 0.004 });
    tone(58, 0.7, { type: 'triangle', gain: 0.26, to: 26 });
    // 유리 패널 와장창
    for (let i = 0; i < 14; i++) {
      noise(0.06 + Math.random() * 0.1, {
        freq: 3400 + Math.random() * 4200,
        q: 1.6,
        gain: 0.07 + Math.random() * 0.07,
        delay: Math.random() * 0.22,
        sweepTo: 1700,
      });
    }
    for (let i = 0; i < 6; i++) {
      tone(2600 + Math.random() * 3000, 0.14 + Math.random() * 0.2, { type: 'sine', gain: 0.03, delay: 0.02 + Math.random() * 0.24, to: 1600, wet: true });
    }
    // 전자기 아크
    for (let i = 0; i < 4; i++) {
      tone(2400, 0.07, { type: 'sawtooth', gain: 0.045, delay: 0.02 + i * 0.07, to: 300, filter: 'bandpass', filterFreq: 3200, q: 2.4 });
    }
    noise(0.3, { type: 'lowpass', freq: 900, q: 0.8, gain: 0.14, sweepTo: 180, delay: 0.05 });
  }

  /* 유리 타격: 날카로운 고음 균열 + 짤랑짤랑 파편 */
  function glassHit(power) {
    if (!ok(10)) return;
    const p = power ? 1.25 : 1;
    noise(0.04, { freq: 7600 * p, q: 3.2, gain: 0.2, sweepTo: 3600, attack: 0.001 });
    noise(0.09, { freq: 4800 * p, q: 2.4, gain: 0.12, sweepTo: 2900, delay: 0.004 });
    tone(5400 * p, 0.1, { type: 'sine', gain: 0.07, to: 4200, wet: true });
    tone(6800 * p, 0.08, { type: 'sine', gain: 0.045, to: 5900, delay: 0.008 });
    tone(2800 * p, 0.09, { type: 'sine', gain: 0.035, to: 2300, delay: 0.015 });
    // 짤랑 파편
    for (let i = 0; i < 4; i++) {
      tone(3200 + Math.random() * 3600, 0.07 + Math.random() * 0.06, { type: 'sine', gain: 0.022, delay: 0.02 + Math.random() * 0.09, to: 2400 });
    }
    tone(150 * p, 0.1, { type: 'sine', gain: 0.12, to: 80 });
  }

  /* 유리 파괴: 대형 통유리 와장창 */
  function glassBreak() {
    if (!ok(0)) return;
    flashNoise();
    noise(0.22, { type: 'highpass', freq: 1400, q: 0.7, gain: 0.3, attack: 0.002 });
    tone(108, 0.32, { type: 'sine', gain: 0.34, to: 42 });
    for (let i = 0; i < 22; i++) {
      noise(0.06 + Math.random() * 0.16, {
        freq: 3200 + Math.random() * 5200,
        q: 1.4,
        gain: 0.05 + Math.random() * 0.08,
        delay: Math.random() * 0.4,
        sweepTo: 1500,
      });
    }
    for (let i = 0; i < 12; i++) {
      tone(2800 + Math.random() * 4200, 0.18 + Math.random() * 0.3, {
        type: 'sine',
        gain: 0.026,
        delay: 0.02 + Math.random() * 0.5,
        to: 1400,
        wet: true,
      });
    }
    noise(0.7, { freq: 5200, q: 0.8, gain: 0.07, sweepTo: 1800, delay: 0.12, wet: true });
  }

  /* 유리 균열 파열 앞의 짧은 "쨍" */
  function flashNoise() {
    noise(0.05, { freq: 8200, q: 2.6, gain: 0.16, sweepTo: 4200, attack: 0.001 });
    tone(6400, 0.08, { type: 'sine', gain: 0.05, to: 4800 });
  }

  /* 샌드백: "퍽! 쿵!" — 40~80Hz 서브베이스 + 찰진 가죽 스맥 + 체인 짤랑 (금속 울림 없음) */
  function sandbagHit(power) {
    if (!ok(28)) return;
    const p = power ? 1.06 : 1;
    // 서브베이스 임팩트
    tone(64 * p, 0.3, { type: 'sine', gain: 0.66, to: 38, attack: 0.004 });
    tone(44 * p, 0.34, { type: 'sine', gain: 0.44, to: 30, attack: 0.006 });
    tone(86 * p, 0.18, { type: 'triangle', gain: 0.22, to: 50, attack: 0.005 });
    // 찰진 가죽 스맥
    noise(0.055, { freq: 1150 * p, q: 1.05, gain: 0.28, sweepTo: 320, attack: 0.0015 });
    noise(0.035, { freq: 2600, q: 0.9, gain: 0.1, sweepTo: 1300, delay: 0.002 });
    // 몸통 깊은 울림
    noise(0.18, { type: 'lowpass', freq: 240, q: 0.8, gain: 0.26, sweepTo: 80, delay: 0.008 });
    // 체인 짤랑 (아주 작게)
    for (let i = 0; i < 3; i++) {
      tone(3400 + Math.random() * 1800, 0.05, { type: 'sine', gain: 0.012, delay: 0.05 + Math.random() * 0.09, to: 2400 });
    }
  }

  function sandbagBreak() {
    if (!ok(0)) return;
    noise(0.5, { type: 'lowpass', freq: 900, q: 0.8, gain: 0.34, sweepTo: 90, attack: 0.01 });
    tone(58, 0.5, { type: 'sine', gain: 0.4, to: 30 });
    // 모래 쏟아짐
    for (let i = 0; i < 9; i++) {
      noise(0.28 + Math.random() * 0.4, {
        type: 'bandpass',
        freq: 1400 + Math.random() * 1800,
        q: 1.2,
        gain: 0.035,
        delay: 0.1 + Math.random() * 0.7,
        rate: 0.7 + Math.random() * 0.6,
      });
    }
  }

  /* ══════════════ 기타 ══════════════ */

  function combo(count) {
    if (!ok(45)) return;
    const scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22];
    const step = Math.min(scale.length - 1, Math.max(1, Math.floor(count / 3)));
    const base = 430 * Math.pow(2, scale[step] / 12);
    tone(base, 0.1, { type: 'triangle', gain: 0.07, to: base * 1.04 });
  }

  function fever() {
    if (!ok(120)) return;
    [0, 4, 7, 12, 16].forEach((semi, i) => {
      tone(300 * Math.pow(2, semi / 12), 0.36, {
        type: 'sawtooth',
        gain: 0.05,
        delay: i * 0.045,
        to: 420 * Math.pow(2, semi / 12),
        filter: 'lowpass',
        filterFreq: 2400,
      });
    });
    noise(0.5, { type: 'highpass', freq: 600, q: 0.7, gain: 0.09, sweepTo: 4000 });
  }

  function finisher() {
    if (!ok(0)) return;
    noise(1.0, { type: 'lowpass', freq: 220, q: 0.8, gain: 0.46, sweepTo: 60, attack: 0.03 });
    tone(72, 1.15, { type: 'sine', gain: 0.46, to: 30, attack: 0.02 });
    tone(120, 0.7, { type: 'triangle', gain: 0.22, to: 40 });
    noise(0.55, { type: 'bandpass', freq: 2400, q: 0.9, gain: 0.26, sweepTo: 500 });
    for (let i = 0; i < 6; i++) {
      noise(0.5, { freq: 3000 + Math.random() * 3000, q: 1.4, gain: 0.08, delay: 0.1 + i * 0.06 });
    }
  }

  function ui(kind) {
    if (!ok(60)) return;
    if (kind === 'tap') tone(620, 0.05, { type: 'sine', gain: 0.055, to: 720 });
    else if (kind === 'switch') {
      tone(460, 0.08, { type: 'triangle', gain: 0.07, to: 660 });
      noise(0.05, { freq: 2400, q: 1.4, gain: 0.04 });
    } else if (kind === 'ready') {
      tone(520, 0.2, { type: 'triangle', gain: 0.075, to: 780 });
      tone(780, 0.26, { type: 'sine', gain: 0.045, delay: 0.06, to: 1040 });
    } else if (kind === 'pop') {
      tone(880, 0.09, { type: 'sine', gain: 0.05, to: 1400 });
    }
  }

  function crack() {
    if (!ok(9)) return;
    for (let i = 0; i < 3; i++) {
      noise(0.03 + Math.random() * 0.03, {
        freq: 3600 + Math.random() * 3200,
        q: 2.2,
        gain: 0.08 + Math.random() * 0.05,
        delay: Math.random() * 0.02,
      });
    }
  }

  function whoosh(power) {
    if (!ok(36)) return;
    const p = power ? 1.25 : 1;
    noise(0.19, { type: 'bandpass', freq: 340 * p, q: 1.1, gain: 0.09 * p, sweepTo: 1600 * p, attack: 0.035 });
  }

  function crit() {
    if (!ok(30)) return;
    tone(1568, 0.12, { type: 'triangle', gain: 0.075, to: 2350 });
    tone(2349, 0.2, { type: 'sine', gain: 0.055, delay: 0.04, to: 3136 });
    noise(0.12, { freq: 6200, q: 2.6, gain: 0.06 });
  }

  function ko() {
    if (!ok(0)) return;
    tone(720, 0.5, { type: 'triangle', gain: 0.1, to: 130 });
    noise(0.45, { type: 'bandpass', freq: 1600, q: 0.8, gain: 0.12, sweepTo: 240 });
    tone(68, 0.36, { type: 'sine', gain: 0.24, to: 36, delay: 0.34 });
    noise(0.18, { type: 'lowpass', freq: 500, gain: 0.16, delay: 0.34 });
  }

  function breakthrough() {
    if (!ok(0)) return;
    noise(0.14, { type: 'highpass', freq: 900, q: 0.8, gain: 0.2, sweepTo: 5200 });
    tone(180, 0.3, { type: 'sine', gain: 0.3, to: 60 });
    for (let i = 0; i < 5; i++) {
      noise(0.1 + Math.random() * 0.1, { freq: 2200 + Math.random() * 2600, q: 1.4, gain: 0.07, delay: 0.02 + i * 0.045 });
    }
  }

  function stageClear() {
    if (!ok(0)) return;
    [0, 4, 7, 12].forEach((semi, i) => {
      tone(523.25 * Math.pow(2, semi / 12), 0.22, {
        type: 'triangle',
        gain: 0.065,
        delay: i * 0.07,
        to: 523.25 * Math.pow(2, semi / 12) * 1.01,
      });
    });
  }

  /* 신체 사운드 */
  let amb = null;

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
    const t = c.currentTime;
    const drones = [0, 0.012, 0.024, 0.038, 0.055];
    const airs = [0, 0.006, 0.012, 0.02, 0.028];
    amb.g.gain.cancelScheduledValues(t);
    amb.g.gain.linearRampToValueAtTime(drones[stage] || 0, t + 1.1);
    amb.ng.gain.cancelScheduledValues(t);
    amb.ng.gain.linearRampToValueAtTime(airs[stage] || 0, t + 1.1);
    amb.osc.frequency.cancelScheduledValues(t);
    amb.osc.frequency.linearRampToValueAtTime(46 + stage * 6, t + 1.1);
    amb.nf.frequency.cancelScheduledValues(t);
    amb.nf.frequency.linearRampToValueAtTime(520 + stage * 130, t + 1.1);
  }

  function heartbeat(stage) {
    if (stage < 2) return;
    if (!ok(0)) return;
    const p = stage >= 4 ? 1.25 : stage === 3 ? 1.1 : 0.9;
    tone(62 * p, 0.14, { type: 'sine', gain: 0.15 + stage * 0.03, to: 40, attack: 0.012 });
    tone(52 * p, 0.12, { type: 'sine', gain: 0.09 + stage * 0.02, to: 34, delay: 0.19, attack: 0.012 });
    noise(0.08, { type: 'lowpass', freq: 180, q: 0.7, gain: 0.035 + stage * 0.01 });
  }

  function breath(stage) {
    if (stage < 3) return;
    if (!ok(0)) return;
    const strong = stage >= 4 ? 1.4 : 1;
    noise(0.55, { type: 'bandpass', freq: 620, q: 0.8, gain: 0.03 * strong, attack: 0.22, sweepTo: 380 });
  }

  function setEnabled(v) {
    enabled = !!v;
    if (master) master.gain.value = enabled ? 0.8 : 0;
  }

  return {
    unlock,
    hit,
    thump,
    shatter,
    monitorHit,
    monitorBreak,
    glassHit,
    glassBreak,
    sandbagHit,
    sandbagBreak,
    combo,
    fever,
    finisher,
    ui,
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
    bat: [12, 8, 16],
    hammer: [36, 18, 52],
    glove: [8],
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
