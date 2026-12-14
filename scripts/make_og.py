from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 1200, 'height': 630}, device_scale_factor=1)
    page = ctx.new_page()
    page.goto('http://localhost:3100/', wait_until='networkidle')
    page.fill('#gateName', '월요일 브레이커')
    page.click('#enterBtn')
    page.wait_for_timeout(700)

    page.evaluate("""
      () => {
        document.querySelector('.top').style.display = 'none';
        document.querySelector('.bottom').style.display = 'none';
        document.querySelector('.ticker').style.display = 'none';
        document.querySelector('.total-chip').style.display = 'none';
        document.querySelector('.combo-layer').style.display = 'none';
        const wrap = document.createElement('div');
        wrap.id = 'ogcard';
        wrap.innerHTML = `
          <div class="og-eyebrow">ONLINE STRESS ROOM</div>
          <div class="og-title">스트레스방</div>
          <div class="og-sub">로그인 없이 링크만 누르면 바로.<br/>모니터도 접시도 다 부숴버리세요.</div>
          <div class="og-pill">지금 7명이 같이 부수는 중</div>`;
        document.body.appendChild(wrap);
        const st = document.createElement('style');
        st.textContent = `
          #ogcard { position: fixed; inset: 0; z-index: 50; pointer-events: none;
            background: linear-gradient(100deg, rgba(6,7,10,.94) 26%, rgba(6,7,10,.55) 52%, rgba(6,7,10,0) 74%);
            padding: 92px 0 0 88px; font-family: "Pretendard","Apple SD Gothic Neo",system-ui,sans-serif; }
          .og-eyebrow { font-size: 15px; letter-spacing: .42em; font-weight: 800; color: rgba(255,176,32,.9); }
          .og-title { margin-top: 16px; font-size: 104px; font-weight: 900; letter-spacing: -.05em; line-height: .95;
            color: #fff6e2; text-shadow: 0 12px 60px rgba(255,120,20,.35); }
          .og-sub { margin-top: 22px; font-size: 23px; line-height: 1.55; font-weight: 600; color: rgba(244,239,230,.72); letter-spacing: -.01em; }
          .og-pill { margin-top: 34px; display: inline-flex; align-items: center; gap: 10px; padding: 13px 22px;
            border-radius: 999px; background: rgba(20,22,28,.86); border: 1px solid rgba(255,255,255,.12);
            font-size: 17px; font-weight: 800; color: #ffe6b8; }
          .og-pill::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: #3ddc84;
            box-shadow: 0 0 14px rgba(61,220,132,.9); }
        `;
        document.head.appendChild(st);
      }
    """)
    # item + tag + a hit for shards
    page.evaluate("() => window.__sr.spawn('monitor')")
    page.wait_for_timeout(400)
    page.evaluate("() => { window.__sr.state.tag = '야근'; }")
    page.wait_for_timeout(300)
    page.evaluate("() => { window.__sr.state.item.hp = 24; }")
    page.mouse.click(760, 360)
    page.wait_for_timeout(190)
    page.screenshot(path='/workspace/prototypes/stress-room/public/og.png')
    b.close()
print('ok')
