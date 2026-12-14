/* 스트레스방 — bright cartoon smash room
   first-person hand + weapon, stress stages, hole punching targets, waves */
(function () {
  'use strict';

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });
  const $ = (id) => document.getElementById(id);

  const el = {
    liveText: $('liveText'),
    scoreNum: $('scoreNum'),
    scorePanel: document.querySelector('.score-panel'),
    stageNum: $('stageNum'),
    modeLabel: $('modeLabel'),
    objBar: $('objBar'),
    combo: $('combo'),
    comboNum: $('comboNum'),
    comboBar: $('comboBar'),
    feverBanner: $('feverBanner'),
    stageBanner: $('stageBanner'),
    stageBannerTitle: $('stageBannerTitle'),
    stageBannerSub: $('stageBannerSub'),
    stressStageName: $('stressStageName'),
    stressFill: $('stressFill'),
    stressPct: $('stressPct'),
    finisher: $('finisherBtn'),
    ticker: $('ticker'),
    tickerText: $('tickerText'),
    gate: $('gate'),
    gateName: $('gateName'),
    gateRoom: $('gateRoom'),
    enterBtn: $('enterBtn'),
    diceBtn: $('diceBtn'),
    stressPick: $('stressPick'),
    stressPickLabel: $('stressPickLabel'),
    nameBtn: $('nameBtn'),
    nameText: $('nameText'),
    nameInput: $('nameInput'),
    nameApply: $('nameApply'),
    tagBtn: $('tagBtn'),
    tagInput: $('tagInput'),
    tagApply: $('tagApply'),
    tagSuggest: $('tagSuggest'),
    statsBtn: $('statsBtn'),
    againBtn: $('againBtn'),
    shareBtn: $('shareBtn'),
    soundBtn: $('soundBtn'),
    vibeBtn: $('vibeBtn'),
    gloveBtn: $('gloveBtn'),
    nameTagBtn: $('nameTagBtn'),
    dummyNameInput: $('dummyNameInput'),
    dummyNameApply: $('dummyNameApply'),
    dummyNameRecent: $('dummyNameRecent'),
    toast: $('toast'),
    stScore: $('stScore'),
    stBroken: $('stBroken'),
    stCombo: $('stCombo'),
    stStage: $('stStage'),
    statsLine: $('statsLine'),
    targetChips: $('targetChips'),
    waveChip: $('waveChip'),
  };

  /* ---------------- helpers ---------------- */

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const fmt = (n) => Number(n || 0).toLocaleString('ko-KR');
  const batchim = (word) => {
    const c = String(word || '').charCodeAt(String(word || '').length - 1);
    if (!(c >= 0xac00 && c <= 0xd7a3)) return 1;
    return (c - 0xac00) % 28;
  };
  const josaEul = (word) => (batchim(word) ? '을' : '를');
  const josaRo = (word) => {
    const b = batchim(word);
    return b && b !== 8 ? '으로' : '로';
  };

  const params = new URLSearchParams(location.search);
  const roomCode = (params.get('room') || 'main').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) || 'main';

  const NICK_A = ['분노의', '야근', '월요일', '칼퇴', '새벽', '결재', '회의', '민원', '거래처', '상사', '계약', '출근', '퇴근', '주말', '연말'];
  const NICK_B = ['오함마', '파괴왕', '분쇄기', '방망이', '프라이팬', '접시깨기', '유리박살', '스트레스', '브레이커', '망치', '철퇴', '글러브'];
  const randomNick = () => `${pick(NICK_A)} ${pick(NICK_B)}`;

  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem('sr.' + k);
        return v == null ? d : JSON.parse(v);
      } catch (e) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem('sr.' + k, JSON.stringify(v));
      } catch (e) {}
    },
  };

  /* ---------------- stages / weapons ---------------- */

  const STAGES = [
    null,
    { key: 'calm', name: '차분', dmg: 0.9, shake: 0.8, score: 1, tremor: 0.4, heart: 0, breath: 0 },
    { key: 'tense', name: '긴장', dmg: 1, shake: 1, score: 1.12, tremor: 1.3, heart: 1150, breath: 0 },
    { key: 'angry', name: '분노', dmg: 1.18, shake: 1.28, score: 1.35, tremor: 3, heart: 780, breath: 2600 },
    { key: 'max', name: '폭발', dmg: 1.55, shake: 1.6, score: 1.65, tremor: 4.6, heart: 540, breath: 1700 },
  ];

  const WEAPONS = {
    bat: { name: '야구방망이', damage: 15, shake: 11, stop: 34, dur: 185, hitAt: 0.5, idle: 0.42, grip: 'two', relief: 1, swingPitch: 0 },
    hammer: { name: '오함마', damage: 40, shake: 30, stop: 62, dur: 330, hitAt: 0.52, idle: 0.4, grip: 'two', relief: 1.32, swingPitch: -2 },
    glove: { name: '글러브', damage: 6.5, shake: 5, stop: 14, dur: 115, hitAt: 0.45, idle: 0.2, grip: 'one', relief: 0.62, swingPitch: 1 },
    pan: { name: '프라이팬', damage: 18, shake: 14, stop: 38, dur: 195, hitAt: 0.5, idle: 0.34, grip: 'one', relief: 1.08, swingPitch: 0 },
  };
  const COOLDOWN = { bat: 92, hammer: 330, glove: 44, pan: 130 };

  const WAVES = ['dummy', 'glass', 'monitor', 'glass', 'plates', 'dummy', 'glass', 'printer', 'phone', 'pdfbox', 'sandbag', 'glass'];

  const START_STRESS = { low: 7, mid: 32, high: 62 };
  const START_LABEL = { low: '낮게', mid: '보통', high: '높게' };

  /* ---------------- state ---------------- */

  const state = {
    name: store.get('name', '') || randomNick(),
    weapon: store.get('weapon', 'bat'),
    startLevel: store.get('stressLevel', 'mid'),
    mode: 'wave',
    freeTarget: 'glass',
    stageNum: 1,
    score: 0,
    stress: START_STRESS[store.get('stressLevel', 'mid')] || 32,
    mood: 1,
    combo: 0,
    bestCombo: 0,
    comboAt: 0,
    comboWindow: 1750,
    hits: 0,
    broken: 0,
    startedAt: 0,
    running: false,
    joined: false,
    online: 1,
    roomTotal: 0,
    total: 0,
    tag: '',
    dummyName: store.get('dummyName', '김대리') || '김대리',
    hitStopUntil: 0,
    slowUntil: 0,
    shake: 0,
    flash: 0,
    flashColor: '255,255,255',
    push: 0,
    finisherReady: false,
    item: null,
    spawnAt: 0,
    pending: [],
    nextStageAt: 0,
    nextCrit: 0,
    crit: null,
    moving: false,
  };

  const world = { W: 0, H: 0, dpr: 1, baseY: 0, scale: 1, centerX: 0 };

  let bg = null;
  let particles = [];
  let ghosts = [];
  let floaters = [];
  let lastItemIdx = -1;
  let lastHitAt = 0;
  let seedCounter = 1;

  const arm = {
    pivot: { x: 0, y: 0 },
    angle: -1.5,
    len: 260,
    targetLen: 260,
    idleLen: 260,
    recoil: 0,
    impact: 0,
    tight: 0,
    handLag: 0,
    swing: null,
    grip: 'bare',
  };

  const gesture = { active: false, x0: 0, y0: 0, x: 0, y: 0, t0: 0, swiped: false, timer: 0, longFired: false };

  /* ---------------- canvas ---------------- */

  function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    world.dpr = dpr;
    world.W = w;
    world.H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    world.centerX = w / 2;
    world.baseY = Math.round(h * (h > 720 ? 0.715 : 0.7));
    const stageW = Math.min(w, 560);
    arm.pivot.x = w / 2 + stageW * 0.26;
    arm.pivot.y = h * 0.775;
    arm.idleLen = Math.min(h * 0.44, w * 0.8);
    arm.len = arm.idleLen;
    buildBackground();
    layoutItem();
  }

  function layoutItem() {
    if (!state.item) return;
    const def = state.item.def;
    const maxW = world.W * (world.W < 520 ? 0.82 : 0.56);
    const maxH = world.H * (world.W < 620 ? 0.47 : 0.52);
    world.scale = Math.min(maxW / def.width, maxH / def.height);
  }

  function buildBackground() {
    const dpr = world.dpr;
    const w = world.W;
    const h = world.H;
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const horizon = Math.round(h * 0.635);
    const cw = Math.min(w, 640);

    // wall
    const wall = g.createLinearGradient(0, 0, 0, horizon);
    wall.addColorStop(0, '#d6efff');
    wall.addColorStop(0.5, '#e9f7ff');
    wall.addColorStop(1, '#fdf6e9');
    g.fillStyle = wall;
    g.fillRect(0, 0, w, horizon + 2);

    // soft sun glow
    const sun = g.createRadialGradient(w * 0.2, -h * 0.06, 8, w * 0.2, -h * 0.06, h * 0.82);
    sun.addColorStop(0, 'rgba(255,248,214,0.95)');
    sun.addColorStop(0.38, 'rgba(255,238,196,0.4)');
    sun.addColorStop(1, 'rgba(255,232,190,0)');
    g.fillStyle = sun;
    g.fillRect(0, 0, w, horizon);

    // window (left): sky, clouds, frame, light shaft
    const wx = w / 2 - cw * 0.52;
    const wy = h * 0.1;
    const ww = cw * 0.46;
    const wh = h * 0.3;
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(wx, wy, ww, wh, 18);
    else g.rect(wx, wy, ww, wh);
    g.clip();
    const sky = g.createLinearGradient(wx, wy, wx, wy + wh);
    sky.addColorStop(0, '#8edbff');
    sky.addColorStop(1, '#d8f4ff');
    g.fillStyle = sky;
    g.fillRect(wx, wy, ww, wh);
    // clouds
    const cloud = (cx, cy, s) => {
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.beginPath();
      g.arc(cx, cy, 16 * s, 0, Math.PI * 2);
      g.arc(cx + 18 * s, cy - 6 * s, 20 * s, 0, Math.PI * 2);
      g.arc(cx + 40 * s, cy + 2 * s, 15 * s, 0, Math.PI * 2);
      g.fill();
      g.fillRect(cx - 16 * s, cy, 58 * s, 15 * s);
    };
    cloud(wx + ww * 0.14, wy + wh * 0.3, 0.8);
    cloud(wx + ww * 0.6, wy + wh * 0.62, 1.05);
    // window grid
    g.strokeStyle = 'rgba(255,255,255,0.9)';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(wx + ww / 2, wy);
    g.lineTo(wx + ww / 2, wy + wh);
    g.moveTo(wx, wy + wh / 2);
    g.lineTo(wx + ww, wy + wh / 2);
    g.stroke();
    g.restore();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 10;
    g.beginPath();
    if (g.roundRect) g.roundRect(wx, wy, ww, wh, 18);
    else g.rect(wx, wy, ww, wh);
    g.stroke();
    g.strokeStyle = 'rgba(150,190,220,0.5)';
    g.lineWidth = 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(wx - 1, wy - 1, ww + 2, wh + 2, 19);
    else g.rect(wx, wy, ww, wh);
    g.stroke();

    // light shaft from window
    g.save();
    const shaft = g.createLinearGradient(wx + ww * 0.5, wy, wx + ww * 1.3, horizon);
    shaft.addColorStop(0, 'rgba(255,250,220,0.5)');
    shaft.addColorStop(1, 'rgba(255,250,220,0)');
    g.fillStyle = shaft;
    g.beginPath();
    g.moveTo(wx + ww * 0.18, wy + 10);
    g.lineTo(wx + ww * 0.94, wy + 10);
    g.lineTo(wx + ww * 1.75, horizon);
    g.lineTo(wx + ww * 0.15, horizon);
    g.closePath();
    g.fill();
    g.restore();

    // wall decorations: pastel rounded blocks
    const block = (x, y, bw, bh, r, col) => {
      g.fillStyle = col;
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, bw, bh, r);
      else g.rect(x, y, bw, bh);
      g.fill();
    };
    const fx = w / 2 + cw * 0.27;
    const fy = h * 0.12;
    const fw = cw * 0.26;
    const fh = h * 0.145;
    block(fx - 6, fy - 6, fw + 12, fh + 12, 14, '#ffffff');
    block(fx, fy, fw, fh, 10, '#d9f0ff');
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(fx, fy, fw, fh, 10);
    else g.rect(fx, fy, fw, fh);
    g.clip();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.arc(fx + fw * 0.72, fy + fh * 0.3, fh * 0.16, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#8fdccf';
    g.beginPath();
    g.moveTo(fx, fy + fh);
    g.quadraticCurveTo(fx + fw * 0.3, fy + fh * 0.45, fx + fw * 0.62, fy + fh);
    g.closePath();
    g.fill();
    g.fillStyle = '#a9d8f5';
    g.beginPath();
    g.moveTo(fx + fw * 0.38, fy + fh);
    g.quadraticCurveTo(fx + fw * 0.68, fy + fh * 0.55, fx + fw, fy + fh);
    g.closePath();
    g.fill();
    g.restore();
    g.strokeStyle = 'rgba(150,178,205,0.45)';
    g.lineWidth = 2;
    g.beginPath();
    if (g.roundRect) g.roundRect(fx, fy, fw, fh, 10);
    else g.rect(fx, fy, fw, fh);
    g.stroke();

    // baseboard
    g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillRect(0, horizon - 12, w, 12);
    g.fillStyle = 'rgba(170,200,225,0.25)';
    g.fillRect(0, horizon - 2, w, 2);

    // floor
    const fl = g.createLinearGradient(0, horizon, 0, h);
    fl.addColorStop(0, '#f8e6c9');
    fl.addColorStop(0.45, '#f2d9b6');
    fl.addColorStop(1, '#e2bd96');
    g.fillStyle = fl;
    g.fillRect(0, horizon, w, h - horizon);

    // planks
    g.save();
    g.beginPath();
    g.rect(0, horizon, w, h - horizon);
    g.clip();
    const rnd = Art.mulberry32(5);
    for (let i = 0; i < 16; i++) {
      const y = horizon + Math.pow(i / 16, 1.7) * (h - horizon);
      g.strokeStyle = `rgba(180,140,100,${0.05 + rnd() * 0.06})`;
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + 1);
      g.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = (i / 9) * w + rnd() * 20;
      g.strokeStyle = 'rgba(180,140,100,0.05)';
      g.beginPath();
      g.moveTo(x, horizon);
      g.lineTo(x + (x - w / 2) * 0.08, h);
      g.stroke();
    }
    g.restore();

    // round play mat
    const mx = w / 2;
    const my = world.baseY + 8;
    const mrx = Math.min(w, 620) * 0.58;
    g.save();
    g.globalAlpha = 0.85;
    g.fillStyle = '#bfe9e2';
    g.beginPath();
    g.ellipse(mx, my, mrx, mrx * 0.2, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#a9ded6';
    g.beginPath();
    g.ellipse(mx, my - 2, mrx * 0.94, mrx * 0.185, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.lineWidth = 3;
    g.beginPath();
    g.ellipse(mx, my - 2, mrx * 0.94, mrx * 0.185, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();

    // warm pool of light under the stage object
    const pool = g.createRadialGradient(mx, world.baseY - 30, 10, mx, world.baseY - 30, w * 0.6);
    pool.addColorStop(0, 'rgba(255,248,214,0.85)');
    pool.addColorStop(0.5, 'rgba(255,240,200,0.35)');
    pool.addColorStop(1, 'rgba(255,235,190,0)');
    g.fillStyle = pool;
    g.fillRect(0, horizon, w, h - horizon);

    bg = c;
  }

  /* ---------------- items ---------------- */

  function nextItemDef(forId) {
    const list = Art.ITEMS;
    let idx = list.findIndex((d) => d.id === forId);
    if (idx >= 0) {
      lastItemIdx = idx;
      return list[idx];
    }
    idx = Math.floor(Math.random() * list.length);
    if (idx === lastItemIdx) idx = (idx + 1) % list.length;
    lastItemIdx = idx;
    return list[idx];
  }

  function spawnItem(id, opts) {
    const def = nextItemDef(id);
    state.item = Art.newInstance(def.id);
    state.item.appearAt = performance.now();
    state.item.def = def;
    state.item.offset = { x: 0, y: 0, vx: 0, vy: 0 };
    state.item.tilt = 0;
    state.item.tiltV = 0;
    state.item.flash = 0;
    state.spawnAt = performance.now();
    state.moving = true;
    layoutItem();
    if (opts && opts.instant) state.item.appearAt = performance.now() - 400;
    state.nextCrit = performance.now() + rand(700, 1400);
    state.crit = null;
    updateObjBar();
  }

  function targetId() {
    if (state.mode === 'free') return state.freeTarget;
    return WAVES[(state.stageNum - 1) % WAVES.length];
  }

  function spawnCurrent(instant) {
    spawnItem(targetId(), { instant: instant });
    updateModeUI();
  }

  function itemBox() {
    const def = state.item.def;
    const s = world.scale;
    const cx = world.centerX;
    const baseY = world.baseY;
    return { x: cx - (def.width * s) / 2, y: baseY - def.height * s, w: def.width * s, h: def.height * s, cx, baseY, s };
  }

  function hitPoint(x, y) {
    const box = itemBox();
    return {
      x: clamp(x, box.x + box.w * 0.08, box.x + box.w * 0.92),
      y: clamp(y, box.y + box.h * 0.06, box.y + box.h * 0.94),
    };
  }

  function screenToLocal(x, y) {
    const it = state.item;
    const v = it && it.view;
    if (!v) return { x: 0, y: 0 };
    const dx = (x - v.x) / v.s;
    const dy = (y - v.y) / v.s;
    const c = Math.cos(-v.rot);
    const s = Math.sin(-v.rot);
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  }

  function localToScreen(x, y) {
    const it = state.item;
    const v = it && it.view;
    if (!v) return { x: 0, y: 0 };
    const c = Math.cos(v.rot);
    const s = Math.sin(v.rot);
    return { x: v.x + (x * c - y * s) * v.s, y: v.y + (x * s + y * c) * v.s };
  }

  /* ---------------- particles ---------------- */

  function addShards(box, def, count, boost, origin) {
    const n = Math.round(count * (boost || 1));
    const isPaper = def.material === 'paper';
    const isLeather = def.material === 'leather';
    const isGlass = def.material === 'glass';
    for (let i = 0; i < n; i++) {
      const x = origin ? origin.x + rand(-26, 26) : box.x + Math.random() * box.w;
      const y = origin ? origin.y + rand(-26, 26) : box.y + Math.random() * box.h * 0.95;
      particles.push({
        kind: isPaper ? 'paper' : isGlass ? 'glass' : 'shard',
        x,
        y,
        vx: rand(-520, 520),
        vy: rand(-900, -160),
        rot: rand(0, Math.PI * 2),
        vr: rand(-10, 10),
        size: isPaper ? rand(12, 26) : rand(7, 26),
        color: pick(def.shards),
        life: rand(1.5, 3),
        age: 0,
        bounce: isPaper ? 0.28 : isGlass ? 0.5 : 0.42,
      });
    }
    for (let i = 0; i < 12; i++) {
      particles.push({
        kind: 'dust',
        x: box.cx + rand(-box.w * 0.4, box.w * 0.4),
        y: box.y + rand(box.h * 0.2, box.h * 0.95),
        vx: rand(-120, 120),
        vy: rand(-110, 30),
        r: rand(16, 52),
        grow: rand(24, 80),
        color: isGlass ? '214,244,255' : '236,226,206',
        life: rand(0.6, 1.3),
        age: 0,
      });
    }
  }

  function addSparks(x, y, color, count, power) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(160, power ? 760 : 560);
      particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 140,
        len: rand(6, 18),
        color: color || '#ffe8a3',
        life: rand(0.18, 0.48),
        age: 0,
      });
    }
    for (let i = 0; i < Math.round(count * 0.55); i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(80, 380);
      particles.push({
        kind: 'sparkle',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        size: rand(6, 15),
        rot: rand(0, 3),
        vr: rand(-6, 6),
        color: color || '#fff6cf',
        life: rand(0.35, 0.75),
        age: 0,
      });
    }
  }

  function addRing(x, y, color, maxR, width, delay) {
    particles.push({
      kind: 'ring',
      x,
      y,
      r: 10,
      maxR: maxR || 180,
      width: width || 8,
      color: color || 'rgba(255,236,170,0.95)',
      life: 0.5,
      age: -(delay || 0),
    });
    particles.push({
      kind: 'ring',
      x,
      y,
      r: 4,
      maxR: (maxR || 180) * 0.62,
      width: (width || 8) * 0.55,
      color: color || 'rgba(255,236,170,0.95)',
      life: 0.38,
      age: -(delay || 0) - 0.05,
    });
  }

  function addConfetti(x, y, count, colors) {
    for (let i = 0; i < count; i++) {
      const a = rand(-Math.PI * 0.95, -Math.PI * 0.05);
      const sp = rand(180, 620);
      particles.push({
        kind: 'confetti',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        rot: rand(0, 6),
        vr: rand(-12, 12),
        size: rand(5, 11),
        color: pick(colors || ['#ffd23f', '#ff6b6b', '#5ad1c8', '#7fb8ff', '#c79bff']),
        life: rand(1.1, 2.2),
        age: 0,
        bounce: 0.35,
      });
    }
  }

  function addFloater(text, x, y, opt) {
    opt = opt || {};
    floaters.push({
      text,
      x,
      y,
      vy: opt.vy != null ? opt.vy : -120,
      vx: opt.vx || rand(-16, 16),
      size: opt.size || 26,
      color: opt.color || '#ffffff',
      outline: opt.outline || 'rgba(64,44,70,0.85)',
      life: opt.life || 0.9,
      age: 0,
      bounce: opt.bounce !== false,
      rot: opt.rot || rand(-0.06, 0.06),
    });
  }

  function addBurst(x, y, color, power) {
    addRing(x, y, color, power ? 210 : 130, power ? 12 : 7);
    addSparks(x, y, color, power ? 22 : 10, power);
    addConfetti(x, y, power ? 10 : 4);
  }

  function updateParticles(dt) {
    const floorY = world.baseY + 4;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      if (p.age < 0) continue;
      if (p.kind === 'shard' || p.kind === 'glass' || p.kind === 'paper' || p.kind === 'confetti') {
        p.vy += (p.kind === 'paper' ? 560 : 1500) * dt;
        if (p.kind === 'paper' || p.kind === 'confetti') p.vx += Math.sin((p.age + p.rot) * 7) * 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y > floorY) {
          p.y = floorY;
          p.vy *= -p.bounce;
          p.vx *= 0.72;
          p.vr *= 0.55;
          if (Math.abs(p.vy) < 26) {
            p.vy = 0;
            p.vx *= 0.82;
            p.vr *= 0.8;
          }
        }
      } else if (p.kind === 'spark') {
        p.vy += 900 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
      } else if (p.kind === 'sparkle') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.93;
        p.vy *= 0.93;
        p.rot += p.vr * dt;
      } else if (p.kind === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.r += p.grow * dt;
      } else if (p.kind === 'ring') {
        const t = clamp(p.age / p.life, 0, 1);
        p.r = 10 + (p.maxR - 10) * easeOut(t);
      }
    }

    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.age += dt;
      if (f.age >= f.life) {
        floaters.splice(i, 1);
        continue;
      }
      f.y += f.vy * dt;
      f.x += f.vx * dt;
      f.vy *= 0.94;
    }
  }

  function drawParticles() {
    for (const p of particles) {
      if (p.age < 0) continue;
      const k = clamp(p.age / p.life, 0, 1);
      if (p.kind === 'shard') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k * 1.05, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(-s * 0.5, -s * 0.28);
        ctx.lineTo(s * 0.55, -s * 0.4);
        ctx.lineTo(s * 0.35, s * 0.4);
        ctx.lineTo(-s * 0.4, s * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'glass') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k * 0.9, 0, 1) * 0.92;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(-s * 0.55, -s * 0.3);
        ctx.lineTo(s * 0.6, -s * 0.45);
        ctx.lineTo(s * 0.3, s * 0.45);
        ctx.closePath();
        ctx.fillStyle = p.color;
        ctx.globalAlpha *= 0.62;
        ctx.fill();
        ctx.globalAlpha = clamp(1 - k * 0.9, 0, 1);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(170,230,250,0.7)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-s * 0.3, -s * 0.1);
        ctx.lineTo(s * 0.3, -s * 0.2);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'paper') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1) * 0.96;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.66, p.size, p.size * 1.32);
        ctx.strokeStyle = 'rgba(120,116,106,0.4)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.66, p.size, p.size * 1.32);
        ctx.restore();
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (ctx.roundRect) ctx.roundRect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56, 2);
        else ctx.rect(-p.size * 0.5, -p.size * 0.28, p.size, p.size * 0.56);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'sparkle') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        const r = p.size * (0.7 + Math.sin(p.age * 26) * 0.3);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rr2 = i % 2 ? r * 0.3 : r;
          const a = (i / 8) * Math.PI * 2;
          i === 0 ? ctx.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2) : ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'spark') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.save();
        ctx.globalAlpha = clamp((1 - k) * 0.45, 0, 1);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.color},0.8)`);
        g.addColorStop(1, `rgba(${p.color},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ring') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1) * 0.9;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width * (1 - k * 0.65);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  /* ---------------- crit ---------------- */

  function spawnCrit(now) {
    const it = state.item;
    if (!it) return;
    const area = it.def.area || (it.cracks && it.cracks.area) || { x: -100, y: -300, w: 200, h: 260 };
    state.crit = {
      lx: area.x + area.w * rand(0.22, 0.78),
      ly: area.y + area.h * rand(0.18, 0.62),
      r: it.def.id === 'dummy' ? 34 : 42,
      born: now,
      life: 3400,
    };
    state.nextCrit = now + state.crit.life + rand(400, 1100);
  }

  function critHit(lx, ly) {
    const c = state.crit;
    if (!c) return false;
    return Math.hypot(lx - c.lx, ly - c.ly) < c.r * 0.95;
  }

  function drawCrit(now) {
    const c = state.crit;
    if (!c) return;
    const p = localToScreen(c.lx, c.ly);
    const r = c.r * world.scale;
    const pulse = 0.86 + Math.sin(now / 130) * 0.14;
    const out = clamp((now - c.born) / 220, 0, 1);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(out, out);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = 'rgba(255,196,60,0.95)';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([9, 7]);
    ctx.lineDashOffset = -now / 26;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * pulse * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    // crosshair ticks
    ctx.strokeStyle = 'rgba(255,170,40,0.95)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03);
      ctx.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,220,120,0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------- hand + weapon ---------------- */

  function swingAngle(sw, p) {
    const windEnd = 0.2;
    const strikeEnd = 0.5;
    if (p < windEnd) return sw.a0 - sw.dir * 0.5 * easeOut(p / windEnd);
    if (p < strikeEnd) {
      const t = (p - windEnd) / (strikeEnd - windEnd);
      const start = sw.a0 - sw.dir * 0.5;
      return start + (sw.a1 - start) * (1 - Math.pow(1 - t, 3));
    }
    if (p < 0.62) return sw.a1;
    return sw.a1 + (sw.a0 - sw.a1) * easeInOut(clamp((p - 0.62) / 0.38, 0, 1));
  }

  function startSwing(x, y, power) {
    const w = WEAPONS[state.weapon];
    const pv = arm.pivot;
    let to = Math.atan2(y - pv.y, x - pv.x);
    let a0 = arm.angle;
    let diff = to - a0;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const dist = Math.hypot(x - pv.x, y - pv.y);
    arm.swing = {
      t0: performance.now(),
      dur: w.dur * (power ? 1.08 : 1),
      a0,
      a1: a0 + diff,
      dir: Math.sign(diff) || 1,
      power,
      dist,
    };
    arm.targetLen = clamp(dist * 0.98, world.H * 0.3, world.H * 0.72);
  }

  function updateArm(now, dt) {
    const w = WEAPONS[state.weapon];
    if (arm.swing) {
      const p = (now - arm.swing.t0) / arm.swing.dur;
      if (p >= 1.32) {
        arm.swing = null;
        arm.targetLen = arm.idleLen;
      } else {
        arm.angle = swingAngle(arm.swing, clamp(p, 0, 1));
      }
    } else {
      let target = -1.5 + Math.sin(now / 900) * 0.02;
      if (gesture.active && !gesture.swiped) {
        const pv = arm.pivot;
        let aim = Math.atan2(gesture.y - pv.y, gesture.x - pv.x);
        let d = aim - arm.angle;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        target = arm.angle + d * 0.55;
      }
      arm.angle += (target - arm.angle) * Math.min(1, dt * 9);
      arm.targetLen = arm.idleLen;
    }
    arm.len += (arm.targetLen - arm.len) * Math.min(1, dt * 16);
    arm.recoil *= Math.pow(0.002, dt);
    if (arm.recoil < 0.2) arm.recoil = 0;
    arm.impact = Math.max(0, arm.impact - dt * 5);
    arm.tight += ((arm.impact > 0.05 ? 1 : 0) - arm.tight) * Math.min(1, dt * 18);
    arm.handLag = (arm.swing ? Math.sin(clamp((now - arm.swing.t0) / arm.swing.dur, 0, 1) * Math.PI) * -0.1 : 0);
  }

  function gripPoints(weapon, len) {
    const w = WEAPONS[weapon];
    if (weapon === 'glove') return [{ x: 0, y: 0, flip: false }];
    if (w.grip === 'two') {
      return [
        { x: len * 0.035, y: 0, flip: false },
        { x: len * 0.035 + 62, y: 0, flip: true },
      ];
    }
    return [{ x: len * 0.045, y: 0, flip: false }];
  }

  function drawTrail(now) {
    const sw = arm.swing;
    if (!sw) return;
    const p = (now - sw.t0) / sw.dur;
    if (p < 0.12 || p > 0.92) return;
    const fade = p < 0.5 ? easeOut((p - 0.12) / 0.38) : 1 - (p - 0.5) / 0.42;
    const a0 = sw.a0;
    const a1 = sw.a1;
    const lo = Math.min(a0, a1);
    const hi = Math.max(a0, a1);
    const r0 = arm.len * 0.34;
    const r1 = arm.len * 1.02;
    ctx.save();
    ctx.translate(arm.pivot.x, arm.pivot.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, r0, 0, 0, r1);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, sw.power ? `rgba(255,214,150,${0.3 * fade})` : `rgba(255,248,226,${0.22 * fade})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(0, 0, r1, lo, hi);
    ctx.arc(0, 0, r0, hi, lo, true);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    // speed lines
    ctx.strokeStyle = sw.power ? `rgba(255,225,170,${0.5 * fade})` : `rgba(255,255,255,${0.36 * fade})`;
    for (let i = 0; i < 4; i++) {
      const a = lo + (hi - lo) * (0.2 + i * 0.2);
      ctx.lineWidth = 2.2 - i * 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, r0 + (r1 - r0) * (0.35 + i * 0.16), a - 0.02, a + 0.06);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawHands(now) {
    if (!state.running) return;
    const w = WEAPONS[state.weapon];
    const st = STAGES[state.mood];
    const tremorAmp = st.tremor * (arm.swing ? 0.45 : 1);
    const tx = (Math.sin(now / 57) + Math.sin(now / 31 + 1.7) * 0.5) * tremorAmp;
    const ty = Math.cos(now / 47) * tremorAmp * 0.7;
    const px = arm.pivot.x + tx;
    const py = arm.pivot.y + ty;
    const ang = arm.angle + Math.sin(now / 63) * 0.0016 * tremorAmp;
    const len = arm.len;
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const scale = (state.weapon === 'glove' ? 1.18 : w.grip === 'two' ? 0.84 : 0.98) * (1 + arm.impact * 0.12);

    const grips = gripPoints(state.weapon, len).map((g) => ({
      ...g,
      wx: px + g.x * c - g.y * s,
      wy: py + g.x * s + g.y * c,
    }));

    // arms come in from the bottom of the frame
    for (let i = 0; i < grips.length; i++) {
      const g = grips[i];
      const ax = i === 0 ? arm.pivot.x + 70 : arm.pivot.x - 90;
      const ay = world.H * (i === 0 ? 1.16 : 1.2);
      Art.drawArm(ctx, ax, ay, g.wx - c * 16, g.wy - s * 16, 84, 46);
    }

    drawTrail(now);

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang);

    if (state.weapon !== 'glove') {
      ctx.save();
      ctx.translate(-arm.recoil, 0);
      ctx.shadowColor = 'rgba(50,32,60,0.3)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 7;
      ctx.shadowOffsetY = 12;
      Art.drawWeaponShape(ctx, state.weapon, len);
      ctx.restore();
    }

    for (const g of grips) {
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.rotate(arm.handLag * (g.flip ? -0.6 : 1));
      Art.drawHand(ctx, 0, 0, 0, {
        flip: g.flip,
        material: state.weapon === 'glove' ? 'glove' : arm.grip,
        tight: arm.tight,
        stress: state.mood,
        scale: scale,
      });
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------- damage ---------------- */

  function swingHit(x, y, power) {
    if (!state.running || !state.item) return;
    const it = state.item;
    if (it.ko) return;
    const now = performance.now();
    const w = WEAPONS[state.weapon];

    if (power) {
      let upgraded = false;
      for (const p of state.pending) {
        if (!p.power && now - p.created < 260) {
          p.power = true;
          p.x = x;
          p.y = y;
          p.rawX = clamp(x / world.W, 0, 1);
          p.rawY = clamp(y / world.H, 0, 1);
          upgraded = true;
          break;
        }
      }
      if (!upgraded && now - lastHitAt < COOLDOWN[state.weapon] * 0.8) return;
    } else if (now - lastHitAt < COOLDOWN[state.weapon]) {
      return;
    }

    lastHitAt = now;
    startSwing(x, y, power);
    Sound.whoosh(power);
    const target = hitPoint(x, y);
    state.pending.push({
      at: now + w.dur * w.hitAt,
      weapon: state.weapon,
      x: target.x,
      y: target.y,
      power: !!power,
      local: true,
      rawX: clamp(x / world.W, 0, 1),
      rawY: clamp(y / world.H, 0, 1),
      created: now,
    });
    state.tight = 1;
  }

  function resolveHit(p) {
    const it = state.item;
    if (!it || it.ko || it.shattered || it.dead) return;
    const now = performance.now();
    const w = WEAPONS[p.weapon];
    const st = STAGES[state.mood];

    const loc = screenToLocal(p.x, p.y);
    const crit = critHit(loc.x, loc.y);
    let dmg = w.damage * st.dmg * (p.power ? 2.25 : 1) * (crit ? 2.5 : 1);

    state.hits += 1;
    state.combo += 1;
    state.comboAt = now;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.tight = 1;
    arm.impact = 1;
    arm.recoil = 12 + (crit ? 16 : 0) + (p.power ? 10 : 0);

    // stress climbs while you work it out
    const gain = (2.2 + w.damage * 0.06) * (crit ? 1.5 : 1) * (p.power ? 1.35 : 1) * (1 + state.combo * 0.012);
    setStress(state.stress + gain);

    // score
    const comboMul = 1 + state.combo * (0.028 + state.mood * 0.006);
    const gained = Math.round(dmg * 9 * comboMul * st.score) + (crit ? 450 : 0) + (p.power ? 180 : 0);
    addScore(gained);

    // feedback
    const shake = w.shake * st.shake * (crit ? 1.9 : 1) * (p.power ? 1.6 : 1);
    state.shake = Math.max(state.shake, shake);
    state.hitStopUntil = now + w.stop * (crit ? 1.9 : 1) * (p.power ? 1.5 : 1);
    state.push = Math.min(1, state.push + (crit ? 1 : 0.55));
    if (p.power) state.slowUntil = now + 210;

    const def = it.def;
    const isGlass = def.id === 'glass';

    if (isGlass) {
      const r = 30 + 54 * (it.crack || 0) + (p.power ? 20 : 0) + (crit ? 10 : 0);
      it.impacts.push(Object.assign(Art.makeGlassImpact(loc.x, loc.y, r, seedCounter++), { born: now }));
      Sound.glassHit(p.power || crit);
      Sound.crack();
      addSparks(p.x, p.y, '#dff8ff', p.power ? 20 : 11, p.power);
      addRing(p.x, p.y, 'rgba(214,248,255,0.55)', p.power ? 200 : 120, 6);
    } else {
      it.dents.push({
        x: loc.x,
        y: loc.y,
        r: 20 + (p.power ? 14 : 0) + (crit ? 8 : 0),
        hole: p.power && (def.material === 'paper' || def.material === 'plastic'),
        t: now,
      });
      Sound.hit(p.weapon, state.mood * 0.4);
      addSparks(p.x, p.y, def.material === 'leather' ? '#ffd9b0' : '#ffe8a3', p.power ? 20 : 10, p.power);
      addRing(p.x, p.y, 'rgba(255,232,160,0.9)', p.power ? 190 : 115, p.power ? 10 : 6);
    }
    Vibe.buzz(p.power ? 'power' : p.weapon);

    // damage number
    addFloater(`${Math.round(dmg)}`, p.x + rand(-38, 38), p.y + rand(-30, 2), {
      size: crit ? 40 : p.power ? 34 : 26 + Math.min(10, state.combo * 0.3),
      color: crit ? '#ffe066' : '#ffffff',
      outline: crit ? 'rgba(150,80,0,0.9)' : 'rgba(70,50,80,0.85)',
      life: crit ? 1.05 : 0.8,
    });
    if (crit) {
      addFloater('CRITICAL!', p.x, p.y - 62, { size: 18, color: '#ffd23f', outline: 'rgba(150,80,0,0.9)', life: 0.95, vy: -60 });
      state.flash = Math.max(state.flash, 0.32);
      state.flashColor = '255,236,170';
      Sound.crit();
      Vibe.buzz('crit');
    }
    if (p.power) {
      addFloater(p.power && isGlass ? '관통!' : '강타!', p.x, p.y - (crit ? 108 : 74), {
        size: 17,
        color: '#fff0c2',
        outline: 'rgba(120,60,20,0.85)',
        life: 0.8,
      });
    }
    if (def.id === 'dummy' && (crit || p.power) && state.dummyName) {
      addFloater(state.dummyName, p.x, p.y - (crit ? 108 : 74), { size: 15, color: '#fff', life: 0.7, vy: -46 });
    }

    if (isGlass && p.power) {
      // punch-through: shards burst out behind the pane
      for (let i = 0; i < 16; i++) {
        particles.push({
          kind: 'glass',
          x: p.x + rand(-20, 20),
          y: p.y + rand(-20, 20),
          vx: rand(-160, 160),
          vy: rand(-260, 140),
          rot: rand(0, 6),
          vr: rand(-8, 8),
          size: rand(6, 16),
          color: pick(['#eafcff', '#c7effb', '#ffffff']),
          life: rand(0.5, 1.1),
          age: 0,
          bounce: 0.3,
        });
      }
      Sound.breakthrough();
      Vibe.buzz('breakthrough');
      state.push = 1;
    }

    updateComboUI();

    // crack / break
    it.hp -= dmg;
    it.crack = clamp(1 - it.hp / it.maxHp, 0, 1);
    it.flash = 1;
    const box = itemBox();
    it.offset.vx += (box.cx - p.x) * 0.85 + rand(-40, 40);
    it.offset.vy += rand(-80, -20);
    it.tiltV += rand(-0.012, 0.012) * (p.weapon === 'hammer' ? 2 : 1);

    if (p.weapon === 'glove' || state.combo % 5 === 0) Sound.combo(state.combo);
    updateObjBar();

    if (it.hp <= 0) {
      breakItem(p, loc);
    } else if (state.crit && crit) {
      state.crit = null;
    }

    if (p.local) Net.hit(p.rawX, p.rawY, p.weapon);
  }

  function breakItem(pending, loc) {
    const it = state.item;
    if (!it) return;
    it.dead = true;
    const box = itemBox();
    const def = it.def;
    const now = performance.now();
    state.broken += 1;

    const w = WEAPONS[state.weapon];
    const relief = (def.relief || 8) * w.relief * 0.6;
    setStress(state.stress - relief);

    if (def.id === 'glass') {
      it.shattered = true;
      Sound.shatter('glass');
      addShards(box, def, 78, 1.2, { x: pending.x, y: pending.y });
      addSparks(box.cx, box.y + box.h * 0.4, '#e6fbff', 40, true);
      addRing(box.cx, box.y + box.h * 0.45, 'rgba(228,250,255,0.95)', world.W * 0.8, 16);
      for (let i = 0; i < 22; i++) {
        particles.push({
          kind: 'glass',
          x: box.x + Math.random() * box.w,
          y: box.y + Math.random() * box.h,
          vx: rand(-260, 260),
          vy: rand(-620, -80),
          rot: rand(0, 6),
          vr: rand(-12, 12),
          size: rand(9, 22),
          color: pick(def.shards),
          life: rand(1.4, 2.6),
          age: 0,
          bounce: 0.55,
        });
      }
      state.flash = 0.75;
      state.flashColor = '236,251,255';
      Vibe.buzz('shatter');
      addFloater('와장창!', box.cx, box.y + box.h * 0.62, { size: 30, color: '#ffffff', life: 1 });
      state.slowUntil = now + 240;
    } else if (def.id === 'dummy') {
      const dir = pending.x < box.cx ? -1 : 1;
      it.ko = { t0: now, dir };
      Sound.ko();
      Vibe.buzz('ko');
      addFloater('K.O.!', box.cx, box.y + box.h * 0.28, { size: 44, color: '#ffe066', life: 1.3, vy: -90 });
      if (state.dummyName) {
        addFloater(`${state.dummyName} KO!`, box.cx, box.y + box.h * 0.28 - 46, {
          size: 22,
          color: '#ffffff',
          life: 1.4,
          vy: -70,
        });
      }
      addSparks(box.cx, box.y + box.h * 0.5, '#ffe6a8', 26, true);
      addConfetti(box.cx, box.y + box.h * 0.5, 26);
      state.flash = 0.6;
      state.flashColor = '255,244,214';
      state.shake = Math.max(state.shake, 26);
      state.slowUntil = now + 320;
    } else {
      Sound.shatter(def.material);
      Vibe.buzz('shatter');
      addShards(box, def, 46);
      addSparks(box.cx, box.y + box.h * 0.5, '#ffcf8a', 26, true);
      addRing(box.cx, box.y + box.h * 0.55, 'rgba(255,255,255,0.9)', box.w * 0.9, 12);
      addConfetti(box.cx, box.y + box.h * 0.4, 14);
      addFloater('와장창!', box.cx, box.y + box.h * 0.62, { size: 30, color: '#fff', life: 1 });
      state.flash = 0.65;
      state.flashColor = '255,246,224';
      state.shake = Math.max(state.shake, 24);
    }

    addScore(Math.round(900 * (def.relief || 9) * STAGES[state.mood].score) + state.stageNum * 120);
    state.crit = null;

    Net.broke(def.id, state.weapon, state.tag || '');
    ticker(
      `방금 ${state.name}님이 ${state.tag ? `'${state.tag}'` : def.short}${josaEul(state.tag || def.short)} ${w.name}${josaRo(w.name)} 박살냄!`
    );

    if (state.combo >= 12) addConfetti(box.cx, box.y + box.h * 0.3, 18);

    const delay = def.id === 'dummy' ? 1050 : def.id === 'glass' ? 850 : 620;
    scheduleNext(delay);
  }

  function scheduleNext(delay) {
    const myItem = state.item;
    state.nextStageAt = performance.now() + delay;
    if (state.mode === 'free') {
      setTimeout(() => {
        if (!state.running || state.item !== myItem) return;
        state.item = null;
        spawnCurrent(false);
      }, delay);
    } else {
      setTimeout(() => {
        if (!state.running || state.item !== myItem) return;
        state.stageNum += 1;
        state.item = null;
        banner(`STAGE ${state.stageNum}`, `${Art.BY_ID[WAVES[(state.stageNum - 1) % WAVES.length]].name} 등장`);
        spawnCurrent(false);
        updateStageUI();
        Sound.stageClear();
      }, delay);
    }
  }

  /* ---------------- stress / score ---------------- */

  function moodOf(v) {
    return v >= 85 ? 4 : v >= 55 ? 3 : v >= 25 ? 2 : 1;
  }

  function setStress(v, force) {
    const prev = state.stress;
    state.stress = clamp(v, 0, 100);
    const m = moodOf(state.stress);
    if (m !== state.mood || force) {
      const up = m > state.mood;
      state.mood = m;
      applyMood(m, up);
    }
    updateStressUI();
  }

  function applyMood(m, up) {
    document.body.classList.remove('s1', 's2', 's3', 's4');
    document.body.classList.add('s' + m);
    Sound.setStress(m);
    if (m === 4 && state.running) {
      el.feverBanner.classList.remove('play');
      void el.feverBanner.offsetWidth;
      el.feverBanner.classList.add('play');
      Sound.fever();
      Vibe.buzz('fever');
      toast('스트레스 최대 — 화면이 타오릅니다');
    } else if (up && state.running) {
      toast(`스트레스 ${STAGES[m].name} 단계`);
      Sound.ui('switch');
    }
    updateStressUI();
  }

  function updateStressUI() {
    const m = moodOf(state.stress);
    el.stressFill.style.width = state.stress + '%';
    el.stressPct.textContent = String(Math.round(state.stress));
    el.stressStageName.textContent = STAGES[m].name;
    const ready = state.stress >= 99.5;
    if (ready !== state.finisherReady) {
      state.finisherReady = ready;
      el.finisher.classList.toggle('ready', ready);
      document.body.classList.toggle('finisher-ready', ready);
      if (ready) {
        Sound.ui('ready');
        Vibe.buzz('combo');
      }
    }
  }

  function addScore(n) {
    state.score += n;
    el.scoreNum.textContent = fmt(state.score);
    el.scorePanel.classList.remove('pop');
    void el.scorePanel.offsetWidth;
    el.scorePanel.classList.add('pop');
  }

  function updateObjBar() {
    const it = state.item;
    const f = it ? clamp(it.hp / it.maxHp, 0, 1) : 1;
    el.objBar.style.width = (f * 100).toFixed(1) + '%';
  }

  function updateStageUI() {
    el.stageNum.textContent = String(state.stageNum);
    el.modeLabel.textContent = state.mode === 'free' ? '자유' : 'STAGE';
  }

  function updateModeUI() {
    updateStageUI();
    el.waveChip.setAttribute('aria-pressed', state.mode === 'wave' ? 'true' : 'false');
    document.querySelectorAll('#targetChips .t-chip').forEach((b) => {
      b.setAttribute('aria-pressed', state.mode === 'free' && b.dataset.target === state.freeTarget ? 'true' : 'false');
    });
  }

  function finisher() {
    if (!state.finisherReady || !state.item) return;
    const it = state.item;
    const box = itemBox();
    const def = it.def;
    const now = performance.now();
    setStress(state.stress - 52);
    state.finisherReady = false;
    el.finisher.classList.remove('ready');
    document.body.classList.remove('finisher-ready');

    Sound.finisher();
    Vibe.buzz('finisher');
    state.flash = 1;
    state.flashColor = '255,236,190';
    state.shake = 52;
    state.push = 1;
    state.hitStopUntil = now + 110;
    state.slowUntil = now + 420;

    addRing(box.cx, box.y + box.h * 0.55, 'rgba(255,190,90,0.95)', world.W * 0.9, 24);
    addRing(box.cx, box.y + box.h * 0.55, 'rgba(255,255,255,0.9)', world.W * 0.6, 14, 0.08);
    addShards(box, def, 80, 1.2);
    addConfetti(box.cx, box.y + box.h * 0.4, 40);
    addSparks(box.cx, box.y + box.h * 0.45, '#ffc46b', 60, true);
    addFloater('분노 폭발!!', box.cx, box.y + box.h * 0.3, { size: 42, color: '#fff', life: 1.3, vy: -80 });
    state.broken += 1;
    state.combo += 6;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    addScore(3500 + state.stageNum * 300);
    updateComboUI();
    Sound.shatter(def.material);
    Net.broke(def.id, 'hammer', state.tag || '');
    ticker(`분노 폭발! ${state.name}님이 방을 날려버림`);
    state.item = null;
    state.crit = null;
    scheduleNext(700);
  }

  /* ---------------- combo ui ---------------- */

  function updateComboUI() {
    const c = state.combo;
    if (c <= 1) {
      el.combo.classList.remove('show', 'pop');
      updateComboBar();
      return;
    }
    el.comboNum.textContent = String(c);
    el.combo.classList.add('show');
    el.combo.classList.remove('pop');
    void el.combo.offsetWidth;
    el.combo.classList.add('pop');
    updateComboBar();
  }

  function updateComboBar() {
    const t = clamp(1 - (performance.now() - state.comboAt) / state.comboWindow, 0, 1);
    el.comboBar.style.transform = `scaleX(${state.combo > 1 ? t : 0})`;
  }

  function resetCombo() {
    state.combo = 0;
    updateComboBar();
    el.combo.classList.remove('show', 'pop');
  }

  /* ---------------- ticker / toast / banner ---------------- */

  let tickerTimer = null;
  const tickerQueue = [];
  let tickerBusy = false;
  function ticker(text) {
    tickerQueue.push(text);
    if (tickerQueue.length > 6) tickerQueue.shift();
    if (!tickerBusy) runTicker();
  }
  function runTicker() {
    const next = tickerQueue.shift();
    if (!next) {
      tickerBusy = false;
      return;
    }
    tickerBusy = true;
    el.tickerText.textContent = next;
    el.tickerText.classList.add('show');
    clearTimeout(tickerTimer);
    tickerTimer = setTimeout(() => {
      el.tickerText.classList.remove('show');
      setTimeout(runTicker, 320);
    }, 3600);
  }

  let toastTimer = null;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1800);
  }

  function banner(title, sub) {
    el.stageBannerTitle.textContent = title;
    el.stageBannerSub.textContent = sub || '';
    el.stageBanner.classList.remove('play');
    void el.stageBanner.offsetWidth;
    el.stageBanner.classList.add('play');
  }

  /* ---------------- items drawing ---------------- */

  function drawItem(now) {
    const it = state.item;
    if (!it) return;
    const def = it.def;
    const s = world.scale;
    const box = itemBox();

    const appear = clamp((now - it.appearAt) / 340, 0, 1);
    const pop = easeOut(appear);
    const idleBob = Math.sin(now / 760) * 2.2;
    const tilt = it.tilt + (def.id === 'sandbag' || def.id === 'dummy' ? 0 : Math.sin(now / 1100) * 0.004);

    let kx = 0;
    let ky = 0;
    let krot = 0;
    let kalpha = 1;
    if (it.ko) {
      const kp = (now - it.ko.t0) / 1000;
      kx = it.ko.dir * kp * world.W * 1.25;
      ky = -Math.sin(Math.min(kp, 0.55) / 0.55 * Math.PI * 0.5) * world.H * 0.42 + kp * kp * world.H * 1.1;
      krot = it.ko.dir * kp * 7;
      kalpha = kp > 0.7 ? clamp(1 - (kp - 0.7) / 0.4, 0, 1) : 1;
      if (kalpha <= 0) {
        it.dead = true;
        return;
      }
    }

    const cx = box.cx + it.offset.x + kx;
    const cy = box.baseY + it.offset.y + idleBob * (1 - pop) - (1 - pop) * 60 + ky;

    ctx.save();
    ctx.globalAlpha = appear * kalpha;
    ctx.translate(cx, cy);
    ctx.rotate(tilt + krot);
    const totalScale = s * (0.86 + 0.14 * pop);
    ctx.scale(totalScale, totalScale);

    it.view = { x: cx, y: cy, rot: tilt + krot, s: totalScale };

    const sub = {
      t: now / 1000,
      now,
      it,
      crack: it.crack || 0,
      cracks: it.cracks,
      flash: it.flash || 0,
      tag: state.tag,
      name: def.id === 'dummy' ? state.dummyName : '',
    };
    def.draw(ctx, sub);

    if (state.tag) Art.drawTag(ctx, state.tag, 0, def.tagY, def.tagScale || 1);
    ctx.restore();
  }

  function drawDents(now) {
    const it = state.item;
    if (!it || it.def.id === 'glass' || it.ko) return;
    for (const d of it.dents) {
      const p = localToScreen(d.x, d.y);
      const k = clamp((now - d.t) / 160, 0, 1);
      const r = d.r * world.scale * (0.7 + 0.3 * k);
      ctx.save();
      ctx.globalAlpha = 0.9 * k;
      if (d.hole) {
        const g = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r);
        g.addColorStop(0, 'rgba(24,20,26,0.85)');
        g.addColorStop(0.7, 'rgba(40,34,40,0.5)');
        g.addColorStop(1, 'rgba(60,50,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const rr2 = r * (0.8 + Math.sin(i * 3.1) * 0.18);
          const x = p.x + Math.cos(a) * rr2;
          const y = p.y + Math.sin(a) * rr2;
          i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      } else {
        const g = ctx.createRadialGradient(p.x - r * 0.2, p.y - r * 0.25, 1, p.x, p.y, r);
        g.addColorStop(0, 'rgba(30,22,30,0.45)');
        g.addColorStop(0.55, 'rgba(60,48,50,0.22)');
        g.addColorStop(1, 'rgba(80,64,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x + 1.5, p.y + 2.5, r * 0.66, Math.PI * 0.15, Math.PI * 0.9);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(50,40,44,0.35)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 3; i++) {
          const a = -0.7 + i * 0.7;
          ctx.beginPath();
          ctx.moveTo(p.x + Math.cos(a) * r * 0.42, p.y + Math.sin(a) * r * 0.42);
          ctx.lineTo(p.x + Math.cos(a) * r * 1.02, p.y + Math.sin(a) * r * 1.02);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  function windowAlphaFor(k) {
    return k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
  }

  function drawFloaters() {
    for (const f of floaters) {
      const k = clamp(f.age / f.life, 0, 1);
      const popIn = f.bounce ? Math.min(1, 0.6 + f.age * 14) : 1;
      const scale = f.bounce ? (1 + Math.sin(Math.min(1, f.age * 9) * Math.PI) * 0.18) * popIn : 1;
      ctx.save();
      ctx.globalAlpha = clamp(windowAlphaFor(k), 0, 1);
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      ctx.scale(scale, scale);
      ctx.font = `800 ${f.size}px "Jua","Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, f.size * 0.26);
      ctx.strokeStyle = f.outline;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  function drawGhosts(now) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      const p = (now - g.t0) / g.dur;
      if (p >= 1) {
        ghosts.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = (1 - p) * 0.55;
      ctx.strokeStyle = 'rgba(90,210,200,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, 14 + p * 46, 6 + p * 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,70,90,0.85)';
      ctx.font = '800 10px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.name, g.x, g.y - 18 - p * 12);
      ctx.restore();
    }
  }

  function drawFloorShadow(now) {
    if (!state.item || state.item.ko) return;
    const box = itemBox();
    const it = state.item;
    const sway = Math.sin(now / 900) * 3;
    ctx.save();
    const g = ctx.createRadialGradient(box.cx + it.offset.x * 0.4, box.baseY + 4, 6, box.cx + it.offset.x * 0.4, box.baseY + 4, box.w * 0.66);
    g.addColorStop(0, 'rgba(90,64,40,0.34)');
    g.addColorStop(0.5, 'rgba(90,64,40,0.16)');
    g.addColorStop(1, 'rgba(90,64,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(box.cx + it.offset.x * 0.4 + sway, box.baseY + 4, box.w * 0.62, box.h * 0.07 + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* ---------------- networking ---------------- */

  function setupNet() {
    Net.on('open', () => {
      state.joined = true;
    });
    const presence = (m) => {
      state.online = m.online || 1;
      state.total = m.total || 0;
      state.roomTotal = m.roomTotal || 0;
      renderPresence(m);
    };
    Net.on('hello', presence);
    Net.on('presence', presence);
    Net.on('hit', (m) => {
      if (!state.running || !state.item) return;
      const x = clamp(m.x, 0, 1) * world.W;
      const y = clamp(m.y, 0, 1) * world.H;
      addGhost(x, y, m.w, m.name || '누군가');
      addSparks(clamp(x, 20, world.W - 20), clamp(y, 80, world.H - 40), '#a8e8e0', 3);
    });
    Net.on('break', (m) => {
      state.total = m.total || state.total;
      state.roomTotal = m.roomTotal || state.roomTotal;
      if (m.id === state.myId) return;
      const label = m.tag ? `'${m.tag}'` : (Art.BY_ID[m.item] || {}).short || '뭔가';
      const weaponName = (WEAPONS[m.w] || WEAPONS.bat).name;
      ticker(`방금 ${m.name}님이 ${label}${josaEul(label)} ${weaponName}${josaRo(weaponName)} 박살냄!`);
    });
    Net.on('welcome', (m) => {
      state.myId = m.id;
      if (m.total) state.total = m.total;
    });
  }

  function renderPresence(m) {
    const n = m.count != null ? m.count : 1;
    const total = m.online || n;
    el.liveText.textContent = total <= 1 ? '혼자 부수는 중' : `${total}명 함께 부수는 중`;
  }

  function addGhost(x, y, weapon, name) {
    ghosts.push({ x, y, weapon, name, t0: performance.now(), dur: 420 });
  }

  /* ---------------- ui wiring ---------------- */

  function setWeapon(w, silent) {
    if (!WEAPONS[w]) return;
    state.weapon = w;
    store.set('weapon', w);
    document.querySelectorAll('.weapon').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.weapon === w ? 'true' : 'false');
    });
    if (!silent) {
      Sound.ui('switch');
      Vibe.buzz('combo');
    }
  }

  function updateNameUI() {
    el.nameText.textContent = state.name;
    el.gateName.value = state.name;
  }

  function openSheet(id) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    sheet.classList.add('open');
    sheet.setAttribute('aria-hidden', 'false');
    if (id === 'statsSheet') fillStats();
    if (id === 'dummyNameSheet') renderRecentNames();
  }

  function closeSheet(id) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
  }

  function fillStats() {
    el.stScore.textContent = fmt(state.score);
    el.stBroken.textContent = fmt(state.broken);
    el.stCombo.textContent = fmt(state.bestCombo);
    el.stStage.textContent = fmt(state.stageNum);
    const secs = Math.max(0, Math.round((performance.now() - state.startedAt) / 1000));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    el.statsLine.textContent = `${mm}:${ss} 플레이 · 분당 ${secs > 8 ? Math.round((state.broken / secs) * 60) : state.broken}개 페이스 · 지금 스트레스 ${Math.round(state.stress)}%`;
  }

  function shareLink() {
    const url = `${location.origin}/?room=${encodeURIComponent(roomCode)}`;
    const done = () => toast('링크 복사 완료 — 친구한테 붙여넣기!');
    if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) {
      navigator
        .share({ title: '스트레스방', text: '여기서 같이 부수자', url })
        .then(() => {})
        .catch(() => copy(url, done));
    } else {
      copy(url, done);
    }
  }

  function copy(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else {
      fallbackCopy(text, done);
    }
  }

  function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      done();
    } catch (e) {
      toast(text);
    }
    document.body.removeChild(ta);
  }

  function renderRecentNames() {
    const names = store.get('dummyNames', []);
    el.dummyNameRecent.innerHTML = '';
    names.slice(0, 5).forEach((n) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = n;
      b.addEventListener('click', () => {
        el.dummyNameInput.value = n;
      });
      el.dummyNameRecent.appendChild(b);
    });
  }

  function applyDummyName() {
    const v = (el.dummyNameInput.value || '').trim().slice(0, 12);
    if (!v) {
      toast('이름을 입력해 주세요');
      return;
    }
    state.dummyName = v;
    store.set('dummyName', v);
    const list = store.get('dummyNames', []).filter((n) => n !== v);
    list.unshift(v);
    store.set('dummyNames', list.slice(0, 5));
    closeSheet('dummyNameSheet');
    Sound.ui('pop');
    toast(`이름표: ${v}`);
    if (state.item && state.item.def.id === 'dummy') {
      addFloater(v, itemBox().cx, state.item.view ? state.item.view.y - 120 : world.baseY - 300, { size: 18, color: '#fff', life: 0.9 });
    }
  }

  function applyTag() {
    const v = el.tagInput.value.trim().slice(0, 24);
    state.tag = v;
    closeSheet('tagSheet');
    if (v) {
      Sound.ui('pop');
      Vibe.buzz('combo');
      toast(`'${v}' 붙였어요 — 부숴버리세요`);
      if (!state.item) spawnCurrent(false);
    } else {
      toast('붙일 글자를 입력해 주세요');
    }
  }

  function wireUI() {
    updateNameUI();

    document.querySelectorAll('.weapon').forEach((b) => {
      b.addEventListener('click', () => {
        if (state.weapon === b.dataset.weapon) return;
        setWeapon(b.dataset.weapon);
      });
    });
    setWeapon(state.weapon, true);

    el.soundBtn.addEventListener('click', () => {
      const on = el.soundBtn.getAttribute('aria-pressed') !== 'true';
      el.soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      Sound.setEnabled(on);
      store.set('sound', on);
      if (on) {
        Sound.unlock();
        Sound.ui('switch');
      }
    });

    el.vibeBtn.addEventListener('click', () => {
      const on = el.vibeBtn.getAttribute('aria-pressed') !== 'true';
      el.vibeBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      Vibe.setEnabled(on);
      store.set('vibe', on);
      if (!Vibe.supported) toast('이 브라우저는 진동을 지원하지 않아요');
      else toast(on ? '진동 켜짐' : '진동 꺼짐');
    });

    const soundOn = store.get('sound', true);
    const vibeOn = store.get('vibe', true);
    Sound.setEnabled(soundOn);
    Vibe.setEnabled(vibeOn);
    el.soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    el.vibeBtn.setAttribute('aria-pressed', vibeOn ? 'true' : 'false');

    el.gloveBtn.addEventListener('click', () => {
      arm.grip = arm.grip === 'glove' ? 'bare' : 'glove';
      el.gloveBtn.setAttribute('aria-pressed', arm.grip === 'glove' ? 'true' : 'false');
      store.set('handGrip', arm.grip);
      Sound.ui('switch');
      toast(arm.grip === 'glove' ? '장갑 착용' : '맨손');
    });
    arm.grip = store.get('handGrip', 'bare');
    el.gloveBtn.setAttribute('aria-pressed', arm.grip === 'glove' ? 'true' : 'false');

    el.nameBtn.addEventListener('click', () => {
      el.nameInput.value = state.name;
      openSheet('nameSheet');
      setTimeout(() => el.nameInput.focus(), 260);
    });
    el.nameApply.addEventListener('click', () => {
      const v = el.nameInput.value.trim().slice(0, 14);
      if (!v) return;
      state.name = v;
      store.set('name', v);
      Net.rename(v);
      updateNameUI();
      closeSheet('nameSheet');
      toast('닉네임 저장');
    });

    el.tagBtn.addEventListener('click', () => {
      el.tagInput.value = state.tag || '';
      openSheet('tagSheet');
      setTimeout(() => el.tagInput.focus(), 260);
    });
    el.tagApply.addEventListener('click', applyTag);
    el.tagInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyTag();
    });

    ['야근', '월요일', '거래처 상사', '최종 수정본', '카톡 답장', '출근길 지하철', '회의 3시간', '연말 정산'].forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s;
      b.addEventListener('click', () => {
        el.tagInput.value = s;
      });
      el.tagSuggest.appendChild(b);
    });

    el.nameTagBtn.addEventListener('click', () => {
      el.dummyNameInput.value = state.dummyName || '';
      openSheet('dummyNameSheet');
      setTimeout(() => el.dummyNameInput.focus(), 260);
    });
    el.dummyNameApply.addEventListener('click', applyDummyName);
    el.dummyNameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') applyDummyName();
    });

    document.querySelectorAll('[data-close]').forEach((b) => {
      b.addEventListener('click', () => closeSheet(b.dataset.close));
    });

    el.finisher.addEventListener('click', () => {
      Sound.unlock();
      finisher();
    });

    el.statsBtn.addEventListener('click', () => openSheet('statsSheet'));
    el.againBtn.addEventListener('click', () => {
      resetSession();
      closeSheet('statsSheet');
      toast('새 판 시작!');
    });
    el.shareBtn.addEventListener('click', shareLink);

    el.enterBtn.addEventListener('click', enterRoom);
    el.diceBtn.addEventListener('click', () => {
      state.name = randomNick();
      el.gateName.value = state.name;
      Sound.unlock();
      Sound.ui('pop');
    });

    el.stressPick.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        state.startLevel = b.dataset.level;
        store.set('stressLevel', state.startLevel);
        el.stressPick.querySelectorAll('button').forEach((x) => {
          x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
        });
        el.stressPickLabel.textContent = START_LABEL[state.startLevel];
        Sound.unlock();
        Sound.ui('pop');
        const s = START_STRESS[state.startLevel];
        state.stress = s;
        applyMood(moodOf(s));
        Vibe.buzz('combo');
      });
    });

    el.targetChips.querySelectorAll('.t-chip').forEach((b) => {
      b.addEventListener('click', () => {
        state.mode = 'free';
        state.freeTarget = b.dataset.target;
        state.item = null;
        state.crit = null;
        spawnCurrent(false);
        updateModeUI();
        Sound.ui('switch');
        toast(`${Art.BY_ID[state.freeTarget].name} 소환`);
      });
    });
    el.waveChip.addEventListener('click', () => {
      state.mode = 'wave';
      state.item = null;
      state.crit = null;
      spawnCurrent(false);
      updateModeUI();
      Sound.ui('switch');
      toast(`웨이브 재개 — STAGE ${state.stageNum}`);
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && state.running) {
        e.preventDefault();
        swingHit(world.centerX + rand(-30, 30), world.baseY - 200);
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const w = ['bat', 'hammer', 'glove', 'pan'][Number(e.key) - 1];
        if (w) setWeapon(w);
      }
    });
  }

  /* ---------------- input ---------------- */

  function onDown(e) {
    if (!state.running) return;
    e.preventDefault();
    Sound.unlock();
    gesture.active = true;
    gesture.x0 = gesture.x = e.clientX;
    gesture.y0 = gesture.y = e.clientY;
    gesture.t0 = performance.now();
    gesture.swiped = false;
    gesture.longFired = false;

    swingHit(e.clientX, e.clientY, false);

    clearTimeout(gesture.timer);
    gesture.timer = setTimeout(() => {
      if (gesture.active && !gesture.swiped && state.item && state.item.def.id === 'dummy') {
        gesture.longFired = true;
        el.dummyNameInput.value = state.dummyName || '';
        openSheet('dummyNameSheet');
        Sound.ui('pop');
        Vibe.buzz('combo');
      }
    }, 560);
  }

  function onMove(e) {
    if (!gesture.active) return;
    gesture.x = e.clientX;
    gesture.y = e.clientY;
    const d = Math.hypot(gesture.x - gesture.x0, gesture.y - gesture.y0);
    if (d > 12) clearTimeout(gesture.timer);
    if (!gesture.swiped && d > 46 && performance.now() - gesture.t0 < 520) {
      gesture.swiped = true;
      swingHit(e.clientX, e.clientY, true);
    }
  }

  function onUp() {
    clearTimeout(gesture.timer);
    gesture.active = false;
  }

  function wireInput() {
    canvas.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener(
      'touchend',
      () => {
        Sound.unlock();
      },
      { once: true }
    );
  }

  /* ---------------- flow ---------------- */

  function enterRoom() {
    const name = (el.gateName.value || '').trim().slice(0, 14) || randomNick();
    state.name = name;
    store.set('name', name);
    Sound.unlock();
    Sound.ui('switch');
    Vibe.buzz('combo');
    el.gate.classList.add('hidden');
    state.running = true;
    state.startedAt = performance.now();
    setStress(START_STRESS[state.startLevel], true);
    addScore(0);
    spawnCurrent(true);
    updateNameUI();
    Net.connect({ room: roomCode, name });
    setTimeout(() => {
      if (state.running) ticker('탭해서 휘두르기 · 빠르게 스와이프하면 강타');
    }, 900);
  }

  function resetSession() {
    state.hits = 0;
    state.broken = 0;
    state.bestCombo = 0;
    state.combo = 0;
    state.score = 0;
    state.stageNum = 1;
    state.mode = 'wave';
    state.tag = '';
    state.startedAt = performance.now();
    el.scoreNum.textContent = '0';
    setStress(START_STRESS[state.startLevel]);
    resetCombo();
    particles = [];
    floaters = [];
    state.item = null;
    state.crit = null;
    spawnCurrent(true);
    updateModeUI();
  }

  /* ---------------- loop ---------------- */

  let last = performance.now();
  let lastHeart = 0;
  let lastBreath = 0;

  function frame(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const stopped = now < state.hitStopUntil;
    const slow = now < state.slowUntil;
    const dt = stopped ? 0 : rawDt * (slow ? 0.32 : 1);

    for (let i = state.pending.length - 1; i >= 0; i--) {
      if (now >= state.pending[i].at) {
        const p = state.pending.splice(i, 1)[0];
        resolveHit(p);
      }
    }

    if (state.running) {
      if (state.combo > 1 && now - state.comboAt > state.comboWindow) resetCombo();
      updateComboBar();
      if (state.stress > 0 && now - state.comboAt > 4200 && now - lastHitAt > 4200) {
        state.stress = Math.max(0, state.stress - rawDt * 0.7);
        updateStressUI();
      }
    }

    updateArm(now, rawDt);
    updateParticles(dt);

    if (state.item) {
      const it = state.item;
      it.flash = Math.max(0, it.flash - rawDt * 5.5);
      if (it.def.update) it.def.update(it, dt, now);
      if (!it.ko) {
        const k = 220;
        const damp = 13;
        it.offset.vx += -k * it.offset.x * dt - damp * it.offset.vx * dt;
        it.offset.vy += -k * it.offset.y * dt - damp * it.offset.vy * dt;
        it.offset.x += it.offset.vx * dt;
        it.offset.y += it.offset.vy * dt;
        it.tiltV += -it.tilt * 40 * dt - 7 * it.tiltV * dt;
        it.tilt += it.tiltV * dt;
      }
    }

    // crit ring lifecycle
    if (state.running && state.item && !state.item.ko) {
      if (!state.crit && now > state.nextCrit) spawnCrit(now);
      if (state.crit && now - state.crit.born > state.crit.life) state.crit = null;
    } else {
      state.crit = null;
    }

    // heartbeat / breath by stress level
    const mood = STAGES[state.mood];
    if (state.running && mood.heart && now - lastHeart > mood.heart) {
      lastHeart = now;
      Sound.heartbeat(state.mood);
    }
    if (state.running && mood.breath && now - lastBreath > mood.breath) {
      lastBreath = now;
      Sound.breath(state.mood);
    }

    state.shake *= Math.pow(0.0016, rawDt);
    if (state.shake < 0.4) state.shake = 0;
    state.flash *= Math.pow(0.002, rawDt);
    if (state.flash < 0.005) state.flash = 0;
    state.push *= Math.pow(0.01, rawDt);
    if (state.push < 0.01) state.push = 0;

    draw(now);
    requestAnimationFrame(frame);
  }

  function draw(now) {
    const W = world.W;
    const H = world.H;
    ctx.setTransform(world.dpr, 0, 0, world.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (bg) ctx.drawImage(bg, 0, 0, W, H);

    const shakeAmp = state.shake;
    const sx = shakeAmp ? rand(-shakeAmp, shakeAmp) : 0;
    const sy = shakeAmp ? rand(-shakeAmp, shakeAmp) * 0.7 : 0;

    ctx.save();
    ctx.translate(sx, sy);
    if (state.push > 0) {
      const z = 1 + state.push * 0.016;
      ctx.translate(W / 2, H * 0.45);
      ctx.scale(z, z);
      ctx.translate(-W / 2, -H * 0.45);
    }

    drawFloorShadow(now);
    drawGhosts(now);
    drawItem(now);
    drawDents(now);
    if (state.crit && state.item && !state.item.ko) drawCrit(now);
    drawParticles();
    drawHands(now);
    drawFloaters();

    ctx.restore();

    if (state.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(state.flash, 0, 0.42);
      ctx.fillStyle = `rgba(${state.flashColor},1)`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // stage colour grade (bright, cartoon)
    const tint = STAGES[state.mood];
    const amt = [0, 0.03, 0.05, 0.07, 0.09][state.mood];
    if (amt) {
      const g = ctx.createRadialGradient(W / 2, H * 0.42, H * 0.2, W / 2, H * 0.5, H * 0.85);
      const col = state.mood === 1 ? '120,220,230' : state.mood === 2 ? '255,196,90' : state.mood === 3 ? '255,140,80' : '255,80,110';
      g.addColorStop(0, `rgba(${col},0)`);
      g.addColorStop(1, `rgba(${col},${amt})`);
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = `rgba(${col},${amt * 0.5})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = g;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /* ---------------- boot ---------------- */

  function boot() {
    el.gateName.value = state.name;
    el.gateRoom.textContent =
      roomCode !== 'main'
        ? `초대받은 방 · ${roomCode} — 같은 링크로 들어온 사람들과 같이 부숩니다`
        : '지금 이 순간에도 누군가 같이 부수는 중';
    el.stressPick.querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.level === state.startLevel ? 'true' : 'false');
    });
    el.stressPickLabel.textContent = START_LABEL[state.startLevel];

    setupNet();
    wireUI();
    wireInput();
    setupCanvas();
    updateStressUI();
    updateModeUI();
    updateStageUI();
    renderRecentNames();
    requestAnimationFrame(frame);

    window.addEventListener('resize', () => {
      setupCanvas();
    });
    window.addEventListener('orientationchange', () => setTimeout(setupCanvas, 240));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) last = performance.now();
    });

    window.__sr = {
      state,
      world,
      arm,
      spawn(id) {
        state.item = null;
        spawnItem(id || targetId(), { instant: true });
      },
      smack: (x, y) => swingHit(x, y, false),
      power: (x, y) => swingHit(x, y, true),
      finisher,
      setStress,
      setWeapon,
      particles: () => particles,
      item: () => state.item,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
