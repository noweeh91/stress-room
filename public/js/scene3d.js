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

  function screenTexture(kind) {
    const { c, g } = canvas2d(512, 320);
    if (kind === 'monitor') {
      g.fillStyle = '#eaf3ff';
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = '#cfe0f7';
      g.fillRect(0, 0, 512, 54);
      g.fillStyle = '#7b93b8';
      g.font = `700 22px ${KFONT}`;
      g.fillText('업무 포털', 22, 34);
      g.fillStyle = '#ffffff';
      roundRect(g, 40, 92, 432, 180, 16);
      g.fill();
      g.strokeStyle = '#d6e2f2';
      g.lineWidth = 3;
      roundRect(g, 40, 92, 432, 180, 16);
      g.stroke();
      g.fillStyle = '#e05a5a';
      g.font = `800 30px ${KFONT}`;
      g.fillText('결재 반려', 68, 146);
      g.fillStyle = '#5a6d88';
      g.font = `600 22px ${KFONT}`;
      g.fillText('사유: 다시 작성 바랍니다', 68, 190);
      g.fillStyle = '#9fb2c9';
      roundRect(g, 68, 214, 180, 32, 10);
      g.fill();
    } else if (kind === 'phone') {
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
    } else if (kind === 'box') {
      g.fillStyle = '#e9d3ad';
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = '#fffdf5';
      roundRect(g, 60, 74, 392, 128, 10);
      g.fill();
      g.strokeStyle = '#c9a878';
      g.lineWidth = 4;
      roundRect(g, 60, 74, 392, 128, 10);
      g.stroke();
      g.fillStyle = '#6b4f33';
      g.font = `800 34px ${KFONT}`;
      g.fillText('최종_진짜최종.pdf', 82, 136);
      g.font = `600 20px ${KFONT}`;
      g.fillStyle = '#8d6b48';
      g.fillText('수정본_또수정_최종.zip', 82, 170);
      g.fillStyle = 'rgba(160,120,70,0.25)';
      g.fillRect(60, 210, 392, 8);
      g.fillRect(60, 232, 300, 8);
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

    function buildGlass() {
      const g = new T.Group();
      const alu = mat(0xd6dde6, { metalness: 0.72, roughness: 0.28 });
      const aluDark = mat(0xa9b2bd, { metalness: 0.6, roughness: 0.35 });
      const W = 1.34;
      const H = 1.3;
      const cy = 0.72;
      const bar = (w, h, d, x, y) => {
        const m = new T.Mesh(roundedBoxGeo(w, h, d, Math.min(0.035, h / 2 - 0.001), 2), alu);
        m.position.set(x, y, 0);
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
      };
      bar(W + 0.1, 0.09, 0.11, 0, cy + H / 2);
      bar(W + 0.1, 0.09, 0.11, 0, cy - H / 2);
      bar(0.09, H, 0.11, -W / 2, cy);
      bar(0.09, H, 0.11, W / 2, cy);
      bar(0.05, H, 0.06, 0, cy);
      const footL = new T.Mesh(roundedBoxGeo(0.16, 0.06, 0.5, 0.03, 2), aluDark);
      footL.position.set(-W / 2 + 0.05, 0.03, 0);
      footL.castShadow = true;
      g.add(footL);
      const footR = footL.clone();
      footR.position.x = W / 2 - 0.05;
      g.add(footR);

      const paneMat = new T.MeshStandardMaterial({
        color: 0xd8f1fb,
        transparent: true,
        opacity: 0.4,
        roughness: 0.06,
        metalness: 0.1,
        envMapIntensity: 2.2,
        side: T.DoubleSide,
        depthWrite: false,
      });
      const pane = new T.Mesh(new T.PlaneGeometry(W - 0.02, H - 0.02), paneMat);
      pane.position.set(0, cy, 0);
      pane.castShadow = false;
      pane.receiveShadow = false;
      g.add(pane);

      const shine = new T.Mesh(
        new T.PlaneGeometry(W * 0.9, H * 0.9),
        new T.MeshBasicMaterial({ transparent: true, opacity: 0.16, color: 0xffffff, depthWrite: false })
      );
      shine.position.set(0, cy, 0.001);
      g.add(shine);

      const crackGroup = new T.Group();
      crackGroup.position.set(0, cy, 0.006);
      g.add(crackGroup);

      return {
        id: 'glass',
        name: '유리깨기',
        group: g,
        pane,
        crackGroup,
        paneCenter: new T.Vector3(0, cy, 0),
        wobble: 0,
        bounds: { xMin: -W / 2 + 0.03, xMax: W / 2 - 0.03, yMin: cy - H / 2 + 0.03, yMax: cy + H / 2 - 0.03 },
        tagY: cy + H * 0.28,
        hits: 0,
        palette: [0xdff6ff, 0xbfe9f8, 0xffffff, 0xd6dde6],
        material: 'glass',
        shatter: true,
      };
    }

    function buildMonitor() {
      const g = new T.Group();
      const shell = mat(0xf4f6fa, { roughness: 0.46, metalness: 0.06 });
      const base = new T.Mesh(roundedBoxGeo(0.56, 0.055, 0.3, 0.026, 2), shell);
      base.position.y = 0.028;
      g.add(base);
      const pole = new T.Mesh(new T.CylinderGeometry(0.042, 0.05, 0.3, 12), mat(0xdfe3ea, { roughness: 0.45 }));
      pole.position.y = 0.2;
      g.add(pole);
      const body = new T.Mesh(roundedBoxGeo(1.02, 0.64, 0.07, 0.045, 3), shell);
      body.position.y = 0.62;
      g.add(body);
      const screen = new T.Mesh(
        new T.PlaneGeometry(0.92, 0.53),
        new T.MeshStandardMaterial({ map: screenTexture('monitor'), roughness: 0.35, emissive: 0xffffff, emissiveMap: screenTexture('monitor'), emissiveIntensity: 0.24 })
      );
      screen.position.set(0, 0.62, 0.037);
      g.add(screen);
      const led = new T.Mesh(new T.SphereGeometry(0.012, 8, 8), new T.MeshBasicMaterial({ color: 0x7fe0a0 }));
      led.position.set(0.42, 0.33, 0.04);
      g.add(led);
      addShadow(g);
      return {
        id: 'monitor',
        name: '모니터',
        group: g,
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.47, xMax: 0.47, yMin: 0.33, yMax: 0.93 },
        tagY: 0.86,
        palette: [0xf4f6fa, 0xd6e2f2, 0x8fa4bd, 0x3c4a5e],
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
      const plateMat = mat(0xfffdf6, { roughness: 0.35 });
      const rimMat = mat(0x9fc8e8, { roughness: 0.4 });
      const plates = [];
      const profile = [
        new T.Vector2(0.02, 0),
        new T.Vector2(0.26, 0.006),
        new T.Vector2(0.33, 0.022),
        new T.Vector2(0.335, 0.034),
        new T.Vector2(0.29, 0.045),
        new T.Vector2(0.03, 0.05),
      ];
      for (let i = 0; i < 9; i++) {
        const p = new T.Group();
        const dish = new T.Mesh(new T.LatheGeometry(profile, 28), plateMat);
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
      const body = new T.Mesh(roundedBoxGeo(0.78, 0.36, 0.56, 0.07, 3), mat(0xe9edf3, { roughness: 0.5 }));
      body.position.y = 0.2;
      g.add(body);
      const lid = new T.Mesh(roundedBoxGeo(0.74, 0.1, 0.5, 0.04, 2), mat(0xdfe4ec, { roughness: 0.45 }));
      lid.position.y = 0.41;
      g.add(lid);
      const tray = new T.Mesh(roundedBoxGeo(0.5, 0.07, 0.26, 0.03, 2), mat(0xcfd6e0, { roughness: 0.5 }));
      tray.position.set(0, 0.16, 0.38);
      tray.rotation.x = 0.22;
      g.add(tray);
      const sheet = new T.Mesh(new T.PlaneGeometry(0.36, 0.22), mat(0xffffff, { roughness: 0.95, side: T.DoubleSide }));
      sheet.position.set(0, 0.2, 0.36);
      sheet.rotation.x = -1.2;
      g.add(sheet);
      const slot = new T.Mesh(roundedBoxGeo(0.42, 0.028, 0.02, 0.01, 2), mat(0x8f98a6, { roughness: 0.6 }));
      slot.position.set(0, 0.31, 0.283);
      g.add(slot);
      const panel = new T.Mesh(roundedBoxGeo(0.2, 0.05, 0.03, 0.014, 2), mat(0x6f7b8c, { roughness: 0.55 }));
      panel.position.set(-0.24, 0.41, 0.16);
      g.add(panel);
      addShadow(g);
      return {
        id: 'printer',
        name: '복합기',
        group: g,
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.36, xMax: 0.36, yMin: 0.04, yMax: 0.46 },
        tagY: 0.34,
        palette: [0xe9edf3, 0xcfd6e0, 0xffffff, 0x9aa4b2],
        material: 'plastic',
      };
    }

    function buildPhone() {
      const g = new T.Group();
      const stand = new T.Mesh(roundedBoxGeo(0.44, 0.05, 0.28, 0.02, 2), mat(0xd4b48c, { roughness: 0.8 }));
      stand.position.y = 0.025;
      g.add(stand);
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
      g.add(phone);
      addShadow(g);
      return {
        id: 'phone',
        name: '폰',
        group: g,
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.16, xMax: 0.16, yMin: 0.14, yMax: 0.82 },
        tagY: 0.7,
        palette: [0x2f3542, 0xb9d8ef, 0xffffff, 0xffe37a],
        material: 'glass',
      };
    }

    function buildPdfBox() {
      const g = new T.Group();
      const card = mat(0xdcb98d, { roughness: 0.95 });
      const box = new T.Mesh(roundedBoxGeo(0.74, 0.52, 0.6, 0.045, 3), card);
      box.position.y = 0.26;
      g.add(box);
      const flap = new T.Mesh(roundedBoxGeo(0.74, 0.03, 0.16, 0.02, 2), mat(0xc9a476, { roughness: 0.95 }));
      flap.position.set(0, 0.525, -0.2);
      flap.rotation.x = -0.25;
      g.add(flap);
      const tape = new T.Mesh(new T.PlaneGeometry(0.1, 0.6), mat(0xf3e6c8, { roughness: 0.9, transparent: true, opacity: 0.85 }));
      tape.rotation.x = -Math.PI / 2;
      tape.position.set(0.1, 0.527, 0);
      g.add(tape);
      const label = new T.Mesh(
        new T.PlaneGeometry(0.44, 0.27),
        new T.MeshStandardMaterial({ map: screenTexture('box'), roughness: 0.9 })
      );
      label.position.set(0, 0.3, 0.301);
      g.add(label);
      for (let i = 0; i < 4; i++) {
        const paper = new T.Mesh(new T.PlaneGeometry(0.4, 0.28), mat(0xffffff, { roughness: 0.95, side: T.DoubleSide }));
        paper.position.set(rand(-0.12, 0.12), 0.55 + i * 0.008, rand(-0.16, 0.1));
        paper.rotation.set(rand(-0.3, 0.3), rand(-0.5, 0.5), rand(-0.2, 0.2));
        g.add(paper);
      }
      addShadow(g);
      return {
        id: 'pdfbox',
        name: '서류박스',
        group: g,
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.34, xMax: 0.34, yMin: 0.03, yMax: 0.55 },
        tagY: 0.44,
        palette: [0xdcb98d, 0xc9a476, 0xffffff, 0xf3e6c8],
        material: 'paper',
      };
    }

    function buildSandbag() {
      const g = new T.Group();
      const beamMat = mat(0xa9794f, { roughness: 0.85 });
      const beam = new T.Mesh(roundedBoxGeo(1.7, 0.12, 0.14, 0.04, 2), beamMat);
      beam.position.set(0, 2.42, -0.55);
      beam.castShadow = true;
      g.add(beam);
      [-0.78, 0.78].forEach((x) => {
        const post = new T.Mesh(new T.CylinderGeometry(0.06, 0.075, 2.4, 12), beamMat);
        post.position.set(x, 1.2, -0.55);
        post.castShadow = true;
        g.add(post);
      });
      const swing = new T.Group();
      swing.position.set(0, 2.36, -0.55);
      g.add(swing);
      const chain = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 0.72, 8), mat(0xb9c2cc, { metalness: 0.8, roughness: 0.3 }));
      chain.position.y = -0.36;
      swing.add(chain);
      const bagBody = new T.Mesh(new T.CapsuleGeometry(0.26, 0.62, 10, 20), mat(0x8b4a3f, { roughness: 0.85 }));
      bagBody.position.y = -1.1;
      swing.add(bagBody);
      const band = new T.Mesh(new T.CylinderGeometry(0.265, 0.265, 0.08, 20), mat(0x6f382f, { roughness: 0.8 }));
      band.position.y = -0.82;
      swing.add(band);
      const band2 = band.clone();
      band2.position.y = -1.4;
      swing.add(band2);
      const ring = new T.Mesh(new T.TorusGeometry(0.09, 0.018, 8, 18), mat(0xb9c2cc, { metalness: 0.8, roughness: 0.3 }));
      ring.position.y = -0.7;
      ring.rotation.x = Math.PI / 2;
      swing.add(ring);
      addShadow(swing);
      return {
        id: 'sandbag',
        name: '샌드백',
        group: g,
        swing,
        pend: { a: 0, v: 0 },
        wobble: 0,
        hits: 0,
        bounds: { xMin: -0.26, xMax: 0.26, yMin: 0.72, yMax: 1.88 },
        tagY: 1.7,
        palette: [0x8b4a3f, 0x6f382f, 0xd9a26a],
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
      pdfbox: buildPdfBox,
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

    const planeGeo = new T.PlaneGeometry(1, 1);
    const boxGeo = new T.BoxGeometry(1, 1, 1);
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
      if (fx.length > 260) return;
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
            opacity: 0.6,
            roughness: 0.12,
            metalness: 0.15,
            side: T.DoubleSide,
            depthWrite: false,
          })
        );
        const mesh = new T.Mesh(shardGeo, m);
        const s = rand(0.4, 1.15) * (power ? 1.25 : 1);
        mesh.scale.setScalar(s);
        mesh.position.copy(pos);
        mesh.position.x += rand(-0.2, 0.2);
        mesh.position.y += rand(-0.2, 0.2);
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
          if (f.obj.geometry && f.obj.geometry !== shardGeo && f.obj.geometry !== planeGeo && f.obj.geometry !== boxGeo) f.obj.geometry.dispose();
          fx.splice(i, 1);
          continue;
        }
        const k = f.age / f.life;
        if (f.type === 'ring') {
          const e = easeOut(k);
          f.obj.scale.setScalar(lerp(0.05, f.to * 2, e));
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
        } else if (f.type === 'spark') {
          f.obj.material.opacity = Math.max(0, 1 - k * 1.4);
          f.obj.scale.multiplyScalar(1 - dt * 0.8);
        } else if (f.type === 'shard' || f.type === 'flap' || f.type === 'frag') {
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

    const weaponMount = new T.Group();
    rightArm.group.add(weaponMount);
    const WEAPON_MOUNT = {
      bat: { pos: [0, 0.02, -0.04], rot: [-0.4, -0.02, -0.34], scale: 0.85 },
      hammer: { pos: [0, 0.02, -0.04], rot: [-0.34, -0.01, -0.3], scale: 0.82 },
      glove: { pos: [0, 0.0, 0.02], rot: [-0.15, 0, 0], scale: 1 },
      pan: { pos: [0, 0.02, -0.04], rot: [-0.46, 0.02, -0.38], scale: 0.86 },
    };
    const WEAPON_BUILD = { bat: buildBat, hammer: buildHammer, glove: buildGlove, pan: buildPan };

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
      if (w === 'bat' || w === 'hammer') {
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
        if (n.isMesh || n.isLine || n.isSprite) {
          if (n.geometry && n.geometry.dispose) n.geometry.dispose();
          const ms = Array.isArray(n.material) ? n.material : n.material ? [n.material] : [];
          ms.forEach((m) => {
            if (m.map && m.map !== dotTex) m.map.dispose();
            if (m.emissiveMap && m.emissiveMap !== dotTex) m.emissiveMap.dispose();
            m.dispose();
          });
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

    function addCrack(localPoint, power) {
      const t = S.target;
      if (!t || t.id !== 'glass' || !t.crackGroup) return;
      const cy = t.paneCenter.y;
      const grp = new T.Group();
      grp.position.set(localPoint.x, localPoint.y - cy, 0.004 + (t.cracks.length % 5) * 0.002);
      const holeR = (power ? 0.048 : 0.026) * rand(0.85, 1.15);
      const hole = new T.Mesh(
        new T.CircleGeometry(holeR, 20),
        new T.MeshBasicMaterial({ color: 0x6d7d8c, transparent: true, opacity: 0.32, depthWrite: false })
      );
      grp.add(hole);
      const segs = 10 + (power ? 5 : 0);
      const pts = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + rand(-0.14, 0.14);
        const len = holeR + rand(0.06, 0.26) * (power ? 1.5 : 1);
        pts.push(new T.Vector3(Math.cos(a) * holeR * 0.9, Math.sin(a) * holeR * 0.9, 0));
        pts.push(new T.Vector3(Math.cos(a) * len, Math.sin(a) * len, 0));
      }
      const lgeo = new T.BufferGeometry().setFromPoints(pts);
      grp.add(new T.LineSegments(lgeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })));
      const halo = new T.Mesh(
        new T.RingGeometry(holeR * 0.92, holeR * 1.18, 22),
        new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.24, side: T.DoubleSide, depthWrite: false })
      );
      grp.add(halo);
      t.crackGroup.add(grp);
      t.cracks.push(grp);
      if (t.cracks.length > 12) {
        const old = t.cracks.shift();
        t.crackGroup.remove(old);
        disposeGroup(old);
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
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n);
      t.group.add(m);
      t.dents.push(m);
      if (t.dents.length > 14) {
        const old = t.dents.shift();
        t.group.remove(old);
        disposeGroup(old);
      }
    }

    function setFace(t, mode) {
      if (!t.mouths) return;
      t.mouths.forEach((m, i) => (m.visible = i === mode));
    }

    function hit(o) {
      const t = S.target;
      if (!t) return;
      const power = !!o.power;
      const point = o.point.clone();
      const normal = (o.normal || new T.Vector3(0, 0, 1)).clone().normalize();
      const local = o.local ? o.local.clone() : point.clone();

      const isGlass = t.material === 'glass';
      const sparkColor = isGlass ? 0xdff8ff : t.id === 'dummy' ? 0xffe0c0 : 0xffe7a8;
      puff(point, power ? 10 : 5, isGlass ? 0xdff2ff : 0xfff1d6, power ? 0.18 : 0.12, 0.07, 0.45);
      sparks(point, power ? 18 : 9, sparkColor, power);
      ringWave(point, normal, isGlass ? 0xd6f4ff : 0xfff0c0, power ? 0.3 : 0.17, 1);
      if (power) confetti(point, 5);

      if (t.id === 'glass') {
        addCrack(local, power);
        t.wobble = Math.max(t.wobble, power ? 1 : 0.5);
      } else if (t.id === 'dummy') {
        t.hits += 1;
        addDent(local, normal, power);
        const dir = local.x >= 0 ? 1 : -1;
        t.spring.vx += dir * (power ? 4.6 : 2.1) + rand(-0.6, 0.6);
        t.spring.vz += (power ? 2.4 : 1.1) * (normal.z > 0 ? -1 : 1);
        setFace(t, t.hits > 6 ? 2 : t.hits > 2 ? 1 : 0);
        if (t.hits === 4 || t.hits === 9) {
          // bandage plaster
          const b = new T.Mesh(roundedBoxGeo(0.09, 0.03, 0.012, 0.01, 2), mat(0xfff3d8, { roughness: 0.9 }));
          b.position.set(rand(-0.14, 0.14), rand(0.5, 1.0), 0.145);
          b.rotation.z = rand(-0.7, 0.7);
          t.fig.add(b);
        }
      } else if (t.id === 'plates') {
        t.wobble = Math.max(t.wobble, power ? 1.6 : 0.9);
        addDent(local, normal, power);
      } else if (t.id === 'sandbag') {
        t.pend.v += (local.x >= 0 ? 1 : -1) * (power ? 3.4 : 1.8);
        addDent(local, normal, power);
      } else {
        addDent(local, normal, power);
        t.wobble = Math.max(t.wobble, power ? 1 : 0.55);
      }
    }

    function knockout(dir) {
      const t = S.target;
      if (!t || t.id !== 'dummy') return;
      t.ko = { t0: performance.now(), dir: dir || 1 };
      const p = new T.Vector3(0, 1.0, 0.2);
      confetti(p, 22);
      puff(p, 10, 0xfff0cc, 0.2, 0.2, 0.6);
    }

    function breakTarget(o) {
      const t = S.target;
      if (!t) return { id: null };
      const point = (o && o.point ? o.point : new T.Vector3(0, 0.9, 0.3)).clone();
      const id = t.id;
      if (id === 'glass') {
        t.pane.visible = false;
        t.crackGroup.visible = false;
        shards(new T.Vector3(0, t.paneCenter.y, 0.05), t.palette, 54, true);
        puff(new T.Vector3(0, t.paneCenter.y, 0.1), 16, 0xe8fbff, 0.3, 0.5, 0.8);
        sparks(new T.Vector3(0, t.paneCenter.y, 0.1), 30, 0xe6fbff, true);
        ringWave(point, new T.Vector3(0, 0, 1), 0xdff6ff, 0.95, 2);
        confetti(point, 16, [0xdff6ff, 0xffffff, 0xbfe9f8]);
        t.wobble = 1.6;
        t.broken = true;
      } else if (id === 'dummy') {
        knockout(o && o.dir);
        t.broken = true;
      } else {
        t.group.visible = false;
        const c = new T.Vector3(0, (t.bounds.yMin + t.bounds.yMax) / 2, 0.2);
        fragments(c, t.palette, 26);
        shards(c, t.palette, 12, false);
        puff(c, 16, 0xf6e7cf, 0.3, 0.42, 0.8);
        sparks(c, 24, 0xffd9a0, true);
        ringWave(c, new T.Vector3(0, 0, 1), 0xfff0d0, 0.85, 2);
        confetti(c, 18);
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
      shards(c, pal, 30, true);
      fragments(c, pal, 26);
      confetti(c, 46);
      puff(c, 20, 0xfff0d0, 0.36, 0.5, 1.0);
      sparks(c, 40, 0xffc46b, true);
      ringWave(c, new T.Vector3(0, 0, 1), 0xffd08a, 1.4, 3);
      if (t) t.broken = true;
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
        // sandbag pendulum
        if (t.pend) {
          const p = t.pend;
          p.v += -9.4 * Math.sin(p.a) * dt - 1.5 * p.v * dt;
          p.a += p.v * dt;
          t.swing.rotation.z = p.a * 0.42;
          t.swing.rotation.x = Math.sin(p.a * 0.7) * 0.05;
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
        // dummy KO flight
        if (t.ko) {
          const kp = (now - t.ko.t0) / 1000;
          t.fig.position.x = t.ko.dir * kp * 2.4;
          t.fig.position.y = 0.32 + Math.sin(Math.min(1, kp * 1.6) * Math.PI * 0.5) * 0.9 - kp * kp * 2.6;
          t.fig.rotation.z = -t.ko.dir * kp * 7;
          t.fig.rotation.x = kp * 3;
          if (kp > 0.9) t.group.visible = false;
        }
        // glass shimmer
        if (t.id === 'glass') {
          t.pane.material.opacity = 0.28 + Math.sin(now / 1600) * 0.03;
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
