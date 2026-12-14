from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    logs=[]
    page.on('console', lambda m: logs.append(m.type+':'+m.text[:120]))
    page.goto('http://127.0.0.1:3100/?room=diag', wait_until='networkidle')
    page.wait_for_timeout(900)
    page.click('#enterBtn'); page.wait_for_timeout(1200)
    page.click('[data-target="glass"]'); page.wait_for_timeout(900)
    for i in range(3):
        page.mouse.click(170+i*30, 430+(i%2)*30); page.wait_for_timeout(300)
    page.wait_for_timeout(600)
    info = page.evaluate("""() => {
      const st = window.__sr.stage();
      const gl = st.scene && st.camera ? null : null;
      const canvas = document.getElementById('stage');
      const ctx = canvas.getContext('webgl2') || canvas.getContext('webgl');
      return {
        flash: st.state.flash, punch: st.state.punch, shake: st.state.shake,
        lost: ctx ? ctx.isContextLost() : 'noctx',
        flashCss: getComputedStyle(document.body, '::after').backgroundColor,
        target: st.target() ? st.target().id : null,
        targetVisible: st.target() ? st.target().group.visible : null,
        camFov: st.camera.fov, camPos: st.camera.position.toArray(),
        rigScale: st.camera.children[0] ? st.camera.children[0].scale.x : null
      };
    }""")
    print(json.dumps(info, ensure_ascii=False))
    page.screenshot(path='/workspace/downloads/stress-room-qa/diag-1.png')
    page.wait_for_timeout(400)
    page.screenshot(path='/workspace/downloads/stress-room-qa/diag-2.png')
    px = page.evaluate('''() => {
      const c=document.getElementById('stage');
      const gl=c.getContext('webgl2')||c.getContext('webgl');
      const px=new Uint8Array(4);
      gl.readPixels(c.width/2|0, c.height/2|0, 1,1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return Array.from(px);
    }''')
    print('PIXEL', px)
    print('LOGS', json.dumps(logs[-8:], ensure_ascii=False))
    b.close()
