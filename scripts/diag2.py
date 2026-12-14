from playwright.sync_api import sync_playwright
import json
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    ctx=b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, is_mobile=True, has_touch=True)
    page=ctx.new_page()
    page.goto('http://127.0.0.1:3100/?room=col', wait_until='networkidle')
    page.wait_for_timeout(800)
    page.click('#enterBtn'); page.wait_for_timeout(900)
    d = page.evaluate("""() => {
      const st = window.__sr.stage();
      const out = {sun:null, cols:[], exposure:null};
      st.scene.traverse(o=>{
        if (o.isDirectionalLight && o.castShadow) out.sun = o.intensity;
        if (o.isMesh && o.material && o.material.color && out.cols.length<12 && o.geometry && o.geometry.type==='BoxGeometry') out.cols.push(o.material.color.getHexString());
        if (o.isMesh && o.material && o.material.color && o.geometry && (o.geometry.type==='BoxGeometry')) {}
      });
      return out;
    }""")
    print(json.dumps(d))
    b.close()
