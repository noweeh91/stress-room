/* 스트레스방 — game loop, smash physics, combo/fever, shared room */
(function () {
  'use strict';

  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d', { alpha: false });

  const $ = (id) => document.getElementById(id);
  const el = {
    liveText: $('liveText'),
    totalNum: $('totalNum'),
    combo: $('combo'),
    comboNum: $('comboNum'),
    comboBar: $('comboBar'),
    feverBanner: $('feverBanner'),
    gauge: $('gauge'),
    gaugeFill: $('gaugeFill'),
    gaugePct: $('gaugePct'),
    finisher: $('finisherBtn'),
    ticker: $('ticker'),
    tickerText: $('tickerText'),
    gate: $('gate'),
    gateName: $('gateName'),
    gateRoom: $('gateRoom'),
    enterBtn: $('enterBtn'),
    diceBtn: $('diceBtn'),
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
    toast: $('toast'),
    stBroken: $('stBroken'),
    stCombo: $('stCombo'),
    stHits: $('stHits'),
    stTime: $('stTime'),
    statsLine: $('statsLine'),
  };

  /* ---------------- helpers ---------------- */

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t;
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
  function randomNick() {
    return `${pick(NICK_A)} ${pick(NICK_B)}`;
  }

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

  /* ---------------- state ---------------- */

  const state = {
    name: store.get('name', '') || randomNick(),
    weapon: store.get('weapon', 'bat'),
    combo: 0,
    bestCombo: 0,
    comboAt: 0,
    comboWindow: 1700,
    gauge: 0,
    fever: false,
    feverAnnounced: false,
    hits: 0,
    broken: 0,
    startedAt: 0,
    running: false,
    joined: false,
    online: 1,
    roomTotal: 0,
    total: 0,
    tag: '',
    hitStopUntil: 0,
    shake: 0,
    shakeAng: 0,
    flash: 0,
    finisherReady: false,
    item: null,
    spawnAt: 0,
    pending: [],
    nextWeaponHint: 0,
  };

  const world = {
    W: 0,
    H: 0,
    dpr: 1,
    baseY: 0,
    scale: 1,
    centerX: 0,
  };

  let bg = null;
  let particles = [];
  let swings = [];
  let ghosts = [];
  let floaters = [];
  let items = null;
  let lastItemIdx = -1;
  let lastHitAt = 0;
  const cooldown = { bat: 95, hammer: 330, glove: 46, pan: 130 };

  const WEAPONS = {
    bat: { name: '야구방망이', damage: 13, shake: 10, stop: 32, arcing: 0.9, dur: 150, hitAt: 0.55, pitch: 0 },
    hammer: { name: '오함마', damage: 36, shake: 26, stop: 54, arcing: 1.05, dur: 300, hitAt: 0.5, pitch: -2 },
    glove: { name: '연타 글러브', damage: 5.4, shake: 5, stop: 16, arcing: 0.5, dur: 95, hitAt: 0.5, pitch: 1 },
    pan: { name: '프라이팬', damage: 16, shake: 13, stop: 36, arcing: 0.85, dur: 165, hitAt: 0.55, pitch: 0 },
  };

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
    world.baseY = Math.round(h * (h > 700 ? 0.705 : 0.68));
    buildBackground();
    layoutItem();
  }

  function layoutItem() {
    if (!state.item) return;
    const def = state.item.def;
    const maxW = world.W * (world.W < 520 ? 0.76 : 0.56);
    const maxH = world.H * (world.W < 620 ? 0.4 : 0.5);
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

    const horizon = Math.round(h * 0.52);

    // wall
    const wall = g.createLinearGradient(0, 0, 0, horizon);
    wall.addColorStop(0, '#07080b');
    wall.addColorStop(0.42, '#111318');
    wall.addColorStop(1, '#1a1c22');
    g.fillStyle = wall;
    g.fillRect(0, 0, w, horizon + 2);

    // concrete panels
    g.strokeStyle = 'rgba(255,255,255,0.035)';
    g.lineWidth = 1;
    for (let x = 0; x < w + 200; x += 118) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, horizon);
      g.stroke();
    }
    for (let y = 40; y < horizon; y += 96) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }

    // concrete speckle
    const rnd = Art.mulberry32(9);
    for (let i = 0; i < 420; i++) {
      g.fillStyle = `rgba(255,255,255,${rnd() * 0.03})`;
      g.fillRect(rnd() * w, rnd() * horizon, 1 + rnd() * 2, 1 + rnd() * 2);
    }

    // big stencil word behind the item
    g.save();
    g.translate(w / 2, horizon * 0.66);
    g.rotate(-0.02);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `900 ${Math.round(Math.min(w * 0.22, 120))}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
    g.fillStyle = 'rgba(255,255,255,0.028)';
    g.fillText('SMASH', 0, 0);
    g.restore();

    // spotlight pool on wall
    const pool = g.createRadialGradient(w / 2, horizon * 0.72, 10, w / 2, horizon * 0.72, Math.max(w, h) * 0.55);
    pool.addColorStop(0, 'rgba(255,168,60,0.20)');
    pool.addColorStop(0.35, 'rgba(255,140,40,0.08)');
    pool.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = pool;
    g.fillRect(0, 0, w, horizon + 40);

    // hanging lamps
    for (const lx of [w * 0.17, w * 0.83]) {
      const ly = 0;
      const cone = g.createLinearGradient(0, 0, 0, horizon * 1.1);
      cone.addColorStop(0, 'rgba(255,210,140,0.15)');
      cone.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = cone;
      g.beginPath();
      g.moveTo(lx - 12, ly + 26);
      g.lineTo(lx + 12, ly + 26);
      g.lineTo(lx + 96, horizon * 1.02);
      g.lineTo(lx - 96, horizon * 1.02);
      g.closePath();
      g.fill();
      // lamp body
      g.fillStyle = '#0c0d10';
      g.fillRect(lx - 1.5, 0, 3, 20);
      g.beginPath();
      g.ellipse(lx, 26, 16, 8, 0, 0, Math.PI);
      g.fill();
      g.fillStyle = 'rgba(255,220,160,0.9)';
      g.beginPath();
      g.ellipse(lx, 26, 7, 3.4, 0, 0, Math.PI);
      g.fill();
    }

    // hazard stripe band
    const bandH = 12;
    const bandY = horizon - bandH;
    g.save();
    g.beginPath();
    g.rect(0, bandY, w, bandH);
    g.clip();
    g.fillStyle = 'rgba(20,20,22,0.9)';
    g.fillRect(0, bandY, w, bandH);
    g.strokeStyle = 'rgba(255,176,32,0.45)';
    g.lineWidth = 7;
    for (let x = -40; x < w + 40; x += 22) {
      g.beginPath();
      g.moveTo(x, bandY + bandH + 6);
      g.lineTo(x + 22, bandY - 6);
      g.stroke();
    }
    g.restore();

    // floor
    const floor = g.createLinearGradient(0, horizon, 0, h);
    floor.addColorStop(0, '#17181d');
    floor.addColorStop(0.18, '#101116');
    floor.addColorStop(1, '#050608');
    g.fillStyle = floor;
    g.fillRect(0, horizon, w, h - horizon);

    // floor grid (perspective)
    g.save();
    g.beginPath();
    g.rect(0, horizon, w, h - horizon);
    g.clip();
    const vpx = w / 2;
    g.strokeStyle = 'rgba(255,255,255,0.045)';
    g.lineWidth = 1;
    for (let i = -12; i <= 12; i++) {
      g.beginPath();
      g.moveTo(vpx + i * 18, horizon);
      g.lineTo(vpx + i * (w / 9), h);
      g.stroke();
    }
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      const y = horizon + (h - horizon) * Math.pow(t, 2.1);
      g.strokeStyle = `rgba(255,255,255,${0.05 * (1 - t * 0.6)})`;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    g.restore();

    // light pool on floor
    const fp = g.createRadialGradient(w / 2, world.baseY + 10, 20, w / 2, world.baseY + 10, w * 0.75);
    fp.addColorStop(0, 'rgba(255,170,70,0.20)');
    fp.addColorStop(0.45, 'rgba(255,140,50,0.06)');
    fp.addColorStop(1, 'rgba(255,120,20,0)');
    g.fillStyle = fp;
    g.fillRect(0, horizon, w, h - horizon);

    // debris on floor edges
    const rd = Art.mulberry32(21);
    for (let i = 0; i < 26; i++) {
      const side = rd() > 0.5 ? 1 : -1;
      const x = w / 2 + side * (w * (0.30 + rd() * 0.22));
      const y = horizon + (h - horizon) * (0.28 + rd() * 0.72);
      const s = 2 + rd() * 7 * ((y - horizon) / (h - horizon) + 0.4);
      g.fillStyle = `rgba(210,205,190,${0.08 + rd() * 0.16})`;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + s, y - s * 0.5);
      g.lineTo(x + s * 0.6, y + s * 0.4);
      g.closePath();
      g.fill();
    }

    // haze at the back wall
    const haze = g.createLinearGradient(0, horizon - 90, 0, horizon + 40);
    haze.addColorStop(0, 'rgba(10,10,12,0)');
    haze.addColorStop(1, 'rgba(10,10,12,0.55)');
    g.fillStyle = haze;
    g.fillRect(0, horizon - 90, w, 130);

    bg = c;
  }

  /* ---------------- items ---------------- */

  function nextItemDef() {
    const list = Art.ITEMS;
    if (!items) items = list.map((d) => d.id);
    let idx = Math.floor(Math.random() * items.length);
    if (idx === lastItemIdx) idx = (idx + 1 + Math.floor(Math.random() * (items.length - 1))) % items.length;
    lastItemIdx = idx;
    return Art.BY_ID[items[idx]];
  }

  function spawnItem(first) {
    const def = nextItemDef();
    state.item = Art.newInstance(def.id);
    state.item.appearAt = performance.now();
    state.item.def = def;
    state.item.offset = { x: 0, y: 0, vx: 0, vy: 0 };
    state.item.tilt = 0;
    state.item.tiltV = 0;
    state.item.flash = 0;
    state.spawnAt = performance.now();
    layoutItem();
    if (first) state.item.appearAt = performance.now() - 400;
  }

  function itemBox() {
    const def = state.item.def;
    const s = world.scale;
    const cx = world.centerX;
    const baseY = world.baseY;
    return {
      x: cx - (def.width * s) / 2,
      y: baseY - def.height * s,
      w: def.width * s,
      h: def.height * s,
      cx,
      baseY,
      s,
    };
  }

  /* ---------------- particles ---------------- */

  function addShards(box, def, count, boost) {
    const n = Math.round(count * (boost || 1));
    for (let i = 0; i < n; i++) {
      const x = box.x + Math.random() * box.w;
      const y = box.y + Math.random() * box.h * 0.95;
      const isPaper = def.material === 'paper' && Math.random() < 0.55;
      const isLeather = def.material === 'leather' && Math.random() < 0.5;
      particles.push({
        kind: isPaper ? 'paper' : 'shard',
        x,
        y,
        vx: rand(-460, 460),
        vy: rand(-820, -140),
        rot: rand(0, Math.PI * 2),
        vr: rand(-9, 9),
        size: isPaper ? rand(10, 26) : rand(6, 24),
        color: pick(def.shards),
        life: rand(1.6, 3.2),
        age: 0,
        bounce: def.material === 'paper' ? 0.25 : 0.42,
      });
    }
    // dust cloud
    for (let i = 0; i < 16; i++) {
      particles.push({
        kind: 'dust',
        x: box.cx + rand(-box.w * 0.4, box.w * 0.4),
        y: box.y + rand(box.h * 0.2, box.h * 0.95),
        vx: rand(-140, 140),
        vy: rand(-120, 40),
        r: rand(18, 60),
        grow: rand(30, 90),
        color: def.material === 'paper' ? '235,228,210' : '210,205,195',
        life: rand(0.7, 1.4),
        age: 0,
      });
    }
  }

  function addSparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(140, 620);
      particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        len: rand(6, 18),
        color: color || '#ffd07a',
        life: rand(0.18, 0.5),
        age: 0,
      });
    }
  }

  function addRing(x, y, color, maxR, width) {
    particles.push({
      kind: 'ring',
      x,
      y,
      r: 8,
      maxR: maxR || 190,
      width: width || 8,
      color: color || 'rgba(255,200,120,0.9)',
      life: 0.45,
      age: 0,
    });
  }

  function addStarBurst(x, y, count) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(150, 380);
      particles.push({
        kind: 'star',
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 90,
        rot: rand(0, Math.PI),
        vr: rand(-6, 6),
        size: rand(9, 20),
        color: '#ffe37a',
        life: rand(0.4, 0.8),
        age: 0,
      });
    }
  }

  function addFloater(text, x, y, opt) {
    opt = opt || {};
    floaters.push({
      text,
      x,
      y,
      vy: opt.vy != null ? opt.vy : -110,
      vx: opt.vx || rand(-20, 20),
      size: opt.size || 26,
      color: opt.color || '#fff2cf',
      weight: opt.weight || 900,
      life: opt.life || 0.85,
      age: 0,
      italic: !!opt.italic,
    });
  }

  function updateParticles(dt) {
    const floorY = world.baseY + 6;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'shard' || p.kind === 'paper' || p.kind === 'star') {
        p.vy += (p.kind === 'paper' ? 620 : 1650) * dt;
        if (p.kind === 'paper') p.vx += Math.sin((p.age + p.rot) * 7) * 40 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y > floorY) {
          p.y = floorY;
          p.vy *= -p.bounce;
          p.vx *= 0.72;
          p.vr *= 0.55;
          if (Math.abs(p.vy) < 30) {
            p.vy = 0;
            p.vx *= 0.86;
            p.vr *= 0.8;
          }
        }
      } else if (p.kind === 'spark') {
        p.vy += 900 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.97;
      } else if (p.kind === 'dust') {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.r += p.grow * dt;
      } else if (p.kind === 'ring') {
        const t = p.age / p.life;
        p.r = 8 + (p.maxR - 8) * easeOut(t);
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

  function drawParticles(behind) {
    for (const p of particles) {
      const k = p.age / p.life;
      if (p.kind === 'shard') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k * 1.1, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(-s * 0.5, -s * 0.28);
        ctx.lineTo(s * 0.55, -s * 0.4);
        ctx.lineTo(s * 0.35, s * 0.4);
        ctx.lineTo(-s * 0.4, s * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'paper') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1) * 0.95;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.5, -p.size * 0.66, p.size, p.size * 1.32);
        ctx.strokeStyle = 'rgba(90,88,80,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(-p.size * 0.5, -p.size * 0.66, p.size, p.size * 1.32);
        ctx.restore();
      } else if (p.kind === 'star') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        star(p.size, 5, 0.45);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'spark') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === 'dust') {
        ctx.save();
        ctx.globalAlpha = clamp((1 - k) * 0.4, 0, 1);
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, `rgba(${p.color},0.75)`);
        g.addColorStop(1, `rgba(${p.color},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.kind === 'ring') {
        ctx.save();
        ctx.globalAlpha = clamp(1 - k, 0, 1) * 0.85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.width * (1 - k * 0.7);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, p.r, p.r * 0.42, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function star(r, points, inner) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const rr2 = i % 2 ? r * inner : r;
      const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * rr2;
      const y = Math.sin(a) * rr2;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  /* ---------------- weapons ---------------- */

  function weaponSwing(from, to, weapon) {
    const w = WEAPONS[weapon];
    const pivot = { x: to.x + (to.x > world.centerX ? -140 : 140), y: world.H + 70 };
    const ang = Math.atan2(to.y - pivot.y, to.x - pivot.x);
    const len = Math.hypot(to.x - pivot.x, to.y - pivot.y) * 0.92;
    swings.push({
      t0: performance.now(),
      dur: w.dur,
      weapon,
      pivot,
      baseAng: ang,
      len: Math.max(140, len),
      scale: weapon === 'hammer' ? 1.0 : 1,
    });
  }

  function drawWeaponShape(weapon, len) {
    Art.drawWeaponShape(ctx, weapon, len);
  }

  function drawSwings(now) {
    for (let i = swings.length - 1; i >= 0; i--) {
      const sw = swings[i];
      const p = (now - sw.t0) / sw.dur;
      if (p >= 1.25) {
        swings.splice(i, 1);
        continue;
      }
      const e = easeOut(clamp(p, 0, 1));
      const ang = sw.baseAng + lerp(-0.95 * WEAPONS[sw.weapon].arcing, 0.3, e);
      const alpha = p < 0.75 ? 1 : clamp(1 - (p - 0.75) / 0.5, 0, 1);

      ctx.save();
      ctx.translate(sw.pivot.x, sw.pivot.y);

      // trail
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = 0.28 * alpha;
      const tg = ctx.createLinearGradient(0, 0, sw.len, 0);
      tg.addColorStop(0, 'rgba(255,255,255,0)');
      tg.addColorStop(1, 'rgba(255,225,180,0.9)');
      ctx.strokeStyle = tg;
      ctx.lineWidth = sw.len * 0.06;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sw.len * 0.98, 0);
      ctx.stroke();
      ctx.restore();

      // ghosts
      for (let k = 1; k <= 2; k++) {
        const gAng = sw.baseAng + lerp(-0.95 * WEAPONS[sw.weapon].arcing, 0.3, easeOut(clamp(p - k * 0.07, 0, 1)));
        ctx.save();
        ctx.rotate(gAng);
        ctx.globalAlpha = alpha * (0.14 / k);
        drawWeaponShape(sw.weapon, sw.len);
        ctx.restore();
      }

      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = alpha;
      drawWeaponShape(sw.weapon, sw.len);
      ctx.restore();

      ctx.restore();
    }
  }

  /* ---------------- ghost hits from other players ---------------- */

  function addGhost(x, y, weapon, name) {
    ghosts.push({ x, y, weapon, name, t0: performance.now(), dur: 420 });
  }

  function drawGhosts(now) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      const p = (now - g.t0) / g.dur;
      if (p >= 1) {
        ghosts.splice(i, 1);
        continue;
      }
      const alpha = (1 - p) * 0.5;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = 'rgba(190,215,255,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, 14 + p * 46, 6 + p * 20, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(200,225,255,0.85)';
      ctx.font = '700 11px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(g.name, g.x, g.y - 18 - p * 14);
      ctx.restore();
    }
  }

  /* ---------------- damage & smash ---------------- */

  function hitPointAt(x, y) {
    const box = itemBox();
    const hx = clamp(x, box.x + box.w * 0.1, box.x + box.w * 0.9);
    const hy = clamp(y, box.y + box.h * 0.08, box.y + box.h * 0.92);
    return { x: hx, y: hy };
  }

  function smack(x, y, opts) {
    if (!state.running || !state.item) return;
    const now = performance.now();
    const weapon = opts && opts.weapon ? opts.weapon : state.weapon;
    const cd = cooldown[weapon] || 100;
    if (!(opts && opts.force) && now - lastHitAt < cd) return;
    lastHitAt = now;

    const target = hitPointAt(x, y);
    const w = WEAPONS[weapon];
    weaponSwing({ x, y }, target, weapon);
    state.pending.push({
      at: now + w.dur * w.hitAt,
      weapon,
      x: target.x,
      y: target.y,
      local: !(opts && opts.remote),
      rawX: clamp(x / world.W, 0, 1),
      rawY: clamp(y / world.H, 0, 1),
    });
  }

  function resolveHit(pending) {
    const now = performance.now();
    const w = WEAPONS[pending.weapon];
    const feverMul = state.fever ? 2 : 1;
    const dmg = w.damage * feverMul;
    const item = state.item;
    if (!item) return;

    state.hits += 1;
    state.combo += 1;
    state.comboAt = now;
    state.bestCombo = Math.max(state.bestCombo, state.combo);

    // gauge
    state.gauge = clamp(state.gauge + dmg * 0.52, 0, 100);
    updateGauge();

    // feedback
    Sound.hit(pending.weapon, state.fever ? 1.6 : 0);
    Vibe.buzz(pending.weapon);
    state.shake = Math.max(state.shake, w.shake * (state.fever ? 1.4 : 1));
    state.hitStopUntil = now + w.stop;
    item.flash = 1;
    item.offset.vx += (itemBox().cx - pending.x) * 0.9 + rand(-40, 40);
    item.offset.vy += rand(-90, -20);
    item.tiltV += rand(-0.012, 0.012) * (pending.weapon === 'hammer' ? 2 : 1);

    addSparks(pending.x, pending.y, pending.weapon === 'pan' ? '#ffe37a' : '#ffd07a', pending.weapon === 'hammer' ? 18 : 9);
    addRing(pending.x, pending.y, 'rgba(255,214,150,0.8)', pending.weapon === 'hammer' ? 175 : 110, pending.weapon === 'hammer' ? 10 : 5);
    if (pending.weapon === 'pan') addStarBurst(pending.x, pending.y, 5);

    addFloater(
      `${Math.round(dmg)}`,
      pending.x + rand(-14, 14),
      pending.y - 10,
      {
        size: pending.weapon === 'hammer' ? 38 : 26,
        color: state.fever ? '#ffe37a' : '#fff3d6',
        life: 0.7,
      }
    );

    // crack / break
    item.hp -= dmg;
    item.crack = clamp(1 - item.hp / item.maxHp, 0, 1);

    if (state.combo > 1) {
      Sound.combo(state.combo);
      Vibe.buzz(state.combo % 5 === 0 ? 'combo' : pending.weapon);
    }

    updateComboUI();

    if (item.hp <= 0) {
      breakItem(pending);
    } else if (state.combo >= 25 && !state.fever) {
      startFever();
    }

    if (pending.local) Net.hit(pending.rawX, pending.rawY, pending.weapon);
  }

  function breakItem(pending) {
    const item = state.item;
    if (!item) return;
    const box = itemBox();
    const def = item.def;
    const now = performance.now();
    state.broken += 1;

    Sound.shatter(def.material);
    Vibe.buzz('shatter');
    state.flash = 0.85;
    state.shake = Math.max(state.shake, 28);
    state.hitStopUntil = now + 66;

    addShards(box, def, def.material === 'sandbag' ? 26 : 40);
    addSparks(box.cx, box.y + box.h * 0.55, '#ffcf8a', 26);
    addRing(box.cx, box.y + box.h * 0.6, 'rgba(255,255,255,0.8)', box.w * 0.85, 12);

    const comboShown = state.combo >= 5 ? ` x${state.combo}` : '';
    addFloater(
      def.material === 'leather' ? '퍽!' : '와장창!',
      box.cx,
      box.y + box.h * 0.45,
      { size: 34, color: '#fff', life: 1.0, italic: true }
    );
    if (comboShown) {
      addFloater(comboShown, box.cx, box.y + box.h * 0.45 - 40, {
        size: 20,
        color: '#ffcf7a',
        life: 0.9,
        italic: true,
      });
    }

    state.gauge = clamp(state.gauge + 12, 0, 100);
    state.item = null;

    // next item soon
    setTimeout(() => {
      if (!state.running) return;
      spawnItem(false);
    }, 460);

    Net.broke(def.id, state.weapon, state.tag || '');
    ticker(
      `방금 ${state.name}님이 ${state.tag ? `'${state.tag}'` : def.name}${josaEul(state.tag || def.name)} ${WEAPONS[state.weapon].name}${josaRo(WEAPONS[state.weapon].name)} 박살냄!`
    );
    updateFinisher();

    if (!state.fever && state.combo >= 25) startFever();
  }

  function startFever() {
    state.fever = true;
    if (!state.feverAnnounced) {
      state.feverAnnounced = true;
      document.body.classList.add('fever');
      el.feverBanner.classList.remove('play');
      void el.feverBanner.offsetWidth;
      el.feverBanner.classList.add('play');
      Sound.fever();
      Vibe.buzz('fever');
      toast('FEVER MODE — 2배 데미지!');
    }
  }

  function endFever() {
    state.fever = false;
    state.feverAnnounced = false;
    document.body.classList.remove('fever');
  }

  function finisher() {
    if (state.gauge < 100 || !state.item) return;
    const now = performance.now();
    state.gauge = 0;
    updateFinisher();
    Sound.finisher();
    Vibe.buzz('finisher');
    state.flash = 1;
    state.shake = 46;
    state.hitStopUntil = now + 90;

    const box = itemBox();
    const def = state.item.def;
    addRing(box.cx, box.y + box.h * 0.6, 'rgba(255,120,50,0.9)', world.W * 0.75, 22);
    addShards(box, def, 70);
    addSparks(box.cx, box.y + box.h * 0.5, '#ffb347', 50);
    addFloater('분노 폭발!!', box.cx, box.y + box.h * 0.35, {
      size: 40,
      color: '#fff',
      life: 1.2,
      italic: true,
    });
    state.broken += 1;
    state.combo += 5;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    updateComboUI();
    Sound.shatter(def.material);
    state.item = null;
    Net.broke(def.id, 'hammer', state.tag || '');
    ticker(`💥 ${state.name}님이 분노 폭발로 방을 날려버림!`);
    setTimeout(() => {
      if (state.running) spawnItem(false);
    }, 420);

    // extra colored confetti shards
    for (let i = 0; i < 26; i++) {
      particles.push({
        kind: 'shard',
        x: box.cx + rand(-box.w / 2, box.w / 2),
        y: box.y + rand(0, box.h),
        vx: rand(-900, 900),
        vy: rand(-1200, -300),
        rot: rand(0, 6),
        vr: rand(-12, 12),
        size: rand(8, 26),
        color: pick(['#ffb020', '#ff3b2f', '#fff3d6', '#8ef0a8', '#6ad1ff']),
        life: rand(1.6, 3),
        age: 0,
        bounce: 0.5,
      });
    }
  }

  function updateGauge() {
    const ready = state.gauge >= 100;
    state.finisherReady = ready;
    el.finisher.classList.toggle('ready', ready);
    document.body.classList.toggle('finisher-ready', ready);
    el.gauge.classList.toggle('full', ready);
    el.gaugeFill.style.width = `${state.gauge}%`;
    el.gaugePct.textContent = `${Math.round(state.gauge)}%`;
    if (ready && !state.finisherHinted) {
      state.finisherHinted = true;
      Sound.ui('ready');
      Vibe.buzz('combo');
    } else if (!ready) {
      state.finisherHinted = false;
    }
  }

  function updateFinisher() {
    updateGauge();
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
    if (state.fever) endFever();
  }

  /* ---------------- ticker / toast ---------------- */

  let tickerTimer = null;
  let tickerQueue = [];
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
    }, 3800);
  }

  let toastTimer = null;
  function toast(text) {
    el.toast.textContent = text;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1700);
  }

  /* ---------------- networking ---------------- */

  function setupNet() {
    Net.on('open', () => {
      state.joined = true;
    });
    Net.on('hello', (m) => {
      state.online = m.online || 1;
      state.total = m.total || 0;
      state.roomTotal = m.roomTotal || 0;
      renderPresence(m);
    });
    Net.on('presence', (m) => {
      state.online = m.online || 1;
      state.total = m.total || 0;
      state.roomTotal = m.roomTotal || 0;
      renderPresence(m);
    });
    Net.on('hit', (m) => {
      if (!state.running || !state.item) return;
      const x = clamp(m.x, 0, 1) * world.W;
      const y = clamp(m.y, 0, 1) * world.H;
      addGhost(x, y, m.w, m.name || '누군가');
      addSparks(clamp(x, 20, world.W - 20), clamp(y, 80, world.H - 40), '#bcd7ff', 3);
    });
    Net.on('break', (m) => {
      state.total = m.total || state.total;
      state.roomTotal = m.roomTotal || state.roomTotal;
      updateTotals();
      if (m.id === state.myId) return;
      const label = m.tag ? `'${m.tag}'` : (Art.BY_ID[m.item] || {}).name || '뭔가';
      const weaponName = (WEAPONS[m.w] || WEAPONS.bat).name;
      ticker(`방금 ${m.name}님이 ${label}${josaEul(label)} ${weaponName}${josaRo(weaponName)} 박살냄!`);
    });
    Net.on('welcome', (m) => {
      state.myId = m.id;
      if (m.total) {
        state.total = m.total;
        updateTotals();
      }
    });
  }

  function renderPresence(m) {
    const n = m.count != null ? m.count : 1;
    const total = m.online || n;
    if (total <= 1) el.liveText.textContent = '지금 혼자 부수는 중';
    else el.liveText.textContent = `지금 ${total}명 함께 부수는 중`;
    updateTotals();
  }

  function updateTotals() {
    el.totalNum.textContent = fmt(state.total);
  }

  /* ---------------- ui wiring ---------------- */

  function setWeapon(w, silent) {
    state.weapon = w;
    store.set('weapon', w);
    document.querySelectorAll('.weapon').forEach((b) => {
      const on = b.dataset.weapon === w;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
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
  }

  function closeSheet(id) {
    const sheet = document.getElementById(id);
    if (!sheet) return;
    sheet.classList.remove('open');
    sheet.setAttribute('aria-hidden', 'true');
  }

  function fillStats() {
    el.stBroken.textContent = fmt(state.broken);
    el.stCombo.textContent = fmt(state.bestCombo);
    el.stHits.textContent = fmt(state.hits);
    const secs = Math.max(0, Math.round((performance.now() - state.startedAt) / 1000));
    const mm = Math.floor(secs / 60);
    const ss = String(secs % 60).padStart(2, '0');
    el.stTime.textContent = `${mm}:${ss}`;
    const perMin = secs > 8 ? Math.round((state.broken / secs) * 60) : state.broken;
    el.statsLine.textContent = `분당 ${perMin}개 페이스 · 이 방에서 지금까지 ${fmt(state.roomTotal)}개 박살 · 전체 ${fmt(state.total)}개`;
  }

  function shareLink() {
    const url = `${location.origin}/?room=${encodeURIComponent(roomCode)}`;
    const done = () => toast('링크 복사 완료 — 친구한테 붙여넣기!');
    if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) {
      navigator
        .share({ title: '스트레스방', text: '여기서 같이 부수자 💥', url })
        .then(() => {})
        .catch(() => {
          copy(url, done);
        });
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
      if (!Vibe.supported) toast('이 브라우저는 진동을 지원하지 않아요 (아이폰)');
      else if (on) toast('진동 켜짐');
      else toast('진동 꺼짐');
    });

    const soundOn = store.get('sound', true);
    const vibeOn = store.get('vibe', true);
    Sound.setEnabled(soundOn);
    Vibe.setEnabled(vibeOn);
    el.soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
    el.vibeBtn.setAttribute('aria-pressed', vibeOn ? 'true' : 'false');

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

    const suggestions = ['야근', '월요일', '거래처 상사', '최종 수정본', '카톡 답장', '출근길 지하철', '회의 3시간', '연말 정산'];
    suggestions.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s;
      b.addEventListener('click', () => {
        el.tagInput.value = s;
      });
      el.tagSuggest.appendChild(b);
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

    // keyboard
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && state.running) {
        e.preventDefault();
        smack(world.centerX + rand(-30, 30), world.baseY - 170);
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        const w = ['bat', 'hammer', 'glove', 'pan'][Number(e.key) - 1];
        if (w) setWeapon(w);
      }
    });
  }

  function applyTag() {
    const v = el.tagInput.value.trim().slice(0, 24);
    state.tag = v;
    closeSheet('tagSheet');
    if (v) {
      Sound.ui('pop');
      Vibe.buzz('combo');
      toast(`'${v}' 붙였어요 — 부숴버리세요`);
      if (!state.item) spawnItem(false);
    } else {
      toast('붙일 글자를 입력해 주세요');
    }
  }

  /* ---------------- input ---------------- */

  function wireInput() {
    canvas.addEventListener(
      'pointerdown',
      (e) => {
        if (!state.running) return;
        e.preventDefault();
        smack(e.clientX, e.clientY);
      },
      { passive: false }
    );

    // iOS: keep the audio context warm on the first touch anywhere
    window.addEventListener(
      'touchend',
      () => {
        Sound.unlock();
      },
      { once: true }
    );
  }

  /* ---------------- game flow ---------------- */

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
    spawnItem(true);
    updateNameUI();
    Net.connect({ room: roomCode, name });
    if (!state.joined) {
      // still show a sensible default until the socket answers
      el.liveText.textContent = '지금 혼자 부수는 중';
    }
    // tiny welcome hit so the first frame already feels alive
    setTimeout(() => {
      if (state.running && state.item) smack(world.centerX + rand(-20, 20), world.baseY - 150, { force: true });
    }, 420);
  }

  function resetSession() {
    state.hits = 0;
    state.broken = 0;
    state.bestCombo = 0;
    state.combo = 0;
    state.gauge = 0;
    state.tag = '';
    state.startedAt = performance.now();
    updateFinisher();
    el.combo.classList.remove('show');
    endFever();
    particles = [];
    floaters = [];
    state.item = null;
    spawnItem(true);
  }

  /* ---------------- loop ---------------- */

  let last = performance.now();

  function frame(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const stopped = now < state.hitStopUntil;
    const dt = stopped ? 0 : rawDt;

    // pending hits
    for (let i = state.pending.length - 1; i >= 0; i--) {
      if (now >= state.pending[i].at) {
        const p = state.pending.splice(i, 1)[0];
        resolveHit(p);
      }
    }

    if (state.running) {
      // combo decay
      if (state.combo > 1 && now - state.comboAt > state.comboWindow) resetCombo();
      updateComboBar();
      if (state.fever && now - state.comboAt > state.comboWindow) endFever();
    }

    updateParticles(dt);

    if (state.item) {
      const it = state.item;
      it.flash = Math.max(0, it.flash - rawDt * 6);
      // spring recoil
      const k = 220;
      const damp = 13;
      it.offset.vx += -k * it.offset.x * rawDt - damp * it.offset.vx * rawDt;
      it.offset.vy += -k * it.offset.y * rawDt - damp * it.offset.vy * rawDt;
      it.offset.x += it.offset.vx * rawDt;
      it.offset.y += it.offset.vy * rawDt;
      it.tiltV += -it.tilt * 40 * rawDt - 7 * it.tiltV * rawDt;
      it.tilt += it.tiltV * rawDt;
    }

    // shake decay
    state.shake *= Math.pow(0.0016, rawDt);
    if (state.shake < 0.4) state.shake = 0;
    state.flash *= Math.pow(0.002, rawDt);
    if (state.flash < 0.005) state.flash = 0;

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

    // impact light on floor
    drawFloorShadow(now);

    // remote ghosts behind the item
    drawGhosts(now);

    drawItem(now);
    drawParticles(false);
    drawSwings(now);
    drawFloaters();

    ctx.restore();

    // screen flash
    if (state.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = clamp(state.flash, 0, 1);
      ctx.fillStyle = '#fff6e2';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // fever tint
    if (state.fever) {
      ctx.save();
      ctx.globalAlpha = 0.1 + Math.sin(now / 120) * 0.025;
      ctx.fillStyle = '#ff3a10';
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawFloorShadow(now) {
    if (!state.item) return;
    const box = itemBox();
    const it = state.item;
    const sway = Math.sin(now / 900) * 3;
    ctx.save();
    ctx.globalAlpha = 0.5;
    const g = ctx.createRadialGradient(box.cx + it.offset.x * 0.4, box.baseY + 4, 6, box.cx + it.offset.x * 0.4, box.baseY + 4, box.w * 0.62);
    g.addColorStop(0, 'rgba(0,0,0,0.62)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.26)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(box.cx + it.offset.x * 0.4 + sway, box.baseY + 4, box.w * 0.6, box.h * 0.075 + 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawItem(now) {
    const it = state.item;
    if (!it) return;
    const def = it.def;
    const s = world.scale;
    const box = itemBox();

    const appear = clamp((now - it.appearAt) / 340, 0, 1);
    const pop = easeOut(appear);
    const idleBob = Math.sin(now / 760) * 2.2;
    const tilt = it.tilt + (it.def.id === 'sandbag' ? 0 : Math.sin(now / 1100) * 0.004);

    ctx.save();
    ctx.globalAlpha = appear;
    ctx.translate(box.cx + it.offset.x, box.baseY + it.offset.y + idleBob * (1 - pop) - (1 - pop) * 60);
    ctx.rotate(tilt);
    const scale = s * (0.86 + 0.14 * pop);
    ctx.scale(scale, scale);

    const sub = {
      t: now / 1000,
      crack: it.crack || 0,
      cracks: it.cracks,
      flash: it.flash || 0,
      tag: state.tag,
    };

    const res = def.draw(ctx, sub);

    if (state.tag) {
      Art.drawTag(ctx, state.tag, 0, def.tagY, def.tagScale || 1);
    }
    ctx.restore();
  }

  function drawFloaters() {
    for (const f of floaters) {
      const k = f.age / f.life;
      ctx.save();
      ctx.globalAlpha = clamp(1 - k * 1.4, 0, 1);
      ctx.font = `${f.italic ? 'italic ' : ''}${f.weight} ${f.size * (1 + k * 0.35)}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.55)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  /* ---------------- boot ---------------- */

  function boot() {
    el.gateName.value = state.name;
    if (roomCode !== 'main') {
      el.gateRoom.textContent = `초대받은 방 · ${roomCode} — 같은 링크로 들어온 사람들과 같이 부숩니다`;
    } else {
      el.gateRoom.textContent = '지금 이 순간에도 누군가 같이 부수는 중';
    }
    setupNet();
    wireUI();
    wireInput();
    setupCanvas();
    spawnItem(true);
    updateFinisher();
    requestAnimationFrame(frame);

    window.addEventListener('resize', () => {
      setupCanvas();
    });
    window.addEventListener('orientationchange', () => setTimeout(setupCanvas, 240));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) last = performance.now();
    });

    // debug / QA hooks (harmless in production)
    window.__sr = {
      state,
      world,
      spawn(id) {
        if (id && Art.BY_ID[id]) {
          state.item = Art.newInstance(id);
          state.item.appearAt = performance.now() - 500;
          state.item.offset = { x: 0, y: 0, vx: 0, vy: 0 };
          state.item.tilt = 0;
          state.item.tiltV = 0;
          state.item.flash = 0;
          layoutItem();
        } else spawnItem(false);
      },
      smack,
      finisher,
      setWeapon,
      particles: () => particles,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
