"""Exercise the real result button and replay its advice against live board state."""

import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

qa = runpy.run_path("scripts/ink-drop-stream.py")
root = Path(sys.argv[1])
dest = Path(sys.argv[2])
dest.mkdir(exist_ok=True, parents=True)


def asset(req):
    url = req.request.url.split("?")[0]
    if url.startswith(qa["BASE"]):
        path = (root / url[len(qa["BASE"]) :]).resolve()
        if path.is_dir():
            path = path / "index.html"
        if root.resolve() in path.parents and path.is_file():
            return req.fulfill(path=str(path))
    qa["local_asset"](req)


clock = """
let now=0,q=[];
window.requestAnimationFrame=f=>q.push(f);
performance.now=()=>now;
window.step=ms=>{now+=ms;q.splice(0).forEach(f=>f(now))};
window.key=code=>{for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}))};
window.height=b=>b.grid.filter(r=>r.some(Boolean)).length;
window.holes=b=>b.grid.reduce((n,row,i)=>n+row.filter((v,x)=>!v&&b.grid.slice(0,i).some(above=>above[x])).length,0);
"""
play = r"""seed=>{
 feel.begin(seed);step(0);
 const records=[];
 for(let t=0;t<160&&!document.querySelector('#result').textContent;t++){
  if(t===3&&seed%2===0)key('KeyQ');
  const before=feel.inspect();
  // Mix reasonable placements with rushed, unrotated centre drops.
  for(let n=0;n<(seed+t)%4;n++)key('KeyW');
  const dx=((seed*3+t*5)%7)-3;
  if(t%3!==0)for(let n=0;n<Math.abs(dx);n++)key(dx<0?'KeyA':'KeyD');
  key('Space');
  const then=Date.now();
  step(20);
  const after=feel.inspect();
  records.push({before,after,delayMs:Date.now()-then});
  if(!document.querySelector('#result').textContent)step(240);
 }
 const note=document.querySelector('.turn-note').textContent;
 const move=Number(note.match(/第 (\d+) 手/)?.[1]);
 const rec=records[move-1];
 const old=rec.after.boards[0];
 const original=old.cleared-rec.before.boards[0].cleared;
 const choice=feel.point();
 const originalPoint=move===1||rec.before.boards[0].swapped!==records[move-2].after.boards[0].swapped?rec.before:records[move-2].after;const correctTurn=rec.before.boards[0].index===move&&JSON.stringify(choice)===JSON.stringify(originalPoint);
 window.recheck=()=>{
  const restored=feel.inspect();
  const exact=JSON.stringify(restored)===JSON.stringify(choice);
  const hint=document.querySelector('#personal').textContent;
  for(const c of hint){
    const code={'←':'KeyA','→':'KeyD','↻':'KeyW'}[c];
    if(code)key(code)
  }
  key('Space');step(20);
  const b=feel.inspect().boards[0],newLines=b.cleared-restored.boards[0].cleared;
  const n=Number(note.match(/少(?:堆|留) (\d+)/)?.[1]);
  const ok=note.includes('可消')?newLines>original&&note.includes('消 '+original+' 行，可消 '+newLines+' 行'):
      note.includes('避開')?old.dead&&!b.dead:
      note.includes('層')?height(old)-height(b)===n:
      note.includes('空洞')?holes(old)-holes(b)===n:false;
  return {seed,move,note,delayMs:records.at(-1).delayMs,elapsed:(60000-restored.left)/1000,exact,correctTurn,
   samePiece:rec.before.boards[0].pieceId===restored.boards[0].pieceId,
   swapped:restored.boards[0].swapped,original,newLines,height:[height(old),height(b)],holes:[holes(old),holes(b)],ok};
 };
 return note;
}"""
with sync_playwright() as pw:
    b = pw.chromium.launch(channel="chrome", headless=False)
    a = b.new_page(
        viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True
    )
    a.context.route("**/*", asset)
    a.add_init_script(clock)
    a.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
    rows = []
    for seed in range(101, 121):
        a.evaluate(play, seed)
        if seed in (101, 104, 107):
            a.screenshot(path=str(dest / f"{seed}-result.jpg"))
        if seed % 2:
            a.locator(".rewind").evaluate("e=>e.click()")
        else:
            a.keyboard.press("b")
        a.evaluate("step(0)")
        if seed in (101, 104, 107):
            a.screenshot(path=str(dest / f"{seed}-return.jpg"))
        row = a.evaluate("recheck()")
        rows.append(row)
        print(row["seed"], row["note"], row["ok"], row["exact"])
    (dest / "review.json").write_text(
        json.dumps(rows, ensure_ascii=False, indent=2), "utf8"
    )
    assert all(r["exact"] and r["samePiece"] and r["correctTurn"] for r in rows)
    assert sum(r["ok"] for r in rows) >= 18
    b.close()
