"""Accelerate sandbox time with sparse real WebGL draws. Requires Vite and Playwright."""
import argparse
from playwright.sync_api import sync_playwright

PROBE = """
window.advance = frames => {
  for(let i=0;i<frames;i++){
    window.ms += 100;
    window.draw = i===frames-1;
    window.step();
    if (!camera.matrixWorld.elements.every(Number.isFinite))
      throw Error("Invalid camera transform");
    for (const b of birds) {
      if (!(b.phase>=0 && b.phase<20 && b.root.visible && b.root.position.length()<12))
        throw Error("Bird outside track: "+b.id);
    }
    if (!flock.instanceMatrix.array.every(Number.isFinite))
      throw Error("Invalid flock pose");
  }
  return {
    route: routeIndex, shot, elapsed, laps, count, objects: scene.children.length,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs.length,
    calls: renderer.info.render.calls,
  };
};
window.step = (() => {
"""


def instrument(route):
    response = route.fetch()
    code = response.text()
    loop = "renderer.setAnimationLoop(() => {"
    draw = "renderer.render(scene, camera);"
    prefix, marker, body = code.partition(loop)
    assert marker and loop not in body and body.count(draw) == 1
    code = prefix + PROBE + body.replace(draw, "if(window.draw) " + draw)
    route.fulfill(response=response, body=code)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--minutes", type=int, default=60)
    args = parser.parse_args()
    assert args.minutes >= 6
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 640, "height": 360})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("**/src/stair-loop/main.ts*", instrument)
        page.add_init_script("""
          window.ms=0;
          performance.now=()=>window.ms;
          localStorage.setItem("stair-loop.stars.v1",JSON.stringify(Array.from({length:15},(_,i)=>i)));
        """)
        page.goto("http://127.0.0.1:5173/games/stair-loop/?tour=1&clean=1")
        page.wait_for_function("!!window.advance")
        page.evaluate("""()=>{
          for(let i=0;i<5;i++) document.querySelector('#plus').click();
          document.querySelector('#speed').value=220;
          document.querySelector('#variation').value=100;
          window.advance(1);
        }""")
        baseline = {}
        shots = set()
        for minute in range(args.minutes):
            if minute:
                page.evaluate("document.querySelector('#route').click()")
            state = page.evaluate("advance(600)")
            shots.add(state["shot"])
            phase = (minute + 1) * 60 % 32
            cuts = (0, 10, 16, 26)
            shot = max(i for i, start in enumerate(cuts) if start <= phase)
            assert state["shot"] == shot, state
            assert abs(state["elapsed"] - (phase - cuts[shot])) < 1e-6, state
            assert state["count"] == 15 and state["route"] == minute % 3, state
            expected = (minute+1)*60*220/52*15/20
            assert abs(state["laps"]-expected) <= 1, state
            counts = tuple(state[k] for k in ("objects","geometries","textures","programs"))
            if minute >= 3:
                assert counts == baseline.setdefault(state["route"], counts), state
            if minute < 6 or (minute+1)%10 == 0:
                print(minute+1, state, flush=True)
            assert not errors, errors
        if args.minutes >= 15:
            assert shots == {0,1,2,3}, shots
        browser.close()


if __name__ == "__main__":
    main()
