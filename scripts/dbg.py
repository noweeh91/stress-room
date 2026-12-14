from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    page.on('pageerror', lambda e: print('ERR', e))
    page.goto('http://127.0.0.1:3100/?room=dbg', wait_until='networkidle')
    page.wait_for_timeout(900)
    page.click('#enterBtn'); page.wait_for_timeout(1200)
    d = page.evaluate("""() => {
      const st = window.__sr.stage();
      const cam = st.camera;
      let rig=null, rigScale=null, rigPos=null, hands=0;
      cam.children.forEach(c=>{ if(c.type==='Group' && c.children.length){ rig=c; }});
      if (rig){ rigScale = rig.scale.toArray(); rigPos = rig.position.toArray(); hands = rig.children.length; }
      return {aspect: cam.aspect, fov: cam.fov, camPos: cam.position.toArray(), rigScale, rigPos, hands,
              camZ: st.state && st.state.rigBase ? st.state.rigBase.toArray() : null};
    }""")
    print(json.dumps(d))
    b.close()
