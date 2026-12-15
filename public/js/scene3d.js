/* 스트레스방 — realtime 3D stage (Three.js)
   Animal-Crossing-grade cozy camp terrace: soft rounded meshes, warm sun,
   PCF soft shadows, pastel palette, first-person 3D hands + weapon rig. */
window.Scene3D = (function () {
  'use strict';
  const T = THREE;

  /* ───────────────────────────── utilities ───────────────────────────── */

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function roundedBoxGeo(w, h, d, r, seg) {
    r = Math.min(r, Math.min(w, h, d) / 2 - 0.0001);
    seg = seg || 4;
    const g = new T.BoxGeometry(w, h, d, seg, seg, seg);
    const pos = g.attributes.position;
    const nor = g.attributes.normal;
    const hw = w / 2 - r;
    const hh = h / 2 - r;
    const hd = d / 2 - r;
    const v = new T.Vector3();
    const n = new T.Vector3();
    const on = new T.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      on.fromBufferAttribute(nor, i);
      const cx = clamp(v.x, -hw, hw);
      const cy = clamp(v.y, -hh, hh);
      const cz = clamp(v.z, -hd, hd);
      n.set(v.x - cx, v.y - cy, v.z - cz);
      if (n.lengthSq() < 1e-9) n.copy(on).normalize();
      else n.normalize();
      pos.setXYZ(i, cx + n.x * r, cy + n.y * r, cz + n.z * r);
      nor.setXYZ(i, n.x, n.y, n.z);
    }
    pos.needsUpdate = true;
    nor.needsUpdate = true;
    g.computeBoundingSphere();
    return g;
  }

  function mat(color, opt) {
    return new T.MeshStandardMaterial(Object.assign({ color, roughness: 0.72, metalness: 0.02 }, opt || {}));
  }

  function canvas2d(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { c, g: c.getContext('2d') };
  }

  function texFrom(c) {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }

  const KFONT = '"Jua","Pretendard","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';

  function roundRect(g, x, y, w, h, r) {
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

  function labelTexture(text, opt) {
    opt = opt || {};
    const fs = opt.fontSize || 64;
    const pad = 24;
    const { c, g } = canvas2d(512, 256);
    g.clearRect(0, 0, 512, 256);
    // warm cream sticker
    g.save();
    g.translate(256, 128);
    g.rotate(opt.tilt || 0);
    const bw = opt.w || 400;
    const bh = opt.h || 150;
    g.fillStyle = opt.bg || '#fff7e6';
    g.strokeStyle = opt.border || '#e7c88f';
    g.lineWidth = 8;
    roundRect(g, -bw / 2, -bh / 2, bw, bh, 34);
    g.fill();
    g.stroke();
    g.fillStyle = opt.color || '#6b4a2b';
    g.font = `800 ${fs}px ${KFONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let t = String(text || '');
    while (g.measureText(t).width > bw - 46 && t.length > 1) t = t.slice(0, -1) + '…';
    g.fillText(t, 0, 2);
    g.restore();
    const tex = texFrom(c);
    tex.userData = true;
    return tex;
  }

  function stickerTexture(text) {
    const { c, g } = canvas2d(512, 256);
    g.clearRect(0, 0, 512, 256);
    g.save();
    g.translate(256, 128);
    g.rotate(-0.02);
    g.fillStyle = '#fffdf2';
    g.shadowColor = 'rgba(120,80,40,0.35)';
    g.shadowBlur = 14;
    g.shadowOffsetY = 6;
    roundRect(g, -228, -104, 456, 208, 24);
    g.fill();
    g.shadowColor = 'transparent';
    g.strokeStyle = '#f4d79a';
    g.lineWidth = 7;
    roundRect(g, -222, -98, 444, 196, 20);
    g.stroke();
    g.fillStyle = '#5b3f2b';
    g.font = `800 74px ${KFONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let t = String(text || '');
    while (g.measureText(t).width > 400 && t.length > 1) t = t.slice(0, -1) + '…';
    g.fillText(t, 0, 4);
    g.restore();
    return texFrom(c);
  }

  /* ── 화면 텍스처: 실제 데스크톱 화면처럼 쨍하게 ── */
  function monitorScreen(kind) {
    const W = 1024;
    const H = 640;
    const CW = 896;
    const CH = 560;
    const { c, g } = canvas2d(CW, CH);
    g.scale(CW / W, CH / H);
    if (kind === 'bsod') {
      g.fillStyle = '#1450b4';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#eaf1ff';
      g.font = `900 150px ${KFONT}`;
      g.textAlign = 'left';
      g.fillText(':(', 92, 250);
      g.font = `800 54px ${KFONT}`;
      g.fillText('PC에 문제가 발생했습니다', 92, 340);
      g.font = `600 30px ${KFONT}`;
      g.fillStyle = '#cfe0ff';
      g.fillText('중지 코드: 0xC000021A  ·  결재_최종_진짜최종.docx', 92, 400);
      g.fillText('다시 시작하면 해결될 수 있습니다. (아마도)', 92, 446);
      g.fillStyle = '#0f3f92';
      g.fillRect(92, 496, 250, 66);
      g.fillStyle = '#eaf1ff';
      g.font = `800 30px ${KFONT}`;
      g.textAlign = 'center';
      g.fillText('다시 시작', 217, 540);
      g.textAlign = 'left';
      return texFrom(c);
    }
    // 데스크톱 배경
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#20365e');
    bg.addColorStop(0.55, '#2f4f7d');
    bg.addColorStop(1, '#182a4a');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let i = 0; i < 6; i++) g.fillRect(0, 70 + i * 90, W, 2);
    // 바탕화면 아이콘
    ['내문서', '결재함', '휴지통'].forEach((t, i) => {
      const x = 26;
      const y = 70 + i * 96;
      g.fillStyle = 'rgba(255,255,255,0.16)';
      roundRect(g, x, y, 54, 46, 9);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.5)';
      g.fillRect(x + 12, y + 13, 30, 4);
      g.fillRect(x + 12, y + 22, 22, 4);
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.font = `600 15px ${KFONT}`;
      g.fillText(t, x - 2, y + 66);
    });
    // 앱 창
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.45)';
    g.shadowBlur = 26;
    g.shadowOffsetY = 10;
    g.fillStyle = '#ffffff';
    roundRect(g, 96, 52, 872, 508, 14);
    g.fill();
    g.restore();
    g.fillStyle = '#eef3fa';
    roundRect(g, 96, 52, 872, 46, 14);
    g.fill();
    g.fillStyle = '#eef3fa';
    g.fillRect(96, 84, 872, 14);
    g.fillStyle = '#37507a';
    g.font = `800 22px ${KFONT}`;
    g.fillText('업무 포털 — 전자결재', 122, 82);
    ['#ff6b5e', '#ffc043', '#4bc46a'].forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(906 + i * 22, 75, 7, 0, Math.PI * 2);
      g.fill();
    });
    // 사이드바
    g.fillStyle = '#f4f7fc';
    g.fillRect(96, 98, 208, 436);
    ['결재 대기', '진행 중', '반려함', '완료'].forEach((t, i) => {
      g.fillStyle = i === 2 ? '#ffe9e6' : 'rgba(55,80,122,0.07)';
      roundRect(g, 114, 118 + i * 48, 172, 36, 9);
      g.fill();
      g.fillStyle = i === 2 ? '#d8443c' : '#6a7f9e';
      g.font = `700 19px ${KFONT}`;
      g.fillText(t, 130, 142 + i * 48);
      if (i === 2) {
        g.fillStyle = '#d8443c';
        g.beginPath();
        g.arc(268, 136 + i * 48, 11, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = '#fff';
        g.font = `800 14px ${KFONT}`;
        g.textAlign = 'center';
        g.fillText('3', 268, 141 + i * 48);
        g.textAlign = 'left';
      }
    });
    // 문서 표
    g.fillStyle = '#37507a';
    g.font = `800 26px ${KFONT}`;
    g.fillText('기안 문서함', 330, 134);
    g.fillStyle = '#9fb0c9';
    g.font = `600 17px ${KFONT}`;
    g.fillText('총 27건 · 반려 3건', 330, 162);
    g.strokeStyle = '#e6edf7';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(330, 182);
    g.lineTo(944, 182);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const y = 206 + i * 45;
      g.fillStyle = '#6a7f9e';
      g.font = `700 18px ${KFONT}`;
      g.fillText(['주간보고_최종.docx', '예산안_v9.xlsx', '회의록(진짜최종).hwp', '출장계획_수정2.pdf', '계약서_사인본.pdf', '발주서_최종.zip'][i], 330, y);
      g.fillStyle = i % 3 === 1 ? '#e0655d' : '#8aa0bd';
      roundRect(g, 830, y - 18, 96, 28, 8);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = `800 15px ${KFONT}`;
      g.textAlign = 'center';
      g.fillText(i % 3 === 1 ? '반려' : '검토중', 878, y + 2);
      g.textAlign = 'left';
    }
    // 에러 팝업 (선명한 경고창)
    g.save();
    g.shadowColor = 'rgba(10,20,40,0.5)';
    g.shadowBlur = 30;
    g.shadowOffsetY = 12;
    g.fillStyle = '#ffffff';
    roundRect(g, 352, 250, 564, 244, 16);
    g.fill();
    g.restore();
    g.fillStyle = '#e04a41';
    roundRect(g, 352, 250, 564, 62, 16);
    g.fill();
    g.fillRect(352, 288, 564, 24);
    g.fillStyle = '#ffffff';
    g.font = `900 32px ${KFONT}`;
    g.fillText('결재 반려', 380, 292);
    g.beginPath();
    g.arc(884, 281, 17, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = `900 24px ${KFONT}`;
    g.textAlign = 'center';
    g.fillText('✕', 884, 291);
    g.textAlign = 'left';
    g.fillStyle = '#2c3c56';
    g.font = `700 24px ${KFONT}`;
    g.fillText('사유: 다시 작성 바랍니다', 380, 356);
    g.fillStyle = '#7a8ca6';
    g.font = `500 19px ${KFONT}`;
    g.fillText('첨부파일이 또 최종_진짜최종으로 올라갔습니다.', 380, 392);
    g.fillStyle = '#7a8ca6';
    g.fillText('금요일 18시 이후 결재는 월요일에 확인합니다.', 380, 420);
    g.fillStyle = '#e04a41';
    roundRect(g, 748, 438, 140, 40, 10);
    g.fill();
    g.fillStyle = '#ffffff';
    g.font = `800 19px ${KFONT}`;
    g.textAlign = 'center';
    g.fillText('다시 작성', 818, 464);
    g.textAlign = 'left';
    g.fillStyle = '#eef2f8';
    roundRect(g, 380, 438, 110, 40, 10);
    g.fill();
    g.fillStyle = '#6a7f9e';
    g.font = `800 19px ${KFONT}`;
    g.textAlign = 'center';
    g.fillText('닫기', 435, 464);
    g.textAlign = 'left';
    // 작업 표시줄
    g.fillStyle = '#101b2e';
    g.fillRect(0, H - 46, W, 46);
    ['▤', '✉', '⚙', '▦'].forEach((t, i) => {
      g.fillStyle = i === 1 ? 'rgba(110,170,255,0.35)' : 'rgba(255,255,255,0.12)';
      roundRect(g, 16 + i * 40, H - 40, 32, 32, 7);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.font = `700 17px ${KFONT}`;
      g.textAlign = 'center';
      g.fillText(t, 32 + i * 40, H - 18);
      g.textAlign = 'left';
    });
    g.fillStyle = '#ffffff';
    g.font = `700 18px ${KFONT}`;
    g.textAlign = 'right';
    g.fillText('18:47   화 12/15', W - 22, H - 16);
    g.textAlign = 'left';
    return texFrom(c);
  }

  function screenTexture(kind) {
    if (kind === 'monitor' || kind === 'bsod') return monitorScreen(kind);
    const { c, g } = canvas2d(512, 320);
    if (kind === 'phone') {
      g.fillStyle = '#b9d8ef';
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = '#a3c8e4';
      g.fillRect(0, 0, 512, 60);
      g.fillStyle = '#ffffff';
      g.font = `800 22px ${KFONT}`;
      g.fillText('김대리', 20, 38);
      const bubble = (y, w, right) => {
        const x = right ? 500 - w : 24;
        g.fillStyle = right ? '#ffe37a' : '#ffffff';
        roundRect(g, x, y, w, 58, 18);
        g.fill();
        g.fillStyle = right ? '#5c4a1c' : '#4a5568';
        g.font = `600 22px ${KFONT}`;
        g.fillText(right ? '네 지금 갑니다' : '회의 자료 수정됐나요?', x + 18, y + 36);
      };
      bubble(88, 320, false);
      bubble(162, 240, true);
      bubble(232, 330, false);
    }
    return texFrom(c);
  }

  /* ───────────────────────────── factory ───────────────────────────── */

  function create(canvas) {
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        document.body.classList.add('gl-lost');
        setTimeout(() => {
          try {
            if (renderer && renderer.forceContextRestore) renderer.forceContextRestore();
          } catch (err) {}
        }, 1200);
      },
      false
    );
    canvas.addEventListener(
      'webglcontextrestored',
      () => {
        document.body.classList.remove('gl-lost');
        try {
          renderer.setSize(window.innerWidth, window.innerHeight, false);
        } catch (err) {}
      },
      false
    );
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;

    const scene = new T.Scene();
    scene.fog = new T.Fog(0xe9f2fb, 20, 70);

    const camera = new T.PerspectiveCamera(40, 1, 0.1, 140);
    camera.position.set(0, 1.78, 4.9);
    camera.lookAt(0, 0.9, 0);

    /* environment map for glass / metal reflections */
    (function envmap() {
      const { c, g } = canvas2d(1024, 512);
      const sky = g.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, '#5fb8f2');
      sky.addColorStop(0.42, '#bfe6ff');
      sky.addColorStop(0.55, '#fff0dd');
      sky.addColorStop(1, '#e7dcc4');
      g.fillStyle = sky;
      g.fillRect(0, 0, 1024, 512);
      const sun = g.createRadialGradient(250, 130, 10, 250, 130, 230);
      sun.addColorStop(0, 'rgba(255,252,232,1)');
      sun.addColorStop(0.25, 'rgba(255,244,205,0.7)');
      sun.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = sun;
      g.fillRect(0, 0, 1024, 512);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 12; i++) {
        const x = Math.random() * 1024;
        const y = 130 + Math.random() * 120;
        const s = 20 + Math.random() * 40;
        g.beginPath();
        g.arc(x, y, s, 0, Math.PI * 2);
        g.arc(x + s * 1.1, y + s * 0.2, s * 0.8, 0, Math.PI * 2);
        g.arc(x - s * 1.1, y + s * 0.3, s * 0.7, 0, Math.PI * 2);
        g.fill();
      }
      const tex = new T.CanvasTexture(c);
      tex.mapping = T.EquirectangularReflectionMapping;
      tex.colorSpace = T.SRGBColorSpace;
      const pm = new T.PMREMGenerator(renderer);
      scene.environment = pm.fromEquirectangular(tex).texture;
      pm.dispose();
      tex.dispose();
    })();

    /* lights */
    const hemi = new T.HemisphereLight(0xbfe0ff, 0xffd6ac, 0.46);
    scene.add(hemi);

    const amb = new T.AmbientLight(0xfff2e0, 0.1);
    scene.add(amb);

    const sun = new T.DirectionalLight(0xfff0cc, 1.55);
    sun.position.set(3.4, 7.2, 4.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -5.5;
    sun.shadow.camera.right = 5.5;
    sun.shadow.camera.top = 5.5;
    sun.shadow.camera.bottom = -5.5;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 24;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.022;
    scene.add(sun);
    scene.add(sun.target);

    const rim = new T.DirectionalLight(0xd8e8ff, 0.35);
    rim.position.set(-5, 4.2, -4);
    scene.add(rim);

    const bounce = new T.PointLight(0xffd9a8, 0.26, 12, 2);
    bounce.position.set(0, 0.5, 2.8);
    scene.add(bounce);

    /* sky dome */
    (function sky() {
      const geo = new T.SphereGeometry(70, 40, 24);
      const m = new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new T.Color(0x59b4f0) },
          mid: { value: new T.Color(0xbfe4ff) },
          low: { value: new T.Color(0xfbe6f1) },
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader:
          'uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vP;' +
          'void main(){ float h = clamp(normalize(vP).y * 1.15 + 0.06, 0.0, 1.0);' +
          'vec3 c = mix(low, mid, smoothstep(0.0, 0.34, h)); c = mix(c, top, smoothstep(0.3, 0.92, h));' +
          'gl_FragColor = vec4(c, 1.0); }',
      });
      const dome = new T.Mesh(geo, m);
      scene.add(dome);
    })();

    /* ground */
    const ground = new T.Mesh(
      new T.CircleGeometry(60, 64),
      mat(0xb99ae2, { roughness: 0.98 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    const grass = new T.Mesh(new T.CircleGeometry(16, 48), mat(0xceb2ee, { roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.01;
    grass.receiveShadow = true;
    scene.add(grass);

    /* ── deck ─────────────────────────────────────────────── */
    const deck = new T.Group();
    scene.add(deck);
    const plankMats = [0xc08046, 0xb97440, 0xcb8f57, 0xac6a37].map((c) => mat(c, { roughness: 0.85 }));
    for (let i = 0; i < 17; i++) {
      const z = -1.62 + i * 0.31;
      const p = new T.Mesh(roundedBoxGeo(4.7, 0.12, 0.285, 0.035, 2), plankMats[i % plankMats.length]);
      p.position.set(0, -0.06, z);
      p.receiveShadow = true;
      p.castShadow = false;
      deck.add(p);
    }
    const deckEdge = new T.Mesh(roundedBoxGeo(4.9, 0.16, 5.5, 0.06, 2), mat(0x96652f));
    deckEdge.position.set(0, -0.16, 0.95);
    deckEdge.receiveShadow = true;
    deck.add(deckEdge);
    [0.35, 2.1, 3.75].forEach((z) => {
      const line = new T.Mesh(new T.BoxGeometry(4.7, 0.005, 0.012), mat(0xb8865a, { roughness: 1 }));
      line.position.set(0, 0.004, z);
      deck.add(line);
    });

    /* round play mat */
    const rug = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.02, 48), mat(0x6fc0b1, { roughness: 0.95 }));
    rug.position.set(0, 0.012, 0);
    rug.receiveShadow = true;
    scene.add(rug);
    const rugRing = new T.Mesh(new T.TorusGeometry(0.95, 0.022, 8, 64), mat(0xfff9ec, { roughness: 0.9 }));
    rugRing.rotation.x = Math.PI / 2;
    rugRing.position.set(0, 0.023, 0);
    scene.add(rugRing);
    const rugRing2 = new T.Mesh(new T.TorusGeometry(0.7, 0.012, 8, 64), mat(0xfff9ec, { roughness: 0.9 }));
    rugRing2.rotation.x = Math.PI / 2;
    rugRing2.position.set(0, 0.023, 0);
    scene.add(rugRing2);

    /* ── fence ───────────────────────────────────────────── */
    (function fence() {
      const g = new T.Group();
      g.position.z = -2.25;
      const picketMat = mat(0xfffdf6, { roughness: 0.8 });
      const railMat = mat(0xf6ecd8, { roughness: 0.85 });
      for (let x = -4.4; x <= 4.4; x += 0.42) {
        const skip = Math.abs(x) < 0.5;
        if (skip) continue;
        const p = new T.Group();
        const body = new T.Mesh(roundedBoxGeo(0.13, 0.62, 0.075, 0.055, 2), picketMat);
        body.position.y = 0.31;
        body.castShadow = true;
        p.add(body);
        const tip = new T.Mesh(new T.SphereGeometry(0.065, 12, 10), picketMat);
        tip.position.y = 0.62;
        tip.scale.y = 0.62;
        tip.castShadow = true;
        p.add(tip);
        p.position.x = x;
        g.add(p);
      }
      [0.2, 0.46].forEach((y) => {
        [-1, 1].forEach((side) => {
          const rail = new T.Mesh(roundedBoxGeo(4.0, 0.075, 0.05, 0.024, 2), railMat);
          rail.position.set(side * 2.5, y, 0);
          rail.castShadow = true;
          g.add(rail);
        });
      });
      [-4.4, 4.4].forEach((x) => {
        const post = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.78, 12), picketMat);
        post.position.set(x, 0.39, 0);
        post.castShadow = true;
        g.add(post);
      });
      scene.add(g);
    })();

    /* ── trees ───────────────────────────────────────────── */
    const treeCanopies = [];
    function tree(x, z, s, baseColor, canopyColor) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      g.scale.setScalar(s);
      const trunk = new T.Mesh(new T.CylinderGeometry(0.16, 0.26, 1.5, 12), mat(baseColor, { roughness: 0.95 }));
      trunk.position.y = 0.75;
      trunk.castShadow = true;
      g.add(trunk);
      const branch = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 0.7, 10), mat(baseColor, { roughness: 0.95 }));
      branch.position.set(0.28, 1.25, 0.04);
      branch.rotation.z = -0.6;
      g.add(branch);
      const cm = mat(canopyColor, { roughness: 0.95 });
      const cm2 = mat(canopyColor, { roughness: 0.95 });
      cm2.color.offsetHSL(0, 0.02, 0.05);
      const blobs = [
        [0, 2.1, 0, 0.95],
        [0.62, 1.92, 0.2, 0.72],
        [-0.6, 1.98, 0.1, 0.76],
        [0.2, 2.55, -0.1, 0.7],
        [-0.25, 1.66, 0.5, 0.6],
      ];
      blobs.forEach((b, i) => {
        const m = new T.Mesh(new T.SphereGeometry(b[3], 20, 16), i % 2 ? cm2 : cm);
        m.position.set(b[0], b[1], b[2]);
        m.scale.y = 0.92;
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
        treeCanopies.push(m);
      });
      scene.add(g);
      return g;
    }
    tree(-5.4, -9.2, 2.1, 0xb98d66, 0xe98fbe);
    tree(-9.2, -7.4, 1.6, 0xb98d66, 0x7cc98a);
    tree(6.4, -9.6, 2.0, 0xc09570, 0xe595bd);
    tree(10.2, -7.2, 1.5, 0xc09570, 0xeb9cc8);
    tree(-2.2, -15.5, 1.7, 0xb4845f, 0x6fbf7d);
    tree(3.0, -16.5, 1.9, 0xb4845f, 0x8fcb98);

    /* bushes + flowers */
    (function flora() {
      const bushMat = mat(0x93cf80, { roughness: 0.95 });
      for (let i = 0; i < 14; i++) {
        const b = new T.Mesh(new T.SphereGeometry(rand(0.22, 0.42), 14, 12), bushMat);
        const x = rand(-5.5, 5.5);
        const z = rand(-3.4, -2.4);
        if (Math.abs(x) < 1.6) continue;
        b.position.set(x, rand(0.16, 0.28), z);
        b.scale.y = 0.78;
        b.castShadow = true;
        b.receiveShadow = true;
        scene.add(b);
      }
      const petalColors = [0xffd0e0, 0xffe6a8, 0xd9c9ff, 0xffffff, 0xffb9d1];
      for (let i = 0; i < 26; i++) {
        const x = rand(-5, 5);
        const z = rand(-3.2, -1.1);
        if (Math.abs(x) < 1.2 && z > -2.2) continue;
        const stem = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.16, 6), mat(0x86c98b));
        stem.position.set(x, 0.08, z);
        scene.add(stem);
        const head = new T.Mesh(new T.SphereGeometry(0.055, 10, 8), mat(pick(petalColors), { roughness: 0.7 }));
        head.position.set(x, 0.18, z);
        head.scale.y = 0.7;
        scene.add(head);
      }
    })();

    /* ── cream canopy (reference-style) ──────────────────── */
    (function canopy() {
      const g = new T.Group();
      g.position.set(-3.35, 0, -1.35);
      g.rotation.y = 0.22;
      const postMat = mat(0xb07a4e, { roughness: 0.85 });
      [[-0.95, -0.8], [0.95, -0.8], [-0.95, 0.8], [0.95, 0.8]].forEach(([x, z]) => {
        const p = new T.Mesh(new T.CylinderGeometry(0.055, 0.06, 1.9, 10), postMat);
        p.position.set(x, 0.95, z);
        p.castShadow = true;
        g.add(p);
      });
      const roof = new T.Mesh(new T.ConeGeometry(1.55, 0.72, 8, 1, true), mat(0xfff4e2, { roughness: 0.9, side: T.DoubleSide }));
      roof.position.y = 2.05;
      roof.castShadow = true;
      g.add(roof);
      const trim = new T.Mesh(new T.TorusGeometry(1.32, 0.075, 10, 40), mat(0xf7b8cb, { roughness: 0.8 }));
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 1.72;
      g.add(trim);
      const top = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), mat(0xf2b544, { roughness: 0.5, metalness: 0.3 }));
      top.position.y = 2.44;
      g.add(top);
      const cushion = new T.Mesh(roundedBoxGeo(1.1, 0.16, 0.7, 0.07, 2), mat(0xffe1ec, { roughness: 0.9 }));
      cushion.position.set(0, 0.1, 0.35);
      cushion.castShadow = true;
      g.add(cushion);
      scene.add(g);
    })();

    /* string lights */
    (function lights() {
      const pts = [];
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        pts.push(new T.Vector3(-5 + t * 10, 3.05 - Math.sin(t * Math.PI) * 0.55, -2.05));
      }
      const curve = new T.CatmullRomCurve3(pts);
      const wire = new T.Mesh(new T.TubeGeometry(curve, 40, 0.012, 6, false), mat(0x6b5a4a, { roughness: 0.9 }));
      scene.add(wire);
      const bulbGeo = new T.SphereGeometry(0.055, 10, 8);
      const bulbMat = new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd98a, emissiveIntensity: 1.5, roughness: 0.4 });
      for (let i = 1; i < 18; i += 2) {
        const p = curve.getPoint(i / 18);
        const b = new T.Mesh(bulbGeo, bulbMat);
        b.position.copy(p);
        b.position.y -= 0.06;
        scene.add(b);
      }
    })();

    /* distant hills + cozy props */
    (function hills() {
      const cols = [0xcfc0ec, 0xd8e8d2, 0xe6d8f0];
      [[-14, -24, 11, 4.2], [9, -27, 13, 5.2], [0, -32, 16, 6]].forEach((h, i) => {
        const m = new T.Mesh(new T.SphereGeometry(h[2], 24, 16), mat(cols[i], { roughness: 1 }));
        m.position.set(h[0], -h[2] + h[3] * 0.5, h[1]);
        m.scale.y = 0.42;
        m.receiveShadow = false;
        scene.add(m);
      });
      // meadow flowers far out
      for (let i = 0; i < 40; i++) {
        const x = rand(-13, 13);
        const z = rand(-14, -4.2);
        const stem = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.18, 5), mat(0x8ecf92));
        stem.position.set(x, 0.09, z);
        scene.add(stem);
        const head = new T.Mesh(new T.SphereGeometry(rand(0.045, 0.07), 8, 6), mat(pick([0xffd6e6, 0xfff0b8, 0xe0d4ff, 0xffffff])));
        head.position.set(x, 0.2, z);
        head.scale.y = 0.65;
        scene.add(head);
      }
    })();

    (function props() {
      // potted plant, left of the deck
      const pot = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.28, 18), mat(0xd99a6c, { roughness: 0.8 }));
      pot.position.set(-2.05, 0.14, 1.55);
      pot.castShadow = true;
      pot.receiveShadow = true;
      scene.add(pot);
      const soil = new T.Mesh(new T.CylinderGeometry(0.185, 0.185, 0.02, 16), mat(0x7a5a42));
      soil.position.set(-2.05, 0.28, 1.55);
      scene.add(soil);
      const leafMat = mat(0x8ed3a0, { roughness: 0.85 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new T.Mesh(new T.SphereGeometry(0.14, 12, 10), leafMat);
        leaf.position.set(-2.05 + Math.cos(a) * 0.13, 0.42 + (i % 2) * 0.07, 1.55 + Math.sin(a) * 0.13);
        leaf.scale.set(0.6, 1.15, 0.6);
        leaf.castShadow = true;
        scene.add(leaf);
      }

      // cushion stack right of the deck
      [0xf7c6d8, 0xffe6b0].forEach((c, i) => {
        const cu = new T.Mesh(roundedBoxGeo(0.46, 0.14, 0.46, 0.065, 2), mat(c, { roughness: 0.92 }));
        cu.position.set(2.0, 0.08 + i * 0.13, 1.5);
        cu.rotation.y = 0.3 + i * 0.2;
        cu.castShadow = true;
        cu.receiveShadow = true;
        scene.add(cu);
      });

      // little lantern
      const post = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 0.62, 10), mat(0xa9794f, { roughness: 0.8 }));
      post.position.set(1.35, 0.31, 1.85);
      post.castShadow = true;
      scene.add(post);
      const lamp = new T.Mesh(roundedBoxGeo(0.16, 0.2, 0.16, 0.05, 2), new T.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffd88a, emissiveIntensity: 0.9, roughness: 0.5 }));
      lamp.position.set(1.35, 0.72, 1.85);
      scene.add(lamp);
      const cap = new T.Mesh(new T.ConeGeometry(0.14, 0.09, 4), mat(0xb98a5e, { roughness: 0.8 }));
      cap.position.set(1.35, 0.86, 1.85);
      cap.rotation.y = Math.PI / 4;
      scene.add(cap);

      // wood log seat far left
      const log = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.9, 16), mat(0xc49a72, { roughness: 0.9 }));
      log.rotation.z = Math.PI / 2;
      log.position.set(-3.1, 0.22, 0.4);
      log.castShadow = true;
      log.receiveShadow = true;
      scene.add(log);
      const logTop = new T.Mesh(new T.CircleGeometry(0.2, 16), mat(0xdcb894, { roughness: 0.9 }));
      logTop.position.set(-2.66, 0.22, 0.4);
      logTop.rotation.y = Math.PI / 2;
      scene.add(logTop);
    })();

    /* clouds */
    const clouds = [];
    (function skyClouds() {
      const cm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0xf4f8ff, emissiveIntensity: 0.18, fog: false });
      for (let i = 0; i < 9; i++) {
        const g = new T.Group();
        const n = 3 + Math.floor(Math.random() * 3);
        for (let j = 0; j < n; j++) {
          const s = rand(1.1, 2.4);
          const b = new T.Mesh(new T.SphereGeometry(s, 14, 10), cm);
          b.position.set(rand(-2.2, 2.2), rand(-0.3, 0.4), rand(-1, 1));
          b.scale.y = 0.72;
          g.add(b);
        }
        g.position.set(rand(-22, 22), rand(6.5, 11), rand(-30, -18));
        clouds.push({ g, speed: rand(0.06, 0.16) });
        scene.add(g);
      }
    })();

    /* drifting petals */
    const petalMat = new T.MeshStandardMaterial({ color: 0xffc9e0, roughness: 0.8, side: T.DoubleSide, transparent: true, opacity: 0.95 });
    const petals = [];
    let petalTimer = 0;

    /* ── target mount ────────────────────────────────────── */
    const targetGroup = new T.Group();
    scene.add(targetGroup);

    /* ── hands & weapon rig ─────────────────────────────── */
    const rig = new T.Group();
    camera.add(rig);
    scene.add(camera);
    const handRefs = { left: null, right: null, weaponMount: null, sleeveMat: null, gloveMat: null };
    let weaponMesh = null;
    let currentWeapon = 'bat';
    let grip = 'bare';

    /* ── state ───────────────────────────────────────────── */
    const S = {
      target: null,
      targetId: null,
      mood: 1,
      swinging: null,
      shake: 0,
      crit: null,
      tag: '',
      dummyName: '김대리',
      rigBase: new T.Vector3(0.1, -0.07, -1.0),
      aim: new T.Vector2(0, 0),
      recoil: 0,
      punch: 0,
      lastHit: 0,
    };

    /* ─────────────────────── targets ─────────────────────── */
    const targets = {};
    let cur = null;

    function addShadow(o) {
      o.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      return o;
    }

    function buildDummy() {
      const g = new T.Group();
      const plate = new T.Mesh(roundedBoxGeo(0.46, 0.07, 0.46, 0.03, 2), mat(0x9a8aa6, { roughness: 0.6 }));
      plate.position.y = 0.035;
      plate.castShadow = true;
      plate.receiveShadow = true;
      g.add(plate);

      const pts = [];
      for (let i = 0; i <= 150; i++) {
        const t = i / 150;
        const a = t * Math.PI * 2 * 6;
        pts.push(new T.Vector3(Math.cos(a) * 0.125, 0.055 + t * 0.27, Math.sin(a) * 0.125));
      }
      const coil = new T.Mesh(
        new T.TubeGeometry(new T.CatmullRomCurve3(pts), 180, 0.017, 6, false),
        mat(0xcfd8e4, { metalness: 0.62, roughness: 0.32 })
      );
      coil.castShadow = true;
      g.add(coil);

      const fig = new T.Group();
      fig.position.y = 0.32;
      g.add(fig);

      const navy = mat(0x41507a, { roughness: 0.8 });
      const shirt = mat(0xfff4e2, { roughness: 0.85 });
      const skin = mat(0xf9cfac, { roughness: 0.72 });
      const hair = mat(0x5b4230, { roughness: 0.88 });

      [-1, 1].forEach((s) => {
        const leg = new T.Mesh(new T.CapsuleGeometry(0.068, 0.2, 6, 12), navy);
        leg.position.set(s * 0.1, 0.14, 0);
        fig.add(leg);
        const foot = new T.Mesh(roundedBoxGeo(0.14, 0.07, 0.22, 0.035, 2), mat(0x2f3a5c, { roughness: 0.8 }));
        foot.position.set(s * 0.1, 0.035, 0.04);
        fig.add(foot);
      });

      const torso = new T.Mesh(roundedBoxGeo(0.44, 0.48, 0.27, 0.11, 4), shirt);
      torso.position.y = 0.5;
      fig.add(torso);

      const belt = new T.Mesh(roundedBoxGeo(0.45, 0.06, 0.28, 0.025, 2), mat(0x6b5334, { roughness: 0.7 }));
      belt.position.y = 0.28;
      fig.add(belt);

      const collar = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.05, 14), mat(0xf1e2c8, { roughness: 0.85 }));
      collar.position.y = 0.73;
      fig.add(collar);

      const tie = new T.Mesh(roundedBoxGeo(0.075, 0.26, 0.03, 0.015, 2), mat(0xd9584f, { roughness: 0.7 }));
      tie.position.set(0, 0.6, 0.135);
      tie.rotation.x = 0.06;
      fig.add(tie);
      const knot = new T.Mesh(roundedBoxGeo(0.07, 0.07, 0.035, 0.02, 2), mat(0xc44a42, { roughness: 0.7 }));
      knot.position.set(0, 0.725, 0.14);
      fig.add(knot);

      const badge = new T.Mesh(
        new T.PlaneGeometry(0.24, 0.12),
        new T.MeshStandardMaterial({ map: labelTexture(S.dummyName || '김대리', { fontSize: 56, w: 400, h: 160 }), roughness: 0.9, transparent: true })
      );
      badge.position.set(0.055, 0.45, 0.139);
      fig.add(badge);

      [-1, 1].forEach((s) => {
        const arm = new T.Mesh(new T.CapsuleGeometry(0.06, 0.22, 6, 12), shirt);
        arm.position.set(s * 0.245, 0.48, 0.01);
        arm.rotation.z = s * 0.26;
        fig.add(arm);
        const hand = new T.Mesh(new T.SphereGeometry(0.066, 12, 10), skin);
        hand.position.set(s * 0.3, 0.33, 0.03);
        fig.add(hand);
      });

      const neck = new T.Mesh(new T.CylinderGeometry(0.06, 0.065, 0.07, 12), skin);
      neck.position.y = 0.76;
      fig.add(neck);

      const head = new T.Mesh(new T.SphereGeometry(0.235, 28, 22), skin);
      head.position.y = 0.98;
      head.scale.set(1, 1.02, 0.96);
      fig.add(head);

      const hairCap = new T.Mesh(new T.SphereGeometry(0.244, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.5), hair);
      hairCap.position.y = 0.99;
      hairCap.scale.set(1, 1.03, 0.99);
      fig.add(hairCap);

      const eyes = [];
      [-1, 1].forEach((s) => {
        const eye = new T.Mesh(new T.SphereGeometry(0.036, 14, 12), mat(0x33262c, { roughness: 0.35 }));
        eye.position.set(s * 0.083, 0.985, 0.208);
        eye.scale.set(1, 1.12, 0.7);
        fig.add(eye);
        eyes.push(eye);
        const glow = new T.Mesh(new T.SphereGeometry(0.011, 8, 8), new T.MeshBasicMaterial({ color: 0xffffff }));
        glow.position.set(s * 0.07, 1.0, 0.232);
        fig.add(glow);

        const brow = new T.Mesh(roundedBoxGeo(0.085, 0.016, 0.02, 0.008, 2), hair);
        brow.position.set(s * 0.085, 1.045, 0.2);
        brow.rotation.z = -s * 0.12;
        fig.add(brow);

        const blush = new T.Mesh(new T.CircleGeometry(0.043, 16), new T.MeshBasicMaterial({ color: 0xf8a6a6, transparent: true, opacity: 0.55 }));
        blush.position.set(s * 0.15, 0.93, 0.198);
        blush.rotation.y = s * 0.35;
        fig.add(blush);

        const ear = new T.Mesh(new T.SphereGeometry(0.045, 12, 10), skin);
        ear.position.set(s * 0.228, 0.975, -0.01);
        ear.scale.set(0.55, 1, 0.85);
        fig.add(ear);
      });

      const smiles = [];
      const mouthSmile = new T.Mesh(new T.TorusGeometry(0.04, 0.008, 8, 16, Math.PI), mat(0x8a4b48, { roughness: 0.5 }));
      mouthSmile.rotation.z = Math.PI;
      mouthSmile.position.set(0, 0.9, 0.215);
      fig.add(mouthSmile);
      smiles.push(mouthSmile);

      const mouthFlat = new T.Mesh(roundedBoxGeo(0.07, 0.012, 0.012, 0.006, 2), mat(0x8a4b48, { roughness: 0.5 }));
      mouthFlat.position.set(0, 0.9, 0.215);
      mouthFlat.visible = false;
      fig.add(mouthFlat);
      smiles.push(mouthFlat);

      const mouthOpen = new T.Mesh(new T.SphereGeometry(0.038, 12, 10), mat(0x7d3f3d, { roughness: 0.5 }));
      mouthOpen.position.set(0, 0.895, 0.205);
      mouthOpen.scale.set(1, 0.8, 0.5);
      mouthOpen.visible = false;
      fig.add(mouthOpen);
      smiles.push(mouthOpen);

      const nameTag = new T.Sprite(
        new T.SpriteMaterial({ map: labelTexture(S.dummyName || '김대리', { fontSize: 62, w: 400, h: 160, bg: '#fff8ea' }), transparent: true, depthWrite: false })
      );
      nameTag.scale.set(0.44, 0.22, 1);
      nameTag.position.set(0, 1.38, 0);
      fig.add(nameTag);

      addShadow(fig);
      g.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
      return {
        id: 'dummy',
        name: '사람모형',
        group: g,
        fig,
        head,
        coil,
        eyes,
        mouths: smiles,
        nameTag,
        badge,
        spring: { x: 0, z: 0, vx: 0, vz: 0 },
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.34, xMax: 0.34, yMin: 0.34, yMax: 1.28 },
        tagY: 1.02,
        palette: [0xfff4e2, 0x41507a, 0xf9cfac, 0x5b4230],
        material: 'leather',
      };
    }

    /* ── 유리: 오피스 통유리창 + 금속 클램프 + 경고 스티커 ── */
    function glassStreakTexture() {
      const { c, g } = canvas2d(512, 512);
      g.clearRect(0, 0, 512, 512);
      const streak = (x, w, a, sk) => {
        const gr = g.createLinearGradient(x, 512, x + w * 2.4, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.4, `rgba(255,255,255,${a})`);
        gr.addColorStop(0.56, `rgba(206,240,255,${a * 0.85})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x, 512);
        g.lineTo(x + w, 512);
        g.lineTo(x + w + sk, 0);
        g.lineTo(x + sk, 0);
        g.closePath();
        g.fill();
      };
      streak(30, 54, 0.42, 250);
      streak(140, 18, 0.26, 250);
      streak(320, 34, 0.2, 250);
      // 아주 옅은 창틀 반사
      g.save();
      g.filter = 'blur(9px)';
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = 9;
      g.strokeRect(300, 70, 165, 195);
      g.strokeStyle = 'rgba(255,255,255,0.32)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(382, 70);
      g.lineTo(382, 265);
      g.stroke();
      g.restore();
      return texFrom(c);
    }

    function dangerStickerTexture() {
      const { c, g } = canvas2d(512, 232);
      g.clearRect(0, 0, 512, 232);
      g.save();
      g.translate(256, 116);
      g.rotate(-0.03);
      g.fillStyle = '#fffdf4';
      g.strokeStyle = '#d9d2bd';
      g.lineWidth = 4;
      roundRect(g, -240, -104, 480, 208, 16);
      g.fill();
      g.stroke();
      // 위험 줄무늬
      g.save();
      roundRect(g, -240, -104, 480, 208, 16);
      g.clip();
      g.fillStyle = '#f7c531';
      g.fillRect(-240, -104, 480, 34);
      g.fillStyle = '#1e2026';
      for (let i = -6; i < 12; i++) {
        g.save();
        g.translate(i * 60, -104);
        g.rotate(0.5);
        g.fillRect(0, -8, 26, 60);
        g.restore();
      }
      g.restore();
      g.textAlign = 'center';
      g.fillStyle = '#c8362c';
      g.font = `900 56px ${KFONT}`;
      g.fillText('DANGER', 20, 30);
      g.fillStyle = '#26282e';
      g.font = `900 60px ${KFONT}`;
      g.fillText('강화유리', 20, 96);
      g.restore();
      return texFrom(c);
    }

    function buildGlass() {
      const g = new T.Group();
      const alu = mat(0xbfc9d6, { metalness: 0.82, roughness: 0.26, envMapIntensity: 1.4 });
      const aluDark = mat(0x8b95a3, { metalness: 0.7, roughness: 0.34 });
      const bolt = mat(0xe4eaf2, { metalness: 0.9, roughness: 0.2 });
      const W = 1.33;
      const H = 1.29;
      const cy = 0.72;
      const bar = (w, h, d, x, y, m) => {
        const mesh = new T.Mesh(roundedBoxGeo(w, h, d, Math.min(0.026, h / 2 - 0.001), 2), m || alu);
        mesh.position.set(x, y, 0);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        g.add(mesh);
        return mesh;
      };
      bar(W + 0.12, 0.085, 0.12, 0, cy + H / 2);
      bar(W + 0.12, 0.085, 0.12, 0, cy - H / 2);
      bar(0.085, H + 0.02, 0.12, -W / 2, cy);
      bar(0.085, H + 0.02, 0.12, W / 2, cy);

      // 모서리 L 클램프
      [-1, 1].forEach((sx) => {
        [-1, 1].forEach((sy) => {
          const c1 = bar(0.19, 0.06, 0.15, sx * (W / 2 - 0.03), cy + sy * (H / 2 - 0.02), aluDark);
          const c2 = bar(0.06, 0.19, 0.15, sx * (W / 2 - 0.01), cy + sy * (H / 2 - 0.09), aluDark);
          c1.receiveShadow = false;
          c2.receiveShadow = false;
          const b1 = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.02, 8), bolt);
          b1.rotation.x = Math.PI / 2;
          b1.position.set(sx * (W / 2 - 0.03), cy + sy * (H / 2 - 0.02), 0.075);
          g.add(b1);
        });
      });

      // 하단 고정 클램프 + 볼트
      [-0.4, 0.4].forEach((x) => {
        const clamp = new T.Mesh(roundedBoxGeo(0.17, 0.13, 0.17, 0.02, 2), aluDark);
        clamp.position.set(x, cy - H / 2 - 0.02, 0.01);
        clamp.castShadow = true;
        g.add(clamp);
        [-0.045, 0.045].forEach((dx) => {
          const b = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.03, 10), bolt);
          b.rotation.x = Math.PI / 2;
          b.position.set(x + dx, cy - H / 2 - 0.02, 0.09);
          g.add(b);
        });
      });
      [-1, 1].forEach((s) => {
        const foot = new T.Mesh(roundedBoxGeo(0.16, 0.055, 0.46, 0.025, 2), aluDark);
        foot.position.set(s * (W / 2 - 0.06), 0.028, 0);
        foot.castShadow = true;
        g.add(foot);
      });

      const paneMat = new T.MeshStandardMaterial({
        color: 0xc9ecfb,
        transparent: true,
        opacity: 0.2,
        roughness: 0.05,
        metalness: 0.05,
        envMapIntensity: 0.45,
        side: T.DoubleSide,
        depthWrite: false,
      });
      const pane = new T.Mesh(new T.PlaneGeometry(W, H), paneMat);
      pane.position.set(0, cy, 0);
      pane.castShadow = false;
      pane.receiveShadow = false;
      g.add(pane);

      const streak = new T.Mesh(
        new T.PlaneGeometry(W, H),
        new T.MeshBasicMaterial({ map: glassStreakTexture(), transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })
      );
      streak.position.set(0, cy, 0.004);
      g.add(streak);

      // 패널 자체의 은은한 광택 (위에서 아래로)
      (function sheen() {
        const cv = canvas2d(64, 256);
        const gr = cv.g.createLinearGradient(0, 0, 0, 256);
        gr.addColorStop(0, 'rgba(236,250,255,0.18)');
        gr.addColorStop(0.45, 'rgba(214,244,255,0.05)');
        gr.addColorStop(1, 'rgba(255,255,255,0.01)');
        cv.g.fillStyle = gr;
        cv.g.fillRect(0, 0, 64, 256);
        const mesh = new T.Mesh(
          new T.PlaneGeometry(W, H),
          new T.MeshBasicMaterial({ map: texFrom(cv.c), transparent: true, depthWrite: false, blending: T.AdditiveBlending })
        );
        mesh.position.set(0, cy, 0.002);
        g.add(mesh);
      })();

      const sticker = new T.Mesh(
        new T.PlaneGeometry(0.5, 0.23),
        new T.MeshStandardMaterial({ map: dangerStickerTexture(), transparent: true, roughness: 0.75, depthTest: false })
      );
      sticker.position.set(0.3, cy - 0.33, 0.012);
      sticker.renderOrder = 4;
      sticker.rotation.z = 0.03;
      g.add(sticker);

      const crackGroup = new T.Group();
      crackGroup.position.set(0, cy, 0.014);
      g.add(crackGroup);

      return {
        id: 'glass',
        name: '유리깨기',
        group: g,
        pane,
        crackGroup,
        paneCenter: new T.Vector3(0, cy, 0),
        wobble: 0,
        cracks: [],
        hits: 0,
        bounds: { xMin: -W / 2 + 0.03, xMax: W / 2 - 0.03, yMin: cy - H / 2 + 0.03, yMax: cy + H / 2 - 0.03 },
        tagY: cy + H * 0.32,
        palette: [0xe8fbff, 0xcdeefb, 0xffffff, 0xbfe4f6],
        material: 'glass',
        shatter: true,
      };
    }

    /* ── 모니터: 슬림 베젤 + 스탠드 + 키보드/마우스 데스크 세트 ── */
    function keycapTexture() {
      const { c, g } = canvas2d(512, 168);
      g.fillStyle = '#2c323d';
      g.fillRect(0, 0, 512, 168);
      const rows = [
        [16, 32, 14.6],
        [16, 30, 15.2],
        [22, 30, 15.2],
        [30, 28, 15.6],
        [16, 24, 15.6],
      ];
      let y = 12;
      rows.forEach((r, ri) => {
        const n = r[1];
        const kw = (512 - 24 - (n - 1) * 4) / n;
        for (let i = 0; i < n; i++) {
          if (ri === 4 && i > 2 && i < n - 3) continue;
          g.fillStyle = ri === 0 ? '#3b4553' : '#39424f';
          roundRect(g, 12 + i * (kw + 4), y, kw, r[2], 3);
          g.fill();
          g.fillStyle = 'rgba(255,255,255,0.10)';
          roundRect(g, 12 + i * (kw + 4), y, kw, 3, 2);
          g.fill();
        }
        if (ri === 4) {
          g.fillStyle = '#39424f';
          roundRect(g, 12 + 2 * (kw + 4), y, (n - 6) * (kw + 4) - 4, r[2], 3);
          g.fill();
        }
        y += r[2] + 5;
      });
      g.fillStyle = 'rgba(120,180,255,0.35)';
      roundRect(g, 12, y, 40, 12, 3);
      g.fill();
      return texFrom(c);
    }

    function buildMonitor() {
      const g = new T.Group();
      const shell = new T.MeshStandardMaterial({ color: 0x2b313c, roughness: 0.44, metalness: 0.22, envMapIntensity: 0.7 });
      const shellTop = new T.MeshStandardMaterial({ color: 0x3a4353, roughness: 0.38, metalness: 0.26, envMapIntensity: 0.8 });
      const alu = mat(0xc3ccd8, { metalness: 0.82, roughness: 0.26 });
      const rubber = mat(0x1c2129, { roughness: 0.92 });

      // 데스크 패드
      const pad = new T.Mesh(roundedBoxGeo(1.44, 0.014, 0.66, 0.02, 2), mat(0x39424f, { roughness: 0.95 }));
      pad.position.set(0, 0.007, 0.14);
      g.add(pad);
      const padEdge = new T.Mesh(new T.PlaneGeometry(1.4, 0.62), new T.MeshBasicMaterial({ color: 0x4a5568, transparent: true, opacity: 0.25 }));
      padEdge.rotation.x = -Math.PI / 2;
      padEdge.position.set(0, 0.015, 0.14);
      g.add(padEdge);

      // 슬림 키보드
      const kb = new T.Group();
      kb.position.set(0, 0.02, 0.29);
      const kbBody = new T.Mesh(roundedBoxGeo(0.66, 0.026, 0.21, 0.012, 2), mat(0xd8dde5, { roughness: 0.5, metalness: 0.15 }));
      kbBody.position.y = 0.013;
      kb.add(kbBody);
      const keys = new T.Mesh(
        new T.PlaneGeometry(0.63, 0.19),
        new T.MeshStandardMaterial({ map: keycapTexture(), roughness: 0.65 })
      );
      keys.rotation.x = -Math.PI / 2;
      keys.position.set(0, 0.0272, 0);
      kb.add(keys);
      g.add(kb);

      // 마우스
      const mouse = new T.Mesh(new T.SphereGeometry(0.072, 20, 16), mat(0xe6ebf2, { roughness: 0.42, metalness: 0.1 }));
      mouse.scale.set(0.62, 0.4, 1);
      mouse.position.set(0.5, 0.03, 0.3);
      g.add(mouse);
      const wheel = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.022, 10), rubber);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0.5, 0.048, 0.255);
      g.add(wheel);
      const padMouse = new T.Mesh(roundedBoxGeo(0.3, 0.006, 0.24, 0.012, 2), mat(0x2f6d8c, { roughness: 0.9 }));
      padMouse.position.set(0.5, 0.016, 0.3);
      g.add(padMouse);

      // 받침대
      const foot = new T.Mesh(roundedBoxGeo(0.5, 0.026, 0.28, 0.012, 2), alu);
      foot.position.set(0, 0.03, -0.02);
      g.add(foot);
      const footPlate = new T.Mesh(roundedBoxGeo(0.44, 0.008, 0.22, 0.01, 2), mat(0x8d97a4, { metalness: 0.7, roughness: 0.35 }));
      footPlate.position.set(0, 0.045, -0.02);
      g.add(footPlate);
      const neck = new T.Mesh(roundedBoxGeo(0.115, 0.33, 0.085, 0.02, 2), shellTop);
      neck.position.set(0, 0.2, -0.03);
      g.add(neck);
      const neckSlot = new T.Mesh(roundedBoxGeo(0.045, 0.18, 0.02, 0.01, 2), mat(0x161a21, { roughness: 0.8 }));
      neckSlot.position.set(0, 0.2, 0.014);
      g.add(neckSlot);
      const hinge = new T.Mesh(new T.CylinderGeometry(0.052, 0.052, 0.17, 16), mat(0x9aa4b2, { metalness: 0.75, roughness: 0.3 }));
      hinge.rotation.z = Math.PI / 2;
      hinge.position.set(0, 0.375, -0.035);
      g.add(hinge);

      // 본체 (슬림 베젤)
      const bodyY = 0.76;
      const backBulge = new T.Mesh(roundedBoxGeo(0.94, 0.52, 0.06, 0.03, 3), mat(0x232830, { roughness: 0.6, metalness: 0.15 }));
      backBulge.position.set(0, bodyY, -0.045);
      g.add(backBulge);
      const body = new T.Mesh(roundedBoxGeo(1.19, 0.72, 0.055, 0.024, 3), shell);
      body.position.set(0, bodyY, 0);
      g.add(body);
      const bezel = new T.Mesh(roundedBoxGeo(1.155, 0.685, 0.008, 0.018, 2), shellTop);
      bezel.position.set(0, bodyY, 0.03);
      g.add(bezel);

      // 화면
      const monTex = screenTexture('monitor');
      const screenMat = new T.MeshStandardMaterial({
        map: monTex,
        emissive: 0xffffff,
        emissiveMap: monTex,
        emissiveIntensity: 0.55,
        roughness: 0.28,
        metalness: 0.0,
      });
      const screen = new T.Mesh(new T.PlaneGeometry(1.075, 0.605), screenMat);
      screen.position.set(0, bodyY + 0.018, 0.0355);
      g.add(screen);
      const glassSheen = new T.Mesh(
        new T.PlaneGeometry(1.075, 0.605),
        new T.MeshBasicMaterial({ color: 0xbfe4ff, transparent: true, opacity: 0.06, depthWrite: false })
      );
      glassSheen.position.set(0, bodyY + 0.018, 0.037);
      g.add(glassSheen);

      // 하단 턱 + 로고 + LED
      const chin = new T.Mesh(roundedBoxGeo(0.34, 0.05, 0.01, 0.012, 2), mat(0x1a1e25, { roughness: 0.7 }));
      chin.position.set(0, bodyY - 0.315, 0.033);
      g.add(chin);
      const brand = new T.Mesh(
        new T.PlaneGeometry(0.26, 0.045),
        new T.MeshStandardMaterial({ map: labelTexture('OFFICE 27', { fontSize: 76, w: 440, h: 120, bg: '#1a1e25', border: '#2c333d', color: '#cfd8e6' }), transparent: true, roughness: 0.8 })
      );
      brand.position.set(-0.34, bodyY - 0.318, 0.036);
      g.add(brand);
      const led = new T.Mesh(new T.SphereGeometry(0.009, 10, 8), new T.MeshBasicMaterial({ color: 0x6ef0a8 }));
      led.position.set(0.46, bodyY - 0.318, 0.036);
      g.add(led);

      const crackGroup = new T.Group();
      crackGroup.position.set(0, bodyY + 0.018, 0.038);
      g.add(crackGroup);

      addShadow(g);
      return {
        id: 'monitor',
        name: '모니터',
        group: g,
        body,
        screen,
        screenMat,
        screenTex: monTex,
        crackGroup,
        screenCenter: new T.Vector3(0, bodyY + 0.018, 0.038),
        wobble: 0,
        hits: 0,
        cracks: [],
        dents: [],
        bounds: { xMin: -0.54, xMax: 0.54, yMin: 0.3, yMax: 1.12 },
        tagY: 1.0,
        palette: [0x2b313c, 0xdfe7f2, 0x8fa4bd, 0xffffff],
        material: 'plastic',
      };
    }

    function buildPlates() {
      const g = new T.Group();
      const stool = new T.Mesh(new T.CylinderGeometry(0.36, 0.4, 0.16, 20), mat(0xc79a6b, { roughness: 0.85 }));
      stool.position.y = 0.08;
      stool.castShadow = true;
      stool.receiveShadow = true;
      g.add(stool);
      const plateMat = mat(0xfffdf6, { roughness: 0.28, envMapIntensity: 1.2 });
      const rimMat = mat(0x9fc8e8, { roughness: 0.36, envMapIntensity: 1.2 });
      const plates = [];
      const profile = [
        new T.Vector2(0.02, 0),
        new T.Vector2(0.26, 0.006),
        new T.Vector2(0.33, 0.022),
        new T.Vector2(0.335, 0.034),
        new T.Vector2(0.29, 0.045),
        new T.Vector2(0.03, 0.05),
      ];
      const dishGeo = new T.LatheGeometry(profile, 28);
      for (let i = 0; i < 9; i++) {
        const p = new T.Group();
        const dish = new T.Mesh(dishGeo, plateMat);
        p.add(dish);
        const rim = new T.Mesh(new T.TorusGeometry(0.322, 0.009, 6, 36), rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 0.032;
        p.add(rim);
        p.position.set(rand(-0.012, 0.012), 0.19 + i * 0.052, rand(-0.012, 0.012));
        p.rotation.y = rand(0, Math.PI);
        p.traverse((n) => {
          if (n.isMesh) {
            n.castShadow = true;
            n.receiveShadow = true;
          }
        });
        g.add(p);
        plates.push(p);
      }
      return {
        id: 'plates',
        name: '접시탑',
        group: g,
        plates,
        stool,
        profile,
        dishGeo,
        loose: [],
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.3, xMax: 0.3, yMin: 0.2, yMax: 0.68 },
        tagY: 0.56,
        palette: [0xfffdf6, 0x9fc8e8, 0xe8e2d6],
        material: 'ceramic',
      };
    }

    function buildPrinter() {
      const g = new T.Group();
      // 사무실 서랍 캐비닛 위에 올린 복합기 (카메라 높이에 맞춰 보기 쉽게)
      const cab = new T.Mesh(roundedBoxGeo(0.66, 0.2, 0.52, 0.03, 2), mat(0x8d96a3, { roughness: 0.6 }));
      cab.position.y = 0.1;
      g.add(cab);
      [0.055, 0.145].forEach((y) => {
        const drawer = new T.Mesh(roundedBoxGeo(0.58, 0.075, 0.03, 0.014, 2), mat(0xbcc4cf, { roughness: 0.5 }));
        drawer.position.set(0, y, 0.255);
        g.add(drawer);
        const handle = new T.Mesh(roundedBoxGeo(0.2, 0.014, 0.02, 0.007, 2), mat(0x8b95a3, { metalness: 0.55, roughness: 0.4 }));
        handle.position.set(0, y + 0.008, 0.275);
        g.add(handle);
      });
      const lip = new T.Mesh(roundedBoxGeo(0.7, 0.02, 0.55, 0.008, 2), mat(0x4d545e, { roughness: 0.5 }));
      lip.position.y = 0.205;
      g.add(lip);

      const body = new T.Mesh(roundedBoxGeo(0.78, 0.36, 0.56, 0.07, 3), mat(0xe9edf3, { roughness: 0.45 }));
      body.position.y = 0.4;
      g.add(body);
      const lid = new T.Mesh(roundedBoxGeo(0.74, 0.1, 0.5, 0.04, 2), mat(0xdfe4ec, { roughness: 0.4 }));
      lid.position.y = 0.61;
      g.add(lid);
      const glassBed = new T.Mesh(new T.PlaneGeometry(0.6, 0.38), new T.MeshStandardMaterial({ color: 0xcfe0e8, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.55 }));
      glassBed.rotation.x = -Math.PI / 2;
      glassBed.position.y = 0.655;
      g.add(glassBed);
      const tray = new T.Mesh(roundedBoxGeo(0.5, 0.07, 0.26, 0.03, 2), mat(0xcfd6e0, { roughness: 0.5 }));
      tray.position.set(0, 0.31, 0.36);
      tray.rotation.x = 0.22;
      g.add(tray);
      const sheet = new T.Mesh(new T.PlaneGeometry(0.36, 0.22), mat(0xffffff, { roughness: 0.95, side: T.DoubleSide }));
      sheet.position.set(0, 0.35, 0.35);
      sheet.rotation.x = -1.2;
      g.add(sheet);
      const slot = new T.Mesh(roundedBoxGeo(0.42, 0.028, 0.02, 0.01, 2), mat(0x8f98a6, { roughness: 0.6 }));
      slot.position.set(0, 0.5, 0.283);
      g.add(slot);
      const panel = new T.Mesh(roundedBoxGeo(0.2, 0.05, 0.03, 0.014, 2), mat(0x6f7b8c, { roughness: 0.55 }));
      panel.position.set(-0.24, 0.61, 0.16);
      g.add(panel);
      // 앞면 급지 카세트
      const cassette = new T.Mesh(roundedBoxGeo(0.56, 0.1, 0.06, 0.02, 2), mat(0xd2d8e1, { roughness: 0.55 }));
      cassette.position.set(0, 0.245, 0.28);
      g.add(cassette);
      // 앞면 어두운 띠 + 조작 디스플레이
      const band = new T.Mesh(roundedBoxGeo(0.52, 0.055, 0.012, 0.006, 2), mat(0x3b4250, { roughness: 0.55 }));
      band.position.set(0, 0.35, 0.288);
      g.add(band);
      const display = new T.Mesh(
        roundedBoxGeo(0.17, 0.06, 0.012, 0.005, 2),
        new T.MeshStandardMaterial({ color: 0x1d3b33, emissive: 0x4fe0a8, emissiveIntensity: 0.5, roughness: 0.4 })
      );
      display.position.set(0.21, 0.52, 0.288);
      g.add(display);
      addShadow(g);
      return {
        id: 'printer',
        name: '복합기',
        group: g,
        body,
        lid,
        tray,
        sheet,
        glassBed,
        slot,
        panel,
        cassette,
        cab,
        loose: [],
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.37, xMax: 0.37, yMin: 0.24, yMax: 0.68 },
        tagY: 0.56,
        palette: [0xe9edf3, 0xcfd6e0, 0xffffff, 0x9aa4b2],
        material: 'plastic',
      };
    }

    function buildPhone() {
      const g = new T.Group();
      const stand = new T.Mesh(roundedBoxGeo(0.44, 0.05, 0.28, 0.02, 2), mat(0xd4b48c, { roughness: 0.8 }));
      stand.position.y = 0.025;
      g.add(stand);
      // 받침대 목
      const neck = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 0.12, 14), mat(0xb9925f, { roughness: 0.8 }));
      neck.position.set(0, 0.1, 0.02);
      g.add(neck);
      const phone = new T.Group();
      phone.position.set(0, 0.46, 0.02);
      phone.rotation.x = -0.15;
      const shell = new T.Mesh(roundedBoxGeo(0.36, 0.72, 0.045, 0.045, 3), mat(0x2f3542, { roughness: 0.35, metalness: 0.3 }));
      phone.add(shell);
      const scr = new T.Mesh(
        new T.PlaneGeometry(0.31, 0.62),
        new T.MeshStandardMaterial({ map: screenTexture('phone'), roughness: 0.3, emissive: 0xffffff, emissiveMap: screenTexture('phone'), emissiveIntensity: 0.3 })
      );
      scr.position.z = 0.024;
      phone.add(scr);
      const notch = new T.Mesh(roundedBoxGeo(0.1, 0.022, 0.01, 0.01, 2), mat(0x151922));
      notch.position.set(0, 0.325, 0.028);
      phone.add(notch);
      // 뒷면 카메라 범프
      const bump = new T.Mesh(roundedBoxGeo(0.15, 0.15, 0.03, 0.02, 2), mat(0x252b36, { roughness: 0.4, metalness: 0.45 }));
      bump.position.set(-0.08, 0.26, -0.035);
      phone.add(bump);
      [-0.035, 0.035].forEach((dx) => {
        const lens = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.012, 16), mat(0x0d1118, { roughness: 0.25, metalness: 0.6 }));
        lens.rotation.x = Math.PI / 2;
        lens.position.set(-0.08 + dx, 0.275, -0.052);
        phone.add(lens);
      });
      // 화면 균열 데칼 그룹
      const crackGroup = new T.Group();
      crackGroup.position.z = 0.029;
      phone.add(crackGroup);
      g.add(phone);
      addShadow(g);
      return {
        id: 'phone',
        name: '폰',
        group: g,
        body: phone,
        shell,
        scr,
        notch,
        bump,
        crackGroup,
        cracks: [],
        loose: [],
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.16, xMax: 0.16, yMin: 0.14, yMax: 0.82 },
        tagY: 0.7,
        palette: [0x2f3542, 0xb9d8ef, 0xffffff, 0xffe37a],
        material: 'glass',
      };
    }

    /* ── 샌드백: 복싱 체육관 헤비백 (레드/블랙 투톤 · 스티칭 · 체인 4갈래) ── */
    function heavyBagTexture() {
      const W = 1024;
      const H = 1024;
      const { c, g } = canvas2d(768, 768);
      g.scale(768 / W, 768 / H);
      // 진한 레드 가죽 바탕
      const red = g.createLinearGradient(0, 170, 0, 880);
      red.addColorStop(0, '#8e1c16');
      red.addColorStop(0.28, '#b12a20');
      red.addColorStop(0.55, '#a5241b');
      red.addColorStop(0.8, '#8d1d16');
      red.addColorStop(1, '#741611');
      g.fillStyle = red;
      g.fillRect(0, 0, W, H);
      // 위아래 블랙 캡
      g.fillStyle = '#1b1c21';
      g.fillRect(0, 0, W, 176);
      g.fillRect(0, 872, W, 152);
      // 가죽 결
      for (let i = 0; i < 2600; i++) {
        const x = Math.random() * W;
        const y = Math.random() * H;
        const r = Math.random() * 2.4 + 0.4;
        g.fillStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.05)';
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      // 세로 이음새 4개 + 스티칭
      for (let i = 0; i < 4; i++) {
        const x = i * 256 + 128;
        g.strokeStyle = 'rgba(0,0,0,0.3)';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, H);
        g.stroke();
        g.strokeStyle = 'rgba(244,224,178,0.5)';
        g.lineWidth = 3;
        g.setLineDash([9, 10]);
        [-15, 15].forEach((dx) => {
          g.beginPath();
          g.moveTo(x + dx, 0);
          g.lineTo(x + dx, H);
          g.stroke();
        });
        g.setLineDash([]);
      }
      // 가로 스티칭 링
      [176, 470, 574, 872].forEach((y, i) => {
        g.strokeStyle = i % 2 ? 'rgba(244,224,178,0.55)' : 'rgba(246,232,196,0.42)';
        g.lineWidth = 8;
        g.setLineDash([14, 12]);
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
        g.setLineDash([]);
      });
      // 흰 로고 띠 (원통 한가운데)
      g.fillStyle = '#f6f1e2';
      g.fillRect(0, 470, W, 104);
      g.fillStyle = 'rgba(0,0,0,0.14)';
      g.fillRect(0, 470, W, 7);
      g.fillRect(0, 567, W, 7);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const seamText = (txt, y, size, color) => {
        g.fillStyle = color;
        g.font = `900 ${size}px ${KFONT}`;
        [0, 1024, 512].forEach((x) => g.fillText(txt, x, y));
      };
      seamText('PUNCH', 521, 62, '#a5241b');
      seamText('KO', 700, 56, '#f2ddb2');
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      return texFrom(c);
    }

    function buildSandbag() {
      const g = new T.Group();
      const steel = mat(0x4d545e, { metalness: 0.85, roughness: 0.32, envMapIntensity: 1.2 });
      const steelDark = mat(0x33383f, { metalness: 0.8, roughness: 0.4 });
      const chainMat = mat(0xb8c1cc, { metalness: 0.92, roughness: 0.24, envMapIntensity: 1.6 });
      const leather = new T.MeshStandardMaterial({
        map: heavyBagTexture(),
        roughness: 0.56,
        metalness: 0.03,
        envMapIntensity: 0.45,
      });
      const rubber = mat(0x1a1b1f, { roughness: 0.85 });

      // 천장 빔 마운트
      const beam = new T.Mesh(roundedBoxGeo(2.16, 0.13, 0.17, 0.03, 2), steel);
      beam.position.set(0, 2.52, -0.55);
      g.add(beam);
      const flange = new T.Mesh(roundedBoxGeo(2.26, 0.035, 0.24, 0.012, 2), steelDark);
      flange.position.set(0, 2.6, -0.55);
      g.add(flange);
      [-0.86, 0.86].forEach((x) => {
        const bracket = new T.Mesh(roundedBoxGeo(0.12, 0.26, 0.2, 0.02, 2), steelDark);
        bracket.position.set(x, 2.72, -0.55);
        g.add(bracket);
        const bolt1 = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, 0.03, 8), chainMat);
        bolt1.rotation.x = Math.PI / 2;
        bolt1.position.set(x, 2.72, -0.44);
        g.add(bolt1);
      });

      const swing = new T.Group();
      swing.position.set(0, 2.5, -0.55);
      g.add(swing);

      // 카라비너 + 상단 마운트 플레이트
      const plate = new T.Mesh(roundedBoxGeo(0.2, 0.05, 0.16, 0.015, 2), steelDark);
      plate.position.set(0, -0.03, 0);
      swing.add(plate);
      const carab = new T.Mesh(new T.TorusGeometry(0.038, 0.011, 6, 18), chainMat);
      carab.position.set(0, -0.12, 0);
      swing.add(carab);
      const carabGate = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.06, 8), chainMat);
      carabGate.position.set(0.03, -0.12, 0);
      carabGate.rotation.z = 0.2;
      swing.add(carabGate);

      const chainLink = (() => {
        const geo = new T.TorusGeometry(0.019, 0.0058, 5, 10);
        const q = new T.Quaternion();
        return { geo, q };
      })();
      function makeChain(ax, ay, az, bx, by, bz, links) {
        const a = new T.Vector3(ax, ay, az);
        const b = new T.Vector3(bx, by, bz);
        const dir = b.clone().sub(a);
        const len = dir.length();
        dir.normalize();
        const baseQ = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
        const grp = new T.Group();
        for (let i = 0; i < links; i++) {
          const link = new T.Mesh(chainLink.geo, chainMat);
          link.position.copy(a).addScaledVector(dir, (len / links) * (i + 0.5));
          link.quaternion.copy(baseQ);
          if (i % 2) link.rotateZ(Math.PI / 2);
          link.castShadow = true;
          grp.add(link);
        }
        return grp;
      }
      swing.add(makeChain(0, -0.15, 0, 0, -0.62, 0, 9));
      [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(([x, z]) => {
        swing.add(makeChain(0, -0.62, 0, x, -0.8, z, 6));
      });
      const topRing = new T.Mesh(new T.TorusGeometry(0.055, 0.014, 6, 20), chainMat);
      topRing.position.set(0, -0.62, 0);
      topRing.rotation.x = Math.PI / 2;
      swing.add(topRing);

      // 가죽 상단 캡 (체인 연결부)
      const cap = new T.Mesh(new T.CylinderGeometry(0.15, 0.235, 0.1, 24), rubber);
      cap.position.set(0, -0.82, 0);
      swing.add(cap);
      const capRing = new T.Mesh(new T.TorusGeometry(0.17, 0.012, 6, 24), steelDark);
      capRing.rotation.x = Math.PI / 2;
      capRing.position.set(0, -0.77, 0);
      swing.add(capRing);

      // 본체 — 정점을 직접 눌러 팬 흔적을 만드는 변형 가능한 가죽 바디
      const R = 0.27;
      const BH = 1.24;
      const prof = [];
      prof.push(new T.Vector2(0.001, -BH / 2));
      prof.push(new T.Vector2(R * 0.52, -BH / 2 + 0.006));
      prof.push(new T.Vector2(R * 0.88, -BH / 2 + 0.03));
      for (let i = 1; i <= 12; i++) {
        const t = i / 12;
        const bulge = 0.93 + 0.07 * Math.sin(t * Math.PI);
        prof.push(new T.Vector2(R * bulge, -BH / 2 + 0.03 + t * (BH - 0.06)));
      }
      prof.push(new T.Vector2(R * 0.88, BH / 2 - 0.03));
      prof.push(new T.Vector2(R * 0.52, BH / 2 - 0.006));
      prof.push(new T.Vector2(0.001, BH / 2));
      const bagGeo = new T.LatheGeometry(prof, 32);
      const bagBody = new T.Mesh(bagGeo, leather);
      bagBody.position.set(0, -1.44, 0);
      swing.add(bagBody);

      const baseAttr = bagGeo.attributes.position;
      const bagBase = new Float32Array(baseAttr.array.length);
      bagBase.set(baseAttr.array);

      // 상단 가죽 칼라 (체인 연결부)
      const collar = new T.Mesh(new T.CylinderGeometry(0.215, 0.262, 0.14, 28), rubber);
      collar.position.set(0, -0.77, 0);
      swing.add(collar);
      const collarRing = new T.Mesh(new T.TorusGeometry(0.238, 0.012, 6, 28), steelDark);
      collarRing.rotation.x = Math.PI / 2;
      collarRing.position.set(0, -0.84, 0);
      swing.add(collarRing);

      // 바닥 D링 + 스트랩
      const bottomStrap = new T.Mesh(new T.TorusGeometry(0.045, 0.011, 6, 18), steelDark);
      bottomStrap.position.set(0, -2.06, 0);
      bottomStrap.rotation.x = Math.PI / 2;
      swing.add(bottomStrap);

      addShadow(swing);
      g.traverse((n) => {
        if (n.isMesh) n.castShadow = true;
      });
      return {
        id: 'sandbag',
        name: '샌드백',
        group: g,
        swing,
        bagBody,
        bagBase,
        leather,
        rubber,
        chainMat,
        capParts: [cap, capRing, collar, collarRing],
        loose: [],
        dents: [],
        pend: { a: 0, v: 0, b: 0, vb: 0 },
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.29, xMax: 0.29, yMin: 0.5, yMax: 1.62 },
        tagY: 1.82,
        palette: [0xb8322a, 0x1d1e23, 0xf8f4e8, 0xb8c1cc],
        material: 'leather',
      };
    }

    Object.assign(targets, {
      dummy: buildDummy,
      glass: buildGlass,
      monitor: buildMonitor,
      plates: buildPlates,
      printer: buildPrinter,
      phone: buildPhone,
      sandbag: buildSandbag,
    });

    /* ─────────────────────── effects ─────────────────────── */
    const fxGroup = new T.Group();
    scene.add(fxGroup);
    const fx = [];

    const dotTex = (function () {
      const { c, g } = canvas2d(64, 64);
      const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.75)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, 64, 64);
      return texFrom(c);
    })();

    const shardGeo = (function () {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([-0.055, -0.03, 0, 0.06, -0.05, 0.008, 0.015, 0.062, 0], 3));
      geo.computeVertexNormals();
      return geo;
    })();
    const shardGeoB = (function () {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute([-0.04, 0.05, 0.006, 0.05, 0.03, 0, 0.01, -0.06, -0.004], 3));
      geo.computeVertexNormals();
      return geo;
    })();

    /* ── 날카로운 거미줄 균열 텍스처 (굵고 선명한 백색) ── */
    function crackTexture(variant) {
      const SZ = 512;
      const { c, g } = canvas2d(SZ, SZ);
      g.clearRect(0, 0, SZ, SZ);
      const cx = SZ / 2;
      const cy = SZ / 2;
      const holeR = 18 + variant * 2;
      const nRays = 9 + variant;
      const rays = [];
      for (let i = 0; i < nRays; i++) {
        const a = (i / nRays) * Math.PI * 2 + rand(-0.12, 0.12);
        const pts = [];
        let r = holeR;
        let ang = a;
        for (let k = 0; k < 3; k++) {
          r += [62, 52, 44][k] * rand(0.75, 1.25);
          ang += rand(-0.15, 0.18);
          pts.push({ x: cx + Math.cos(ang) * r, y: cy + Math.sin(ang) * r });
        }
        rays.push({ pts, a });
      }
      // 충격부 주변의 은은한 압축 얼룩 (흰 균열이 배경 위에서도 또렷하게)
      const halo = g.createRadialGradient(cx, cy, 10, cx, cy, 200);
      halo.addColorStop(0, 'rgba(96,124,150,0.22)');
      halo.addColorStop(0.45, 'rgba(112,140,166,0.12)');
      halo.addColorStop(1, 'rgba(140,166,190,0)');
      g.fillStyle = halo;
      g.beginPath();
      g.arc(cx, cy, 200, 0, Math.PI * 2);
      g.fill();
      // 유리판이 갈라진 느낌: 방사형 균열 + 고리 균열
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.save();
      g.shadowColor = 'rgba(34,52,72,0.45)';
      g.shadowBlur = 2;
      rays.forEach((ray, ri) => {
        let prev = { x: cx + Math.cos(ray.a) * holeR, y: cy + Math.sin(ray.a) * holeR };
        ray.pts.forEach((p, i) => {
          g.beginPath();
          g.moveTo(prev.x, prev.y);
          g.lineTo(p.x, p.y);
          g.strokeStyle = 'rgba(255,255,255,0.98)';
          g.lineWidth = 7 - i * 2;
          g.stroke();
          g.strokeStyle = 'rgba(74,98,124,0.7)';
          g.lineWidth = 3 - i * 0.6;
          g.stroke();
          // 잔가지
          if (i >= 1) {
            const d = Math.atan2(p.y - prev.y, p.x - prev.x);
            g.beginPath();
            g.moveTo(prev.x + (p.x - prev.x) * 0.55, prev.y + (p.y - prev.y) * 0.55);
            const ba = d + (Math.random() > 0.5 ? 1 : -1) * rand(0.5, 0.9);
            const bl = rand(18, 46);
            g.lineTo(prev.x + (p.x - prev.x) * 0.55 + Math.cos(ba) * bl, prev.y + (p.y - prev.y) * 0.55 + Math.sin(ba) * bl);
            g.lineWidth = 2.6;
            g.strokeStyle = 'rgba(255,255,255,0.85)';
            g.stroke();
          }
          prev = p;
        });
      });
      for (let ring = 0; ring < 3; ring++) {
        g.beginPath();
        rays.forEach((ray, i) => {
          const p = ray.pts[Math.min(ray.pts.length - 1, ring)];
          const nx = cx + (p.x - cx) * rand(0.94, 1.04);
          const ny = cy + (p.y - cy) * rand(0.94, 1.04);
          if (i === 0) g.moveTo(nx, ny);
          else g.lineTo(nx, ny);
        });
        g.closePath();
        g.strokeStyle = `rgba(255,255,255,${0.85 - ring * 0.2})`;
        g.lineWidth = 4.5 - ring;
        g.stroke();
      }
      g.restore();
      // 맞은 구멍
      g.beginPath();
      for (let i = 0; i <= 36; i++) {
        const a = (i / 36) * Math.PI * 2;
        const rr = holeR * (0.62 + Math.sin(a * 4 + variant) * 0.2 + Math.cos(a * 7) * 0.12);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.fillStyle = 'rgba(62,84,104,0.42)';
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,1)';
      g.lineWidth = 5;
      g.stroke();
      const tex = texFrom(c);
      tex.minFilter = T.LinearFilter;
      tex.magFilter = T.LinearFilter;
      tex.generateMipmaps = false;
      tex.userData.shared = true;
      return tex;
    }
    const CRACKS = [crackTexture(0), crackTexture(1), crackTexture(2)];
    const crackMats = CRACKS.map((t) => {
      const m = new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.98, side: T.DoubleSide });
      m.userData.shared = true;
      return m;
    });

    /* ── 액정 번짐(검은 잉크) 텍스처 ── */
    const lcdTex = (function () {
      const SZ = 256;
      const { c, g } = canvas2d(SZ, SZ);
      g.clearRect(0, 0, SZ, SZ);
      for (let i = 0; i < 9; i++) {
        const r = rand(28, 70);
        const x = 128 + rand(-34, 34);
        const y = 128 + rand(-34, 34);
        const gr = g.createRadialGradient(x, y, 2, x, y, r);
        gr.addColorStop(0, 'rgba(6,10,18,0.92)');
        gr.addColorStop(0.62, 'rgba(12,18,32,0.72)');
        gr.addColorStop(1, 'rgba(20,30,55,0)');
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x, y, r, 0, Math.PI * 2);
        g.fill();
      }
      // 보랏빛 번짐 가장자리
      g.strokeStyle = 'rgba(120,80,200,0.25)';
      g.lineWidth = 8;
      g.beginPath();
      g.arc(128, 128, 78, 0, Math.PI * 2);
      g.stroke();
      const tex = texFrom(c);
      tex.userData.shared = true;
      return tex;
    })();
    const lcdMats = [0, 1, 2, 3].map((i) => {
      const m = new T.MeshBasicMaterial({ map: lcdTex, transparent: true, depthWrite: false, opacity: 0.8, color: i % 2 ? 0xbfcaff : 0xffffff });
      m.userData.shared = true;
      return m;
    });

    /* ── RGB 글리치 스캔라인 ── */
    const scanTex = (function () {
      const { c, g } = canvas2d(256, 256);
      g.clearRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 4) {
        g.fillStyle = y % 12 === 0 ? 'rgba(0,255,180,0.35)' : 'rgba(255,0,120,0.22)';
        g.fillRect(0, y, 256, 2);
      }
      for (let i = 0; i < 9; i++) {
        g.fillStyle = pick(['rgba(0,200,255,0.5)', 'rgba(255,60,180,0.45)', 'rgba(255,255,255,0.5)']);
        g.fillRect(rand(0, 120), rand(0, 250), rand(40, 140), rand(2, 7));
      }
      const tex = texFrom(c);
      tex.userData.shared = true;
      return tex;
    })();
    const scanMat = new T.MeshBasicMaterial({ map: scanTex, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
    scanMat.userData.shared = true;

    const planeGeo = new T.PlaneGeometry(1, 1);
    const boxGeo = new T.BoxGeometry(1, 1, 1);
    const crumbGeo = new T.SphereGeometry(1, 7, 5);
    const chipGeo = new T.TetrahedronGeometry(1, 0);
    const matCache = new Map();
    function cached(key, make) {
      let m = matCache.get(key);
      if (!m) {
        m = make();
        m.userData.shared = true;
        matCache.set(key, m);
      }
      return m;
    }

    function addFx(o) {
      if (fx.length > 520) return;
      fx.push(o);
      fxGroup.add(o.obj);
    }

    function puff(pos, n, color, size, spread, life) {
      for (let i = 0; i < n; i++) {
        const m = new T.SpriteMaterial({ map: dotTex, color, transparent: true, opacity: 0.38, depthWrite: false, blending: T.AdditiveBlending });
        const s = new T.Sprite(m);
        s.position.copy(pos);
        s.position.x += rand(-spread, spread);
        s.position.y += rand(-spread, spread);
        s.position.z += rand(-spread * 0.5, spread * 0.5);
        s.scale.setScalar(size * rand(0.6, 1.2));
        addFx({
          obj: s,
          vel: new T.Vector3(rand(-0.5, 0.5), rand(0.1, 0.8), rand(-0.3, 0.3)),
          life: life || rand(0.35, 0.7),
          age: 0,
          grow: rand(0.6, 1.4),
          type: 'puff',
        });
      }
    }

    function sparks(pos, n, color, power) {
      for (let i = 0; i < n; i++) {
        const m = new T.SpriteMaterial({ map: dotTex, color, transparent: true, opacity: 1, depthWrite: false, blending: T.AdditiveBlending });
        const s = new T.Sprite(m);
        s.position.copy(pos);
        s.scale.setScalar(rand(0.012, 0.03) * (power ? 1.4 : 1));
        const a = rand(0, Math.PI * 2);
        const sp = rand(0.8, 2.6) * (power ? 1.5 : 1);
        addFx({
          obj: s,
          vel: new T.Vector3(Math.cos(a) * sp, Math.sin(a) * sp * 0.9 + rand(0.4, 1.4), rand(0.2, 1.4)),
          grav: -6,
          life: rand(0.22, 0.55),
          age: 0,
          type: 'spark',
        });
      }
    }

    function confetti(pos, n, colors) {
      const cols = colors || [0xffd23f, 0xff8fa8, 0x8fd8cf, 0xa9c4ff, 0xffc98a];
      for (let i = 0; i < n; i++) {
        const col = pick(cols);
        const m = cached('conf' + col, () => new T.MeshBasicMaterial({ color: col, side: T.DoubleSide, transparent: true }));
        const mesh = new T.Mesh(planeGeo, m);
        mesh.scale.set(rand(0.035, 0.07), rand(0.05, 0.1), 1);
        mesh.position.copy(pos);
        mesh.position.x += rand(-0.15, 0.15);
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.6, 2.2), rand(1.4, 3.4), rand(-0.4, 1.6)),
          rot: new T.Vector3(rand(-8, 8), rand(-8, 8), rand(-8, 8)),
          grav: -5.6,
          life: rand(1.2, 2.2),
          age: 0,
          type: 'flap',
          bounce: 0.3,
        });
      }
    }

    function shards(pos, colors, n, power) {
      for (let i = 0; i < n; i++) {
        const col = pick(colors);
        const m = cached('shard' + col, () =>
          new T.MeshStandardMaterial({
            color: col,
            transparent: true,
            opacity: 0.9,
            roughness: 0.06,
            metalness: 0.3,
            emissive: 0xbfeaff,
            emissiveIntensity: 0.38,
            envMapIntensity: 2.6,
            side: T.DoubleSide,
            depthWrite: false,
          })
        );
        const mesh = new T.Mesh(i % 2 ? shardGeoB : shardGeo, m);
        const s = rand(0.45, 1.2) * (power ? 1.3 : 1);
        mesh.scale.setScalar(s);
        mesh.position.copy(pos);
        mesh.position.x += rand(-0.2, 0.2);
        mesh.position.y += rand(-0.2, 0.2);
        mesh.position.z += rand(-0.08, 0.16);
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.5, 2.4), rand(0.6, 3.2), rand(-0.5, 1.2)),
          rot: new T.Vector3(rand(-12, 12), rand(-12, 12), rand(-12, 12)),
          grav: -7.5,
          life: rand(2.2, 4.2),
          age: 0,
          type: 'shard',
          bounce: 0.42,
        });
      }
    }

    /* ── 유리 대폭발: 수백 개 3D 파편 + 반짝임 ── */
    function glassBurst(pos, colors, n) {
      const total = n || 190;
      for (let i = 0; i < total; i++) {
        const col = pick(colors);
        const m = cached('shard' + col, () =>
          new T.MeshStandardMaterial({
            color: col,
            transparent: true,
            opacity: 0.9,
            roughness: 0.06,
            metalness: 0.3,
            emissive: 0xbfeaff,
            emissiveIntensity: 0.38,
            envMapIntensity: 2.6,
            side: T.DoubleSide,
            depthWrite: false,
          })
        );
        const mesh = new T.Mesh(i % 2 ? shardGeoB : shardGeo, m);
        const big = Math.random() < 0.22;
        mesh.scale.setScalar(big ? rand(1.1, 2.1) : rand(0.28, 0.95));
        // 패널 전체에 흩어놓고 바깥으로 터짐
        const ox = rand(-0.62, 0.62);
        const oy = rand(-0.6, 0.62);
        mesh.position.set(pos.x + ox, pos.y + oy, pos.z + rand(0, 0.05));
        const a = rand(0, Math.PI * 2);
        const out = rand(0.2, 1.6);
        addFx({
          obj: mesh,
          vel: new T.Vector3(
            Math.cos(a) * out + ox * 1.5,
            rand(-0.4, 1.8) + oy * 1.2,
            rand(0.8, 3.4)
          ),
          rot: new T.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)),
          grav: -8.5,
          life: rand(2.4, 4.8),
          age: 0,
          type: 'shard',
          bounce: 0.34,
        });
      }
    }

    /* ── 유리 가루 / 파편 부스러기 ── */
    function glassDust(pos, normal, n, power) {
      const nn = (normal || new T.Vector3(0, 0, 1)).clone().normalize();
      for (let i = 0; i < n; i++) {
        const m = new T.SpriteMaterial({
          map: dotTex,
          color: pick([0xffffff, 0xdff6ff, 0xbfe9ff]),
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: T.AdditiveBlending,
        });
        const s = new T.Sprite(m);
        s.position.copy(pos);
        s.scale.setScalar(rand(0.008, 0.026) * (power ? 1.4 : 1));
        const a = rand(0, Math.PI * 2);
        const sp = rand(0.9, 3.2) * (power ? 1.3 : 1);
        addFx({
          obj: s,
          vel: new T.Vector3(Math.cos(a) * sp + nn.x * 1.2, Math.sin(a) * sp + rand(0.3, 1.6), rand(0.6, 2.4)),
          grav: -7,
          life: rand(0.25, 0.65),
          age: 0,
          type: 'spark',
        });
      }
      for (let i = 0; i < Math.max(4, n * 0.45); i++) {
        const col = pick([0xe8fbff, 0xffffff, 0xcdeefb]);
        const m = cached('shard' + col, () =>
          new T.MeshStandardMaterial({
            color: col,
            transparent: true,
            opacity: 0.8,
            roughness: 0.06,
            metalness: 0.3,
            emissive: 0x9fe0ff,
            emissiveIntensity: 0.3,
            side: T.DoubleSide,
            depthWrite: false,
          })
        );
        const mesh = new T.Mesh(i % 2 ? shardGeoB : shardGeo, m);
        mesh.scale.setScalar(rand(0.16, 0.5));
        mesh.position.copy(pos);
        mesh.position.addScaledVector(nn, 0.03);
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.3, 1.6) + nn.x * 0.9, Math.sin(a) * rand(0.3, 1.5) + 0.5, rand(0.4, 1.6)),
          rot: new T.Vector3(rand(-16, 16), rand(-16, 16), rand(-16, 16)),
          grav: -9,
          life: rand(0.7, 1.6),
          age: 0,
          type: 'shard',
          bounce: 0.4,
        });
      }
    }

    /* ── 가죽/초크 먼지 ── */
    function dust(pos, normal, n, power) {
      const nn = (normal || new T.Vector3(0, 0, 1)).clone().normalize();
      for (let i = 0; i < n; i++) {
        const m = new T.SpriteMaterial({
          map: dotTex,
          color: pick([0xe3d3b4, 0xcdbb9c, 0xf0e4cd, 0xbfae90]),
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: T.NormalBlending,
        });
        const s = new T.Sprite(m);
        s.position.copy(pos);
        s.position.addScaledVector(nn, 0.05);
        s.scale.setScalar(rand(0.11, 0.3) * (power ? 1.35 : 1));
        addFx({
          obj: s,
          vel: new T.Vector3(nn.x * rand(0.5, 1.8) + rand(-0.35, 0.35), nn.y * rand(0.4, 1.2) + rand(0.2, 0.9), nn.z * rand(0.6, 2.0)),
          life: rand(0.5, 1.05),
          age: 0,
          grow: rand(0.5, 1.3),
          type: 'dust',
        });
      }
    }

    /* ── 전기 스파크 아크 ── */
    function sparkArc(pos, normal, color) {
      const pts = [];
      const nn = (normal || new T.Vector3(0, 0, 1)).clone().normalize();
      let p = pos.clone().addScaledVector(nn, 0.03);
      for (let i = 0; i < 7; i++) {
        const q = p.clone().add(new T.Vector3(rand(-0.09, 0.09), rand(-0.09, 0.09), rand(0.0, 0.06)));
        pts.push(p.x, p.y, p.z, q.x, q.y, q.z);
        p = q;
      }
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
      const mesh = new T.LineSegments(geo, new T.LineBasicMaterial({ color, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false }));
      addFx({ obj: mesh, life: rand(0.1, 0.22), age: 0, type: 'arc' });
    }

    function fragments(pos, colorsTint, n) {
      for (let i = 0; i < n; i++) {
        const col = pick(colorsTint);
        const m = cached('frag' + col, () => mat(col, { roughness: 0.8 }));
        const mesh = new T.Mesh(boxGeo, m);
        mesh.scale.set(rand(0.03, 0.1), rand(0.03, 0.09), rand(0.02, 0.06));
        mesh.position.copy(pos);
        mesh.position.x += rand(-0.2, 0.2);
        mesh.position.y += rand(-0.2, 0.25);
        mesh.castShadow = true;
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.4, 2.4), rand(0.6, 3), rand(0.2, 1.4)),
          rot: new T.Vector3(rand(-10, 10), rand(-10, 10), rand(-10, 10)),
          grav: -8,
          life: rand(1.8, 3.2),
          age: 0,
          type: 'frag',
          bounce: 0.32,
        });
      }
    }

    function ringWave(pos, normal, color, radius, width) {
      const g = new T.RingGeometry(0.86, 1, 40);
      const m = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending });
      const mesh = new T.Mesh(g, m);
      mesh.position.copy(pos);
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), normal.clone().normalize());
      mesh.position.addScaledVector(normal.clone().normalize(), 0.02);
      mesh.scale.setScalar(0.03);
      addFx({ obj: mesh, type: 'ring', life: 0.46, age: 0, to: radius, width: width || 1 });
    }

    function flash(pos, color, size, life) {
      const m = new T.SpriteMaterial({ map: dotTex, color: color || 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, blending: T.AdditiveBlending });
      const sp = new T.Sprite(m);
      sp.position.copy(pos);
      sp.scale.setScalar((size || 1.2) * 1.4);
      addFx({ obj: sp, life: life || 0.18, age: 0, type: 'flash' });
    }

    /* ── 연기 (동그라미 파편 대신 쓰는 부드러운 검뎅이) ── */
    function smoke(pos, n, color, size, life) {
      for (let i = 0; i < n; i++) {
        const m = new T.SpriteMaterial({
          map: dotTex,
          color: color || 0x6d7178,
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          blending: T.NormalBlending,
        });
        const s = new T.Sprite(m);
        s.position.copy(pos);
        s.position.x += rand(-0.1, 0.1);
        s.position.y += rand(-0.08, 0.1);
        s.scale.setScalar(rand(size || 0.1, (size || 0.1) * 2.1));
        addFx({
          obj: s,
          vel: new T.Vector3(rand(-0.22, 0.22), rand(0.16, 0.55), rand(-0.1, 0.35)),
          life: rand((life || 1.1) * 0.7, (life || 1.1) * 1.35),
          age: 0,
          grow: rand(0.16, 0.42),
          type: 'smoke',
        });
      }
    }

    /* ── 복합기 속 A4 용지: 결재/보고서가 적힌 종이 뭉치 ── */
    let paperMatsCache = null;
    function paperMats() {
      if (paperMatsCache) return paperMatsCache;
      paperMatsCache = ['결재', '보고서', '예산안'].map((label, idx) => {
        const { c, g } = canvas2d(420, 594);
        g.fillStyle = '#ffffff';
        g.fillRect(0, 0, 420, 594);
        g.fillStyle = idx === 1 ? '#1b3a6b' : '#23262c';
        g.font = `800 32px ${KFONT}`;
        g.textAlign = 'left';
        g.fillText(label, 40, 72);
        g.fillStyle = '#b8c2cf';
        g.fillRect(40, 92, 250, 3);
        for (let i = 0; i < 15; i++) {
          g.fillStyle = i % 5 === 0 ? '#c9d3de' : '#dfe6ee';
          g.fillRect(40, 130 + i * 27, rand(150, 330), 7);
        }
        // 결재 사각 도장
        g.strokeStyle = idx === 2 ? '#d0574d' : '#8fa0b4';
        g.lineWidth = 4;
        g.strokeRect(292, 44, 92, 40);
        g.fillStyle = idx === 2 ? '#d0574d' : '#8fa0b4';
        g.font = `700 22px ${KFONT}`;
        g.textAlign = 'center';
        g.fillText('결재', 338, 74);
        g.strokeStyle = '#e2e8f0';
        g.lineWidth = 2;
        g.strokeRect(1, 1, 418, 592);
        const tex = texFrom(c);
        tex.userData.shared = true;
        const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.94, metalness: 0, side: T.DoubleSide });
        m.userData.shared = true;
        return m;
      });
      return paperMatsCache;
    }

    function paperBurst(pos, n, spread) {
      const mats = paperMats();
      const sd = spread || 0.18;
      for (let i = 0; i < n; i++) {
        const mesh = new T.Mesh(planeGeo, pick(mats));
        mesh.scale.set(0.21 * rand(0.88, 1.04), 0.297 * rand(0.88, 1.04), 1);
        mesh.position.set(pos.x + rand(-sd, sd), pos.y + rand(-sd * 0.7, sd), pos.z + rand(-sd * 0.5, sd));
        mesh.rotation.set(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6));
        addFx({
          obj: mesh,
          vel: new T.Vector3(rand(-1.5, 1.5), rand(0.9, 3.1), rand(-0.2, 2.2)),
          rot: new T.Vector3(rand(-6, 6), rand(-6, 6), rand(-6, 6)),
          grav: -1.85,
          life: rand(2.8, 4.8),
          age: 0,
          type: 'flap',
          bounce: 0.12,
        });
      }
    }

    /* ── 도자기 조각: 접시 곡면을 그대로 잘라낸 파편 ── */
    const CERAMIC_COLS = [0xfffdf6, 0xf4f0e6, 0x9fc8e8, 0x7cb0d8, 0xe7f0f8, 0xd9d2c4, 0xbfd9ea];
    function ceramicShards(pos, profile, n, power, sizeScale) {
      if (!profile || !profile.length) return;
      for (let i = 0; i < n; i++) {
        const start = rand(0, Math.PI * 2);
        const span = rand(0.4, 1.2);
        const geo = new T.LatheGeometry(profile, 4, start, span);
        const col = pick(CERAMIC_COLS);
        const m = cached('cer' + col, () =>
          new T.MeshStandardMaterial({ color: col, roughness: 0.2, metalness: 0.04, envMapIntensity: 1.5, side: T.DoubleSide })
        );
        const mesh = new T.Mesh(geo, m);
        mesh.castShadow = true;
        // 파편 폭이 일정하게 보이도록 스팬에 반비례해 크기를 잡는다
        const wantW = rand(0.06, 0.15) * (sizeScale || 1) * (power ? 1.08 : 1);
        mesh.scale.setScalar(clamp(wantW / (0.33 * span), 0.12, 0.75));
        mesh.position.set(pos.x + rand(-0.13, 0.13), pos.y + rand(-0.17, 0.13), pos.z + rand(-0.07, 0.09));
        mesh.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.5, 2.2), rand(0.5, 2.7), rand(-0.2, 1.5)),
          rot: new T.Vector3(rand(-10, 10), rand(-10, 10), rand(-10, 10)),
          grav: -8.6,
          life: rand(2.2, 4.2),
          age: 0,
          type: 'shard',
          bounce: 0.36,
        });
      }
    }

    /* ── 잘게 부서진 알갱이: 스펀지·모래·토너·플라스틱 부스러기 ── */
    function crumbs(pos, n, colors, size, spread, power) {
      const sd = spread || 0.14;
      for (let i = 0; i < n; i++) {
        const col = pick(colors);
        const m = cached('crumb' + col, () => mat(col, { roughness: 0.92 }));
        const mesh = new T.Mesh(crumbGeo, m);
        mesh.scale.setScalar(rand(size * 0.5, size) * (power ? 1.15 : 1));
        mesh.position.set(pos.x + rand(-sd, sd), pos.y + rand(-sd, sd), pos.z + rand(-sd * 0.6, sd * 0.9));
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.4, 1.9), rand(0.6, 2.6), rand(0.1, 1.4)),
          rot: new T.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
          grav: -8.2,
          life: rand(1.9, 3.4),
          age: 0,
          type: 'frag',
          bounce: 0.3,
        });
      }
    }

    /* ── 판유리 폭발: 좁은 사각 패널을 따라 터지는 유리 파편 ── */
    function paneBurst(center, w, h, colors, n) {
      for (let i = 0; i < n; i++) {
        const col = pick(colors);
        const m = cached('shard' + col, () =>
          new T.MeshStandardMaterial({
            color: col,
            transparent: true,
            opacity: 0.92,
            roughness: 0.06,
            metalness: 0.3,
            emissive: 0xbfeaff,
            emissiveIntensity: 0.3,
            envMapIntensity: 2.6,
            side: T.DoubleSide,
            depthWrite: false,
          })
        );
        const mesh = new T.Mesh(i % 2 ? shardGeoB : shardGeo, m);
        const ox = rand(-w / 2, w / 2);
        const oy = rand(-h / 2, h / 2);
        mesh.scale.setScalar(rand(0.35, 1.15));
        mesh.position.set(center.x + ox, center.y + oy, center.z + rand(0, 0.03));
        addFx({
          obj: mesh,
          vel: new T.Vector3(ox * 2.4 + rand(-0.5, 0.5), oy * 1.6 + rand(-0.4, 0.9), rand(0.5, 2.6)),
          rot: new T.Vector3(rand(-14, 14), rand(-14, 14), rand(-14, 14)),
          grav: -8.6,
          life: rand(1.9, 3.6),
          age: 0,
          type: 'shard',
          bounce: 0.34,
        });
      }
    }

    /* ── 샌드백에서 뜯겨 나간 가죽 조각 ── */
    const PATCH_PROFILE = [
      new T.Vector2(0.19, -0.11),
      new T.Vector2(0.243, -0.045),
      new T.Vector2(0.258, 0.02),
      new T.Vector2(0.232, 0.095),
    ];
    function leatherPatches(pos, n, power) {
      const cols = [0x9c241b, 0x7d1a13, 0xb8322a, 0xc2432e];
      for (let i = 0; i < n; i++) {
        const start = rand(0, Math.PI * 2);
        const geo = new T.LatheGeometry(PATCH_PROFILE, 3, start, rand(0.4, 1.3));
        const col = pick(cols);
        const m = cached('patch' + col, () =>
          new T.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: 0.02, side: T.DoubleSide })
        );
        const mesh = new T.Mesh(geo, m);
        mesh.scale.setScalar(rand(0.45, 0.95) * (power ? 1.06 : 1));
        mesh.position.set(pos.x + rand(-0.16, 0.16), pos.y + rand(-0.2, 0.16), pos.z + rand(-0.06, 0.1));
        mesh.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3));
        const a = rand(0, Math.PI * 2);
        addFx({
          obj: mesh,
          vel: new T.Vector3(Math.cos(a) * rand(0.6, 2.3), rand(0.4, 2.4), rand(0, 1.5)),
          rot: new T.Vector3(rand(-9, 9), rand(-9, 9), rand(-9, 9)),
          grav: -8.8,
          life: rand(2.2, 4.0),
          age: 0,
          type: 'shard',
          bounce: 0.3,
        });
      }
    }

    /* ── 대상 그룹 안에서 실제로 떨어져 나가는 부품(뚜껑·트레이·상판) ── */
    function looseAdd(t, obj, opt) {
      if (!obj) return;
      if (!t.loose) t.loose = [];
      t.loose.push({
        obj,
        vel: (opt && opt.vel) || new T.Vector3(0, 0, 0),
        spin: (opt && opt.spin) || new T.Vector3(0, 0, 0),
        grav: opt && opt.grav != null ? opt.grav : -11,
        floor: opt && opt.floor != null ? opt.floor : 0.035,
        bounce: opt && opt.bounce != null ? opt.bounce : 0.26,
        drag: opt && opt.drag != null ? opt.drag : 0.25,
        rest: 0,
      });
    }

    function updateLoose(t, dt) {
      const list = t.loose;
      if (!list || !list.length) return;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.rest > 0.6) continue;
        p.vel.y += p.grav * dt;
        p.vel.x *= 1 - p.drag * dt;
        p.vel.z *= 1 - p.drag * dt;
        p.obj.position.addScaledVector(p.vel, dt);
        p.obj.rotation.x += p.spin.x * dt;
        p.obj.rotation.y += p.spin.y * dt;
        p.obj.rotation.z += p.spin.z * dt;
        if (p.obj.position.y < p.floor) {
          p.obj.position.y = p.floor;
          p.vel.y = Math.abs(p.vel.y) * p.bounce;
          p.vel.x *= 0.6;
          p.vel.z *= 0.6;
          p.spin.multiplyScalar(0.42);
          if (Math.abs(p.vel.y) < 0.34) {
            p.vel.y = 0;
            p.rest += dt;
          }
        }
      }
    }

    function updateFx(dt) {
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i];
        f.age += dt;
        if (f.age >= f.life) {
          fxGroup.remove(f.obj);
          if (f.obj.material) {
            const mm = Array.isArray(f.obj.material) ? f.obj.material : [f.obj.material];
            mm.forEach((m) => {
              if (m.userData && m.userData.shared) return;
              if (m.map && m.map !== dotTex) m.map.dispose();
              m.dispose();
            });
          }
          if (!f.keep && f.obj.geometry && f.obj.geometry !== shardGeo && f.obj.geometry !== shardGeoB && f.obj.geometry !== planeGeo && f.obj.geometry !== boxGeo && f.obj.geometry !== crumbGeo && f.obj.geometry !== chipGeo) f.obj.geometry.dispose();
          fx.splice(i, 1);
          continue;
        }
        const k = f.age / f.life;
        if (f.type === 'ring') {
          const e = easeOut(k);
          f.obj.scale.setScalar(lerp(0.04, f.to, e));
          f.obj.material.opacity = 0.34 * (1 - k) * (1 - k);
          continue;
        }
        if (f.vel) {
          f.vel.y += (f.grav || 0) * dt;
          f.obj.position.addScaledVector(f.vel, dt);
        }
        if (f.rot) {
          f.obj.rotation.x += f.rot.x * dt;
          f.obj.rotation.y += f.rot.y * dt;
          f.obj.rotation.z += f.rot.z * dt;
        }
        if (f.bounce != null && f.obj.position.y < 0.03) {
          f.obj.position.y = 0.03;
          f.vel.y = Math.abs(f.vel.y) * f.bounce;
          f.vel.x *= 0.7;
          f.vel.z *= 0.7;
          f.rot.multiplyScalar(0.6);
          if (Math.abs(f.vel.y) < 0.4) f.vel.y = 0;
        }
        if (f.type === 'puff') {
          f.obj.material.opacity = 0.55 * (1 - k) * (1 - k);
          f.obj.scale.setScalar(f.obj.scale.x + f.grow * dt);
        } else if (f.type === 'dust') {
          f.obj.material.opacity = 0.9 * (1 - k) * (1 - k * 0.4);
          f.obj.scale.setScalar(f.obj.scale.x + f.grow * dt);
        } else if (f.type === 'smoke') {
          f.obj.material.opacity = 0.42 * (1 - k) * (1 - k * 0.55);
          f.obj.scale.setScalar(f.obj.scale.x + f.grow * dt);
        } else if (f.type === 'arc') {
          f.obj.material.opacity = Math.random() > 0.4 ? 1 - k : 0.15;
        } else if (f.type === 'flash') {
          f.obj.material.opacity = 0.7 * Math.pow(1 - k, 1.8);
          f.obj.scale.setScalar(f.obj.scale.x * (1 + dt * 1.6));
        } else if (f.type === 'spark') {
          f.obj.material.opacity = Math.max(0, 1 - k * 1.4);
          f.obj.scale.multiplyScalar(1 - dt * 0.8);
        } else if (f.type === 'shard' || f.type === 'flap' || f.type === 'frag' || f.type === 'prop') {
          if (k > 0.78) f.obj.scale.multiplyScalar(Math.max(0, 1 - dt * 3.2));
        }
      }
    }

    /* ─────────────────────── hands + weapons ─────────────────────── */
    const skinMat = mat(0xf6c39c, { roughness: 0.58 });
    const gloveMat = mat(0xfff6e8, { roughness: 0.72 });
    const sleeveMat = mat(0xf0dfc6, { roughness: 0.94 });
    const cuffMat = mat(0xfff0d2, { roughness: 0.9 });
    const knuckleMat = mat(0xf0dcc0, { roughness: 0.8 });

    function buildArm(side) {
      const g = new T.Group();
      const sgn = side === 'left' ? -1 : 1;

      // forearm: a soft sweater sleeve receding to the lower corner of the screen
      const dir = new T.Vector3(sgn * 0.42, -0.66, 0.62).normalize();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);

      const sleeve = new T.Mesh(new T.CapsuleGeometry(0.075, 0.44, 8, 16), sleeveMat);
      sleeve.quaternion.copy(q);
      sleeve.position.copy(dir).multiplyScalar(0.3);
      g.add(sleeve);

      const cuff = new T.Mesh(new T.TorusGeometry(0.076, 0.02, 8, 22), cuffMat);
      cuff.quaternion.copy(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir));
      cuff.position.copy(dir).multiplyScalar(0.085);
      g.add(cuff);

      const wrist = new T.Mesh(new T.CylinderGeometry(0.062, 0.066, 0.08, 14), skinMat);
      wrist.quaternion.copy(q);
      wrist.position.copy(dir).multiplyScalar(0.02);
      wrist.userData.skin = true;
      g.add(wrist);

      const palm = new T.Mesh(roundedBoxGeo(0.16, 0.105, 0.175, 0.05, 3), skinMat);
      palm.position.set(0, 0.004, -0.055);
      palm.rotation.set(-0.16, sgn * 0.1, sgn * -0.12);
      palm.userData.skin = true;
      g.add(palm);

      const fingers = [];
      for (let i = 0; i < 4; i++) {
        const f = new T.Mesh(new T.CapsuleGeometry(0.026, 0.075, 4, 10), skinMat);
        f.position.set((i - 1.5) * 0.038, 0.012, -0.128);
        f.rotation.x = 1.35;
        f.rotation.z = (i - 1.5) * 0.05;
        f.userData.skin = true;
        g.add(f);
        fingers.push(f);
      }
      const thumb = new T.Mesh(new T.CapsuleGeometry(0.028, 0.06, 4, 10), skinMat);
      thumb.position.set(sgn * -0.088, 0.05, -0.05);
      thumb.rotation.set(0.85, 0, sgn * 0.7);
      thumb.userData.skin = true;
      g.add(thumb);

      const pad = new T.Mesh(roundedBoxGeo(0.132, 0.042, 0.11, 0.022, 2), knuckleMat);
      pad.position.set(0, 0.058, -0.075);
      pad.visible = false;
      pad.userData.knuckle = true;
      g.add(pad);

      g.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = false;
          n.receiveShadow = false;
        }
      });
      return { group: g, fingers, thumb, palm, pad, side };
    }

    const rightArm = buildArm('right');
    const leftArm = buildArm('left');
    rightArm.group.position.set(0, 0, 0);
    leftArm.group.position.set(-0.36, -0.14, 0.14);
    leftArm.group.rotation.set(0.15, -0.4, 0.35);
    rig.add(rightArm.group);
    rig.add(leftArm.group);
    rig.scale.setScalar(0.9);

    /* weapons */
    const weapons = {};

    function woodMat() {
      return mat(0xe0b184, { roughness: 0.6, metalness: 0.02 });
    }

    function buildBat() {
      const g = new T.Group();
      const profile = [
        new T.Vector2(0.001, -0.045),
        new T.Vector2(0.052, -0.04),
        new T.Vector2(0.055, -0.015),
        new T.Vector2(0.038, 0.01),
        new T.Vector2(0.028, 0.03),
        new T.Vector2(0.029, 0.2),
        new T.Vector2(0.033, 0.32),
        new T.Vector2(0.052, 0.45),
        new T.Vector2(0.062, 0.56),
        new T.Vector2(0.06, 0.82),
        new T.Vector2(0.048, 0.9),
        new T.Vector2(0.02, 0.93),
        new T.Vector2(0.001, 0.935),
      ];
      const bat = new T.Mesh(new T.LatheGeometry(profile, 24), woodMat());
      bat.position.y = 0.02;
      g.add(bat);
      const grip = new T.Mesh(new T.CylinderGeometry(0.034, 0.034, 0.16, 18), mat(0x2f3a4c, { roughness: 0.9 }));
      grip.position.y = 0.1;
      g.add(grip);
      for (let i = 0; i < 5; i++) {
        const t = new T.Mesh(new T.TorusGeometry(0.035, 0.004, 6, 18), mat(0x455267, { roughness: 0.85 }));
        t.rotation.x = Math.PI / 2;
        t.position.y = 0.035 + i * 0.032;
        g.add(t);
      }
      const ring = new T.Mesh(new T.TorusGeometry(0.034, 0.006, 6, 18), mat(0xf2b544, { roughness: 0.4, metalness: 0.4 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.185;
      g.add(ring);
      return g;
    }

    function buildHammer() {
      const g = new T.Group();
      const handle = new T.Mesh(new T.CylinderGeometry(0.03, 0.036, 0.78, 16), woodMat());
      handle.position.y = 0.3;
      g.add(handle);
      const grip = new T.Mesh(new T.CylinderGeometry(0.038, 0.038, 0.24, 16), mat(0x374253, { roughness: 0.9 }));
      grip.position.y = 0.16;
      g.add(grip);
      const head = new T.Mesh(roundedBoxGeo(0.36, 0.19, 0.19, 0.055, 3), mat(0x9aa6b4, { metalness: 0.78, roughness: 0.28 }));
      head.position.y = 0.72;
      head.rotation.z = 0.02;
      g.add(head);
      const face = new T.Mesh(roundedBoxGeo(0.075, 0.175, 0.175, 0.035, 2), mat(0xc3ccd6, { metalness: 0.85, roughness: 0.22 }));
      face.position.set(0.185, 0.72, 0);
      g.add(face);
      const band = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.05, 14), mat(0x6d5a48, { roughness: 0.7 }));
      band.position.y = 0.62;
      g.add(band);
      return g;
    }

    function buildGlove() {
      const g = new T.Group();
      const shell = new T.Mesh(new T.SphereGeometry(0.16, 24, 18), mat(0xd8443f, { roughness: 0.55 }));
      shell.scale.set(1.0, 0.95, 1.15);
      shell.position.set(0, 0.01, -0.09);
      g.add(shell);
      const knuck = new T.Mesh(roundedBoxGeo(0.22, 0.1, 0.1, 0.045, 2), mat(0xc23a36, { roughness: 0.5 }));
      knuck.position.set(0, 0.075, -0.15);
      g.add(knuck);
      const thumb = new T.Mesh(new T.CapsuleGeometry(0.05, 0.09, 5, 12), mat(0xd8443f, { roughness: 0.55 }));
      thumb.position.set(-0.13, -0.02, -0.06);
      thumb.rotation.set(0.5, 0, -0.7);
      g.add(thumb);
      const cuff = new T.Mesh(new T.CylinderGeometry(0.105, 0.115, 0.09, 18), mat(0xf6efe2, { roughness: 0.8 }));
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0, 0.09);
      g.add(cuff);
      const lace = new T.Mesh(new T.TorusGeometry(0.105, 0.008, 6, 20), mat(0xfff8ec, { roughness: 0.7 }));
      lace.rotation.x = Math.PI / 2;
      lace.position.set(0, 0, 0.05);
      g.add(lace);
      return g;
    }

    function buildPan() {
      const g = new T.Group();
      const handle = new T.Mesh(new T.CylinderGeometry(0.026, 0.03, 0.42, 14), mat(0x2f3540, { roughness: 0.6, metalness: 0.3 }));
      handle.position.y = 0.21;
      g.add(handle);
      const grip = new T.Mesh(new T.CylinderGeometry(0.036, 0.036, 0.16, 14), mat(0x4a3626, { roughness: 0.85 }));
      grip.position.y = 0.09;
      g.add(grip);
      const pan = new T.Group();
      pan.position.y = 0.46;
      pan.rotation.x = Math.PI / 2;
      const body = new T.Mesh(new T.CylinderGeometry(0.29, 0.25, 0.07, 32), mat(0x3b4048, { roughness: 0.45, metalness: 0.55 }));
      pan.add(body);
      const inner = new T.Mesh(new T.CircleGeometry(0.255, 32), mat(0x2b3038, { roughness: 0.35, metalness: 0.6 }));
      inner.rotation.x = -Math.PI / 2;
      inner.position.y = 0.037;
      pan.add(inner);
      const rim = new T.Mesh(new T.TorusGeometry(0.278, 0.018, 8, 40), mat(0x606a76, { metalness: 0.7, roughness: 0.3 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.036;
      pan.add(rim);
      g.add(pan);
      const joint = new T.Mesh(new T.SphereGeometry(0.045, 12, 10), mat(0x555f6b, { metalness: 0.7, roughness: 0.3 }));
      joint.position.y = 0.45;
      g.add(joint);
      return g;
    }

    function buildGolf() {
      const g = new T.Group();
      const steel = mat(0xc6cedb, { metalness: 0.9, roughness: 0.18, envMapIntensity: 1.6 });
      const rubber = mat(0x1f2228, { roughness: 0.92 });

      /* 그립은 손이 잡는 아래쪽 (y 0 ~ 0.30) */
      const butt = new T.Mesh(new T.CylinderGeometry(0.03, 0.028, 0.03, 16), mat(0x111318, { roughness: 0.8 }));
      butt.position.y = 0.015;
      g.add(butt);
      const grip = new T.Mesh(new T.CylinderGeometry(0.028, 0.023, 0.3, 16), rubber);
      grip.position.y = 0.16;
      g.add(grip);
      for (let i = 0; i < 7; i++) {
        const wrap = new T.Mesh(new T.TorusGeometry(0.0285, 0.0035, 6, 16), mat(0x353b45, { roughness: 0.95 }));
        wrap.rotation.x = Math.PI / 2;
        wrap.position.y = 0.045 + i * 0.036;
        g.add(wrap);
      }
      const ring = new T.Mesh(new T.TorusGeometry(0.0275, 0.005, 6, 18), mat(0xf2b544, { roughness: 0.45, metalness: 0.35 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.305;
      g.add(ring);

      /* 샤프트는 그립 위에서 헤드까지 이어진다 */
      const shaft = new T.Mesh(new T.CylinderGeometry(0.0095, 0.0145, 0.64, 12), steel);
      shaft.position.y = 0.625;
      g.add(shaft);
      /* 페룰(호즐) */
      const ferrule = new T.Mesh(new T.CylinderGeometry(0.016, 0.019, 0.05, 12), mat(0x1a1c21, { roughness: 0.6 }));
      ferrule.position.y = 0.955;
      g.add(ferrule);

      /* 드라이버 헤드는 반대쪽 끝(타격단) */
      const head = new T.Group();
      head.position.set(0.05, 1.0, -0.01);
      head.rotation.set(0.05, 0, 0.06);
      const crownMat = mat(0x24395e, { metalness: 0.72, roughness: 0.22, envMapIntensity: 1.6 });
      const crown = new T.Mesh(new T.SphereGeometry(0.085, 22, 16), crownMat);
      crown.scale.set(1.62, 0.82, 1.2);
      head.add(crown);
      const sole = new T.Mesh(roundedBoxGeo(0.24, 0.03, 0.13, 0.014, 2), mat(0xa8b2c0, { metalness: 0.9, roughness: 0.28 }));
      sole.position.set(0.01, -0.052, 0.006);
      head.add(sole);
      const face = new T.Mesh(roundedBoxGeo(0.185, 0.085, 0.022, 0.012, 2), mat(0xd7dee8, { metalness: 0.92, roughness: 0.16 }));
      face.position.set(0.01, -0.002, 0.098);
      face.rotation.y = 0.1;
      head.add(face);
      const stripe = new T.Mesh(roundedBoxGeo(0.16, 0.014, 0.03, 0.007, 2), mat(0xf2f5fa, { roughness: 0.4 }));
      stripe.position.set(0.01, 0.05, 0.03);
      head.add(stripe);
      g.add(head);
      return g;
    }

    const weaponMount = new T.Group();
    rightArm.group.add(weaponMount);
    const WEAPON_MOUNT = {
      bat: { pos: [0, 0.02, -0.04], rot: [-0.4, -0.02, -0.34], scale: 0.85 },
      hammer: { pos: [0, 0.02, -0.04], rot: [-0.34, -0.01, -0.3], scale: 0.82 },
      glove: { pos: [0, 0.0, 0.02], rot: [-0.15, 0, 0], scale: 1 },
      pan: { pos: [0, 0.02, -0.04], rot: [-0.46, 0.02, -0.38], scale: 0.86 },
      golf: { pos: [0, 0.02, -0.03], rot: [-0.3, -0.05, -0.2], scale: 0.8 },
    };
    const WEAPON_BUILD = { bat: buildBat, hammer: buildHammer, glove: buildGlove, pan: buildPan, golf: buildGolf };

    function applyWeapon(w) {
      Object.keys(weapons).forEach((k) => {
        weapons[k].visible = k === w;
      });
      const cfg = WEAPON_MOUNT[w];
      weaponMount.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      weaponMount.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      weaponMount.scale.setScalar(cfg.scale);
      rightArm.group.rotation.x = w === 'glove' ? 0.1 : 0;
      // two-hand weapons bring the left hand onto the grip
      if (w === 'bat' || w === 'hammer' || w === 'golf') {
        leftArm.group.visible = true;
        leftArm.group.position.set(-0.19, -0.055, 0.03);
        leftArm.group.rotation.set(0.05, -0.32, 0.3);
      } else {
        leftArm.group.visible = true;
        leftArm.group.position.set(-0.3, -0.2, 0.12);
        leftArm.group.rotation.set(0.28, -0.4, 0.4);
      }
    }

    Object.keys(WEAPON_BUILD).forEach((k) => {
      const m = WEAPON_BUILD[k]();
      m.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = false;
          n.receiveShadow = false;
        }
      });
      weapons[k] = m;
      m.visible = false;
      weaponMount.add(m);
    });

    function setGrip(g) {
      grip = g === 'glove' ? 'glove' : 'bare';
      const col = grip === 'glove' ? 0xfff6e8 : 0xf6c39c;
      [skinMat, gloveMat].forEach((m) => m);
      skinMat.color.setHex(col);
      skinMat.roughness = grip === 'glove' ? 0.75 : 0.58;
      [rightArm, leftArm].forEach((arm) => {
        arm.pad.visible = grip === 'glove';
        arm.fingers.forEach((f) => (f.visible = true));
      });
      cuffMat.color.setHex(grip === 'glove' ? 0xe6dcc8 : 0xfff0d2);
    }

    /* swing trail */
    const trailMat = new T.MeshBasicMaterial({ color: 0xfff4d8, transparent: true, opacity: 0, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false });
    const trail = new T.Mesh(new T.RingGeometry(0.085, 0.104, 28, 1, 0, 0.85), trailMat);
    trail.position.set(0.05, -0.12, -0.82);
    trail.renderOrder = 5;
    camera.add(trail);
    const trailMat2 = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, side: T.DoubleSide, depthWrite: false });
    const trail2 = new T.Mesh(new T.RingGeometry(0.062, 0.072, 28, 1, 0, 0.85), trailMat2);
    trail2.position.set(0.05, -0.12, -0.81);
    trail2.renderOrder = 6;
    camera.add(trail2);

    /* ─────────────────────── swing animation ─────────────────────── */
    const SWINGS = {
      bat: {
        dur: 320,
        keys: [
          { t: 0, pos: [0, 0, 0], rot: [0, 0, 0] },
          { t: 0.17, pos: [-0.13, 0.13, 0.16], rot: [-0.5, 0.95, -0.32] },
          { t: 0.46, pos: [0.08, -0.13, -0.32], rot: [0.3, -0.75, 0.4] },
          { t: 0.56, pos: [0.12, -0.17, -0.16], rot: [0.4, -1.0, 0.5] },
          { t: 1, pos: [0, 0, 0], rot: [0, 0, 0] },
        ],
        trail: { from: 1.2, to: -1.4, y: -0.18, x: 0.14 },
      },
      hammer: {
        dur: 360,
        keys: [
          { t: 0, pos: [0, 0, 0], rot: [0, 0, 0] },
          { t: 0.22, pos: [0.02, 0.3, 0.14], rot: [-1.45, 0.3, -0.18] },
          { t: 0.52, pos: [0, -0.2, -0.4], rot: [0.62, -0.06, 0.08] },
          { t: 0.64, pos: [0, -0.28, -0.24], rot: [0.78, -0.06, 0.12] },
          { t: 1, pos: [0, 0, 0], rot: [0, 0, 0] },
        ],
        trail: { from: 1.45, to: 0.5, y: 0.1, x: 0.05 },
      },
      glove: {
        dur: 150,
        keys: [
          { t: 0, pos: [0, 0, 0], rot: [0, 0, 0] },
          { t: 0.2, pos: [-0.02, -0.02, 0.14], rot: [0.18, 0.22, 0] },
          { t: 0.45, pos: [0.03, 0.03, -0.5], rot: [-0.12, -0.08, 0] },
          { t: 0.6, pos: [0.02, 0.01, -0.34], rot: [-0.06, -0.04, 0] },
          { t: 1, pos: [0, 0, 0], rot: [0, 0, 0] },
        ],
        trail: { from: 0.4, to: -0.2, y: -0.1, x: 0.1, weak: true },
      },
      pan: {
        dur: 235,
        keys: [
          { t: 0, pos: [0, 0, 0], rot: [0, 0, 0] },
          { t: 0.18, pos: [-0.1, 0.08, 0.13], rot: [-0.36, 0.7, -0.45] },
          { t: 0.46, pos: [0.07, -0.1, -0.3], rot: [0.26, -0.72, 0.55] },
          { t: 0.58, pos: [0.1, -0.14, -0.16], rot: [0.32, -0.9, 0.62] },
          { t: 1, pos: [0, 0, 0], rot: [0, 0, 0] },
        ],
        trail: { from: 0.9, to: -1.0, y: -0.16, x: 0.12 },
      },
      golf: {
        dur: 300,
        keys: [
          { t: 0, pos: [0, 0, 0], rot: [0, 0, 0] },
          { t: 0.2, pos: [-0.16, 0.18, 0.2], rot: [-0.62, 1.05, -0.4] },
          { t: 0.48, pos: [0.09, -0.14, -0.36], rot: [0.26, -0.9, 0.48] },
          { t: 0.62, pos: [0.16, -0.2, -0.12], rot: [0.4, -1.2, 0.6] },
          { t: 1, pos: [0, 0, 0], rot: [0, 0, 0] },
        ],
        trail: { from: 1.35, to: -1.5, y: -0.2, x: 0.16 },
      },
    };

    function poseAt(keys, p) {
      p = clamp(p, 0, 1);
      let a = keys[0];
      let b = keys[keys.length - 1];
      for (let i = 0; i < keys.length - 1; i++) {
        if (p >= keys[i].t && p <= keys[i + 1].t) {
          a = keys[i];
          b = keys[i + 1];
          break;
        }
      }
      const span = Math.max(0.0001, b.t - a.t);
      let k = clamp((p - a.t) / span, 0, 1);
      k = easeInOut(k);
      return {
        pos: [lerp(a.pos[0], b.pos[0], k), lerp(a.pos[1], b.pos[1], k), lerp(a.pos[2], b.pos[2], k)],
        rot: [lerp(a.rot[0], b.rot[0], k), lerp(a.rot[1], b.rot[1], k), lerp(a.rot[2], b.rot[2], k)],
      };
    }

    /* ─────────────────────── camera / shake ─────────────────────── */
    const camBase = { x: 0, y: 1.78, z: 4.9 };
    let camZ = 4.9;

    function layoutRig() {
      const vfov = (camera.fov * Math.PI) / 180;
      const tanH = Math.tan(vfov / 2) * camera.aspect;
      const z = 1.0;
      S.rigBase.set(tanH * 0.52 * z, -0.1, -z);
      const visibleH = 2 * Math.tan(vfov / 2) * z;
      rig.scale.setScalar(clamp(visibleH * 0.3, 0.16, 0.34));
    }

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      camera.aspect = w / Math.max(1, h);
      const vfov = (camera.fov * Math.PI) / 180;
      const dH = 2.62 / 2 / Math.tan(vfov / 2);
      const dW = 1.74 / 2 / (Math.tan(vfov / 2) * camera.aspect);
      camZ = clamp(Math.max(dH, dW) + 0.42, 4.1, 7.0);
      layoutRig();
      camera.updateProjectionMatrix();
    }

    /* ─────────────────────── target lifecycle ─────────────────────── */
    function disposeGroup(g) {
      g.traverse((n) => {
        if (n.isMesh || n.isLine || n.isLineSegments || n.isSprite) {
          const ms = Array.isArray(n.material) ? n.material : n.material ? [n.material] : [];
          ms.forEach((m) => {
            if (m.userData && m.userData.shared) return;
            if (m.map && m.map !== dotTex && !(m.map.userData && m.map.userData.shared)) m.map.dispose();
            if (m.emissiveMap && m.emissiveMap !== dotTex && !(m.emissiveMap.userData && m.emissiveMap.userData.shared)) m.emissiveMap.dispose();
            m.dispose();
          });
          if (n.geometry && n.geometry.dispose) n.geometry.dispose();
        }
      });
    }

    function clearTarget() {
      if (!S.target) return;
      targetGroup.remove(S.target.group);
      disposeGroup(S.target.group);
      S.target = null;
      S.targetId = null;
    }

    function applyTag() {
      if (!S.target) return;
      if (S.target.tagMesh) {
        S.target.group.remove(S.target.tagMesh);
        if (S.target.tagMesh.material.map) S.target.tagMesh.material.map.dispose();
        S.target.tagMesh.material.dispose();
        S.target.tagMesh = null;
      }
      if (!S.tag) return;
      const tex = stickerTexture(S.tag);
      const m = new T.Mesh(
        new T.PlaneGeometry(0.46, 0.23),
        new T.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.85, side: T.DoubleSide })
      );
      const t = S.target;
      m.position.set(0, t.tagY, 0.34);
      m.rotation.z = rand(-0.06, 0.06);
      if (t.id === 'glass') m.position.z = 0.1;
      if (t.id === 'sandbag') m.position.set(0, t.tagY, 0.3);
      t.group.add(m);
      t.tagMesh = m;
    }

    function spawn(id) {
      clearTarget();
      const build = targets[id] || targets.dummy;
      const info = build();
      info.group.position.y = 0.55;
      info.group.scale.setScalar(0.01);
      info.enterAt = performance.now();
      targetGroup.add(info.group);
      info.cracks = info.cracks || [];
      info.dents = [];
      S.target = info;
      S.targetId = id;
      if (S.tag) {
        // defer tag to after spawn animation so tagY is valid
        setTimeout(() => {
          if (S.target === info) applyTag();
        }, 30);
      }
      return { bounds: info.bounds, id: info.id };
    }

    function applyDummyName(name) {
      S.dummyName = name || '김대리';
      const t = S.target;
      if (!t || t.id !== 'dummy') return;
      const tex = labelTexture(S.dummyName, { fontSize: 56, w: 400, h: 160 });
      if (t.badge) {
        if (t.badge.material.map) t.badge.material.map.dispose();
        t.badge.material.map = tex;
        t.badge.material.needsUpdate = true;
      }
      const t2 = labelTexture(S.dummyName, { fontSize: 62, w: 400, h: 160, bg: '#fff8ea' });
      if (t.nameTag) {
        if (t.nameTag.material.map) t.nameTag.material.map.dispose();
        t.nameTag.material.map = t2;
        t.nameTag.material.needsUpdate = true;
      }
    }

    /* ─────────────────────── impacts ─────────────────────── */
    const UP = new T.Vector3(0, 1, 0);
    const ZAXIS = new T.Vector3(0, 0, 1);

    /* 유리: 굵고 선명한 거미줄 균열 데칼 */
    function addCrack(localPoint, power) {
      const t = S.target;
      if (!t || t.id !== 'glass' || !t.crackGroup) return;
      const cy = t.paneCenter.y;
      const mesh = new T.Mesh(planeGeo, pick(crackMats));
      const size = (power ? 1.06 : 0.82) * rand(0.9, 1.1);
      mesh.scale.set(size, size, 1);
      const b = t.bounds;
      mesh.position.set(
        clamp(localPoint.x, b.xMin + size * 0.42, b.xMax - size * 0.42),
        clamp(localPoint.y, b.yMin + size * 0.42, b.yMax - size * 0.42) - cy,
        0.009 + (t.cracks.length % 6) * 0.0016
      );
      mesh.rotation.z = rand(0, Math.PI * 2);
      t.crackGroup.add(mesh);
      t.cracks.push(mesh);
      if (t.cracks.length > 6) {
        const old = t.cracks.shift();
        t.crackGroup.remove(old);
      }
    }

    /* 모니터: 액정 거미줄 균열 + 잉크 번짐 + 스캔라인 */
    function addScreenCrack(local, power) {
      const t = S.target;
      if (!t || !t.crackGroup) return;
      const sc = t.screenCenter;
      const x = clamp(local.x, -0.44, 0.44);
      const y = clamp(local.y - sc.y, -0.2, 0.2);
      const z = 0.002 + (t.cracks.length % 6) * 0.0012;
      const bleed = new T.Mesh(planeGeo, pick(lcdMats));
      bleed.scale.setScalar(rand(0.3, 0.52) * (power ? 1.25 : 1));
      bleed.position.set(x + rand(-0.02, 0.02), y + rand(-0.02, 0.02), z);
      bleed.rotation.z = rand(0, Math.PI * 2);
      t.crackGroup.add(bleed);
      const mesh = new T.Mesh(planeGeo, pick(crackMats));
      const size = (power ? 0.62 : 0.42) * rand(0.85, 1.2);
      mesh.scale.set(size, size, 1);
      mesh.position.set(x, y, z + 0.0012);
      mesh.rotation.z = rand(0, Math.PI * 2);
      t.crackGroup.add(mesh);
      t.cracks.push(mesh, bleed);
      if (t.cracks.length > 18) {
        const old = t.cracks.splice(0, 2);
        old.forEach((o) => t.crackGroup.remove(o));
      }
    }

    function addDent(localPoint, normal, power) {
      const t = S.target;
      if (!t) return;
      const size = (0.035 + (power ? 0.028 : 0)) * rand(0.85, 1.25);
      const m = new T.Mesh(
        new T.CircleGeometry(size, 16),
        new T.MeshStandardMaterial({ color: 0x6a5650, transparent: true, opacity: 0.5, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })
      );
      const n = normal.clone().normalize();
      m.position.copy(localPoint).addScaledVector(n, 0.006);
      m.quaternion.setFromUnitVectors(ZAXIS, n);
      t.fig ? t.fig.add(m) : t.group.add(m);
      t.dents.push(m);
      if (t.dents.length > 14) {
        const old = t.dents.shift();
        old.parent && old.parent.remove(old);
      }
    }

    /* 샌드백: 실제로 푹 패이는 가죽 덴트 */
    function addBagDent(t, point, power) {
      const bag = t.bagBody;
      if (!bag) return;
      bag.updateMatrixWorld();
      const lp = bag.worldToLocal(point.clone());
      t.bagDents = t.bagDents || [];
      t.bagDents.push({ p: lp, r: 0.15 + (power ? 0.05 : 0), depth: 0.05 + (power ? 0.035 : 0), age: 0, life: 1.2 });
      if (t.bagDents.length > 4) t.bagDents.shift();
    }

    function updateBagDents(t, dt) {
      const bag = t.bagBody;
      const base = t.bagBase;
      if (!bag || !base || !t.bagDents || !t.bagDents.length) return;
      const attr = bag.geometry.attributes.position;
      const arr = attr.array;
      let alive = 0;
      t.bagDents.forEach((d) => {
        d.age += dt;
        if (d.age < d.life) alive += 1;
      });
      if (!alive) {
        arr.set(base);
        attr.needsUpdate = true;
        bag.geometry.computeVertexNormals();
        t.bagDents.length = 0;
        return;
      }
      arr.set(base);
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        const by = base[i + 1];
        const bz = base[i + 2];
        let dx = 0;
        let dy = 0;
        let dz = 0;
        for (let k = 0; k < t.bagDents.length; k++) {
          const d = t.bagDents[k];
          if (d.age >= d.life) continue;
          const fade = 1 - d.age / d.life;
          const dist = Math.hypot(bx - d.p.x, by - d.p.y, bz - d.p.z);
          if (dist > d.r) continue;
          const k2 = 1 - dist / d.r;
          const amt = d.depth * k2 * k2 * fade;
          const len = Math.hypot(bx, bz) || 1;
          dx -= (bx / len) * amt;
          dz -= (bz / len) * amt;
          dy -= (by - d.p.y) * amt * 0.25;
        }
        arr[i] = bx + dx;
        arr[i + 1] = by + dy;
        arr[i + 2] = bz + dz;
      }
      attr.needsUpdate = true;
      bag.geometry.computeVertexNormals();
    }

    function setFace(t, mode) {
      if (!t.mouths) return;
      t.mouths.forEach((m, i) => (m.visible = i === mode));
    }

    function hitGlass(t, point, local, normal, power) {
      glassDust(point, normal, power ? 26 : 15, power);
      sparks(point, power ? 14 : 8, 0xe8fbff, power);
      ringWave(point, normal, 0xdff6ff, power ? 0.28 : 0.16, 1);
      if (power) flash(point, 0xffffff, 0.42, 0.1);
      addCrack(local, power);
      t.wobble = Math.max(t.wobble, power ? 1.1 : 0.55);
    }

    function hitMonitor(t, point, local, normal, power) {
      const now = performance.now();
      // 전자 연기 + 전기 스파크
      puff(point, power ? 9 : 5, 0xa8b2c0, power ? 0.16 : 0.1, 0.06, 0.5);
      sparks(point, power ? 20 : 11, 0x9fd8ff, power);
      sparks(point, power ? 10 : 5, 0xffe27a, power);
      sparkArc(point, normal, 0xbfe4ff);
      if (Math.random() < 0.7) sparkArc(point, normal, 0xfff0a0);
      flash(point, 0xbfe4ff, power ? 0.42 : 0.24, 0.09);
      ringWave(point, normal, 0xd6ecff, power ? 0.24 : 0.14, 1);
      addScreenCrack(local, power);
      if (!t.scan && t.crackGroup) {
        t.scan = new T.Mesh(
          planeGeo,
          new T.MeshBasicMaterial({ map: scanTex, transparent: true, opacity: 0.2, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })
        );
        t.scan.scale.set(1.075, 0.605, 1);
        t.scan.position.set(0, 0, 0.0016);
        t.crackGroup.add(t.scan);
      }
      if (power) fragments(point, [0x2b313c, 0xdfe7f2], 5);
      t.glitchUntil = now + (power ? 620 : 400);
      t.glitchSeed = Math.random() * 100;
      t.wobble = Math.max(t.wobble, power ? 1.2 : 0.7);
    }

    function hitSandbag(t, point, local, normal, power) {
      dust(point, normal, power ? 26 : 16, power);
      addBagDent(t, point, power);
      const dir = local.x >= 0 ? 1 : -1;
      const p = t.pend;
      p.v += dir * (power ? 3.8 : 2.2);
      p.vb += (normal.z > 0.35 ? 1 : normal.z < -0.35 ? -1 : 1) * (power ? 1.7 : 0.9);
      if (power) dust(point, normal, 14, true);
    }

    /* 접시탑: 맞은 자리에서 도자기 조각이 튀고, 윗접시부터 한 장씩 떨어져 나간다 */
    function hitPlates(t, point, local, normal, power) {
      ceramicShards(point, t.profile, power ? 6 : 4, power, 0.95);
      crumbs(point, power ? 5 : 3, [0xfffdf6, 0xf1ece1, 0x9fc8e8], 0.014, 0.09, power);
      smoke(point, power ? 4 : 2, 0xf6f1e6, 0.05, 0.42);
      t.wobble = Math.max(t.wobble, power ? 1.5 : 0.9);
      const knock = power ? 2 : Math.random() < 0.7 ? 1 : 0;
      for (let i = 0; i < knock; i++) knockPlate(t);
    }

    function knockPlate(t) {
      if (!t.plates || t.plates.length <= 1) return;
      const p = t.plates.pop();
      const dir = Math.random() < 0.5 ? -1 : 1;
      looseAdd(t, p, {
        vel: new T.Vector3(dir * rand(0.45, 1.5), rand(0.25, 1.1), rand(0.2, 0.9)),
        spin: new T.Vector3(rand(-7, 7), rand(-4, 4), rand(-9, 9)),
        floor: 0.055,
        bounce: 0.34,
        grav: -9,
      });
    }

    /* 복합기: 스캐너 뚜껑이 들썩이고, 안에서 종이가 한 장씩 삐져나온다 */
    function hitPrinter(t, point, local, normal, power) {
      sparks(point, power ? 12 : 6, 0xbfe4ff, power);
      if (Math.random() < 0.5) sparkArc(point, normal, 0xbfe4ff);
      crumbs(point, power ? 7 : 4, [0xe9edf3, 0xcfd6e0, 0x9aa4b2], 0.022, 0.11, power);
      smoke(point, power ? 4 : 2, 0x9aa0a8, 0.055, 0.5);
      if (t.lid) {
        t.lid.rotation.z = rand(-0.05, 0.05);
        t.lid.position.y = 0.61 + (power ? 0.03 : 0.012);
      }
      if (Math.random() < 0.55) paperBurst(new T.Vector3(0, 0.42, 0.18), power ? 3 : 1, 0.08);
      t.wobble = Math.max(t.wobble, power ? 1.15 : 0.6);
    }

    /* 폰: 화면에 거미줄 균열이 번지고 유리 가루가 튄다 */
    function addPhoneCrack(t, local, power) {
      if (!t.crackGroup) return;
      const mesh = new T.Mesh(planeGeo, pick(crackMats));
      const size = (power ? 0.42 : 0.27) * rand(0.85, 1.2);
      mesh.scale.set(size, size * 1.05, 1);
      const bx = t.body ? t.body.position.x : 0;
      const by = t.body ? t.body.position.y : 0.46;
      mesh.position.set(
        clamp(local.x - bx, -0.12, 0.12),
        clamp(local.y - by, -0.25, 0.25),
        0.0012 + (t.cracks.length % 5) * 0.001
      );
      mesh.rotation.z = rand(0, Math.PI * 2);
      t.crackGroup.add(mesh);
      t.cracks.push(mesh);
      if (t.cracks.length > 9) {
        const old = t.cracks.shift();
        t.crackGroup.remove(old);
      }
    }

    function hitPhone(t, point, local, normal, power) {
      addPhoneCrack(t, local, power);
      glassDust(point, normal, power ? 12 : 6, power);
      sparks(point, power ? 10 : 5, 0xdff6ff, power);
      if (power) flash(point, 0xffffff, 0.28, 0.09);
      t.wobble = Math.max(t.wobble, power ? 1.15 : 0.6);
    }

    /* 복합기 내부 기어·롤러 */
    function gearPiece(pos) {
      let mesh;
      if (Math.random() < 0.5) {
        const r = rand(0.025, 0.05);
        mesh = new T.Mesh(
          new T.CylinderGeometry(r, r, 0.014, 12),
          cached('gear', () => mat(0x6b7079, { metalness: 0.62, roughness: 0.38 }))
        );
      } else {
        const r = rand(0.012, 0.02);
        mesh = new T.Mesh(
          new T.CylinderGeometry(r, r, rand(0.06, 0.12), 10),
          cached('roller', () => mat(0x2b2d33, { roughness: 0.72 }))
        );
      }
      mesh.position.copy(pos);
      addFx({
        obj: mesh,
        vel: new T.Vector3(rand(-1.3, 1.3), rand(0.8, 2.4), rand(0.2, 1.5)),
        rot: new T.Vector3(rand(-12, 12), rand(-12, 12), rand(-12, 12)),
        grav: -9,
        life: rand(2.2, 3.6),
        age: 0,
        type: 'frag',
        bounce: 0.3,
      });
    }

    /* 폰 속 부품: 배터리·기판·카메라·프레임이 터져 나온다 */
    function phoneParts(center) {
      const throwIt = (mesh, up) => {
        mesh.position.copy(center).add(new T.Vector3(rand(-0.05, 0.05), rand(-0.12, 0.12), rand(-0.01, 0.03)));
        addFx({
          obj: mesh,
          vel: new T.Vector3(rand(-1.2, 1.2), rand(0.7, up), rand(0.6, 1.9)),
          rot: new T.Vector3(rand(-11, 11), rand(-11, 11), rand(-11, 11)),
          grav: -9,
          life: rand(2.0, 3.4),
          age: 0,
          type: 'frag',
          bounce: 0.3,
        });
      };
      const battery = new T.Mesh(roundedBoxGeo(0.22, 0.3, 0.035, 0.012, 2), cached('battery', () => mat(0x2a2e36, { roughness: 0.62 })));
      throwIt(battery, 2.2);
      const pcb = new T.Mesh(roundedBoxGeo(0.26, 0.32, 0.012, 0.005, 2), cached('pcb', () => mat(0x2f7d52, { roughness: 0.55, metalness: 0.25 })));
      throwIt(pcb, 2.6);
      const cam = new T.Mesh(roundedBoxGeo(0.14, 0.14, 0.03, 0.02, 2), cached('camMod', () => mat(0x22262e, { metalness: 0.5, roughness: 0.35 })));
      throwIt(cam, 2.0);
      for (let i = 0; i < 3; i++) {
        const bar = new T.Mesh(
          roundedBoxGeo(0.018, rand(0.2, 0.38), 0.018, 0.007, 2),
          cached('phoneBar', () => mat(0x4a505c, { metalness: 0.7, roughness: 0.3 }))
        );
        throwIt(bar, 2.4);
      }
      crumbs(center, 10, [0x1f232b, 0xb9c2cc, 0xd8b64a], 0.014, 0.1, true);
    }

    function hit(o) {
      const t = S.target;
      if (!t) return;
      const power = !!o.power;
      const point = o.point.clone();
      const normal = (o.normal || ZAXIS).clone().normalize();
      const local = o.local ? o.local.clone() : point.clone();

      if (t.id === 'glass') {
        hitGlass(t, point, local, normal, power);
        return;
      }
      if (t.id === 'monitor') {
        hitMonitor(t, point, local, normal, power);
        return;
      }
      if (t.id === 'sandbag') {
        hitSandbag(t, point, local, normal, power);
        return;
      }
      if (t.id === 'plates') {
        hitPlates(t, point, local, normal, power);
        return;
      }
      if (t.id === 'printer') {
        hitPrinter(t, point, local, normal, power);
        return;
      }
      if (t.id === 'phone') {
        hitPhone(t, point, local, normal, power);
        return;
      }

      const isGlass = t.material === 'glass';
      const sparkColor = isGlass ? 0xdff8ff : t.id === 'dummy' ? 0xffe0c0 : 0xffe7a8;
      puff(point, power ? 10 : 5, isGlass ? 0xdff2ff : 0xfff1d6, power ? 0.18 : 0.12, 0.07, 0.45);
      sparks(point, power ? 18 : 9, sparkColor, power);
      ringWave(point, normal, isGlass ? 0xd6f4ff : 0xfff0c0, power ? 0.3 : 0.17, 1);
      if (power) confetti(point, 5);

      if (t.id === 'dummy') {
        t.hits += 1;
        addDent(local, normal, power);
        const dir = local.x >= 0 ? 1 : -1;
        t.spring.vx += dir * (power ? 4.6 : 2.1) + rand(-0.6, 0.6);
        t.spring.vz += (power ? 2.4 : 1.1) * (normal.z > 0 ? -1 : 1);
        setFace(t, t.hits > 6 ? 2 : t.hits > 2 ? 1 : 0);
        if (t.hits === 4 || t.hits === 9) {
          const b = new T.Mesh(roundedBoxGeo(0.09, 0.03, 0.012, 0.01, 2), mat(0xfff3d8, { roughness: 0.9 }));
          b.position.set(rand(-0.14, 0.14), rand(0.5, 1.0), 0.145);
          b.rotation.z = rand(-0.7, 0.7);
          t.fig.add(b);
        }
      } else if (t.id === 'plates') {
        t.wobble = Math.max(t.wobble, power ? 1.6 : 0.9);
        addDent(local, normal, power);
      } else {
        addDent(local, normal, power);
        t.wobble = Math.max(t.wobble, power ? 1 : 0.55);
      }
    }

    /* 찢긴 샌드백: 시커먼 속과 뜯긴 가죽 플랩, 옆구리 찢어진 자국 */
    function addBagRip(t, bag) {
      const hole = new T.Mesh(
        new T.CircleGeometry(0.235, 24),
        cached('bagHole', () => new T.MeshStandardMaterial({ color: 0x2b1a16, roughness: 0.95, side: T.DoubleSide }))
      );
      hole.rotation.x = -Math.PI / 2;
      hole.position.set(0, 0.632, 0);
      bag.add(hole);
      // 옆구리가 길게 찢어진 자국
      const gash = new T.Mesh(
        new T.CircleGeometry(0.19, 18),
        cached('bagHole', () => new T.MeshStandardMaterial({ color: 0x2b1a16, roughness: 0.95, side: T.DoubleSide }))
      );
      gash.scale.set(1.35, 0.72, 1);
      gash.position.set(0.02, -0.12, 0.252);
      gash.rotation.z = 0.32;
      bag.add(gash);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const geo = new T.LatheGeometry(PATCH_PROFILE, 2, a, 0.55);
        const flap = new T.Mesh(geo, t.leather);
        flap.position.set(0, 0.6, 0);
        flap.scale.set(0.78, 0.95, 0.78);
        flap.rotation.set(0.3 + rand(-0.3, 0.3), 0, rand(-0.3, 0.3));
        bag.add(flap);
      }
      for (let i = 0; i < 5; i++) {
        const geo = new T.LatheGeometry(PATCH_PROFILE, 2, rand(0, 3), rand(0.35, 0.7));
        const flap = new T.Mesh(geo, t.leather);
        flap.position.set(rand(-0.1, 0.12), -0.12 + rand(-0.12, 0.12), 0.24);
        flap.scale.set(0.5, 0.6, 0.5);
        flap.rotation.set(rand(-1.1, -0.5), rand(-0.4, 0.4), rand(-0.8, 0.8));
        bag.add(flap);
      }
    }

    function knockout(dir) {
      const t = S.target;
      if (!t || t.id !== 'dummy') return;
      t.ko = { t0: performance.now(), dir: dir || 1 };
      const p = new T.Vector3(0, 1.0, 0.2);
      confetti(p, 20);
      // 발치에서 먼지가 풀썩 (둥근 물방울 대신)
      dust(new T.Vector3(0, 0.16, 0.16), ZAXIS, 22, true);
      smoke(new T.Vector3(0, 0.2, 0.14), 5, 0xd9cbb4, 0.07, 0.75);
    }

    function breakTarget(o) {
      const t = S.target;
      if (!t) return { id: null };
      const point = (o && o.point ? o.point : new T.Vector3(0, 0.9, 0.3)).clone();
      const id = t.id;
      if (id === 'glass') {
        t.pane.visible = false;
        t.crackGroup.visible = false;
        const c = new T.Vector3(0, t.paneCenter.y, 0.07);
        flash(c, 0xffffff, 1.15, 0.2);
        glassBurst(c, t.palette, 110);
        glassDust(c, ZAXIS, 28, true);
        fragments(c, [0xbfc9d6, 0x8b95a3], 10);
        puff(c, 14, 0xe8fbff, 0.3, 0.55, 0.8);
        sparks(c, 26, 0xe6fbff, true);
        ringWave(point, ZAXIS, 0xdff6ff, 0.72, 2);
        confetti(point, 14, [0xdff6ff, 0xffffff, 0xbfe9f8]);
        t.wobble = 1.7;
        t.broken = true;
      } else if (id === 'monitor') {
        t.screen.visible = false;
        if (t.crackGroup) t.crackGroup.visible = false;
        const c = new T.Vector3(0, t.screenCenter.y, 0.06);
        flash(c, 0xcfe6ff, 1.0, 0.22);
        glassBurst(new T.Vector3(0, t.screenCenter.y, 0.05), [0xcfeeff, 0xffffff, 0x8fd0f0, 0x2b313c], 70);
        fragments(c, [0x2b313c, 0xdfe7f2, 0x8fa4bd], 28);
        puff(c, 18, 0x9aa6b4, 0.36, 0.5, 1.0);
        sparks(c, 40, 0xbfe4ff, true);
        sparks(c, 22, 0xffe27a, true);
        for (let i = 0; i < 4; i++) sparkArc(c, ZAXIS, i % 2 ? 0xbfe4ff : 0xffe8a0);
        ringWave(c, ZAXIS, 0xd6ecff, 0.68, 2);
        confetti(c, 12);
        t.tilt = { t0: performance.now() };
        t.wobble = 1.5;
        t.broken = true;
      } else if (id === 'sandbag') {
        t.broken = true;
        const bag = t.bagBody;
        t.group.updateMatrixWorld(true);
        const wp = new T.Vector3();
        bag.getWorldPosition(wp);
        flash(wp, 0xfff0d8, 0.6, 0.16);
        // 가죽이 찢어지며 내용물이 터져 나온다
        leatherPatches(wp, 14, true);
        crumbs(wp, 46, [0xf7f1e4, 0xefe3cc, 0xd9c49a], 0.036, 0.26, true);
        crumbs(wp, 24, [0xcfb489, 0xb89b6e], 0.022, 0.3, true);
        dust(wp, ZAXIS, 44, true);
        smoke(wp, 10, 0xc3b096, 0.1, 1.3);
        sparks(wp, 10, 0xffe6bd, false);
        // 찢긴 자루가 바닥에 주저앉는다 (빈 사슬만 흔들린다)
        if (t.capParts) t.capParts.forEach((m) => (m.visible = false));
        if (bag.parent) bag.parent.remove(bag);
        t.group.add(bag);
        bag.position.copy(wp);
        bag.scale.set(1.08, 0.7, 1.08);
        addBagRip(t, bag);
        looseAdd(t, bag, {
          vel: new T.Vector3(rand(-0.35, -0.1), 0.22, 0.4),
          spin: new T.Vector3(rand(1, 3), rand(-1, 1), rand(-2.4, -1.2)),
          grav: -12,
          floor: 0.45,
          bounce: 0.1,
          drag: 0.7,
        });
        if (t.pend) {
          t.pend.v += 2.6;
          t.pend.vb += 1.5;
        }
      } else if (id === 'plates') {
        t.broken = true;
        const c = new T.Vector3(0, 0.52, 0.14);
        flash(c, 0xfff8e8, 0.5, 0.13);
        // 남은 접시는 조각으로 부서지고, 몇 장은 통째로 날아가 바닥에 쌓인다
        const remain = t.plates ? t.plates.splice(0) : [];
        remain.forEach((p, i) => {
          // 한 장만 그릇째로 툭 떨어지고, 나머지는 곡면 조각으로 부서진다
          if (i === 0) {
            const dir = Math.random() < 0.5 ? -1 : 1;
            looseAdd(t, p, {
              vel: new T.Vector3(dir * rand(0.8, 1.4), rand(0.15, 0.45), rand(0.4, 0.9)),
              spin: new T.Vector3(rand(-6, 6), rand(-4, 4), rand(-7, 7)),
              floor: 0.05,
              bounce: 0.34,
              grav: -9.2,
            });
          } else {
            p.visible = false;
            ceramicShards(p.position, t.profile, 6, true, 1.0);
          }
        });
        ceramicShards(new T.Vector3(0, 0.3, 0.2), t.profile, 18, true, 0.95);
        crumbs(c, 22, [0xfffdf6, 0xf3eee3, 0x9fc8e8, 0xc9bfae], 0.016, 0.26, true);
        smoke(c, 5, 0xf6f1e6, 0.055, 0.45);
        sparks(c, 8, 0xfff2c8, false);
      } else if (id === 'printer') {
        t.broken = true;
        const c = new T.Vector3(0, 0.42, 0.16);
        flash(c, 0xdff0ff, 0.65, 0.15);
        // 스캐너 뚜껑·급지 트레이·카세트가 뜯겨 날아간다
        looseAdd(t, t.lid, {
          vel: new T.Vector3(rand(-0.7, 0.7), rand(1.9, 2.8), rand(0.3, 1.0)),
          spin: new T.Vector3(rand(-7, 7), rand(-6, 6), rand(-8, 8)),
          floor: 0.07,
          bounce: 0.3,
        });
        t.lid = null;
        looseAdd(t, t.tray, {
          vel: new T.Vector3(rand(-1.3, 1.3), rand(1.2, 2.0), rand(0.6, 1.5)),
          spin: new T.Vector3(rand(-8, 8), rand(-5, 5), rand(-9, 9)),
          floor: 0.06,
          bounce: 0.28,
        });
        t.tray = null;
        looseAdd(t, t.cassette, {
          vel: new T.Vector3(rand(-1.0, 1.0), rand(0.9, 1.6), rand(0.7, 1.6)),
          spin: new T.Vector3(rand(-8, 8), rand(-5, 5), rand(-9, 9)),
          floor: 0.06,
          bounce: 0.26,
        });
        t.cassette = null;
        if (t.glassBed) t.glassBed.visible = false;
        if (t.sheet) t.sheet.visible = false;
        // A4 용지 수십 장이 펄럭이며 흩날린다
        paperBurst(new T.Vector3(0, 0.44, 0.18), 28, 0.2);
        // 토너 가루 검은 구운 + 파손된 부품
        smoke(new T.Vector3(0, 0.4, 0.14), 15, 0x24262c, 0.09, 1.5);
        crumbs(new T.Vector3(0, 0.38, 0.12), 24, [0x1a1b20, 0x2c2f36], 0.024, 0.2, true);
        fragments(c, [0xe9edf3, 0xcfd6e0, 0x9aa4b2], 18);
        for (let i = 0; i < 7; i++) gearPiece(new T.Vector3(rand(-0.28, 0.28), rand(0.32, 0.52), rand(-0.06, 0.32)));
        sparks(c, 26, 0x9fd8ff, true);
        sparks(c, 14, 0xffe27a, true);
        for (let i = 0; i < 3; i++) sparkArc(c, ZAXIS, i % 2 ? 0xbfe4ff : 0xffe8a0);
        // 남은 본체는 눌이고 기운 채 스탠드에 남는다
        if (t.body) {
          t.body.scale.set(1.05, 0.72, 1.02);
          t.body.position.y = 0.34;
          t.body.rotation.z = 0.08;
        }
        if (t.slot) t.slot.visible = false;
        if (t.panel) t.panel.visible = false;
        t.sag = { t0: performance.now() };
        smoke(new T.Vector3(0, 0.48, 0.04), 5, 0x4a4d55, 0.1, 2.2);
      } else if (id === 'phone') {
        t.broken = true;
        const c = new T.Vector3(0, 0.46, 0.06);
        // 액정 정면이 산산조각
        if (t.scr) t.scr.visible = false;
        if (t.crackGroup) t.crackGroup.visible = false;
        paneBurst(c, 0.31, 0.62, [0xffffff, 0xdff6ff, 0x9fd8ef, 0xbfeaff], 46);
        glassDust(c, ZAXIS, 26, true);
        flash(c, 0xe8fbff, 0.5, 0.12);
        // 뒤판·배터리·기판이 터져 나온다
        phoneParts(c);
        sparks(c, 24, 0xbfe4ff, true);
        sparkArc(c, ZAXIS, 0xbfe4ff);
        smoke(c, 9, 0x30333a, 0.07, 1.5);
        // 부러진 프레임은 스탠드에 남는다
        if (t.shell) t.shell.material = cached('phoneFrame', () => mat(0x3a3f4a, { roughness: 0.55, metalness: 0.5 }));
        if (t.notch) t.notch.visible = false;
        if (t.body) {
          t.body.rotation.z = 0.44;
          t.body.rotation.x = 0.05;
          t.body.position.set(0.05, 0.37, 0.01);
        }
        t.sag = { t0: performance.now() };
      } else if (id === 'dummy') {
        knockout(o && o.dir);
        t.broken = true;
      } else {
        t.group.visible = false;
        const c = new T.Vector3(0, (t.bounds.yMin + t.bounds.yMax) / 2, 0.2);
        fragments(c, t.palette, 24);
        shards(c, t.palette, 12, false);
        smoke(c, 6, 0xd9cbb4, 0.08, 0.7);
        sparks(c, 20, 0xffd9a0, true);
        confetti(c, 14);
        t.wobble = 1.4;
        t.broken = true;
      }
      if (t.tagMesh) t.tagMesh.visible = false;
      return { id, point };
    }

    function finisherBurst() {
      const t = S.target;
      const c = t ? new T.Vector3(0, (t.bounds.yMin + t.bounds.yMax) / 2, 0.2) : new T.Vector3(0, 1, 0);
      const pal = t ? t.palette : [0xfff0d0, 0xffd9a0];
      const id = t ? t.id : null;
      flash(c, 0xfff6e0, 1.15, 0.24);
      // 대상마다 다른 진짜 파편 — 동그라미 폭발 대신
      if (id === 'plates') {
        ceramicShards(c, t.profile, 52, true, 1.1);
        crumbs(c, 22, [0xfffdf6, 0xf3eee3, 0x9fc8e8], 0.018, 0.3, true);
        smoke(c, 7, 0xf6f1e6, 0.09, 0.8);
      } else if (id === 'printer') {
        paperBurst(new T.Vector3(0, 0.44, 0.18), 34, 0.24);
        fragments(c, [0xe9edf3, 0xcfd6e0, 0x9aa4b2], 26);
        smoke(new T.Vector3(0, 0.38, 0.12), 12, 0x24262c, 0.1, 1.7);
        for (let i = 0; i < 6; i++) gearPiece(new T.Vector3(rand(-0.3, 0.3), rand(0.3, 0.5), rand(0, 0.3)));
        if (t.lid) looseAdd(t, t.lid, { vel: new T.Vector3(rand(-1, 1), rand(2.2, 3), rand(0.6, 1.2)), spin: new T.Vector3(rand(-8, 8), rand(-7, 7), rand(-9, 9)), floor: 0.07, bounce: 0.3 });
        if (t.tray) looseAdd(t, t.tray, { vel: new T.Vector3(rand(-1.4, 1.4), rand(1.4, 2.2), rand(0.8, 1.6)), spin: new T.Vector3(rand(-8, 8), rand(-6, 6), rand(-9, 9)), floor: 0.06, bounce: 0.28 });
        if (t.body) {
          t.body.scale.set(1.05, 0.74, 1.02);
          t.body.rotation.z = 0.1;
        }
        t.sag = { t0: performance.now() };
      } else if (id === 'phone') {
        if (t.scr) t.scr.visible = false;
        if (t.crackGroup) t.crackGroup.visible = false;
        paneBurst(new T.Vector3(0, 0.46, 0.06), 0.31, 0.62, [0xffffff, 0xdff6ff, 0x9fd8ef, 0xbfeaff], 58);
        phoneParts(new T.Vector3(0, 0.46, 0.06));
        glassDust(new T.Vector3(0, 0.46, 0.06), ZAXIS, 28, true);
        sparks(c, 28, 0xbfe4ff, true);
        smoke(c, 8, 0x30333a, 0.08, 1.5);
        if (t.body) {
          t.body.rotation.z = 0.5;
          t.body.position.y = 0.28;
        }
      } else if (id === 'sandbag') {
        leatherPatches(c, 14, true);
        crumbs(c, 40, [0xf7f1e4, 0xefe3cc, 0xd9c49a], 0.033, 0.26, true);
        dust(c, ZAXIS, 40, true);
        smoke(c, 8, 0xc3b096, 0.1, 1.3);
      } else if (id === 'glass') {
        glassBurst(c, pal, 160);
        glassDust(c, ZAXIS, 30, true);
        sparks(c, 22, 0xe6fbff, true);
      } else if (id === 'monitor' || id === 'dummy') {
        glassBurst(c, [0xcfeeff, 0xffffff, 0x8fd0f0, 0x2b313c], 90);
        fragments(c, pal, 22);
        sparks(c, 30, 0xbfe4ff, true);
      } else {
        shards(c, pal, 28, true);
        fragments(c, pal, 22);
        sparks(c, 30, 0xffc46b, true);
      }
      confetti(c, 34);
      if (t) {
        t.broken = true;
        if (t.id === 'glass') {
          t.pane.visible = false;
          t.crackGroup.visible = false;
        }
      }
    }

    /* ─────────────────────── mood ─────────────────────── */
    const MOODS = [
      null,
      { sun: 0xfff7e4, sunI: 1.55, sky: 0xdff2ff, ground: 0xffe8c8, fog: 0xe6f2ff, amb: 0.16, bounce: 0.3 },
      { sun: 0xfff0d2, sunI: 1.5, sky: 0xd7ecff, ground: 0xffe0b8, fog: 0xe8ecf8, amb: 0.15, bounce: 0.3 },
      { sun: 0xffdcae, sunI: 1.45, sky: 0xffd9c4, ground: 0xffc99a, fog: 0xf6dfd2, amb: 0.14, bounce: 0.34 },
      { sun: 0xffb9a0, sunI: 1.4, sky: 0xffc6c0, ground: 0xffaa8c, fog: 0xf4cfd0, amb: 0.13, bounce: 0.4 },
    ];
    function setMood(m) {
      const p = MOODS[clamp(m, 1, 4)];
      S.mood = clamp(m, 1, 4);
      sun.color.setHex(p.sun);
      sun.intensity = p.sunI;
      hemi.color.setHex(p.sky);
      hemi.groundColor.setHex(p.ground);
      amb.intensity = p.amb;
      bounce.intensity = p.bounce;
      scene.fog.color.setHex(p.fog);
    }

    /* ─────────────────────── projection helpers ─────────────────────── */
    function project(v) {
      const p = v.clone().project(camera);
      return {
        x: (p.x * 0.5 + 0.5) * window.innerWidth,
        y: (-p.y * 0.5 + 0.5) * window.innerHeight,
        visible: p.z < 1 && p.z > -1,
      };
    }

    function localToWorld(x, y, z) {
      return new T.Vector3(x, y, z != null ? z : 0.42);
    }

    const raycaster = new T.Raycaster();
    function screenHit(cx, cy) {
      const r = canvas.getBoundingClientRect();
      const ndc = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const t = S.target;
      let point = null;
      let normal = new T.Vector3(0, 0, 1);
      if (t) {
        const hits = raycaster.intersectObject(t.group, true);
        if (hits.length) {
          point = hits[0].point.clone();
          if (hits[0].face) normal = hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).normalize();
        }
      }
      if (!point) {
        const b = t ? t.bounds : { yMin: 0.4, yMax: 1.2, xMin: -0.4, xMax: 0.4 };
        const plane = new T.Plane(new T.Vector3(0, 0, 1), -0.15);
        const pt = new T.Vector3();
        if (raycaster.ray.intersectPlane(plane, pt)) {
          pt.x = clamp(pt.x, b.xMin, b.xMax);
          pt.y = clamp(pt.y, b.yMin, b.yMax);
          point = pt;
        } else {
          point = new T.Vector3(0, (b.yMin + b.yMax) / 2, 0.15);
        }
      }
      if (t) {
        const b = t.bounds;
        point.x = clamp(point.x, b.xMin, b.xMax);
        point.y = clamp(point.y, b.yMin, b.yMax);
      }
      return { point, normal, local: point.clone() };
    }

    /* ─────────────────────── per-frame update ─────────────────────── */
    let petalNext = 0;

    function update(dt, now) {
      const t = S.target;

      // spawn pop-in
      if (t && t.enterAt) {
        const p = clamp((now - t.enterAt) / 420, 0, 1);
        const e = easeOut(p);
        const sc = 0.01 + e * 0.99 + Math.sin(p * Math.PI) * 0.12;
        t.group.scale.setScalar(sc);
        t.group.position.y = lerp(0.55, 0, e);
        if (p >= 1) {
          t.enterAt = null;
          t.group.scale.setScalar(1);
          t.group.position.y = 0;
          puff(new T.Vector3(0, 0.05, 0.1), 5, 0xfff3e0, 0.16, 0.25, 0.5);
        }
      }

      if (t) {
        // spring figure
        if (t.spring) {
          const sp = t.spring;
          const k = 62;
          const damp = 5.2;
          sp.vx += -k * sp.x * dt - damp * sp.vx * dt;
          sp.vz += -k * sp.z * dt - damp * sp.vz * dt;
          sp.x += sp.vx * dt;
          sp.z += sp.vz * dt;
          const m = clamp(Math.hypot(sp.x, sp.z), 0, 1);
          t.fig.rotation.z = -sp.x * 0.34;
          t.fig.rotation.x = sp.z * 0.22;
          t.fig.position.x = sp.x * 0.06;
          t.fig.position.y = 0.32 + Math.sin(now / 1400) * 0.006;
          t.coil.scale.x = 1 + m * 0.05;
          t.coil.scale.z = 1 - m * 0.04;
        }
        // sandbag pendulum — 묵직한 진자 운동
        if (t.pend && t.swing) {
          const p = t.pend;
          p.v += -8.6 * Math.sin(p.a) * dt - 1.05 * p.v * dt;
          p.a += p.v * dt;
          p.vb += -8.6 * Math.sin(p.b) * dt - 1.35 * p.vb * dt;
          p.b += p.vb * dt;
          t.swing.rotation.z = p.a * 0.5;
          t.swing.rotation.x = p.b * 0.26 + Math.sin(now / 1700) * 0.008;
        }
        if (t.bagBody) updateBagDents(t, dt);
        // monitor: 화면 깜빡임 글리치 + 뒤로 꺾임
        if (t.id === 'monitor' && t.screenMat) {
          if (t.glitchUntil && now < t.glitchUntil) {
            const f = Math.random();
            t.screenMat.emissiveIntensity = f < 0.22 ? 0.06 : 0.35 + f * 0.85;
            t.screenTex.offset.set(rand(-0.015, 0.015), rand(-0.02, 0.02));
            t.screenTex.rotation = rand(-0.01, 0.01);
            if (t.scan) t.scan.material.opacity = 0.2 + Math.random() * 0.55;
            if (t.scan) t.scan.material.map.offset.y = Math.random();
          } else if (t.glitchUntil) {
            t.glitchUntil = 0;
            t.screenMat.emissiveIntensity = 0.55;
            t.screenTex.offset.set(0, 0);
            t.screenTex.rotation = 0;
            if (t.scan) t.scan.material.opacity = 0;
          }
        }
        if (t.tilt) {
          const kp = clamp((now - t.tilt.t0) / 420, 0, 1);
          const e = easeOut(kp);
          t.group.rotation.x = -0.52 * e + Math.sin(kp * Math.PI * 3) * 0.05 * (1 - kp);
          t.group.position.z = -0.06 * e;
        }
        // plates wobble
        if (t.plates) {
          t.wobble = Math.max(0, t.wobble - dt * 2.4);
          t.plates.forEach((p, i) => {
            p.rotation.z = Math.sin(now / 140 + i) * 0.02 * t.wobble * (i / 8 + 0.2);
            p.position.x += Math.sin(now / 90 + i * 1.7) * 0.0004 * t.wobble;
          });
        }
        // generic wobble
        if (t.wobble && !t.plates) {
          t.wobble = Math.max(0, t.wobble - dt * 3.2);
          const w = t.wobble * Math.sin(now / 42) * 0.018;
          t.group.rotation.z = w;
          t.group.position.x = Math.sin(now / 55) * t.wobble * 0.012;
        }
        // 떨어져 나간 부품들의 물리 운동
        if (t.loose && t.loose.length) updateLoose(t, dt);
        // 파손되어 기우는 잔해
        if (t.sag) {
          const kp = clamp((now - t.sag.t0) / 480, 0, 1);
          const e = easeOut(kp);
          t.group.rotation.z = -0.05 * e;
          t.group.position.y = -0.02 * e;
        }
        // dummy KO flight
        if (t.ko) {
          const kp = (now - t.ko.t0) / 1000;
          // 뒤로 넘어가 바닥에 처박히는 KO — 발판과 스프링은 그대로 남는다
          const dir = t.ko.dir;
          t.fig.position.x = dir * Math.min(1, kp * 1.6) * 0.16;
          const rise = Math.sin(Math.min(1, kp * 2.4) * Math.PI * 0.5) * 0.16;
          const fall = Math.max(0, kp - 0.24);
          t.fig.position.y = Math.max(0.1, 0.32 + rise - fall * fall * 3.6);
          t.fig.position.z = -Math.min(0.26, kp * 0.55);
          t.fig.rotation.x = -Math.min(1.28, kp * 2.6);
          t.fig.rotation.z = -dir * Math.min(0.32, kp * 1.2);
          if (!t.ko.landed && t.fig.position.y <= 0.101) {
            t.ko.landed = true;
            dust(new T.Vector3(dir * 0.16, 0.12, -0.26), ZAXIS, 16, true);
            smoke(new T.Vector3(dir * 0.16, 0.16, -0.26), 4, 0xd9cbb4, 0.06, 0.6);
          }
          if (kp > 2.2) t.fig.visible = false;
        }
        // glass shimmer
        if (t.id === 'glass') {
          t.pane.material.opacity = 0.22 + Math.sin(now / 1600) * 0.03;
        }
      }

      // weapon rig
      const w = currentWeapon;
      const sw = SWINGS[w];
      let pose = { pos: [0, 0, 0], rot: [0, 0, 0] };
      let swinging = false;
      let sp = 0;
      if (S.swinging) {
        const p = (now - S.swinging.t0) / (S.swinging.dur * (S.swinging.power ? 1.12 : 1));
        sp = p;
        if (p >= 1.28) {
          S.swinging = null;
        } else {
          swinging = true;
          pose = poseAt(sw.keys, clamp(p, 0, 1));
        }
      }
      const tremor = [0, 0.5, 1.6, 2.6, 3.4][S.mood] || 1;
      const tx = (Math.sin(now / 61) + Math.sin(now / 33 + 1.2) * 0.5) * tremor * 0.004;
      const ty = Math.cos(now / 47) * tremor * 0.003;
      const idleY = Math.sin(now / 900) * 0.012;
      S.recoil *= Math.pow(0.0025, dt);
      const recoil = S.recoil * 0.02;

      rig.position.set(
        S.rigBase.x + pose.pos[0] + S.aim.x * 0.16 + tx,
        S.rigBase.y + pose.pos[1] + idleY + ty - recoil * 0.5,
        S.rigBase.z + pose.pos[2] + recoil
      );
      rig.rotation.set(
        pose.rot[0] + S.aim.y * -0.12 + ty * 0.3,
        pose.rot[1] + S.aim.x * 0.28 + tx * 0.4,
        pose.rot[2]
      );

      // trail
      let trailOp = 0;
      if (swinging && sp > 0.12 && sp < 0.86) {
        const k = (sp - 0.12) / 0.74;
        trailOp = Math.sin(k * Math.PI) * (sw.trail.weak ? 0.06 : 0.15) * (S.swinging.power ? 1.3 : 1);
      }
      const ty2 = sw.trail.y;
      const tx2 = sw.trail.x;
      trail.position.set(tx2, ty2, -0.82);
      trail2.position.set(tx2, ty2, -0.81);
      const ang = lerp(sw.trail.from, sw.trail.to, clamp((sp - 0.12) / 0.6, 0, 1));
      trail.rotation.z = ang;
      trail2.rotation.z = ang + 0.06;
      trailMat.opacity = trailOp;
      trailMat2.opacity = trailOp * 0.5;

      // camera
      camera.position.set(S.aim.x * 0.1, camBase.y - S.aim.y * 0.05, camZ);
      camera.lookAt(0, 0.9, 0);
      if (S.punch > 0.002) {
        camera.fov = 40 - S.punch * 3.2;
        camera.updateProjectionMatrix();
        S.punch *= Math.pow(0.0012, dt);
        if (S.punch < 0.004) {
          S.punch = 0;
          camera.fov = 40;
          camera.updateProjectionMatrix();
        }
      } else if (camera.fov !== 40) {
        camera.fov = 40;
        camera.updateProjectionMatrix();
      }
      if (S.shake > 0.02) {
        camera.position.x += rand(-1, 1) * S.shake * 0.0028;
        camera.position.y += rand(-1, 1) * S.shake * 0.0022;
        camera.rotation.z += rand(-1, 1) * S.shake * 0.00018;
        S.shake *= Math.pow(0.0018, dt);
        if (S.shake < 0.05) S.shake = 0;
      }

      // ambience
      clouds.forEach((c) => {
        c.g.position.x += c.speed * dt;
        if (c.g.position.x > 26) c.g.position.x = -26;
      });
      petalNext -= dt;
      if (petalNext <= 0) {
        petalNext = rand(0.6, 1.8);
        const m = new T.MeshBasicMaterial({ color: pick([0xffc9e0, 0xffdcea, 0xffe6f2]), side: T.DoubleSide, transparent: true, opacity: 0.9 });
        const mesh = new T.Mesh(planeGeo, m);
        mesh.scale.set(rand(0.03, 0.06), rand(0.04, 0.07), 1);
        mesh.position.set(rand(-4.5, 4.5), rand(2.2, 3.6), rand(-3.2, -0.6));
        addFx({
          obj: mesh,
          vel: new T.Vector3(rand(0.15, 0.5), -0.28, rand(-0.1, 0.2)),
          rot: new T.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2)),
          life: rand(7, 12),
          age: 0,
          type: 'flap',
        });
      }

      updateFx(dt);
    }

    function render() {
      renderer.render(scene, camera);
    }

    applyWeapon(currentWeapon);
    setGrip(grip);
    resize();

    const api = {
      resize,
      spawn,
      clearTarget,
      setTag(v) {
        S.tag = v || '';
        applyTag();
      },
      setDummyName: applyDummyName,
      setWeapon(w) {
        if (!WEAPON_BUILD[w]) return;
        currentWeapon = w;
        applyWeapon(w);
      },
      setGrip,
      swing(o) {
        const w = o.weapon || currentWeapon;
        S.swinging = { t0: performance.now(), dur: SWINGS[w] ? SWINGS[w].dur : 300, power: !!o.power, weapon: w };
        S.recoil = 0;
      },
      hit,
      breakTarget,
      knockout,
      finisherBurst,
      setMood,
      setAim(x, y) {
        S.aim.set(clamp(x, -1, 1), clamp(y, -1, 1));
      },
      shake(n) {
        S.shake = Math.max(S.shake, n);
      },
      recoil(n) {
        S.recoil = Math.max(S.recoil, n);
      },
      punch(n) {
        S.punch = Math.max(S.punch, n);
      },
      capture() {
        try {
          if (renderer.getContext().isContextLost()) return '';
          renderer.render(scene, camera);
          return canvas.toDataURL('image/jpeg', 0.92);
        } catch (e) {
          return '';
        }
      },
      project,
      screenHit,
      localToWorld,
      bounds() {
        return S.target ? S.target.bounds : { xMin: -0.4, xMax: 0.4, yMin: 0.3, yMax: 1.2 };
      },
      target() {
        return S.target;
      },
      update,
      render,
      camera,
      scene,
      state: S,
    };
    return api;
  }

  return { create };
})();
