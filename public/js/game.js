/* 스트레스방 — cozy 3D smash room controller
   Three.js 무대 + 1인칭 3D 손·무기 스윙 + 무기별 타격음 */
(function () {
  'use strict';

  const canvas = document.getElementById('stage');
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
    floatLayer: $('floatLayer'),
    critMark: $('critMark'),
    partyBtn: $('partyBtn'),
    shareBtn2: $('shareBtn2'),
    roomCopyBtn: $('roomCopyBtn'),
    shareNudge: $('shareNudge'),
    nudgeTitle: $('nudgeTitle'),
    nudgeCard: $('nudgeCard'),
    nudgeLink: $('nudgeLink'),
    nudgeClose: $('nudgeClose'),
    shareSheet: $('shareSheet'),
    shareImg: $('shareImg'),
    shareSave: $('shareSave'),
    shareCopy: $('shareCopy'),
    shareNative: $('shareNative'),
    gateRoomInfo: $('gateRoom'),
  };

  /* ---------------- helpers ---------------- */

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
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
  let roomCode = (params.get('room') || 'main').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20) || 'main';
  const IS_IOS =
    /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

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

  /* ---------------- stage ---------------- */

  let stage = null;
  try {
    stage = window.Scene3D.create(canvas);
  } catch (e) {
    console.error('3D init failed', e);
  }

  const view = { w: window.innerWidth, h: window.innerHeight };

  /* ---------------- stages / weapons ---------------- */

  const STAGES = [
    null,
    { key: 'calm', name: '차분', dmg: 0.9, shake: 0.8, score: 1, tremor: 0.4, heart: 0, breath: 0 },
    { key: 'tense', name: '긴장', dmg: 1, shake: 1, score: 1.12, tremor: 1.3, heart: 1150, breath: 0 },
    { key: 'angry', name: '분노', dmg: 1.18, shake: 1.28, score: 1.35, tremor: 3, heart: 780, breath: 2600 },
    { key: 'max', name: '폭발', dmg: 1.55, shake: 1.6, score: 1.65, tremor: 4.6, heart: 540, breath: 1700 },
  ];

  const WEAPONS = {
    bat: { name: '야구방망이', damage: 15, shake: 9, stop: 34, dur: 320, hitAt: 0.46, relief: 1, kind: 'bat' },
    hammer: { name: '오함마', damage: 40, shake: 26, stop: 64, dur: 360, hitAt: 0.52, relief: 1.32, kind: 'hammer' },
    glove: { name: '글러브', damage: 6.5, shake: 4, stop: 14, dur: 150, hitAt: 0.45, relief: 0.62, kind: 'glove' },
    pan: { name: '프라이팬', damage: 18, shake: 12, stop: 38, dur: 235, hitAt: 0.47, relief: 1.08, kind: 'pan' },
    golf: { name: '골프채', damage: 24, shake: 15, stop: 44, dur: 300, hitAt: 0.48, relief: 1.16, kind: 'golf' },
  };
  const COOLDOWN = { bat: 92, hammer: 340, glove: 42, pan: 130, golf: 165 };

  const ITEMS = {
    dummy: { id: 'dummy', name: '사람모형', short: '사람모형', material: 'leather', relief: 13 },
    glass: { id: 'glass', name: '강화유리', short: '유리', material: 'glass', relief: 10 },
    monitor: { id: 'monitor', name: '모니터', short: '모니터', material: 'plastic', relief: 9 },
    plates: { id: 'plates', name: '접시탑', short: '접시', material: 'ceramic', relief: 8 },
    printer: { id: 'printer', name: '복합기', short: '복합기', material: 'plastic', relief: 9 },
    phone: { id: 'phone', name: '폰', short: '폰', material: 'glass', relief: 7 },
    sandbag: { id: 'sandbag', name: '샌드백', short: '샌드백', material: 'leather', relief: 7 },
  };

  const WAVES = ['glass', 'monitor', 'sandbag', 'dummy', 'glass', 'plates', 'printer', 'phone', 'glass', 'monitor', 'dummy', 'sandbag'];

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
    finisherReady: false,
    item: null,
    nextCrit: 0,
    crit: null,
    myId: null,
    relieved: 0,
  };

  let lastGoodShot = '';
  let lastShotAt = 0;
  let floaters = [];
  let ghosts = [];
  let lastHitAt = 0;
  let pendingHits = [];
  const gesture = { active: false, x0: 0, y0: 0, x: 0, y: 0, t0: 0, swiped: false, timer: 0 };

  /* ---------------- target / item ---------------- */

  function targetId() {
    return state.mode === 'free' ? state.freeTarget : WAVES[(state.stageNum - 1) % WAVES.length];
  }

  function spawnItem(id, opts) {
    const def = ITEMS[id] || ITEMS.dummy;
    if (!stage) return;
    stage.spawn(def.id);
    stage.setTag(state.tag);
    if (def.id === 'dummy') stage.setDummyName(state.dummyName);
    state.item = {
      id: def.id,
      def,
      hp: 100,
      maxHp: 100,
      hits: 0,
      dead: false,
      appearAt: performance.now(),
    };
    state.nextCrit = performance.now() + rand(800, 1500);
    snapshotHero(false);
    state.crit = null;
    updateObjBar();
  }

  function snapshotHero(force) {
    if (!stage) return;
    const now = performance.now();
    if (!force && now - lastShotAt < 4500) return;
    lastShotAt = now;
    setTimeout(() => {
      try {
        const s = stage.capture();
        if (s && s.length > 3000) lastGoodShot = s;
      } catch (e) {}
    }, 350);
  }

  function spawnCurrent(instant) {
    spawnItem(targetId(), { instant });
    updateModeUI();
  }

  function itemBounds() {
    return stage ? stage.bounds() : { xMin: -0.4, xMax: 0.4, yMin: 0.3, yMax: 1.2 };
  }

  /* ---------------- floaters (DOM over 3D) ---------------- */

  function addFloater(text, worldPos, opt) {
    opt = opt || {};
    const d = document.createElement('div');
    d.className = 'floater' + (opt.cls ? ' ' + opt.cls : '');
    d.textContent = text;
    if (opt.color) d.style.color = opt.color;
    if (opt.size) d.style.fontSize = opt.size + 'px';
    el.floatLayer.appendChild(d);
    while (floaters.length > 26) {
      const old = floaters.shift();
      old.el.remove();
    }
    floaters.push({
      el: d,
      pos: worldPos.clone(),
      vy: opt.vy != null ? opt.vy : 0.85,
      vx: opt.vx != null ? opt.vx : rand(-0.12, 0.12),
      life: opt.life || 0.9,
      age: 0,
    });
  }

  function updateFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.age += dt;
      if (f.age >= f.life) {
        f.el.remove();
        floaters.splice(i, 1);
        continue;
      }
      f.pos.y += f.vy * dt;
      f.pos.x += f.vx * dt;
      f.vy *= 0.965;
      const p = stage.project(f.pos);
      const k = clamp(f.age / f.life, 0, 1);
      const popIn = Math.min(1, 0.5 + f.age * 12);
      const scale = popIn * (1 + Math.sin(Math.min(1, f.age * 10) * Math.PI) * 0.16);
      f.el.style.transform = `translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      f.el.style.opacity = String(k < 0.62 ? 1 : Math.max(0, 1 - (k - 0.62) / 0.38));
      if (!p.visible) f.el.style.opacity = '0';
    }
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      g.age += dt;
      if (g.age > 0.55) {
        g.el.remove();
        ghosts.splice(i, 1);
        continue;
      }
      const k = g.age / 0.55;
      g.el.style.opacity = String((1 - k) * 0.7);
      g.el.style.transform = `translate(-50%,-50%) scale(${0.6 + k * 1.1})`;
    }
  }

  function addGhost(x, y, weapon, name) {
    const d = document.createElement('div');
    d.className = 'ghost';
    d.textContent = name;
    d.style.left = x + 'px';
    d.style.top = y + 'px';
    el.floatLayer.appendChild(d);
    ghosts.push({ el: d, age: 0 });
  }

  /* ---------------- crit ---------------- */

  function spawnCrit(now) {
    const b = itemBounds();
    const w = b.xMax - b.xMin;
    const h = b.yMax - b.yMin;
    state.crit = {
      x: b.xMin + w * rand(0.28, 0.72),
      y: b.yMin + h * rand(0.3, 0.75),
      r: state.item && state.item.def.id === 'dummy' ? 0.12 : 0.15,
      born: now,
      life: 3400,
    };
    state.nextCrit = now + state.crit.life + rand(500, 1200);
  }

  function critHit(local) {
    const c = state.crit;
    if (!c) return false;
    return Math.hypot(local.x - c.x, local.y - c.y) < c.r * 1.05;
  }

  function updateCritMark(now) {
    const c = state.crit;
    const mark = el.critMark;
    if (!c || !state.item || !stage) {
      mark.classList.remove('show');
      return;
    }
    const p = stage.project(stage.localToWorld(c.x, c.y, 0.62));
    const p2 = stage.project(stage.localToWorld(c.x + c.r, c.y, 0.62));
    const rpx = Math.abs(p2.x - p.x);
    const pulse = 0.9 + Math.sin(now / 150) * 0.1;
    mark.classList.add('show');
    mark.style.width = rpx * 2 * pulse + 'px';
    mark.style.height = rpx * 2 * pulse + 'px';
    mark.style.transform = `translate(-50%,-50%) translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    mark.style.opacity = p.visible ? '0.95' : '0';
    mark.style.setProperty('--spin', -now / 40 + 'deg');
  }

  /* ---------------- swing / hit ---------------- */

  const aim = { x: 0, y: 0 };

  function swingHit(x, y, power) {
    if (!state.running || !state.item || state.item.dead) return;
    const now = performance.now();
    const w = WEAPONS[state.weapon];

    if (power) {
      let upgraded = false;
      for (const p of pendingHits) {
        if (!p.power && now - p.created < 260) {
          p.power = true;
          p.x = x;
          p.y = y;
          p.rawX = clamp(x / view.w, 0, 1);
          p.rawY = clamp(y / view.h, 0, 1);
          upgraded = true;
          break;
        }
      }
      if (!upgraded && now - lastHitAt < COOLDOWN[state.weapon] * 0.8) return;
    } else if (now - lastHitAt < COOLDOWN[state.weapon]) {
      return;
    }

    lastHitAt = now;
    stage.swing({ weapon: state.weapon, power });
    Sound.whoosh(power);
    pendingHits.push({
      at: now + w.dur * w.hitAt,
      weapon: state.weapon,
      x,
      y,
      power: !!power,
      local: true,
      rawX: clamp(x / view.w, 0, 1),
      rawY: clamp(y / view.h, 0, 1),
      created: now,
    });
  }

  function resolveHit(p) {
    const it = state.item;
    if (!it || it.dead || !stage) return;
    const now = performance.now();
    const w = WEAPONS[p.weapon];
    const st = STAGES[state.mood];
    const hit = stage.screenHit(p.x, p.y);
    const local = hit.local;
    const crit = critHit(local);
    let dmg = w.damage * st.dmg * (p.power ? 2.25 : 1) * (crit ? 2.5 : 1);

    state.hits += 1;
    it.hits += 1;
    state.combo += 1;
    state.comboAt = now;
    state.bestCombo = Math.max(state.bestCombo, state.combo);

    const gain = (2.2 + w.damage * 0.06) * (crit ? 1.5 : 1) * (p.power ? 1.35 : 1) * (1 + state.combo * 0.012);
    setStress(state.stress + gain);

    const comboMul = 1 + state.combo * (0.028 + state.mood * 0.006);
    const gained = Math.round(dmg * 9 * comboMul * st.score) + (crit ? 450 : 0) + (p.power ? 180 : 0);
    addScore(gained);

    const shake = w.shake * st.shake * (crit ? 1.9 : 1) * (p.power ? 1.6 : 1);
    state.shake = Math.max(state.shake, shake);
    state.hitStopUntil = now + w.stop * (crit ? 1.9 : 1) * (p.power ? 1.5 : 1);
    if (p.power) state.slowUntil = now + 210;
    stage.shake(shake);
    stage.recoil(p.power ? 12 : 6);
    stage.hit({ point: hit.point, normal: hit.normal, local, power: p.power, crit });

    const def = it.def;
    const isGlass = def.material === 'glass';
    Sound.hit(w.kind, def.material, { power: p.power, crit, ios: !Vibe.supported });
    if (def.id === 'monitor') {
      Sound.monitorHit(p.power || crit);
    } else if (def.id === 'sandbag') {
      Sound.sandbagHit(p.power || crit);
    } else if (def.id === 'glass') {
      Sound.glassHit(p.power || crit);
      Sound.crack();
    }
    Vibe.buzz(p.power ? 'power' : state.weapon === 'glove' ? 'glove' : w.kind);
    // iOS Safari has no vibration API: give the hand-feel through a camera punch,
    // a short light flash and a boosted low-end thump instead.
    if (!Vibe.supported) {
      stage.punch(p.power ? 1 : 0.55);
      state.flash = Math.max(state.flash || 0, p.power ? 0.26 : 0.13);
    }

    addFloater(`${Math.round(dmg)}`, hit.point.clone(), {
      size: crit ? 38 : p.power ? 33 : 25 + Math.min(9, state.combo * 0.3),
      cls: crit ? 'crit' : p.power ? 'power' : '',
      life: crit ? 1.05 : 0.85,
      vy: 1.1,
    });
    if (crit) {
      addFloater('CRITICAL!', hit.point.clone(), { size: 17, color: '#ffd23f', life: 0.95, vy: 0.6, cls: 'tag' });
      state.flash = Math.max(state.flash || 0, 0.32);
      Sound.crit();
      Vibe.buzz('crit');
    }
    if (p.power) {
      addFloater(isGlass ? '관통!' : '강타!', hit.point.clone(), {
        size: 16,
        color: '#fff0c2',
        life: 0.8,
        cls: 'tag',
      });
    }
    if (def.id === 'dummy' && (crit || p.power)) {
      addFloater(state.dummyName, hit.point.clone(), { size: 14, color: '#fff', life: 0.7, vy: 0.5 });
    }

    if (isGlass && p.power) {
      Sound.breakthrough();
      Vibe.buzz('breakthrough');
      state.shake = Math.max(state.shake, 22);
    }

    updateComboUI();

    it.hp -= dmg;
    const frac = clamp(1 - it.hp / it.maxHp, 0, 1);
    it.crack = frac;
    updateObjBar();

    if (p.weapon === 'glove' || state.combo % 5 === 0) Sound.combo(state.combo);

    if (it.hp <= 0) {
      breakItem(p, hit);
    } else if (state.crit && crit) {
      state.crit = null;
    }

    if (p.local) Net.hit(p.rawX, p.rawY, p.weapon);
  }

  function breakItem(pending, hit) {
    const it = state.item;
    if (!it) return;
    it.dead = true;
    const def = it.def;
    const now = performance.now();
    state.broken += 1;

    const w = WEAPONS[state.weapon];
    const relief = (def.relief || 8) * w.relief * 0.6;
    setStress(state.stress - relief);
    state.relieved = Math.min(100, state.relieved + relief);

    const dir = hit.point.x < 0 ? -1 : 1;
    stage.breakTarget({ point: hit.point.clone(), dir });

    if (def.id === 'glass') {
      Sound.glassBreak();
      Vibe.buzz('shatter');
      addFloater('와장창!', hit.point.clone().setY(0.72), { size: 28, color: '#ffffff', life: 1, vy: 0.7 });
      state.shake = Math.max(state.shake, 26);
      state.slowUntil = now + 240;
    } else if (def.id === 'monitor') {
      Sound.monitorBreak();
      Vibe.buzz('shatter');
      addFloater('콰과광!', hit.point.clone(), { size: 28, color: '#ffffff', life: 1, vy: 0.7 });
      state.shake = Math.max(state.shake, 25);
      state.slowUntil = now + 200;
    } else if (def.id === 'sandbag') {
      Sound.sandbagBreak();
      Vibe.buzz('shatter');
      addFloater('털렸다!', hit.point.clone(), { size: 26, color: '#ffe6bd', life: 1, vy: 0.7 });
      state.shake = Math.max(state.shake, 22);
    } else if (def.id === 'dummy') {
      Sound.ko();
      Vibe.buzz('ko');
      addFloater('K.O.!', new THREE.Vector3(0, 1.35, 0.35), { size: 42, color: '#ffe066', life: 1.3, vy: 0.9, cls: 'crit' });
      if (state.dummyName) {
        addFloater(`${state.dummyName} KO!`, new THREE.Vector3(0, 1.12, 0.35), { size: 20, color: '#ffffff', life: 1.4, vy: 0.7 });
      }
      state.shake = Math.max(state.shake, 24);
      state.slowUntil = now + 320;
      showShareNudge();
    } else {
      Sound.shatter(def.material);
      Vibe.buzz('shatter');
      addFloater('와장창!', hit.point.clone(), { size: 28, color: '#fff', life: 1, vy: 0.7 });
      state.shake = Math.max(state.shake, 22);
    }

    addScore(Math.round(900 * (def.relief || 9) * STAGES[state.mood].score) + state.stageNum * 120);
    state.crit = null;

    Net.broke(def.id, state.weapon, state.tag || '');
    ticker(
      `방금 ${state.name}님이 ${state.tag ? `'${state.tag}'` : def.short}${josaEul(state.tag || def.short)} ${w.name}${josaRo(w.name)} 박살냄!`
    );

    const delay =
      def.id === 'dummy' ? 1100 : def.id === 'glass' ? 900 : def.id === 'sandbag' ? 1000 : def.id === 'printer' || def.id === 'phone' || def.id === 'plates' ? 850 : 640;
    scheduleNext(delay);
  }

  function scheduleNext(delay) {
    const myItem = state.item;
    const spawnAt = performance.now() + delay;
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
        banner(`STAGE ${state.stageNum}`, `${ITEMS[WAVES[(state.stageNum - 1) % WAVES.length]].name} 등장`);
        spawnCurrent(false);
        updateStageUI();
        Sound.stageClear();
      }, delay);
    }
    return spawnAt;
  }

  /* ---------------- stress / score ---------------- */

  function moodOf(v) {
    return v >= 85 ? 4 : v >= 55 ? 3 : v >= 25 ? 2 : 1;
  }

  function setStress(v, force) {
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
    if (stage) stage.setMood(m);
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
    const def = it.def;
    const now = performance.now();
    setStress(state.stress - 52);
    state.relieved = Math.min(100, state.relieved + 52);
    state.finisherReady = false;
    el.finisher.classList.remove('ready');
    document.body.classList.remove('finisher-ready');

    Sound.finisher();
    Vibe.buzz('finisher');
    state.shake = 46;
    state.hitStopUntil = now + 110;
    state.slowUntil = now + 420;
    state.flash = 1;

    stage.shake(48);
    stage.finisherBurst();
    addFloater('분노 폭발!!', new THREE.Vector3(0, 1.45, 0.5), { size: 40, color: '#fff', life: 1.3, vy: 0.9, cls: 'crit' });
    state.broken += 1;
    state.combo += 6;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    addScore(3500 + state.stageNum * 300);
    updateComboUI();
    Sound.shatter(def.material);
    Net.broke(def.id, 'hammer', state.tag || '');
    ticker(`분노 폭발! ${state.name}님이 방을 날려버림`);
    showShareNudge();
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
      addGhost(clamp(m.x, 0, 1) * view.w, clamp(m.y, 0, 1) * view.h, m.w, m.name || '누군가');
    });
    Net.on('break', (m) => {
      state.total = m.total || state.total;
      state.roomTotal = m.roomTotal || state.roomTotal;
      if (m.id === state.myId) return;
      const label = m.tag ? `'${m.tag}'` : (ITEMS[m.item] || {}).short || '뭔가';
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

  /* ---------------- ui wiring ---------------- */

  function setWeapon(w, silent) {
    if (!WEAPONS[w]) return;
    state.weapon = w;
    store.set('weapon', w);
    if (stage) stage.setWeapon(w);
    document.querySelectorAll('.weapon').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.weapon === w ? 'true' : 'false');
    });
    if (!silent) {
      Sound.ui('switch');
      Vibe.buzz('combo');
      stage.recoil(6);
      toast(WEAPONS[w].name);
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
    const url = inviteUrl();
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
    if (stage) stage.setDummyName(v);
    if (state.item && state.item.def.id === 'dummy') {
      addFloater(v, new THREE.Vector3(0, 1.55, 0.4), { size: 17, color: '#fff', life: 0.9, vy: 0.6 });
    }
  }

  function applyTag() {
    const v = el.tagInput.value.trim().slice(0, 24);
    state.tag = v;
    closeSheet('tagSheet');
    if (stage) stage.setTag(v);
    if (v) {
      Sound.ui('pop');
      Vibe.buzz('combo');
      toast(`'${v}' 붙였어요 — 부숴버리세요`);
      if (!state.item) spawnCurrent(false);
    } else {
      toast('붙일 글자를 입력해 주세요');
    }
  }


  /* ---------------- share card · room link ---------------- */

  let shareCardUrl = '';
  let shareCardBlob = null;
  let nudgeTimer = null;

  function inviteUrl(code) {
    return `${location.origin}/?room=${encodeURIComponent(code || roomCode)}`;
  }

  function reliefPct() {
    const start = START_STRESS[state.startLevel] || 32;
    const pct = state.relieved > 0 ? state.relieved : Math.max(0, start - state.stress);
    return clamp(Math.round(pct), 1, 100);
  }

  function showShareNudge() {
    if (!el.shareNudge) return;
    el.nudgeTitle.textContent = `오늘 스트레스 -${reliefPct()}% 해소!`;
    el.shareNudge.classList.add('show');
    clearTimeout(nudgeTimer);
    nudgeTimer = setTimeout(() => el.shareNudge.classList.remove('show'), 14000);
  }

  function hideShareNudge() {
    clearTimeout(nudgeTimer);
    if (el.shareNudge) el.shareNudge.classList.remove('show');
  }

  function rr(g, x, y, w, h, r) {
    if (g.roundRect) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      return;
    }
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = src;
    });
  }

  async function buildShareCard() {
    const W = 1080;
    const H = 1350;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    const F = `700 46px "Jua","Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
    const FR = (size, weight) => `${weight || 800} ${size}px "Jua","Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;

    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#dff0ff');
    bg.addColorStop(0.34, '#f4f6ff');
    bg.addColorStop(0.62, '#fff7e9');
    bg.addColorStop(1, '#ffe6c4');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.fillStyle = 'rgba(255,255,255,0.55)';
    [
      [120, 120, 190],
      [980, 260, 150],
      [60, 1180, 170],
      [1010, 1150, 200],
    ].forEach((b) => {
      g.beginPath();
      g.arc(b[0], b[1], b[2], 0, Math.PI * 2);
      g.fill();
    });

    // hero — the actual 3D stage
    const hx = 56;
    const hy = 56;
    const hw = W - 112;
    const hh = 690;
    g.save();
    rr(g, hx, hy, hw, hh, 46);
    g.clip();
    const heroBg = g.createLinearGradient(hx, hy, hx, hy + hh);
    heroBg.addColorStop(0, '#bfe4ff');
    heroBg.addColorStop(0.6, '#e9e2fb');
    heroBg.addColorStop(1, '#ffe6d0');
    g.fillStyle = heroBg;
    g.fillRect(hx, hy, hw, hh);
    g.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      g.beginPath();
      g.arc(hx + 120 + i * 220, hy + 120 + (i % 2) * 90, 46 + (i % 3) * 18, 0, Math.PI * 2);
      g.fill();
    }
    try {
      let shot = stage ? stage.capture() : '';
      if (!shot) shot = lastGoodShot;
      for (let attempt = 0; !shot && stage && attempt < 3; attempt++) {
        await new Promise((r) => setTimeout(r, 600));
        shot = stage.capture();
      }
      if (shot) {
        const img = await loadImage(shot);
        const scale = Math.max(hw / img.width, hh / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        g.drawImage(img, hx + (hw - dw) / 2, hy + (hh - dh) / 2, dw, dh);
      }
    } catch (e) {}
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,0.95)';
    g.lineWidth = 10;
    rr(g, hx, hy, hw, hh, 46);
    g.stroke();

    // brand pill over the hero
    g.fillStyle = 'rgba(255,250,238,0.94)';
    rr(g, 92, 96, 300, 74, 37);
    g.fill();
    g.fillStyle = '#c98a2e';
    g.font = FR(36, 800);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('스트레스방', 242, 134);

    const pct = reliefPct();
    g.textAlign = 'left';
    g.fillStyle = '#7c6450';
    g.font = FR(42, 700);
    g.fillText('오늘 스트레스', 78, 818);
    g.fillStyle = '#c98a2e';
    g.font = FR(210, 800);
    g.fillText(`-${pct}%`, 66, 980);
    const mainW = g.measureText(`-${pct}%`).width;
    g.fillStyle = '#8a6a44';
    g.font = FR(64, 800);
    g.fillText('해소!', 86 + mainW, 1000);

    // stats
    const stats = [
      ['점수', fmt(state.score)],
      ['부순 것', `${fmt(state.broken)}개`],
      ['최대 콤보', `${fmt(Math.max(1, state.bestCombo))}`],
    ];
    const boxW = 306;
    stats.forEach((st, i) => {
      const x = 56 + i * (boxW + 18);
      g.fillStyle = 'rgba(255,253,245,0.94)';
      rr(g, x, 1076, boxW, 140, 30);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.lineWidth = 5;
      rr(g, x, 1076, boxW, 140, 30);
      g.stroke();
      g.fillStyle = '#a3866a';
      g.font = FR(28, 700);
      g.fillText(st[0], x + 26, 1112);
      g.fillStyle = '#5b3d22';
      g.font = FR(52, 800);
      g.fillText(st[1], x + 26, 1172);
    });

    const d = new Date();
    const dateStr = `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
    g.fillStyle = '#8a6a44';
    g.font = FR(30, 700);
    g.fillText(`${dateStr} · ${roomCode === 'main' ? '같이 부수는 중' : '초대방 ' + roomCode}`, 78, 1270);

    g.fillStyle = '#c98a2e';
    g.font = FR(38, 800);
    g.textAlign = 'right';
    g.fillText('stress-room.onrender.com', W - 76, 1272);
    g.fillStyle = 'rgba(124,100,80,0.8)';
    g.font = FR(26, 600);
    g.fillText('링크 하나로 같이 부수는 스트레스방', W - 76, 1314);

    return c;
  }

  async function openShareSheet() {
    // 카드(3D 캡처)를 먼저 만들고 시트를 연다 — 시트의 블러가 캔버스 합성에 끼어들지 않도록
    toast('결과 카드 만드는 중…');
    if (el.shareImg) el.shareImg.removeAttribute('src');
    try {
      const c = await buildShareCard();
      shareCardUrl = c.toDataURL('image/png');
      if (el.shareImg) el.shareImg.src = shareCardUrl;
      if (c.toBlob) c.toBlob((b) => (shareCardBlob = b), 'image/png');
    } catch (e) {
      toast('카드를 만들지 못했어요');
    }
    openSheet('shareSheet');
  }

  function saveShareCard() {
    if (!shareCardUrl) {
      toast('카드를 준비 중이에요');
      return;
    }
    const d = new Date();
    const name = `stress-room-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.png`;
    const a = document.createElement('a');
    a.href = shareCardUrl;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast(IS_IOS ? '이미지를 길게 눌러 저장할 수 있어요' : '이미지로 저장했어요');
  }

  async function nativeShareCard() {
    const url = inviteUrl();
    const text = `오늘 스트레스 -${reliefPct()}% 해소! 너도 와서 부숴봐`;
    try {
      if (shareCardBlob && navigator.canShare && navigator.canShare({ files: [new File([shareCardBlob], 'stress-room.png', { type: 'image/png' })] })) {
        await navigator.share({ files: [new File([shareCardBlob], 'stress-room.png', { type: 'image/png' })], text, url });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: '스트레스방', text, url });
        return;
      }
    } catch (e) {
      return;
    }
    copy(url, () => toast('링크 복사 완료 — 붙여넣기!'));
  }

  function setRoom(code) {
    roomCode = code;
    try {
      history.replaceState(null, '', `/?room=${encodeURIComponent(code)}`);
    } catch (e) {}
    if (el.gateRoom) {
      el.gateRoom.textContent =
        roomCode !== 'main'
          ? `초대받은 방 · ${roomCode} — 같은 링크로 들어온 사람들과 같이 부숩니다`
          : '지금 이 순간에도 누군가 같이 부수는 중';
    }
    if (el.partyBtn) el.partyBtn.setAttribute('aria-label', roomCode === 'main' ? '같이 부수기 방 만들고 링크 복사' : '방 링크 복사');
    if (state.running) Net.joinRoom(code, state.name);
  }

  function partyTap() {
    Sound.unlock();
    Sound.ui('pop');
    Vibe.buzz('combo');
    if (roomCode === 'main') {
      const code = 'room-' + Math.random().toString(36).slice(2, 7);
      setRoom(code);
      copy(inviteUrl(code), () => toast('새 방 링크 복사 완료 — 친구한테 보내!'));
      ticker('새 방을 열었어요 · 링크를 보내면 같이 부술 수 있어요');
    } else {
      copy(inviteUrl(roomCode), () => toast('방 링크 복사 완료'));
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

    // 상단 메뉴: 하단에 흩어져 있던 도구를 한 곳에
    const menuBtn = $('menuBtn');
    const menuSheet = $('menuSheet');
    if (menuBtn && menuSheet) {
      menuBtn.addEventListener('click', () => {
        Sound.unlock();
        Sound.ui('tap');
        openSheet('menuSheet');
      });
      menuSheet.querySelectorAll('.menu-item').forEach((b) => {
        b.addEventListener('click', () => setTimeout(() => closeSheet('menuSheet'), 40));
      });
    }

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
      const next = state.grip === 'glove' ? 'bare' : 'glove';
      state.grip = next;
      if (stage) stage.setGrip(next);
      el.gloveBtn.setAttribute('aria-pressed', next === 'glove' ? 'true' : 'false');
      store.set('handGrip', next);
      Sound.ui('switch');
      toast(next === 'glove' ? '장갑 착용' : '맨손');
    });
    state.grip = store.get('handGrip', 'bare');
    if (stage) stage.setGrip(state.grip);
    el.gloveBtn.setAttribute('aria-pressed', state.grip === 'glove' ? 'true' : 'false');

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
    if (el.partyBtn) el.partyBtn.addEventListener('click', partyTap);
    if (el.shareBtn2) el.shareBtn2.addEventListener('click', openShareSheet);
    if (el.nudgeCard) el.nudgeCard.addEventListener('click', () => {
      hideShareNudge();
      openShareSheet();
    });
    if (el.nudgeLink) el.nudgeLink.addEventListener('click', () => {
      copy(inviteUrl(), () => toast('링크 복사 완료 — 친구한테 붙여넣기!'));
    });
    if (el.nudgeClose) el.nudgeClose.addEventListener('click', hideShareNudge);
    if (el.shareSave) el.shareSave.addEventListener('click', saveShareCard);
    if (el.shareCopy) el.shareCopy.addEventListener('click', () => copy(inviteUrl(), () => toast('링크 복사 완료')));
    if (el.shareNative) el.shareNative.addEventListener('click', nativeShareCard);
    if (el.roomCopyBtn) el.roomCopyBtn.addEventListener('click', () => copy(inviteUrl(), () => toast('방 링크 복사 완료 — 같이 부수자!')));
    if (el.shareBtn) el.shareBtn.addEventListener('click', openShareSheet);
    el.againBtn.addEventListener('click', () => {
      resetSession();
      closeSheet('statsSheet');
      toast('새 판 시작!');
    });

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
        toast(`${ITEMS[state.freeTarget].name} 소환`);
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
        swingHit(view.w / 2 + rand(-20, 20), view.h * 0.42);
      }
      if (['1', '2', '3', '4', '5'].includes(e.key)) {
        const w = ['bat', 'hammer', 'glove', 'pan', 'golf'][Number(e.key) - 1];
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
    if (stage) stage.setAim((e.clientX / view.w) * 2 - 1, (e.clientY / view.h) * 2 - 1);

    swingHit(e.clientX, e.clientY, false);

    clearTimeout(gesture.timer);
    gesture.timer = setTimeout(() => {
      if (gesture.active && !gesture.swiped && state.item && state.item.def.id === 'dummy') {
        el.dummyNameInput.value = state.dummyName || '';
        openSheet('dummyNameSheet');
        Sound.ui('pop');
        Vibe.buzz('combo');
      }
    }, 560);
  }

  function onMove(e) {
    if (e.pointerType === 'mouse' && stage) stage.setAim((e.clientX / view.w) * 2 - 1, (e.clientY / view.h) * 2 - 1);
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
    document.body.classList.add('playing');
    state.running = true;
    state.startedAt = performance.now();
    setStress(START_STRESS[state.startLevel], true);
    addScore(0);
    spawnCurrent(true);
    snapshotHero(true);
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
    state.relieved = 0;
    state.startedAt = performance.now();
    el.scoreNum.textContent = '0';
    setStress(START_STRESS[state.startLevel]);
    resetCombo();
    floaters.forEach((f) => f.el.remove());
    floaters = [];
    state.item = null;
    state.crit = null;
    if (stage) stage.setTag('');
    spawnCurrent(true);
    updateModeUI();
  }

  /* ---------------- loop ---------------- */

  let last = performance.now();
  let lastHeart = 0;
  let lastBreath = 0;
  let flashEl = null;

  function frame(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const stopped = now < state.hitStopUntil;
    const slow = now < state.slowUntil;
    const dt = stopped ? 0 : rawDt * (slow ? 0.32 : 1);

    for (let i = pendingHits.length - 1; i >= 0; i--) {
      if (now >= pendingHits[i].at) {
        const p = pendingHits.splice(i, 1)[0];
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

    if (state.running && state.item && !state.item.dead) {
      if (!state.crit && now > state.nextCrit) spawnCrit(now);
      if (state.crit && now - state.crit.born > state.crit.life) state.crit = null;
    } else {
      state.crit = null;
    }
    updateCritMark(now);

    const mood = STAGES[state.mood];
    if (state.running && mood.heart && now - lastHeart > mood.heart) {
      lastHeart = now;
      Sound.heartbeat(state.mood);
    }
    if (state.running && mood.breath && now - lastBreath > mood.breath) {
      lastBreath = now;
      Sound.breath(state.mood);
    }

    if (stage) {
      stage.update(dt, now);
      // stress-grade wash on the 3D scene
      stage; 
      stage.render();
    }

    updateFloaters(rawDt);
    updateFlash(rawDt);
    requestAnimationFrame(frame);
  }

  function updateFlash(dt) {
    const f = state.flash || 0;
    if (f <= 0.01) {
      document.body.style.setProperty('--flash', '0');
      return;
    }
    state.flash = f * Math.pow(0.002, dt);
    document.body.style.setProperty('--flash', String(clamp(state.flash * 0.35, 0, 0.4)));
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

    if (!stage) {
      el.enterBtn.disabled = true;
      el.enterBtn.querySelector('span').textContent = '이 브라우저에서는 3D를 켤 수 없어요';
      toast('WebGL을 켤 수 없어 3D 무대를 준비하지 못했어요');
    }

    setupNet();
    wireUI();
    wireInput();
    updateStressUI();
    updateModeUI();
    updateStageUI();
    renderRecentNames();
    if (stage) stage.setMood(moodOf(state.stress));
    requestAnimationFrame(frame);

    const onResize = () => {
      view.w = window.innerWidth;
      view.h = window.innerHeight;
      if (stage) stage.resize();
    };
    onResize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', () => setTimeout(onResize, 240));
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) last = performance.now();
    });

    window.__sr = {
      state,
      spawn(id) {
        state.item = null;
        spawnItem(id || targetId(), { instant: true });
      },
      smack: (x, y) => swingHit(x, y, false),
      power: (x, y) => swingHit(x, y, true),
      finisher,
      setStress,
      setWeapon,
      item: () => state.item,
      stage: () => stage,
      setTag(v) {
        state.tag = v;
        if (stage) stage.setTag(v);
      },
      nudge: showShareNudge,
      openShare: openShareSheet,
      card: buildShareCard,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
