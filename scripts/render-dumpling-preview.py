"""Capture a scripted plate from a local Vite server without changing game saves."""
import base64
import subprocess
import argparse
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

CAPTURE = """
renderer.setAnimationLoop(null);
const eye=camera.position.clone();
window.capture=(n)=>{
 const piece=Math.floor(n/120);
 const t=(n%120)/120;
 if(n<480){
  if(n%120===0){
   if(n)seat(slot,state);
   slot=piece;
   run.piece=piece+1;
   begin();
   state.count=13;
   state.height=1.04;
   state.fullness=1.06;
  }
  frame(t);
  const zoom=smooth(t,.085,.32)*(1-smooth(t,.655,.865));
  const side=[.48,-.65,-.46,.32][piece];
  camera.position.copy(eye).lerp(new T.Vector3(side,4.8,5.52),zoom);
  camera.lookAt(0,.45+.55*zoom,-.55+1.55*zoom);
 }else{
  if(n===480){
   seat(slot,state);
   run.attempts=Array.from({length:12},()=>({points:100}));
   hands.forEach(hand=>hand.visible=false);
   work.visible=false;
   present();
  }
  const dt=(n-480)/24;
  run.heat=dt;
  run.reveal=Math.min(1,dt*1.8);
  reveal(0);
  const closer=smooth(dt,.12,4);
  camera.position.copy(eye).lerp(new T.Vector3(1.1,7.4,5.9),closer);
  camera.lookAt(0,.45+.68*closer,-.55+.25*closer);
 }
 renderer.render(scene,camera);
 return renderer.domElement.toDataURL('image/jpeg',.96).split(',')[1]
};
"""

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "games/dumpling/audio"


def render(url, out):
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        page = browser.new_page(viewport={"width": 1152, "height": 648})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda msg: errors.append(msg.text)
                if msg.type == "error" and "Shader Error" in msg.text else None)
        # Only the isolated capture page gets a fixed decoration seed.
        page.add_init_script("""(() => {
          let seed = 100761;
          Math.random = () => {
            seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
            return seed / 4294967296;
          };
        })()""")

        def intercept(route):
            response = route.fetch()
            marker = "// End of the table scope"
            source = response.text()
            assert marker in source
            route.fulfill(response=response, body=source.replace(marker, CAPTURE + marker, 1))

        page.route("**/table.js*", intercept)
        page.goto(url.rstrip("/") + "/games/dumpling/?quality=high&order=R100761")
        page.wait_for_function("!!window.capture")
        for n in range(576):
            data = page.evaluate("n => capture(n)", n)
            if errors or not data:
                raise RuntimeError((n, errors))
            # Open on the plated food. The last and first frames are now
            # consecutive views of the same moving camera on replay.
            index = (n + 36) % 576
            (out / f"{index:04}.jpg").write_bytes(base64.b64decode(data))
            if n % 120 == 0:
                print(f"Frame {n}/576", flush=True)
        browser.close()


def encode(frames, output):
    mix = ("[1:a]volume=0.45[m];[2:a]highpass=f=170,volume=0.11[k];"
           "[m][k]amix=inputs=2:normalize=0,atrim=duration=24,"
           "afade=t=in:d=0.35,afade=t=out:st=22.6:d=1.4[a]")
    subprocess.run([
        "ffmpeg", "-v", "error", "-n", "-framerate", "24",
        "-i", frames / "%04d.jpg", "-i", AUDIO / "lantern.mp3",
        "-i", AUDIO / "kitchen.mp3", "-filter_complex", mix,
        "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p",
        "-crf", "20", "-preset", "fast", "-threads", "4", "-c:a", "aac",
        "-b:a", "128k", "-movflags", "+faststart", "-t", "24", output,
    ], check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="New .mp4 path outside the Vite project")
    parser.add_argument("--url", default="http://localhost:5173", help="Vite base URL")
    parser.add_argument("--cover", type=Path, help="Save the fourth fold to a new .jpg")
    args = parser.parse_args()
    if args.output.exists() or args.output.suffix.lower() != ".mp4":
        parser.error("Choose a new .mp4 file")
    if args.cover and (args.cover.exists() or args.cover.suffix.lower() != ".jpg"):
        parser.error("Choose a new .jpg file")
    with tempfile.TemporaryDirectory() as temp:
        render(args.url, Path(temp))
        encode(Path(temp), args.output)
        if args.cover:
            with args.cover.open("xb") as cover:
                cover.write((Path(temp) / "0476.jpg").read_bytes())
