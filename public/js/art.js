/* 스트레스방 — procedural 2.5D item art (canvas). Design space: x -220..220, y -480..0, base at 0. */
window.Art = (function () {
  'use strict';

  const TAU = Math.PI * 2;

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function grad(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const s of stops) g.addColorStop(s[0], s[1]);
    return g;
  }

  function ellipse(ctx, x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, TAU);
  }

  /* ---------- cracks ---------- */

  function makeCracks(seed, area, count) {
    const rnd = mulberry32(seed);
    const lines = [];
    for (let i = 0; i < count; i++) {
      const cx = area.x + area.w * (0.18 + rnd() * 0.64);
      const cy = area.y + area.h * (0.16 + rnd() * 0.68);
      const arms = 2 + Math.floor(rnd() * 2);
      const baseAng = rnd() * TAU;
      for (let a = 0; a < arms; a++) {
        const ang = baseAng + (a / arms) * TAU + (rnd() - 0.5) * 0.7;
        const len = Math.min(area.w, area.h) * (0.1 + rnd() * 0.16);
        const pts = [{ x: cx, y: cy }];
        let px = cx;
        let py = cy;
        const segs = 2 + Math.floor(rnd() * 2);
        for (let s = 0; s < segs; s++) {
          const d = len / segs;
          const jitter = ang + (rnd() - 0.5) * 0.8;
          px += Math.cos(jitter) * d;
          py += Math.sin(jitter) * d * 0.85;
          pts.push({ x: px, y: py });
        }
        lines.push(pts);
      }
    }
    return { area, lines };
  }

  function drawCracks(ctx, cracks, progress, tint) {
    if (!cracks || progress <= 0) return;
    const show = Math.max(1, Math.round(cracks.lines.length * Math.min(1, progress)));
    ctx.save();
    if (cracks.area) {
      ctx.beginPath();
      ctx.rect(cracks.area.x, cracks.area.y, cracks.area.w, cracks.area.h);
      ctx.clip();
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < show; i++) {
      const pts = cracks.lines[i];
      const local = Math.min(1, progress * cracks.lines.length - i);
      if (local <= 0) continue;
      const n = Math.max(2, Math.ceil(pts.length * local));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let p = 1; p < n; p++) ctx.lineTo(pts[p].x, pts[p].y);
      ctx.strokeStyle = tint || 'rgba(12,12,16,0.5)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ---------- sticky note ---------- */

  function wrapText(ctx, text, maxWidth, maxLines) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
        if (lines.length === maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) lines.length = maxLines;
    // long single word: hard-split
    if (lines.length === 1 && ctx.measureText(lines[0]).width > maxWidth) {
      const chars = Array.from(lines[0]);
      lines.length = 0;
      let cur = '';
      for (const ch of chars) {
        if (ctx.measureText(cur + ch).width > maxWidth) {
          lines.push(cur);
          cur = ch;
        } else cur += ch;
      }
      if (cur) lines.push(cur);
    }
    return lines.slice(0, maxLines);
  }

  function drawTag(ctx, text, cx, cy, scale) {
    if (!text) return;
    const s = scale || 1;
    const w = 168 * s;
    const h = 74 * s;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.06);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 12 * s;
    ctx.shadowOffsetY = 5 * s;
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2 + 2 * s);
    ctx.lineTo(w / 2 - 3 * s, h / 2);
    ctx.lineTo(-w / 2 + 2 * s, h / 2 - 3 * s);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'transparent';
    // tape
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.save();
    ctx.translate(-w / 2 + 22 * s, -h / 2 - 2 * s);
    ctx.rotate(-0.35);
    ctx.fillRect(-24 * s, -9 * s, 48 * s, 18 * s);
    ctx.restore();
    // text
    ctx.fillStyle = '#2a1d00';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 25 * s;
    ctx.font = `800 ${size}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
    let lines = wrapText(ctx, text, w - 22 * s, 2);
    while (size > 12 * s && lines.length > 1 && ctx.measureText(lines[0]).width > w - 22 * s) {
      size *= 0.92;
      ctx.font = `800 ${size}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
      lines = wrapText(ctx, text, w - 22 * s, 2);
    }
    const lh = size * 1.16;
    const startY = -((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => ctx.fillText(l, 0, startY + i * lh + 1 * s));
    ctx.restore();
  }

  /* ---------- items ---------- */

  function drawMonitor(ctx, s) {
    const t = s.t;
    // stand
    ctx.fillStyle = grad(ctx, 0, -90, 0, 0, [
      [0, '#3a4048'],
      [1, '#1a1d22'],
    ]);
    ctx.beginPath();
    ctx.moveTo(-26, -92);
    ctx.lineTo(26, -92);
    ctx.lineTo(34, -16);
    ctx.lineTo(-34, -16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = grad(ctx, 0, -22, 0, 0, [
      [0, '#434a54'],
      [1, '#14171b'],
    ]);
    ellipse(ctx, 0, -9, 96, 15);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ellipse(ctx, 0, -10, 96, 14);
    ctx.stroke();

    // body
    const bodyY = -372;
    const bodyH = 282;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 14;
    rr(ctx, -196, bodyY, 392, bodyH, 16);
    ctx.fillStyle = grad(ctx, -196, bodyY, 196, bodyY + bodyH, [
      [0, '#2c313a'],
      [0.5, '#20242b'],
      [1, '#12151a'],
    ]);
    ctx.fill();
    ctx.restore();

    // rim light
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2.4;
    rr(ctx, -195, bodyY + 1, 390, bodyH - 2, 15);
    ctx.stroke();

    // screen
    rr(ctx, -176, bodyY + 16, 352, bodyH - 58, 7);
    ctx.fillStyle = '#070b10';
    ctx.fill();

    // screen content
    ctx.save();
    rr(ctx, -176, bodyY + 16, 352, bodyH - 58, 7);
    ctx.clip();
    ctx.fillStyle = grad(ctx, 0, bodyY + 16, 0, bodyY + bodyH - 42, [
      [0, '#132033'],
      [1, '#0a1220'],
    ]);
    ctx.fillRect(-176, bodyY + 16, 352, bodyH);
    // editor chrome
    ctx.fillStyle = '#1b2839';
    ctx.fillRect(-176, bodyY + 16, 352, 26);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(-160 + i * 16, bodyY + 29, 4.2, 0, TAU);
      ctx.fill();
    });
    // code lines
    const cols = ['#6ad1ff', '#8ef0a8', '#ffd479', '#ff8f6b', '#b5a6ff'];
    const rnd = mulberry32(7);
    const scroll = (t * 8) % 1000;
    for (let row = 0; row < 9; row++) {
      const y = bodyY + 58 + row * 20 + (scroll % 20);
      if (y > bodyY + bodyH - 44) continue;
      let x = -158;
      const n = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < n; k++) {
        const w = 26 + rnd() * 108;
        ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
        ctx.globalAlpha = 0.62;
        ctx.fillRect(x, y, w, 7);
        x += w + 12;
      }
      ctx.globalAlpha = 1;
    }
    // error banner
    const blink = 0.65 + Math.sin(t * 5) * 0.2;
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#c81f16';
    ctx.fillRect(-150, bodyY + bodyH - 96, 300, 34);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = '800 18px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('결재 반려 — 다시 올려주세요', 0, bodyY + bodyH - 78);
    // scanlines
    ctx.globalAlpha = 0.16;
    for (let y = bodyY + 16; y < bodyY + bodyH; y += 4) {
      ctx.fillStyle = '#000';
      ctx.fillRect(-176, y, 352, 1.4);
    }
    ctx.globalAlpha = 1;
    // glare
    const gl = grad(ctx, -176, bodyY, 120, bodyY + 300, [
      [0, 'rgba(190,220,255,0.10)'],
      [1, 'rgba(190,220,255,0)'],
    ]);
    ctx.fillStyle = gl;
    ctx.fillRect(-176, bodyY + 16, 352, bodyH);
    ctx.restore();

    // brand nub
    ctx.fillStyle = '#2a3038';
    rr(ctx, -22, bodyY + bodyH - 34, 44, 12, 5);
    ctx.fill();

    drawCracks(
      ctx,
      s.cracks,
      s.crack,
      'rgba(4,10,16,0.7)'
    );

    // hit flash overlay on the whole body
    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.5;
      ctx.globalCompositeOperation = 'lighter';
      rr(ctx, -196, bodyY, 392, bodyH, 16);
      ctx.fillStyle = 'rgba(255,220,170,0.6)';
      ctx.fill();
      ctx.restore();
    }
    return { crackArea: { x: -170, y: bodyY + 20, w: 340, h: bodyH - 60 } };
  }

  function drawPrinter(ctx, s) {
    const t = s.t;
    // base shadow block
    ctx.fillStyle = '#0e1013';
    rr(ctx, -152, -26, 304, 16, 6);
    ctx.fill();

    // body
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    rr(ctx, -156, -252, 312, 232, 14);
    ctx.fillStyle = grad(ctx, -156, -252, 156, -20, [
      [0, '#e6e3dc'],
      [0.45, '#cfcbc2'],
      [1, '#94908a'],
    ]);
    ctx.fill();
    ctx.restore();

    // top scanner lid
    ctx.beginPath();
    ctx.moveTo(-160, -252);
    ctx.lineTo(160, -252);
    ctx.lineTo(148, -282);
    ctx.lineTo(-148, -282);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -160, -282, 160, -252, [
      [0, '#f1eee7'],
      [1, '#a9a49c'],
    ]);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // scanner glass slit
    ctx.fillStyle = '#3b3f45';
    rr(ctx, -132, -272, 264, 8, 4);
    ctx.fill();

    // paper feed slot + sheet
    ctx.fillStyle = '#191c20';
    rr(ctx, -104, -258, 208, 8, 3);
    ctx.fill();
    // waving paper sheet from the feeder
    const wave = Math.sin(t * 2.2) * 5;
    ctx.save();
    ctx.translate(22, -262);
    ctx.rotate(-0.05 + Math.sin(t * 1.7) * 0.02);
    ctx.fillStyle = '#f7f5ef';
    ctx.beginPath();
    ctx.moveTo(-30, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(40 + wave, -74);
    ctx.lineTo(-24 + wave, -78);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,118,110,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // print lines on the sheet
    ctx.strokeStyle = 'rgba(120,124,130,0.5)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-20 + wave * 0.6, -18 - i * 14);
      ctx.lineTo(24 + wave * 0.8, -18 - i * 14);
      ctx.stroke();
    }
    ctx.restore();

    // card slot / tray mouth
    ctx.fillStyle = '#2a2d33';
    rr(ctx, -140, -140, 280, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#0a0c0f';
    rr(ctx, -132, -136, 264, 13, 4);
    ctx.fill();

    // output tray
    ctx.beginPath();
    ctx.moveTo(-118, -112);
    ctx.lineTo(118, -112);
    ctx.lineTo(104, -86);
    ctx.lineTo(-104, -86);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, 0, -112, 0, -86, [
      [0, '#6d6a64'],
      [1, '#2c2e33'],
    ]);
    ctx.fill();

    // control panel
    ctx.fillStyle = '#22252b';
    rr(ctx, 26, -214, 108, 44, 8);
    ctx.fill();
    ctx.fillStyle = '#0d1f16';
    rr(ctx, 34, -206, 60, 22, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(110,240,170,0.85)';
    ctx.font = '700 13px "Courier New",monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.crack > 0.5 ? 'ERROR' : 'READY', 40, -194);
    ctx.fillStyle = '#3a3f47';
    ctx.beginPath();
    ctx.arc(108, -195, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(126, -195, 5, 0, TAU);
    ctx.fill();

    // vents
    ctx.strokeStyle = 'rgba(40,42,48,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(-132, -30 - i * 9);
      ctx.lineTo(-60, -30 - i * 9);
      ctx.stroke();
    }

    // brand plate
    ctx.fillStyle = 'rgba(60,62,68,0.45)';
    ctx.font = '800 13px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OFFICEJET 9000', 140, -34);

    drawCracks(ctx, s.cracks, s.crack, 'rgba(40,38,34,0.6)');

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.45;
      ctx.globalCompositeOperation = 'lighter';
      rr(ctx, -156, -252, 312, 232, 14);
      ctx.fillStyle = 'rgba(255,230,190,0.7)';
      ctx.fill();
      ctx.restore();
    }
    return { crackArea: { x: -150, y: -250, w: 300, h: 226 } };
  }

  function drawPlates(ctx, s) {
    const t = s.t;
    const layers = 6;
    for (let i = 0; i < layers; i++) {
      const y = -36 - i * 42;
      const rx = 122 - i * 2;
      const ry = 30 - i * 0.4;
      const th = 15;
      const jx = Math.sin(t * 0.8 + i * 0.7) * (0.6 + i * 0.45);
      ctx.save();
      ctx.translate(jx, y);
      ctx.rotate((i - 2.5) * 0.006 + Math.sin(t * 0.9 + i) * 0.004);

      // gap shadow
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ellipse(ctx, 4, th * 0.55, rx * 0.98, ry * 0.52);
      ctx.fill();

      // thickness (lower ellipse, darker)
      ctx.fillStyle = grad(ctx, -rx, th, rx, th, [
        [0, '#a29b90'],
        [0.42, '#ded7cb'],
        [0.78, '#efe9df'],
        [1, '#968f85'],
      ]);
      ellipse(ctx, 0, th, rx, ry);
      ctx.fill();

      // top surface
      ctx.fillStyle = grad(ctx, -rx, -ry, rx, ry, [
        [0, '#ffffff'],
        [0.45, '#fbf8f2'],
        [1, '#dcd5c9'],
      ]);
      ellipse(ctx, 0, 0, rx, ry);
      ctx.fill();

      // blue double rim
      ctx.strokeStyle = 'rgba(43,86,150,0.72)';
      ctx.lineWidth = 2.6;
      ellipse(ctx, 0, -1, rx - 5, ry - 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(43,86,150,0.32)';
      ctx.lineWidth = 1.4;
      ellipse(ctx, 0, -1, rx - 13, ry - 4);
      ctx.stroke();

      // specular
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx - 2, ry - 1, 0, Math.PI * 1.05, Math.PI * 1.62);
      ctx.stroke();

      // chipped edge
      if (s.crack > 0.28 + i * 0.07) {
        ctx.fillStyle = 'rgba(70,68,64,0.5)';
        ctx.beginPath();
        const bx = -rx * 0.64;
        const by = -ry * 0.1;
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 28, by - 15);
        ctx.lineTo(bx + 17, by + 17);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // blue & white teacup on top
    ctx.save();
    ctx.translate(Math.sin(t * 1.1) * 3, -36 - layers * 42 - 2);
    ctx.fillStyle = '#f4efe6';
    ellipse(ctx, 0, 2, 60, 17);
    ctx.fill();
    ctx.strokeStyle = 'rgba(43,86,150,0.55)';
    ctx.lineWidth = 2;
    ellipse(ctx, 0, 2, 53, 14);
    ctx.stroke();
    // handle (behind the cup body)
    ctx.strokeStyle = '#efe9dd';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(36, -26, 13, -1.0, 1.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,140,120,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(36, -26, 18, -0.95, 1.05);
    ctx.stroke();
    // cup
    ctx.beginPath();
    ctx.moveTo(-40, -48);
    ctx.lineTo(40, -48);
    ctx.quadraticCurveTo(33, -2, 0, 0);
    ctx.quadraticCurveTo(-33, -2, -40, -48);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -40, -48, 40, 0, [
      [0, '#ffffff'],
      [0.5, '#f8f4eb'],
      [1, '#cbc4b7'],
    ]);
    ctx.fill();
    ctx.fillStyle = 'rgba(43,86,150,0.65)';
    ctx.fillRect(-34, -36, 68, 5);
    ctx.fillRect(-30, -26, 60, 3);
    // tea surface
    ctx.fillStyle = '#6b3f1d';
    ellipse(ctx, 0, -48, 37, 8.6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,235,200,0.35)';
    ellipse(ctx, -11, -50, 12, 3);
    ctx.fill();
    ctx.restore();

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.4;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,245,225,0.85)';
      ellipse(ctx, 0, -170, 150, 190);
      ctx.fill();
      ctx.restore();
    }
    drawCracks(ctx, s.cracks, s.crack, 'rgba(90,86,78,0.5)');
    return { crackArea: { x: -140, y: -340, w: 280, h: 330 } };
  }

  function drawPhone(ctx, s) {
    const t = s.t;
    const shake = s.crack > 0.55 ? Math.sin(t * 40) * 1.6 : 0;
    ctx.save();
    ctx.translate(shake, 0);

    // body
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 28;
    ctx.shadowOffsetY = 16;
    rr(ctx, -116, -436, 232, 428, 34);
    ctx.fillStyle = grad(ctx, -116, -436, 116, -8, [
      [0, '#4d535c'],
      [0.4, '#23272d'],
      [1, '#101317'],
    ]);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    rr(ctx, -115, -435, 230, 426, 33);
    ctx.stroke();

    // screen
    rr(ctx, -104, -424, 208, 404, 24);
    ctx.fillStyle = '#0b0f14';
    ctx.fill();
    ctx.save();
    rr(ctx, -104, -424, 208, 404, 24);
    ctx.clip();
    // chat ui
    ctx.fillStyle = '#9fb7ca';
    ctx.fillRect(-104, -424, 208, 404);
    // header
    ctx.fillStyle = '#8ea7bb';
    ctx.fillRect(-104, -424, 208, 38);
    // chat lines texture
    ctx.fillStyle = 'rgba(70,90,110,0.16)';
    for (let gy = -386; gy < -20; gy += 46) ctx.fillRect(-104, gy, 208, 1);
    // bubbles
    const bubbles = [
      { y: -360, w: 128, me: false, h: 40 },
      { y: -306, w: 150, me: true, h: 52 },
      { y: -240, w: 112, me: false, h: 40 },
      { y: -186, w: 158, me: true, h: 66 },
      { y: -100, w: 132, me: false, h: 40 },
      { y: -46, w: 146, me: true, h: 52 },
    ];
    bubbles.forEach((b, i) => {
      const isMe = b.me;
      const x = isMe ? 94 - b.w : -94;
      ctx.fillStyle = isMe ? '#fee500' : '#ffffff';
      rr(ctx, x, b.y, b.w, b.h, 10);
      ctx.fill();
      ctx.fillStyle = 'rgba(40,40,40,0.55)';
      const lines = Math.max(2, Math.round(b.h / 18));
      for (let l = 0; l < lines; l++) {
        ctx.fillRect(x + 10, b.y + 10 + l * 13, b.w - 26 - (l % 2) * 18, 5);
      }
    });
    // "읽지 않음" badge
    ctx.fillStyle = '#ff3b2f';
    ctx.beginPath();
    ctx.arc(70, -384, 15, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 17px "Pretendard",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('1', 70, -383);
    // glare
    ctx.fillStyle = grad(ctx, -104, -424, 60, -200, [
      [0, 'rgba(255,255,255,0.10)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    ctx.fillRect(-104, -424, 208, 404);
    // damage darkening
    if (s.crack > 0) {
      ctx.fillStyle = `rgba(20,20,24,${Math.min(0.35, s.crack * 0.4)})`;
      ctx.fillRect(-104, -424, 208, 404);
    }
    ctx.restore();

    drawCracks(ctx, s.cracks, s.crack, 'rgba(10,12,18,0.7)');

    // confident floating notification card
    const bob = Math.sin(t * 2.4) * 4;
    ctx.save();
    ctx.translate(120, -330 + bob);
    ctx.rotate(0.08);
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    rr(ctx, 0, 0, 126, 62, 14);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#ff3b2f';
    ctx.beginPath();
    ctx.arc(18, 18, 7, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#26292e';
    ctx.font = '800 12px "Pretendard",system-ui,sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('카톡 12개', 32, 22);
    ctx.fillStyle = 'rgba(38,41,46,0.6)';
    ctx.font = '600 11px "Pretendard",system-ui,sans-serif';
    ctx.fillText('새벽 2:41', 10, 46);
    ctx.restore();

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.45;
      ctx.globalCompositeOperation = 'lighter';
      rr(ctx, -116, -436, 232, 428, 34);
      ctx.fillStyle = 'rgba(220,235,255,0.8)';
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return { crackArea: { x: -100, y: -420, w: 200, h: 396 } };
  }

  function drawBox(ctx, s) {
    const t = s.t;
    const topY = -268;
    // floor shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ellipse(ctx, 6, -2, 196, 22);
    ctx.fill();

    // side face
    ctx.beginPath();
    ctx.moveTo(172, -236);
    ctx.lineTo(196, -252);
    ctx.lineTo(196, -18);
    ctx.lineTo(172, -2);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, 172, -236, 196, 0, [
      [0, '#8a5f33'],
      [1, '#5e3d1c'],
    ]);
    ctx.fill();

    // top face
    ctx.beginPath();
    ctx.moveTo(-188, topY);
    ctx.lineTo(-164, topY - 16);
    ctx.lineTo(196, topY - 16);
    ctx.lineTo(172, topY);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, 0, topY - 16, 0, topY, [
      [0, '#d9a86a'],
      [1, '#b7813f'],
    ]);
    ctx.fill();

    // front face
    ctx.beginPath();
    ctx.moveTo(-188, topY);
    ctx.lineTo(172, topY);
    ctx.lineTo(172, -2);
    ctx.lineTo(-188, -2);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -188, topY, 172, 0, [
      [0, '#d4a367'],
      [0.45, '#bd8a4c'],
      [1, '#8f632f'],
    ]);
    ctx.fill();

    // tape
    ctx.fillStyle = 'rgba(246,236,208,0.55)';
    ctx.fillRect(-14, topY - 16, 30, 22);
    ctx.fillRect(-14, topY, 30, 60);

    // label
    ctx.save();
    ctx.rotate(-0.02);
    ctx.fillStyle = '#f7f4ec';
    ctx.fillRect(-160, -190, 268, 108);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 2;
    ctx.strokeRect(-160, -190, 268, 108);
    ctx.fillStyle = '#1d1b18';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '800 20px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif';
    ctx.fillText('최종_진짜최종_수정.pdf', -148, -156);
    ctx.font = '700 14px "Pretendard",system-ui,sans-serif';
    ctx.fillStyle = 'rgba(30,28,24,0.55)';
    ctx.fillText('수정일 2026.12.14 03:12', -148, -128);
    ctx.fillText('담당: 김과장 / 검토중', -148, -106);
    ctx.restore();

    // papers sticking out of the top
    const rnd = mulberry32(31);
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.translate(-70 + i * 52, topY - 6);
      ctx.rotate(-0.22 + rnd() * 0.45 + Math.sin(t * 1.3 + i) * 0.02);
      ctx.fillStyle = i % 2 ? '#f4f1e8' : '#e9e5da';
      ctx.fillRect(-24, -72, 52, 76);
      ctx.strokeStyle = 'rgba(120,116,106,0.45)';
      ctx.lineWidth = 1.3;
      ctx.strokeRect(-24, -72, 52, 76);
      ctx.strokeStyle = 'rgba(120,120,120,0.5)';
      for (let l = 0; l < 4; l++) {
        ctx.beginPath();
        ctx.moveTo(-16, -56 + l * 12);
        ctx.lineTo(18, -56 + l * 12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // corner crease lines
    ctx.strokeStyle = 'rgba(60,40,18,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-188, -60);
    ctx.lineTo(172, -78);
    ctx.stroke();

    drawCracks(ctx, s.cracks, s.crack, 'rgba(60,38,14,0.5)');

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.4;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,230,190,0.75)';
      ctx.fillRect(-188, topY - 16, 384, 284);
      ctx.restore();
    }
    return { crackArea: { x: -180, y: topY, w: 350, h: 258 } };
  }

  function drawSandbag(ctx, s) {
    const t = s.t;
    const sway = Math.sin(t * 1.05) * 0.04;
    ctx.save();
    ctx.translate(0, -470);
    ctx.rotate(sway);
    ctx.translate(0, 470);

    const bagTop = -358;
    const bagH = 320;
    const halfW = 86;

    // chain links
    let cy = -474;
    while (cy < -402) {
      ctx.strokeStyle = '#9aa0a8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, cy, 5, 9, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(-1, cy, 5, 9, 0, Math.PI, Math.PI * 1.7);
      ctx.stroke();
      cy += 15;
    }
    // ring
    ctx.strokeStyle = '#c9ccd2';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, -394, 15, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -394, 15, Math.PI * 1.05, Math.PI * 1.6);
    ctx.stroke();

    // mounting bracket
    ctx.fillStyle = '#3c4046';
    rr(ctx, -40, -378, 80, 28, 7);
    ctx.fill();
    ctx.fillStyle = '#5c626b';
    rr(ctx, -40, -378, 80, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#2a2d32';
    ctx.beginPath();
    ctx.arc(-26, -358, 4.4, 0, TAU);
    ctx.arc(26, -358, 4.4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -376);
    ctx.lineTo(14, -376);
    ctx.stroke();

    // bag body
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 18;
    ctx.beginPath();
    ctx.moveTo(-halfW, bagTop + 24);
    ctx.quadraticCurveTo(-halfW - 14, bagTop + bagH * 0.55, -halfW + 14, bagTop + bagH - 10);
    ctx.quadraticCurveTo(0, bagTop + bagH + 14, halfW - 14, bagTop + bagH - 10);
    ctx.quadraticCurveTo(halfW + 14, bagTop + bagH * 0.55, halfW, bagTop + 24);
    ctx.quadraticCurveTo(0, bagTop - 6, -halfW, bagTop + 24);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -halfW, bagTop, halfW, bagTop + bagH, [
      [0, '#7d2018'],
      [0.22, '#c2412b'],
      [0.48, '#b03526'],
      [0.75, '#82211a'],
      [1, '#45100d'],
    ]);
    ctx.fill();
    ctx.restore();

    // rim light left / right shading
    ctx.strokeStyle = 'rgba(255,175,130,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-halfW + 8, bagTop + 40);
    ctx.quadraticCurveTo(-halfW - 6, bagTop + bagH * 0.5, -halfW + 22, bagTop + bagH - 16);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,10,6,0.4)';
    ctx.beginPath();
    ctx.moveTo(halfW - 10, bagTop + 40);
    ctx.quadraticCurveTo(halfW + 4, bagTop + bagH * 0.5, halfW - 24, bagTop + bagH - 16);
    ctx.stroke();

    // stitching
    ctx.strokeStyle = 'rgba(255,215,180,0.4)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 8]);
    ctx.beginPath();
    ctx.moveTo(0, bagTop + 20);
    ctx.lineTo(0, bagTop + bagH - 6);
    ctx.stroke();
    ctx.setLineDash([]);

    // straps
    ctx.fillStyle = 'rgba(44,24,16,0.72)';
    ctx.fillRect(-halfW, bagTop + 62, halfW * 2, 20);
    ctx.fillRect(-halfW + 8, bagTop + bagH - 84, halfW * 2 - 16, 20);
    ctx.fillStyle = 'rgba(255,220,180,0.14)';
    ctx.fillRect(-halfW, bagTop + 62, halfW * 2, 3);

    // dents
    const rnd = mulberry32(77);
    const dents = Math.round(s.crack * 8);
    for (let i = 0; i < dents; i++) {
      const dx = (rnd() - 0.5) * 120;
      const dy = bagTop + 100 + rnd() * (bagH - 180);
      ctx.fillStyle = 'rgba(45,10,6,0.26)';
      ellipse(ctx, dx, dy, 22 + rnd() * 14, 13 + rnd() * 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,180,140,0.16)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(dx, dy - 3, 22 + rnd() * 14, 13 + rnd() * 8, 0, Math.PI, Math.PI * 1.7);
      ctx.stroke();
    }

    // weight tag
    ctx.save();
    ctx.translate(halfW - 34, bagTop + 42);
    ctx.rotate(0.14);
    ctx.fillStyle = '#e8dfc8';
    ctx.fillRect(-32, -18, 64, 36);
    ctx.fillStyle = 'rgba(50,40,30,0.7)';
    ctx.font = '800 15px "Pretendard",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('60kg', 0, 1);
    ctx.restore();

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.4;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,200,160,0.8)';
      ellipse(ctx, 0, bagTop + bagH / 2, halfW, bagH / 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return { crackArea: { x: -80, y: -350, w: 160, h: 320 } };
  }

  /* ---------- registry ---------- */

  const ITEMS = [
    {
      id: 'monitor',
      name: '회사 모니터',
      short: '모니터',
      material: 'plastic',
      hp: 120,
      width: 400,
      height: 380,
      tagY: -260,
      tagScale: 1,
      shards: ['#2a2f38', '#3d444f', '#6ad1ff', '#171a1f', '#8ef0a8'],
      draw: drawMonitor,
    },
    {
      id: 'plates',
      name: '도자기 접시 탑',
      short: '접시',
      material: 'ceramic',
      hp: 100,
      width: 300,
      height: 400,
      tagY: -212,
      tagScale: 0.95,
      shards: ['#ffffff', '#efe9df', '#cfd8e6', '#9aa7bb'],
      draw: drawPlates,
    },
    {
      id: 'printer',
      name: '말 안 듣는 복합기',
      short: '복합기',
      material: 'plastic',
      hp: 130,
      width: 340,
      height: 320,
      tagY: -190,
      tagScale: 0.92,
      shards: ['#e6e3dc', '#cfcbc2', '#9c988f', '#f7f5ef', '#3b3f45'],
      draw: drawPrinter,
    },
    {
      id: 'phone',
      name: '새벽 카톡 폰',
      short: '폰',
      material: 'glass',
      hp: 95,
      width: 236,
      height: 450,
      tagY: -300,
      tagScale: 0.85,
      shards: ['#252a30', '#4d535c', '#a9bed1', '#fee500', '#ff3b2f'],
      draw: drawPhone,
    },
    {
      id: 'pdfbox',
      name: '최종_진짜최종_수정.pdf',
      short: '서류박스',
      material: 'paper',
      hp: 110,
      width: 400,
      height: 340,
      tagY: -34,
      tagScale: 1,
      shards: ['#d4a367', '#bd8a4c', '#f7f4ec', '#f0ede2', '#8f632f'],
      draw: drawBox,
    },
    {
      id: 'sandbag',
      name: '샌드백',
      short: '샌드백',
      material: 'leather',
      hp: 160,
      width: 260,
      height: 500,
      tagY: -200,
      tagScale: 0.9,
      shards: ['#c8432f', '#8e2a22', '#4d130f', '#c9ccd2'],
      draw: drawSandbag,
    },
  ];

  const BY_ID = {};
  ITEMS.forEach((it) => (BY_ID[it.id] = it));

  function newInstance(id, seed) {
    const def = BY_ID[id];
    const s = seed || Math.floor(Math.random() * 1e6);
    const area = def.id === 'plates'
      ? { x: -140, y: -330, w: 280, h: 320 }
      : def.id === 'sandbag'
        ? { x: -88, y: -320, w: 176, h: 280 }
        : def.id === 'phone'
          ? { x: -100, y: -420, w: 200, h: 390 }
          : def.id === 'pdfbox'
            ? { x: -180, y: -260, w: 350, h: 250 }
            : def.id === 'printer'
              ? { x: -150, y: -250, w: 300, h: 226 }
              : { x: -170, y: -356, w: 340, h: 220 };
    return {
      def,
      seed: s,
      cracks: makeCracks(s, area, 9),
      hp: def.hp,
      maxHp: def.hp,
      bornAt: performance.now(),
    };
  }

  /* ---------- weapon icons (SVG) ---------- */

  const WEAPON_SVG = {
    bat: `<svg viewBox="0 0 32 32"><g transform="rotate(34 16 16)"><rect x="14.3" y="17" width="3.4" height="12" rx="1.7" fill="#2f2117"/><rect x="13.5" y="17" width="5" height="2.4" rx="1.2" fill="#d9a86a"/><path d="M13.4 17.6C13.4 11 14.6 5.4 16 2.6c1.4 2.8 2.6 8.4 2.6 15z" fill="#e3b782"/><path d="M14.8 17c0-5.4.8-10.2 1.2-12.4.4 2.2 1.2 7 1.2 12.4z" fill="#c08f4f" opacity=".55"/></g></svg>`,
    hammer: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="14.5" y="11" width="3" height="18" rx="1.5" fill="#9a6a3a"/><rect x="14.5" y="11" width="1.3" height="18" fill="#d9a86a" opacity=".45"/><rect x="7.2" y="2.6" width="17.6" height="8.6" rx="2.4" fill="#8e98a4"/><rect x="7.9" y="3.4" width="16.2" height="2.8" rx="1.4" fill="#e6ecf3"/><rect x="7.2" y="9.2" width="17.6" height="2" rx="1" fill="#59616b"/><rect x="9.2" y="5.2" width="1.8" height="5.4" fill="#ffffff" opacity=".22"/></g></svg>`,
    glove: `<svg viewBox="0 0 32 32"><path d="M9.5 18.6C7.6 16.2 7.8 12 10 9.4c2.6-3.1 7.6-4 11.6-2 4 2 5.8 6.2 4.8 10.4-1 4.2-4.8 7-9 6.4-3-.4-5.8-2.6-7.9-5.6z" fill="#d92b22"/><path d="M10.7 9.7c2.2-2.8 6.3-3.4 9.9-1.8" stroke="#ff9585" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M12.6 21.4c3.4 1.6 7.8 1.2 11-1.2" stroke="#7d1610" stroke-width="1.7" fill="none" stroke-linecap="round"/><rect x="4.2" y="17.6" width="6.6" height="8.4" rx="2.6" transform="rotate(-16 7.5 21.8)" fill="#b3241b"/><path d="M20.4 12.6h3.2M20.4 24.4l2.6 1.4" stroke="#7d1610" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    pan: `<svg viewBox="0 0 32 32"><g transform="rotate(-24 16 16)"><rect x="19.6" y="6.4" width="3.4" height="15.4" rx="1.7" fill="#2a2c30"/><rect x="19.6" y="6.4" width="1.3" height="15.4" fill="#5b6169" opacity=".6"/><circle cx="13" cy="12.6" r="9.2" fill="#3b3f45"/><circle cx="13" cy="12.6" r="7.4" fill="#16181c"/><path d="M6.2 8.4A9.2 9.2 0 0 1 14.8 3.4" stroke="#aeb7c1" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="13" cy="12.6" r="3.6" fill="#2b3036" opacity=".75"/></g></svg>`,
  };

  function drawWeaponShape(ctx, weapon, len) {
    // drawn along +x, grip at the origin
    if (weapon === 'bat') {
      const g = ctx.createLinearGradient(0, -len * 0.06, 0, len * 0.06);
      g.addColorStop(0, '#f3d3a4');
      g.addColorStop(0.45, '#c99a5c');
      g.addColorStop(1, '#7a5228');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -len * 0.022);
      ctx.lineTo(len * 0.22, -len * 0.028);
      ctx.quadraticCurveTo(len * 0.82, -len * 0.072, len * 0.99, -len * 0.058);
      ctx.quadraticCurveTo(len * 1.04, 0, len * 0.99, len * 0.058);
      ctx.quadraticCurveTo(len * 0.82, len * 0.072, len * 0.22, len * 0.028);
      ctx.lineTo(0, len * 0.022);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#20140c';
      ctx.fillRect(0, -len * 0.026, len * 0.17, len * 0.052);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, -len * 0.026, len * 0.17, len * 0.01);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = Math.max(1, len * 0.006);
      ctx.beginPath();
      ctx.moveTo(len * 0.2, -len * 0.034);
      ctx.lineTo(len * 0.9, -len * 0.046);
      ctx.stroke();
    } else if (weapon === 'hammer') {
      const hg = ctx.createLinearGradient(0, -len * 0.02, 0, len * 0.02);
      hg.addColorStop(0, '#d9a76a');
      hg.addColorStop(1, '#6f4722');
      ctx.fillStyle = hg;
      ctx.fillRect(0, -len * 0.015, len * 0.78, len * 0.03);
      ctx.fillStyle = '#1b1b1e';
      ctx.fillRect(0, -len * 0.021, len * 0.22, len * 0.042);
      const hl = len * 0.16; // head length along the handle
      const hh = len * 0.075; // head half height
      ctx.save();
      ctx.translate(len * 0.76, 0);
      const mg = ctx.createLinearGradient(0, -hh, 0, hh);
      mg.addColorStop(0, '#eef3f8');
      mg.addColorStop(0.35, '#aeb9c5');
      mg.addColorStop(0.72, '#79838f');
      mg.addColorStop(1, '#454c55');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(hl * 0.06, -hh);
      ctx.lineTo(hl * 0.94, -hh * 0.9);
      ctx.lineTo(hl, 0);
      ctx.lineTo(hl * 0.94, hh * 0.9);
      ctx.lineTo(hl * 0.06, hh);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.lineWidth = Math.max(1, len * 0.005);
      ctx.stroke();
      // far end face
      ctx.fillStyle = 'rgba(30,34,39,0.55)';
      ctx.beginPath();
      ctx.ellipse(hl * 0.06, 0, hl * 0.09, hh, 0, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.restore();
    } else if (weapon === 'glove') {
      ctx.fillStyle = '#8d1a12';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, -len * 0.045, len * 0.72, len * 0.09, len * 0.045);
      else ctx.rect(0, -len * 0.045, len * 0.72, len * 0.09);
      ctx.fill();
      ctx.fillStyle = '#f1efe8';
      ctx.fillRect(len * 0.63, -len * 0.075, len * 0.08, len * 0.15);
      const fg = ctx.createRadialGradient(len * 0.85, -len * 0.03, 2, len * 0.86, 0, len * 0.15);
      fg.addColorStop(0, '#ff6a5a');
      fg.addColorStop(0.6, '#d92b22');
      fg.addColorStop(1, '#7d1610');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(len * 0.85, 0, len * 0.15, len * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,10,6,0.5)';
      ctx.lineWidth = Math.max(1, len * 0.006);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(len * (0.86 + i * 0.03), -len * 0.06);
        ctx.lineTo(len * (0.87 + i * 0.03), len * 0.05);
        ctx.stroke();
      }
    } else if (weapon === 'pan') {
      ctx.fillStyle = '#26282d';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(0, -len * 0.024, len * 0.74, len * 0.048, len * 0.024);
      else ctx.rect(0, -len * 0.024, len * 0.74, len * 0.048);
      ctx.fill();
      ctx.fillStyle = '#3c3f45';
      ctx.fillRect(0, -len * 0.024, len * 0.2, len * 0.048);
      const px = len * 0.84;
      const pr = len * 0.15;
      const pg = ctx.createRadialGradient(px - pr * 0.3, -pr * 0.3, pr * 0.2, px, 0, pr);
      pg.addColorStop(0, '#5a5f66');
      pg.addColorStop(0.6, '#2b2e33');
      pg.addColorStop(1, '#14161a');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, 0, pr, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = Math.max(1.4, len * 0.014);
      ctx.beginPath();
      ctx.arc(px, 0, pr - 2, Math.PI * 1.1, Math.PI * 1.75);
      ctx.stroke();
    }
  }

  return { ITEMS, BY_ID, newInstance, drawTag, drawWeaponShape, grad, rr, ellipse, mulberry32 };
})();
