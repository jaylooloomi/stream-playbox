"""Check Sugar Sand against a Vite dev server. Requires Python Playwright + Chromium."""
import sys
from playwright.sync_api import sync_playwright


def run(origin):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.goto(origin.rstrip('/') + '/games/sugar-sand/?quiz=452')
        page.wait_for_selector('canvas')
        counts = page.evaluate("""async () => {
          const { studio } = await import('/src/sugar-sand/render.ts')
          const { Sand } = await import('/src/sugar-sand/sand.ts')
          const host = document.createElement('div')
          document.body.append(host)
          const view = studio(host, () => {})
          const sand = new Sand()
          const a = {x:100, y:125, r:12}
          sand.prepare([[a, {...a, x:300}]])
          sand.drag({...a, x:101}, a)
          const gl = view.canvas.getContext('webgl2')
          const raw = gl.drawArrays.bind(gl)
          let count
          gl.drawArrays = (mode, first, n) => {
            // The final point pass draws the grains after their soft shadows.
            if (mode === gl.POINTS) count = n
            return raw(mode, first, n)
          }
          const result = [sand.height.reduce((n,z) => n + (z > 0.12), 0)]
          for (const lift of [0, 0.5, 1]) {
            count = null
            // Include the old load inputs to catch reintroduction of the painted bank.
            view.draw(sand.height, {
              x:101 + lift*170, y:125 + lift*100, angle:sand.angle, visible:true, lift,
              bank:true, radius:12, lean:0, travel:1
            })
            result.push(count)
          }
          return result
        }""")
        print('tray cells, rendered on contact, half lift, full lift', counts)
        assert counts[0] > 0 and len(set(counts)) == 1, 'ruler pose changed the sugar surface'
        browser.close()


if __name__ == '__main__':
    run(sys.argv[1])
