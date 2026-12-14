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

  /* ---------- glass wall ---------- */

  function rrnd(a, b) {
    return a + Math.random() * (b - a);
  }

  function makeGlassImpact(x, y, radius, seed) {
    const r = mulberry32(seed || 1);
    const arms = [];
    const n = 8 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * TAU + (r() - 0.5) * 0.32;
      let a = a0;
      let px = x;
      let py = y;
      const pts = [{ x, y }];
      const segs = 3 + Math.floor(r() * 3);
      const len = radius * (0.5 + r() * 0.85);
      for (let s = 0; s < segs; s++) {
        a += (r() - 0.5) * 0.5;
        const d = len / segs;
        px += Math.cos(a) * d;
        py += Math.sin(a) * d;
        pts.push({ x: px, y: py });
      }
      arms.push(pts);
    }
    const webs = [];
    const rings = 2 + Math.floor(r() * 2);
    for (let ri = 1; ri <= rings; ri++) {
      const f = ri / (rings + 0.55);
      const poly = arms.map((arm) => {
        const idx = Math.min(arm.length - 1, Math.max(1, Math.round(f * (arm.length - 1))));
        return arm[idx];
      });
      webs.push(poly);
    }
    // the punched-out hole: irregular polygon that grows with damage
    const hole = [];
    const hn = 11;
    for (let i = 0; i < hn; i++) {
      const a = (i / hn) * TAU;
      const rr2 = radius * (0.36 + r() * 0.1);
      hole.push({ x: x + Math.cos(a) * rr2, y: y + Math.sin(a) * rr2 });
    }
    return { x, y, r: radius, arms, webs, hole, chip: r() };
  }

  function drawGlassImpact(ctx, im, k) {
    if (k <= 0) return;
    // stressed / frosted zone
    const fg = ctx.createRadialGradient(im.x, im.y, 1, im.x, im.y, im.r * 1.3);
    fg.addColorStop(0, `rgba(255,255,255,${0.16 * k})`);
    fg.addColorStop(0.32, `rgba(213,244,252,${0.1 * k})`);
    fg.addColorStop(0.72, `rgba(186,226,238,${0.06 * k})`);
    fg.addColorStop(1, 'rgba(186,226,238,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(im.x, im.y, im.r * 1.3, 0, TAU);
    ctx.fill();

    // milky chip core
    ctx.fillStyle = `rgba(248,253,255,${0.5 * k})`;
    ctx.beginPath();
    ctx.arc(im.x, im.y, im.r * 0.1 * k, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const drawPath = (pts, upto, width, color) => {
      const n = Math.max(2, Math.ceil(pts.length * upto));
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < n; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    };

    // arms: dark fracture + bright specular hairline
    for (let i = 0; i < im.arms.length; i++) {
      const arm = im.arms[i];
      const upto = Math.min(1, k * 1.15);
      drawPath(arm, upto, 3.2, `rgba(22,58,72,${0.55 * Math.min(1, k)})`);
      drawPath(arm, upto, 1.5, `rgba(255,255,255,${0.85 * Math.min(1, k)})`);
    }
    // web chords
    for (let w = 0; w < im.webs.length; w++) {
      const poly = im.webs[w];
      const a = 0.28 * k;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
      ctx.closePath();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = `rgba(230,248,255,${a})`;
      ctx.stroke();
      ctx.lineWidth = 2.1;
      ctx.strokeStyle = `rgba(16,44,54,${a * 0.55})`;
      ctx.stroke();
    }
    // tiny loose flakes around the impact
    const r = mulberry32(Math.round(im.x * 31 + im.y * 17 + im.r * 7));
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU;
      const d = im.r * (0.16 + r() * 0.85);
      const x = im.x + Math.cos(a) * d;
      const y = im.y + Math.sin(a) * d;
      const s = 2 + r() * 5;
      ctx.fillStyle = `rgba(255,255,255,${0.14 + r() * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y - s * 0.4);
      ctx.lineTo(x + s * 0.5, y + s * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function glassInit(it) {
    it.impacts = [];
    it.shattered = false;
  }

  function drawGlass(ctx, s) {
    const it = s.it || {};
    const W = 380;
    const H = 440;
    const L = -W / 2 + 8;
    const R = W / 2 - 8;
    const T = -H + 14;
    const B = -30;
    const dmg = s.crack || 0;

    // floor shadow + base plinth
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ellipse(ctx, 0, -4, 150, 18);
    ctx.fill();
    ctx.fillStyle = grad(ctx, 0, -34, 0, 0, [
      [0, '#31363e'],
      [1, '#0b0d10'],
    ]);
    rr(ctx, -152, -32, 304, 32, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.5;
    rr(ctx, -150, -30, 300, 4, 2);
    ctx.stroke();

    if (!it.shattered) {
      // the pane: one path with real punched-out holes (even-odd fill)
      const pane = new Path2D();
      pane.rect(L, T, R - L, B - T);
      const imps = it.impacts || [];
      for (let i = 0; i < imps.length; i++) {
        const h = imps[i].hole;
        if (!h || !h.length) continue;
        pane.moveTo(h[0].x, h[0].y);
        for (let v = 1; v < h.length; v++) pane.lineTo(h[v].x, h[v].y);
        pane.closePath();
      }

      ctx.save();
      ctx.clip(pane, 'evenodd');
      ctx.fillStyle = grad(ctx, L, T, R, B, [
        [0, 'rgba(132,212,240,0.46)'],
        [0.34, 'rgba(112,196,228,0.3)'],
        [0.66, 'rgba(100,188,222,0.28)'],
        [1, 'rgba(150,222,244,0.4)'],
      ]);
      ctx.fill(pane, 'evenodd');

      // glass thickness at the edges
      ctx.strokeStyle = 'rgba(96,166,190,0.22)';
      ctx.lineWidth = 9;
      ctx.strokeRect(L + 4.5, T + 4.5, R - L - 9, B - T - 9);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(L + 1, T + 1, R - L - 2, B - T - 2);

      // faint sand-blast frosting creeping in with damage
      if (dmg > 0.02) {
        const fgz = ctx.createRadialGradient(0, (T + B) / 2, 20, 0, (T + B) / 2, W * 0.7);
        fgz.addColorStop(0, `rgba(228,248,255,${0.06 * dmg})`);
        fgz.addColorStop(1, `rgba(210,240,250,${0.12 * dmg})`);
        ctx.fillStyle = fgz;
        ctx.fillRect(L, T, R - L, B - T);
      }

      // big soft window reflections
      ctx.fillStyle = 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.moveTo(L + 18, B);
      ctx.lineTo(L + 96, T + 6);
      ctx.lineTo(L + 150, T + 6);
      ctx.lineTo(L + 62, B);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.moveTo(L + 132, B);
      ctx.lineTo(L + 208, T + 6);
      ctx.lineTo(L + 228, T + 6);
      ctx.lineTo(L + 152, B);
      ctx.closePath();
      ctx.fill();

      // top-edge glow
      const tg = ctx.createLinearGradient(0, T, 0, T + 70);
      tg.addColorStop(0, 'rgba(255,255,255,0.22)');
      tg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(L, T, R - L, 70);

      // impacts
      const imp = it.impacts || [];
      for (let i = 0; i < imp.length; i++) {
        const age = (s.now - imp[i].born) / 150;
        drawGlassImpact(ctx, imp[i], Math.min(1, age));
      }

      // punched-hole rims: bright broken edge + inner shade
      for (let i = 0; i < imp.length; i++) {
        const im = imp[i];
        const h = im.hole;
        if (!h || !h.length) continue;
        const poly = (inset) => {
          ctx.beginPath();
          for (let v = 0; v < h.length; v++) {
            const dx = h[v].x - im.x;
            const dy = h[v].y - im.y;
            const l = Math.hypot(dx, dy) || 1;
            const x = im.x + dx - (dx / l) * inset;
            const y = im.y + dy - (dy / l) * inset;
            v === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
          }
          ctx.closePath();
        };
        // hole depth: dark inner wall on the far side, lit edge on the near side
        const hr = im.r * 0.4;
        ctx.beginPath();
        ctx.arc(im.x, im.y, hr, -Math.PI * 0.18, Math.PI * 0.9);
        ctx.strokeStyle = 'rgba(28,78,98,0.42)';
        ctx.lineWidth = Math.max(4, im.r * 0.09);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(im.x, im.y, hr, Math.PI * 0.86, Math.PI * 1.94);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = Math.max(2.4, im.r * 0.05);
        ctx.stroke();
        poly(2.2);
        ctx.strokeStyle = 'rgba(130,210,232,0.7)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        // inner shadow inside the hole (clipped to the opening)
        ctx.save();
        poly(0);
        ctx.clip();
        poly(0);
        ctx.strokeStyle = 'rgba(18,58,78,0.38)';
        ctx.lineWidth = 14;
        ctx.stroke();
        ctx.restore();
      }

      // fine craze lines spreading from the biggest impact zone
      if (dmg > 0.35) {
        const r = mulberry32(913);
        ctx.strokeStyle = `rgba(255,255,255,${(dmg - 0.35) * 0.4})`;
        ctx.lineWidth = 0.9;
        for (let i = 0; i < 26; i++) {
          const x = L + r() * (R - L);
          const y = T + r() * (B - T);
          const a = r() * TAU;
          const l = 12 + r() * 44;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
          ctx.stroke();
        }
      }
      ctx.restore();

      // green tempered edge
      ctx.strokeStyle = 'rgba(150,236,214,0.5)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(L + 1, T + 1, R - L - 2, B - T - 2);
    } else {
      // shattered: jagged remnants left clinging to the frame
      const r = mulberry32(777);
      ctx.fillStyle = 'rgba(214,246,252,0.22)';
      for (let i = 0; i < 9; i++) {
        const side = i % 2;
        const y0 = T + (i / 9) * (B - T);
        const h = (B - T) / 8;
        const w = 12 + r() * 26;
        ctx.beginPath();
        if (side) {
          ctx.moveTo(R, y0);
          ctx.lineTo(R - w, y0 + h * 0.4);
          ctx.lineTo(R - w * 0.4, y0 + h * 0.75);
          ctx.lineTo(R, y0 + h);
        } else {
          ctx.moveTo(L, y0);
          ctx.lineTo(L + w, y0 + h * 0.45);
          ctx.lineTo(L + w * 0.35, y0 + h * 0.8);
          ctx.lineTo(L, y0 + h);
        }
        ctx.closePath();
        ctx.fill();
      }
      // a hanging shard
      const sway = Math.sin(s.t * 4) * 0.06;
      ctx.save();
      ctx.translate(-40, T + 6);
      ctx.rotate(sway);
      ctx.fillStyle = 'rgba(224,250,255,0.3)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(46, 4);
      ctx.lineTo(16, 58);
      ctx.lineTo(-8, 40);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // frame (drawn after the pane so it overlaps the glass edge)
    const fr = 15;
    const frameGrad = (x0, y0, x1, y1) =>
      grad(ctx, x0, y0, x1, y1, [
        [0, '#ffffff'],
        [0.28, '#dfe9f2'],
        [0.62, '#bccedc'],
        [1, '#94a9bb'],
      ]);
    // top
    ctx.fillStyle = frameGrad(0, T - fr, 0, T);
    ctx.fillRect(L - fr, T - fr, R - L + fr * 2, fr);
    // bottom
    ctx.fillStyle = frameGrad(0, B, 0, B + fr);
    ctx.fillRect(L - fr, B, R - L + fr * 2, fr);
    // sides
    ctx.fillStyle = frameGrad(L - fr, 0, L, 0);
    ctx.fillRect(L - fr, T - fr, fr, B - T + fr * 2);
    ctx.fillStyle = frameGrad(R, 0, R + fr, 0);
    ctx.fillRect(R, T - fr, fr, B - T + fr * 2);
    // inner bevel highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(L, T, R - L, B - T);
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(L - 2.5, T - 2.5, R - L + 5, B - T + 5);

    // corner bolts
    ctx.fillStyle = '#cfd6de';
    for (const [bx, by] of [
      [L - fr / 2, T - fr / 2],
      [R + fr / 2, T - fr / 2],
      [L - fr / 2, B + fr / 2],
      [R + fr / 2, B + fr / 2],
    ]) {
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(bx + 0.8, by + 0.8, 1.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#cfd6de';
    }

    // warning vinyl
    ctx.save();
    ctx.translate(R - 74, B - 26);
    ctx.rotate(-0.02);
    ctx.globalAlpha = 0.62;
    ctx.fillStyle = '#e9eef1';
    ctx.font = '700 9px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEMPERED 12mm', 0, 0);
    ctx.fillText('강화유리 · 충격주의', 0, 12);
    ctx.restore();

    // moving glare so the glass reads as glass
    const gl = ctx.createLinearGradient(L, 0, R, 0);
    const gx = ((s.t * 0.12) % 1) * 1.4 - 0.2;
    gl.addColorStop(clamp(gx - 0.1, 0, 1), 'rgba(255,255,255,0)');
    gl.addColorStop(clamp(gx, 0, 1), 'rgba(255,255,255,0.10)');
    gl.addColorStop(clamp(gx + 0.1, 0, 1), 'rgba(255,255,255,0)');
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T, R - L, B - T);
    ctx.clip();
    ctx.fillStyle = gl;
    ctx.fillRect(L, T, R - L, B - T);
    ctx.restore();

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.16;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(214,248,255,0.9)';
      ctx.fillRect(L, T, R - L, B - T);
      ctx.restore();
    }
  }

  /* ---------- training dummy (사람모형) ---------- */

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function dummyInit(it) {
    it.d = {
      tilt: 0,
      tv: 0,
      head: 0,
      hv: 0,
      al: 0,
      alv: 0,
      ar: 0,
      arv: 0,
      dizzy: 0,
      hurt: 0,
      headHit: 0,
      marks: [],
      face: 0,
    };
  }

  function dummyUpdate(it, dt) {
    const d = it.d;
    if (!d) return;
    d.tv += (-d.tilt * 150 - 8.2 * d.tv) * dt;
    d.tilt += d.tv * dt;
    d.hv += (-d.head * 240 - 9.4 * d.hv) * dt;
    d.head += d.hv * dt;
    d.tilt = clamp(d.tilt, -0.62, 0.62);
    d.head = clamp(d.head, -0.9, 0.9);
    d.alv += (-d.al * 120 - 8 * d.alv) * dt;
    d.al += d.alv * dt;
    d.arv += (-d.ar * 120 - 8 * d.arv) * dt;
    d.ar += d.arv * dt;
    d.al = clamp(d.al, -0.9, 0.9);
    d.ar = clamp(d.ar, -0.9, 0.9);
    d.dizzy = Math.max(0, d.dizzy - dt);
    d.hurt = Math.max(0, d.hurt - dt);
    d.headHit = Math.max(0, d.headHit - dt);
  }

  function dummyReact(it, lx, ly, power) {
    const d = it.d;
    if (!d) return;
    const p = power ? 1.55 : 1;
    const head = ly < -286;
    const dir = lx >= 0 ? 1 : -1;
    if (head) {
      d.hv += dir * 10.5 * p;
      d.headHit = 0.55;
      d.dizzy = Math.min(2.4, d.dizzy + 0.9 * p);
      d.tv += dir * 2.6 * p;
      if (d.marks.length < 9) {
        d.marks.push({
          part: 'head',
          x: clamp(lx, -34, 34) + rrnd(-6, 6),
          y: clamp(ly + 352, -44, 40) + rrnd(-4, 4),
          rot: rrnd(-0.9, 0.9),
        });
      }
    } else {
      d.tv += dir * 6.4 * p;
      d.hv += dir * 2.2 * p;
      if (Math.abs(lx) > 92) {
        if (lx < 0) d.alv -= 8 * p;
        else d.arv += 8 * p;
      }
      d.hurt = 0.32;
      if (d.marks.length < 9 && Math.random() < 0.7) {
        d.marks.push({
          part: 'body',
          x: clamp(lx, -46, 46),
          y: clamp(ly, -262, -92),
          rot: rrnd(-0.9, 0.9),
        });
      }
    }
    d.face = Math.min(2, d.face + 0.34 * p);
    if (it.dents && it.dents.length < 14) {
      it.dents.push({
        x: clamp(lx, -86, 86),
        y: clamp(ly, -392, -96),
        r: 24 + Math.random() * 14,
        t: performance.now(),
      });
    }
  }

  function drawBandAid(ctx, x, y, rot, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = '#f0d7ae';
    rr(ctx, -9 * s, -4.4 * s, 18 * s, 8.8 * s, 3 * s);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,160,120,0.55)';
    rr(ctx, -4 * s, -4.4 * s, 8 * s, 8.8 * s, 1.6 * s);
    ctx.fill();
    ctx.restore();
  }

  function drawDummyHead(ctx, s, d, dmg) {
    const hurt = d.headHit > 0;
    // head shell
    ctx.save();
    const hg = ctx.createRadialGradient(-18, -20, 8, 0, 0, 66);
    hg.addColorStop(0, '#f4efe3');
    hg.addColorStop(0.62, '#ddd4c2');
    hg.addColorStop(1, '#a79d8b');
    ctx.fillStyle = hg;
    ellipse(ctx, 0, 0, 55, 59);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,110,94,0.4)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // mould seam
    ctx.strokeStyle = 'rgba(130,120,104,0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -58);
    ctx.quadraticCurveTo(9, -20, 0, 58);
    ctx.stroke();

    // ears
    ctx.fillStyle = '#d4cab6';
    ellipse(ctx, -54, 2, 9, 13);
    ctx.fill();
    ellipse(ctx, 54, 2, 9, 13);
    ctx.fill();

    // brows
    const browY = -16;
    ctx.strokeStyle = '#3d362b';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    const angry = dmg > 0.34;
    ctx.beginPath();
    ctx.moveTo(-30, browY - (angry ? 4 : 0));
    ctx.lineTo(-10, browY + (angry ? 5 : 1));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, browY - (angry ? 4 : 0));
    ctx.lineTo(10, browY + (angry ? 5 : 1));
    ctx.stroke();

    // eyes
    if (hurt || dmg > 0.8) {
      // squeezed shut ><
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-30, -2);
      ctx.lineTo(-14, 6);
      ctx.moveTo(-14, -2);
      ctx.lineTo(-30, 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -2);
      ctx.lineTo(30, 6);
      ctx.moveTo(30, -2);
      ctx.lineTo(14, 6);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#211d16';
      ellipse(ctx, -21, 4, 7.6, 8.6);
      ctx.fill();
      ellipse(ctx, 21, 4, 7.6, 8.6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ellipse(ctx, -23.4, 1.4, 2.4, 2.6);
      ctx.fill();
      ellipse(ctx, 18.6, 1.4, 2.4, 2.6);
      ctx.fill();
    }

    // mouth
    ctx.strokeStyle = '#3d362b';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    if (dmg > 0.66) {
      ctx.arc(0, 30, 12, Math.PI * 0.15, Math.PI * 0.85);
    } else if (dmg > 0.3) {
      ctx.moveTo(-12, 34);
      ctx.lineTo(12, 34);
    } else {
      ctx.arc(0, 24, 11, Math.PI * 0.2, Math.PI * 0.8);
    }
    ctx.stroke();

    // nose
    ctx.strokeStyle = 'rgba(120,108,90,0.5)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.lineTo(-3, 21);
    ctx.stroke();

    // cheek flush
    if (d.hurt > 0 || d.headHit > 0) {
      ctx.fillStyle = `rgba(214,86,52,${0.18 + 0.22 * Math.max(d.hurt, d.headHit)})`;
      ellipse(ctx, -33, 20, 12, 7);
      ctx.fill();
      ellipse(ctx, 33, 20, 12, 7);
      ctx.fill();
    }

    // band aids
    for (const m of d.marks) {
      if (m.part === 'head') drawBandAid(ctx, m.x, m.y, m.rot, 1);
    }

    // dizzy stars orbiting the crown
    if (d.dizzy > 0) {
      const k = Math.min(1, d.dizzy / 0.5);
      ctx.save();
      ctx.globalAlpha = k;
      for (let i = 0; i < 3; i++) {
        const a = s.t * 5 + (i / 3) * TAU;
        const x = Math.cos(a) * 46;
        const y = -62 + Math.sin(a) * 13;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = '#ffdd55';
        ctx.beginPath();
        const r = 10;
        for (let p = 0; p < 10; p++) {
          const rr2 = p % 2 ? r * 0.44 : r;
          const aa = (p / 10) * TAU - Math.PI / 2;
          p === 0 ? ctx.moveTo(Math.cos(aa) * rr2, Math.sin(aa) * rr2) : ctx.lineTo(Math.cos(aa) * rr2, Math.sin(aa) * rr2);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // sweat drops
    if (d.hurt > 0.05) {
      ctx.fillStyle = `rgba(150,215,240,${0.85 * Math.min(1, d.hurt * 3)})`;
      ctx.beginPath();
      ctx.moveTo(50, -22);
      ctx.quadraticCurveTo(60, -6, 50, 2);
      ctx.quadraticCurveTo(40, -6, 50, -22);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-52, -34);
      ctx.quadraticCurveTo(-61, -20, -52, -12);
      ctx.quadraticCurveTo(-43, -20, -52, -34);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDummy(ctx, s) {
    const it = s.it || {};
    const d = it.d || { tilt: 0, head: 0, al: 0, ar: 0, dizzy: 0, hurt: 0, headHit: 0, marks: [] };
    const dmg = s.crack || 0;
    const t = s.t;
    const breathe = Math.sin(t * 1.5) * 2.4;

    // floor shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ellipse(ctx, d.tilt * 40, -2, 96, 17);
    ctx.fill();
    ctx.restore();

    // foot plate
    const pg = grad(ctx, 0, -30, 0, 0, [
      [0, '#565d66'],
      [0.5, '#33383f'],
      [1, '#161a1e'],
    ]);
    ctx.fillStyle = pg;
    ellipse(ctx, 0, -16, 88, 20);
    ctx.fill();
    ctx.fillStyle = '#21252a';
    ellipse(ctx, 0, -22, 84, 17);
    ctx.fill();
    ctx.fillStyle = '#0f1216';
    ellipse(ctx, 0, -24, 74, 13);
    ctx.fill();
    // bolts
    ctx.fillStyle = '#9aa2ab';
    for (const a of [0.25, 0.75, 1.25, 1.75]) {
      ctx.beginPath();
      ctx.arc(Math.cos(a * Math.PI) * 76, -18 + Math.sin(a * Math.PI) * 4, 2.6, 0, TAU);
      ctx.fill();
    }

    // spring
    ctx.beginPath();
    const top = -76;
    for (let i = 0; i <= 40; i++) {
      const p = i / 40;
      const y = -22 - p * 54;
      const x = Math.sin(p * Math.PI * 5) * 19 * (1 - p * 0.12);
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.strokeStyle = '#79828c';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    const bodyTop = -272;
    ctx.save();
    ctx.translate(0, top - (breathe * 0.3));
    ctx.rotate(d.tilt);
    ctx.translate(0, -(top));

    // neck + shoulder yoke
    ctx.fillStyle = '#3a3f46';
    rr(ctx, -18, bodyTop - 26, 36, 30, 12);
    ctx.fill();

    // torso: padded vest
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    ctx.beginPath();
    ctx.moveTo(-44, -88);
    ctx.quadraticCurveTo(-50, -170, -58, -226);
    ctx.quadraticCurveTo(-64, -262, -40, -272);
    ctx.lineTo(40, -272);
    ctx.quadraticCurveTo(64, -262, 58, -226);
    ctx.quadraticCurveTo(50, -170, 44, -88);
    ctx.quadraticCurveTo(0, -70, -44, -88);
    ctx.closePath();
    ctx.fillStyle = grad(ctx, -60, -272, 60, -80, [
      [0, '#efe8da'],
      [0.4, '#d9d0be'],
      [0.75, '#b8ae9b'],
      [1, '#8d8577'],
    ]);
    ctx.fill();
    ctx.restore();

    // seam lines
    ctx.strokeStyle = 'rgba(120,110,94,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-44, -104);
    ctx.quadraticCurveTo(0, -118, 44, -104);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-46, -196);
    ctx.quadraticCurveTo(0, -210, 46, -196);
    ctx.stroke();

    // chest pad
    const pad = grad(ctx, 0, -250, 0, -120, [
      [0, '#ef6b3a'],
      [0.5, '#d8552c'],
      [1, '#a6371a'],
    ]);
    ctx.fillStyle = pad;
    rr(ctx, -40, -238, 80, 106, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(80,24,8,0.55)';
    ctx.lineWidth = 2.4;
    rr(ctx, -40, -238, 80, 106, 18);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, -32, -230, 64, 22, 10);
    ctx.fill();

    // tie
    ctx.fillStyle = '#2c3b5e';
    ctx.beginPath();
    ctx.moveTo(-10, -262);
    ctx.lineTo(10, -262);
    ctx.lineTo(7, -246);
    ctx.lineTo(-7, -246);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-7, -246);
    ctx.lineTo(7, -246);
    ctx.lineTo(11, -176);
    ctx.lineTo(0, -160);
    ctx.lineTo(-11, -176);
    ctx.closePath();
    ctx.fillStyle = '#33456d';
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // body band aids
    for (const m of d.marks) {
      if (m.part === 'body') drawBandAid(ctx, m.x, m.y, m.rot, 1.15);
    }

    // dents where it took the hit (real pushed-in surface)
    for (const dn of it.dents || []) {
      const g = ctx.createRadialGradient(dn.x - dn.r * 0.2, dn.y - dn.r * 0.25, 2, dn.x, dn.y, dn.r);
      g.addColorStop(0, 'rgba(52,44,32,0.5)');
      g.addColorStop(0.55, 'rgba(96,84,64,0.24)');
      g.addColorStop(1, 'rgba(120,108,86,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(dn.x, dn.y, dn.r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(dn.x + 2, dn.y + 3, dn.r * 0.62, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(90,78,58,0.4)';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 3; i++) {
        const a = -0.6 + i * 0.6;
        ctx.beginPath();
        ctx.moveTo(dn.x + Math.cos(a) * dn.r * 0.4, dn.y + Math.sin(a) * dn.r * 0.4);
        ctx.lineTo(dn.x + Math.cos(a) * dn.r * 1.05, dn.y + Math.sin(a) * dn.r * 1.05);
        ctx.stroke();
      }
    }

    // name plate (local only — never sent anywhere)
    if (s.name) drawNameTag(ctx, s.name, 0, -118, 70);

    // arms
    const drawArm = (side) => {
      const sx = side * 60;
      ctx.save();
      ctx.translate(sx, -252);
      ctx.scale(side, 1);
      ctx.rotate(0.92 + (side < 0 ? d.al : d.ar));
      // shoulder joint
      ctx.fillStyle = '#4a5058';
      ctx.beginPath();
      ctx.arc(0, 0, 21, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(-6, -6, 8, 0, TAU);
      ctx.fill();
      // upper arm padded
      ctx.fillStyle = grad(ctx, 0, -16, 0, 16, [
        [0, '#e7dfd0'],
        [1, '#b3a996'],
      ]);
      rr(ctx, 4, -15, 66, 30, 15);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,110,94,0.3)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // elbow
      ctx.save();
      ctx.translate(72, 0);
      ctx.rotate(0.5 + (side < 0 ? d.al : d.ar) * 0.8);
      ctx.fillStyle = '#4a5058';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, TAU);
      ctx.fill();
      ctx.fillStyle = grad(ctx, 0, -12, 0, 12, [
        [0, '#e7dfd0'],
        [1, '#b3a996'],
      ]);
      rr(ctx, 2, -12, 52, 24, 12);
      ctx.fill();
      // mitt
      ctx.fillStyle = grad(ctx, 0, -16, 0, 16, [
        [0, '#c8462a'],
        [1, '#8d2a16'],
      ]);
      ctx.beginPath();
      ctx.arc(56, 0, 17, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.beginPath();
      ctx.arc(51, -5, 6, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.restore();
    };
    drawArm(-1);
    drawArm(1);

    // head
    ctx.save();
    ctx.translate(0, -294);
    ctx.rotate(d.head);
    ctx.translate(0, -58);
    drawDummyHead(ctx, s, d, dmg);
    ctx.restore();

    ctx.restore();

    if (s.flash > 0.01) {
      ctx.save();
      ctx.globalAlpha = s.flash * 0.09;
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,235,200,0.85)';
      ellipse(ctx, 0, -220, 104, 160);
      ctx.fill();
      ctx.restore();
    }
  }

  /* ---------- foreground hand ---------- */

  function drawHand(ctx, weapon, len) {
    const s = len / 380;
    ctx.save();
    // forearm sleeve
    ctx.fillStyle = grad(ctx, -96 * s, 0, 0, 0, [
      [0, '#121418'],
      [1, '#2b3037'],
    ]);
    ctx.beginPath();
    ctx.moveTo(-104 * s, -22 * s);
    ctx.quadraticCurveTo(-52 * s, -18 * s, -8 * s, -16 * s);
    ctx.lineTo(-8 * s, 16 * s);
    ctx.quadraticCurveTo(-52 * s, 19 * s, -104 * s, 24 * s);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(-96 * s, -16 * s);
    ctx.quadraticCurveTo(-50 * s, -12 * s, -12 * s, -11 * s);
    ctx.stroke();
    // cuff
    ctx.fillStyle = '#3c434c';
    rr(ctx, -20 * s, -18 * s, 14 * s, 36 * s, 5 * s);
    ctx.fill();

    if (weapon === 'glove') {
      const g = ctx.createRadialGradient(-4 * s, -8 * s, 2, 0, 0, 34 * s);
      g.addColorStop(0, '#ff8a72');
      g.addColorStop(0.55, '#d92b22');
      g.addColorStop(1, '#7d1610');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(2 * s, 0, 34 * s, 30 * s, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(2 * s, 0, 26 * s, Math.PI * 0.15, Math.PI * 0.7);
      ctx.stroke();
    } else {
      const fg = ctx.createRadialGradient(-6 * s, -10 * s, 2, 0, 0, 28 * s);
      fg.addColorStop(0, '#f0c19b');
      fg.addColorStop(0.6, '#cf946b');
      fg.addColorStop(1, '#8a5535');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 25 * s, 22 * s, 0, 0, TAU);
      ctx.fill();
      // knuckles
      ctx.strokeStyle = 'rgba(120,70,44,0.45)';
      ctx.lineWidth = 1.8 * s;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(8 * s, (-9 + i * 9) * s, 5 * s, -0.9, 0.9);
        ctx.stroke();
      }
      // thumb
      ctx.fillStyle = '#c98d63';
      ctx.beginPath();
      ctx.ellipse(-4 * s, -18 * s, 9 * s, 12 * s, 0.4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- name plate ---------- */

  function drawNameTag(ctx, text, cx, cy, w) {
    if (!text) return;
    const t = String(text).slice(0, 14);
    const h = 22;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.02);
    ctx.shadowColor = 'rgba(40,30,20,0.35)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#ffffff';
    rr(ctx, -w / 2, -h / 2, w, h, 6);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(120,110,96,0.35)';
    ctx.lineWidth = 1.2;
    rr(ctx, -w / 2, -h / 2, w, h, 6);
    ctx.stroke();
    // colour bar
    ctx.fillStyle = '#e2703c';
    rr(ctx, -w / 2 + 3, -h / 2 + 3, 4, h - 6, 2);
    ctx.fill();
    // text
    ctx.fillStyle = '#2a2318';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let size = 13;
    ctx.font = `800 ${size}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
    while (size > 7 && ctx.measureText(t).width > w - 18) {
      size -= 0.6;
      ctx.font = `800 ${size}px "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif`;
    }
    ctx.fillText(t, 3, 0.5);
    ctx.restore();
  }

  /* ---------- first-person hand & arm ---------- */

  function drawArm(ctx, ax, ay, wx, wy, w0, w1) {
    const dx = wx - ax;
    const dy = wy - ay;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    const mx = (ax + wx) / 2;
    const my = (ay + wy) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ax + nx * w0 * 0.5, ay + ny * w0 * 0.5);
    ctx.quadraticCurveTo(mx + nx * w1 * 0.62, my + ny * w1 * 0.62, wx + nx * w1 * 0.5, wy + ny * w1 * 0.5);
    ctx.lineTo(wx - nx * w1 * 0.5, wy - ny * w1 * 0.5);
    ctx.quadraticCurveTo(mx - nx * w1 * 0.62, my - ny * w1 * 0.62, ax - nx * w0 * 0.5, ay - ny * w0 * 0.5);
    ctx.closePath();
    const g = ctx.createLinearGradient(ax, ay, wx, wy);
    g.addColorStop(0, '#1d2a44');
    g.addColorStop(0.55, '#2c3d5e');
    g.addColorStop(1, '#3d5278');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // rim light
    ctx.beginPath();
    ctx.moveTo(ax + nx * w0 * 0.5, ay + ny * w0 * 0.5);
    ctx.quadraticCurveTo(mx + nx * w1 * 0.62, my + ny * w1 * 0.62, wx + nx * w1 * 0.5, wy + ny * w1 * 0.5);
    ctx.strokeStyle = 'rgba(190,225,255,0.45)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawHand(ctx, x, y, ang, o) {
    o = o || {};
    const s = o.scale || 1;
    const tight = o.tight || 0;
    const glove = o.material === 'glove';
    const stress = o.stress || 0;
    const skin = { hi: '#ffe0c0', mid: '#f3c096', lo: '#d29a6d', deep: '#a86b42', line: 'rgba(126,76,46,0.45)' };
    const leather = { hi: '#ef7f68', mid: '#d1463a', lo: '#a52a22', deep: '#71150f', line: 'rgba(60,8,4,0.55)' };
    const c = glove ? leather : skin;
    const squash = 1 + tight * 0.05;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s * (o.flip ? -1 : 1));

    // contact shadow
    ctx.save();
    ctx.shadowColor = 'rgba(40,24,30,0.32)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 7;
    ctx.fillStyle = c.mid;
    ctx.beginPath();
    ctx.ellipse(18, 15, 25, 19, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // wrist + cuff
    ctx.fillStyle = c.lo;
    rr(ctx, -16, -1, 22, 32, 10);
    ctx.fill();
    ctx.fillStyle = glove ? '#33231e' : '#c9905f';
    rr(ctx, -28, -3, 13, 36, 6.5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-13, 1);
    ctx.lineTo(-13, 29);
    ctx.stroke();

    // back of the hand
    const pg = ctx.createRadialGradient(8, 2, 3, 20, 16, 32);
    pg.addColorStop(0, c.hi);
    pg.addColorStop(0.55, c.mid);
    pg.addColorStop(1, c.lo);
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(18, 16, 25, 19, -0.04, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // four fingers wrapped over the handle
    for (let i = 0; i < 4; i++) {
      const fx = 0 + i * 12.2 + tight * 1.3;
      ctx.save();
      ctx.translate(fx + 5, 16);
      ctx.rotate((i - 1.5) * 0.03);
      const fg = ctx.createLinearGradient(0, -30, 0, 16);
      fg.addColorStop(0, c.lo);
      fg.addColorStop(0.35, c.mid);
      fg.addColorStop(1, c.hi);
      ctx.fillStyle = fg;
      rr(ctx, -5 * squash, -30, 10 * squash, 42, 5);
      ctx.fill();
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1.2;
      rr(ctx, -5 * squash, -30, 10 * squash, 42, 5);
      ctx.stroke();
      // knuckle crease (far side) + nail (near side)
      ctx.strokeStyle = c.line;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-4, -10);
      ctx.quadraticCurveTo(0, -6, 4, -10);
      ctx.stroke();
      ctx.fillStyle = glove ? 'rgba(255,214,190,0.22)' : 'rgba(255,246,238,0.92)';
      rr(ctx, -3.2, 3, 6.4, 8, 3);
      ctx.fill();
      if (glove) {
        ctx.strokeStyle = 'rgba(255,215,160,0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-4.4, -28);
        ctx.lineTo(-4.4, 9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // knuckle ridge along the top of the fist
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-2, -13);
    ctx.quadraticCurveTo(22, -17, 44, -11);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.ellipse(20, -6, 16, 8, -0.1, 0, TAU);
    ctx.fill();

    // thumb over the grip
    ctx.save();
    ctx.translate(2, 8);
    ctx.rotate(-0.6);
    const tg = ctx.createLinearGradient(0, -9, 0, 10);
    tg.addColorStop(0, c.hi);
    tg.addColorStop(1, c.lo);
    ctx.fillStyle = tg;
    rr(ctx, -6, -10, 27, 19, 9.5);
    ctx.fill();
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 1.3;
    rr(ctx, -6, -10, 27, 19, 9.5);
    ctx.stroke();
    ctx.fillStyle = glove ? 'rgba(255,214,190,0.2)' : 'rgba(255,248,240,0.95)';
    rr(ctx, 11, -6, 7, 10, 3.4);
    ctx.fill();
    ctx.restore();

    if (glove) {
      ctx.fillStyle = '#2c1d18';
      rr(ctx, -31, 1, 10, 30, 5);
      ctx.fill();
      ctx.fillStyle = '#f2c46a';
      rr(ctx, -29, 7, 6, 4, 2);
      ctx.fill();
    }

    if (!glove && stress >= 3) {
      ctx.strokeStyle = `rgba(96,80,140,${0.2 + stress * 0.07})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(4, 22);
      ctx.quadraticCurveTo(14, 12, 24, 25);
      ctx.moveTo(10, 29);
      ctx.quadraticCurveTo(20, 19, 32, 28);
      ctx.moveTo(22, 32);
      ctx.quadraticCurveTo(30, 24, 39, 30);
      ctx.stroke();
    }
    if (!glove && stress >= 2) {
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(6, 6);
      ctx.quadraticCurveTo(20, 2, 38, 8);
      ctx.stroke();
    }
    ctx.restore();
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
    {
      id: 'glass',
      name: '강화유리 벽',
      short: '유리',
      material: 'glass',
      hp: 165,
      width: 380,
      height: 440,
      tagY: -250,
      tagScale: 1,
      relief: 22,
      shards: ['#e8fbff', '#c3eefb', '#a4e0f2', '#ffffff', '#88cfe6'],
      draw: drawGlass,
      init: glassInit,
      area: { x: -152, y: -410, w: 304, h: 370 },
    },
    {
      id: 'dummy',
      name: '사람 모형',
      short: '사람모형',
      material: 'leather',
      hp: 150,
      width: 300,
      height: 470,
      tagY: -196,
      tagScale: 0.78,
      relief: 26,
      shards: ['#efe9db', '#cfc6b4', '#e2703c', '#33456d', '#a99f8d'],
      draw: drawDummy,
      init: dummyInit,
      update: dummyUpdate,
      react: dummyReact,
      area: { x: -130, y: -400, w: 260, h: 380 },
    },
  ];

  const BY_ID = {};
  ITEMS.forEach((it) => (BY_ID[it.id] = it));

  function newInstance(id, seed) {
    const def = BY_ID[id];
    const s = seed || Math.floor(Math.random() * 1e6);
    const area = def.area || (def.id === 'plates'
      ? { x: -140, y: -330, w: 280, h: 320 }
      : def.id === 'sandbag'
        ? { x: -88, y: -320, w: 176, h: 280 }
        : def.id === 'phone'
          ? { x: -100, y: -420, w: 200, h: 390 }
          : def.id === 'pdfbox'
            ? { x: -180, y: -260, w: 350, h: 250 }
            : def.id === 'printer'
              ? { x: -150, y: -250, w: 300, h: 226 }
              : { x: -170, y: -356, w: 340, h: 220 });
    const it = {
      def,
      seed: s,
      cracks: makeCracks(s, area, 9),
      hp: def.hp,
      maxHp: def.hp,
      crack: 0,
      bornAt: performance.now(),
      dents: [],
    };
    if (def.init) def.init(it);
    return it;
  }

  /* ---------- weapon icons (SVG) ---------- */

  const WEAPON_SVG = {
    bat: `<svg viewBox="0 0 32 32"><g transform="rotate(34 16 16)"><rect x="14.3" y="17" width="3.4" height="12" rx="1.7" fill="#2f2117"/><rect x="13.5" y="17" width="5" height="2.4" rx="1.2" fill="#d9a86a"/><path d="M13.4 17.6C13.4 11 14.6 5.4 16 2.6c1.4 2.8 2.6 8.4 2.6 15z" fill="#e3b782"/><path d="M14.8 17c0-5.4.8-10.2 1.2-12.4.4 2.2 1.2 7 1.2 12.4z" fill="#c08f4f" opacity=".55"/></g></svg>`,
    hammer: `<svg viewBox="0 0 32 32"><g transform="rotate(38 16 16)"><rect x="14.5" y="11" width="3" height="18" rx="1.5" fill="#9a6a3a"/><rect x="14.5" y="11" width="1.3" height="18" fill="#d9a86a" opacity=".45"/><rect x="7.2" y="2.6" width="17.6" height="8.6" rx="2.4" fill="#8e98a4"/><rect x="7.9" y="3.4" width="16.2" height="2.8" rx="1.4" fill="#e6ecf3"/><rect x="7.2" y="9.2" width="17.6" height="2" rx="1" fill="#59616b"/><rect x="9.2" y="5.2" width="1.8" height="5.4" fill="#ffffff" opacity=".22"/></g></svg>`,
    glove: `<svg viewBox="0 0 32 32"><path d="M9.5 18.6C7.6 16.2 7.8 12 10 9.4c2.6-3.1 7.6-4 11.6-2 4 2 5.8 6.2 4.8 10.4-1 4.2-4.8 7-9 6.4-3-.4-5.8-2.6-7.9-5.6z" fill="#d92b22"/><path d="M10.7 9.7c2.2-2.8 6.3-3.4 9.9-1.8" stroke="#ff9585" stroke-width="1.7" fill="none" stroke-linecap="round"/><path d="M12.6 21.4c3.4 1.6 7.8 1.2 11-1.2" stroke="#7d1610" stroke-width="1.7" fill="none" stroke-linecap="round"/><rect x="4.2" y="17.6" width="6.6" height="8.4" rx="2.6" transform="rotate(-16 7.5 21.8)" fill="#b3241b"/><path d="M20.4 12.6h3.2M20.4 24.4l2.6 1.4" stroke="#7d1610" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    pan: `<svg viewBox="0 0 32 32"><g transform="rotate(-24 16 16)"><rect x="19.6" y="6.4" width="3.4" height="15.4" rx="1.7" fill="#2a2c30"/><rect x="19.6" y="6.4" width="1.3" height="15.4" fill="#5b6169" opacity=".6"/><circle cx="13" cy="12.6" r="9.2" fill="#3b3f45"/><circle cx="13" cy="12.6" r="7.4" fill="#16181c"/><path d="M6.2 8.4A9.2 9.2 0 0 1 14.8 3.4" stroke="#aeb7c1" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="13" cy="12.6" r="3.6" fill="#2b3036" opacity=".75"/></g></svg>`,
  };

  function drawWeaponShape(ctx, weapon, len) {
    if (weapon === 'bat') {
      const gripW = len * 0.2;
      ctx.fillStyle = '#3a2416';
      ctx.beginPath();
      ctx.arc(2, 0, len * 0.036, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      rr(ctx, 0, -len * 0.03, gripW, len * 0.06, len * 0.03);
      ctx.clip();
      ctx.fillStyle = grad(ctx, 0, -len * 0.03, 0, len * 0.03, [
        [0, '#543a24'],
        [1, '#251a10'],
      ]);
      ctx.fillRect(0, -len * 0.03, gripW, len * 0.06);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      for (let x = 0; x < gripW; x += len * 0.02) {
        ctx.beginPath();
        ctx.moveTo(x, -len * 0.03);
        ctx.lineTo(x + len * 0.012, len * 0.03);
        ctx.stroke();
      }
      ctx.restore();

      const g = grad(ctx, 0, -len * 0.085, 0, len * 0.085, [
        [0, '#ffe3bb'],
        [0.2, '#f2c58c'],
        [0.55, '#d59f5f'],
        [0.85, '#a87336'],
        [1, '#7c4c1d'],
      ]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(gripW - len * 0.02, -len * 0.03);
      ctx.lineTo(len * 0.33, -len * 0.045);
      ctx.quadraticCurveTo(len * 0.84, -len * 0.09, len * 0.965, -len * 0.07);
      ctx.quadraticCurveTo(len * 1.01, 0, len * 0.965, len * 0.07);
      ctx.quadraticCurveTo(len * 0.84, len * 0.09, len * 0.33, len * 0.045);
      ctx.lineTo(gripW - len * 0.02, len * 0.03);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,20,0.28)';
      ctx.lineWidth = Math.max(1, len * 0.006);
      for (let i = 0; i < 3; i++) {
        const o = -0.05 + i * 0.05;
        ctx.beginPath();
        ctx.moveTo(gripW + len * 0.05, len * o);
        ctx.quadraticCurveTo(len * 0.6, len * (o * 1.35), len * 0.94, len * (o * 0.75));
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = Math.max(1.4, len * 0.012);
      ctx.beginPath();
      ctx.moveTo(gripW + len * 0.04, -len * 0.05);
      ctx.quadraticCurveTo(len * 0.62, -len * 0.082, len * 0.93, -len * 0.062);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,210,0.6)';
      ctx.beginPath();
      ctx.ellipse(len * 0.965, 0, len * 0.016, len * 0.068, 0, 0, TAU);
      ctx.fill();
    } else if (weapon === 'hammer') {
      const hg = grad(ctx, 0, -len * 0.02, 0, len * 0.02, [
        [0, '#e8c08a'],
        [0.5, '#b98247'],
        [1, '#7c4e22'],
      ]);
      ctx.fillStyle = hg;
      rr(ctx, 0, -len * 0.019, len * 0.8, len * 0.038, len * 0.019);
      ctx.fill();
      ctx.fillStyle = '#26201c';
      rr(ctx, 0, -len * 0.024, len * 0.3, len * 0.048, len * 0.022);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1.6;
      for (let x = len * 0.02; x < len * 0.3; x += len * 0.03) {
        ctx.beginPath();
        ctx.moveTo(x, -len * 0.023);
        ctx.lineTo(x + len * 0.013, len * 0.023);
        ctx.stroke();
      }
      ctx.fillStyle = '#717b88';
      rr(ctx, len * 0.735, -len * 0.034, len * 0.07, len * 0.068, len * 0.014);
      ctx.fill();
      const hx = len * 0.79;
      const hw = len * 0.17;
      const hh = len * 0.175;
      ctx.save();
      ctx.translate(hx, 0);
      const mg = grad(ctx, 0, -hh, 0, hh, [
        [0, '#f7fbff'],
        [0.26, '#c8d3df'],
        [0.6, '#93a0ae'],
        [0.85, '#616c7a'],
        [1, '#3d4652'],
      ]);
      ctx.fillStyle = mg;
      rr(ctx, -hw * 0.15, -hh, hw, hh * 2, len * 0.024);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(1.4, len * 0.008);
      rr(ctx, -hw * 0.15 + 1.4, -hh + 1.4, hw - 2.8, hh * 2 - 2.8, len * 0.022);
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,48,58,0.5)';
      rr(ctx, hw * 0.7, -hh * 0.84, hw * 0.17, hh * 1.68, len * 0.014);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      rr(ctx, -hw * 0.04, -hh * 0.78, hw * 0.14, hh * 1.15, len * 0.01);
      ctx.fill();
      ctx.restore();
    } else if (weapon === 'pan') {
      ctx.fillStyle = grad(ctx, 0, -len * 0.018, 0, len * 0.018, [
        [0, '#5b636e'],
        [1, '#242930'],
      ]);
      rr(ctx, 0, -len * 0.021, len * 0.73, len * 0.042, len * 0.021);
      ctx.fill();
      ctx.fillStyle = '#1a1e24';
      ctx.beginPath();
      ctx.arc(len * 0.065, 0, len * 0.028, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#9aa5b1';
      ctx.beginPath();
      ctx.arc(len * 0.065, 0, len * 0.013, 0, TAU);
      ctx.fill();
      const px = len * 0.855;
      const pr = len * 0.155;
      const pg = ctx.createRadialGradient(px - pr * 0.3, -pr * 0.35, pr * 0.15, px, 0, pr);
      pg.addColorStop(0, '#818b98');
      pg.addColorStop(0.55, '#474f5a');
      pg.addColorStop(1, '#1d222a');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, 0, pr, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = Math.max(2, len * 0.016);
      ctx.beginPath();
      ctx.arc(px, 0, pr * 0.9, Math.PI * 1.05, Math.PI * 1.7);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = Math.max(1.4, len * 0.01);
      ctx.beginPath();
      ctx.arc(px, 0, pr * 0.55, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#cfd8e2';
      ctx.beginPath();
      ctx.arc(px - pr * 0.78, 0, len * 0.009, 0, TAU);
      ctx.fill();
    }
  }


  return {
    ITEMS,
    BY_ID,
    newInstance,
    drawTag,
    drawWeaponShape,
    drawHand,
    drawArm,
    drawNameTag,
    makeGlassImpact,
    makeCracks,
    drawCracks,
    grad,
    rr,
    ellipse,
    mulberry32,
  };
})();
