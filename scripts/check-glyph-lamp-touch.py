"""Tap just off the visible lantern and verify the walker actually lights it."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":320,"height":568},has_touch=True)
    def instrument(route):
        response = route.fetch()
        token = "const ray = new T.Raycaster();"
        assert token in response.text()
        source = response.text().replace(token, token + """
          window.inspectLamps=()=>lights.map(({bulb,x,z,on})=>{
            const center=bulb.position.clone().project(cam);
            const edge=bulb.position.clone().add(new V(bulb.scale.x,0,0)).project(cam);
            return {x:(1+center.x)*innerWidth/2,y:(1-center.y)*innerHeight/2,
              radius:Math.abs(edge.x-center.x)*innerWidth/2,
              selected:goal?.x===x && goal?.z===z,on};
          });
        """)
        route.fulfill(response=response,body=source)
    page.route("**/living-pixels/main.js*",instrument)
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    page.locator("#auto:not(:empty)").tap()
    page.locator("#options").tap()
    page.locator("#next").tap()
    page.wait_for_timeout(1800)  # Let the tour close-up ease back out.
    # Use any lamp a phone player can see. Layouts vary between nights.
    pick=page.evaluate("inspectLamps().findIndex(l=>l.x>24&&l.x<296&&l.y>130&&l.y<460)")
    assert pick>=0, "no lamp visible on a narrow phone"
    lamp=page.evaluate("i=>inspectLamps()[i]",pick)
    print(lamp,flush=True)
    assert 24<lamp["x"]<296 and 130<lamp["y"]<460
    session=page.context.new_cdp_session(page)
    def touch(action, offset=0):
        points=[] if action=="touchEnd" else [{"x":lamp["x"]+offset,"y":lamp["y"]}]
        session.send("Input.dispatchTouchEvent", {"type":action,"touchPoints":points})
    touch("touchStart",20)
    assert page.evaluate("i=>inspectLamps()[i].selected",pick), "off-center tap chose the ground"
    touch("touchMove",23)
    assert page.evaluate("i=>inspectLamps()[i].selected",pick), "small finger drift lost the lamp"
    touch("touchMove",48)
    assert not page.evaluate("i=>inspectLamps()[i].selected",pick), "drag did not release lamp"
    touch("touchEnd")
    # Stop the moving camera before sampling the next tap location.
    page.keyboard.press("ArrowLeft")
    page.wait_for_timeout(1500)
    # Use any lamp a phone player can see. Layouts vary between nights.
    pick=page.evaluate("inspectLamps().findIndex(l=>l.x>24&&l.x<296&&l.y>130&&l.y<460&&!l.on)")
    assert pick>=0, "no lamp visible on a narrow phone"
    lamp=page.evaluate("i=>inspectLamps()[i]",pick)
    touch("touchStart",20)
    touch("touchMove",23)
    touch("touchEnd")
    assert page.evaluate("i=>inspectLamps()[i].selected || inspectLamps()[i].on",pick)
    page.wait_for_function("i=>inspectLamps()[i].on",arg=pick,timeout=20000)
    # Use any lamp a phone player can see. Layouts vary between nights.
    pick=page.evaluate("inspectLamps().findIndex(l=>l.x>24&&l.x<296&&l.y>130&&l.y<460&&l.on)")
    assert pick>=0, "no lamp visible on a narrow phone"
    lamp=page.evaluate("i=>inspectLamps()[i]",pick)
    page.touchscreen.tap(lamp["x"]+20,lamp["y"])
    assert not page.evaluate("i=>inspectLamps()[i].selected",pick)
    print("PASS")
    browser.close()
