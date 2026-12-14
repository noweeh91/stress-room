from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    page.goto('http://127.0.0.1:3100/?room=ko', wait_until='networkidle')
    page.wait_for_timeout(900)
    page.click('#enterBtn'); page.wait_for_timeout(1000)
    page.evaluate("() => window.__sr.spawn('dummy')"); page.wait_for_timeout(1000)
    page.evaluate("() => { const it=window.__sr.item(); if(it) it.hp=2; }")
    page.mouse.click(195, 470); page.wait_for_timeout(900)
    info = page.evaluate("""() => {
      const st=window.__sr.stage();
      const c=document.getElementById('stage');
      const gl=c.getContext('webgl2')||c.getContext('webgl');
      const px=new Uint8Array(4);
      gl.readPixels(20, 20, 1,1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return {flash: st.state.flash, flashVar: getComputedStyle(document.body).getPropertyValue('--flash'),
        after: getComputedStyle(document.body,'::after').backgroundColor,
        pixel: Array.from(px), cam: st.camera.position.toArray(), rot: st.camera.rotation.toArray(),
        calls: st.scene.children.length, target: st.target() ? {id: st.target().id, vis: st.target().group.visible} : null};
    }""")
    print(json.dumps(info, ensure_ascii=False))
    page.screenshot(path='/workspace/downloads/stress-room-qa/diag3.png')
    b.close()
