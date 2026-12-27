const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({viewport:{width:360,height:640},hasTouch:true});
    await serve(p);
    const tap = (s) => p.tap(s);
    const shot = () => p.screenshot({clip:{x:100,y:144,width:160,height:270}});
    const slide = async (x,y,u,v) => {
      await p.mouse.move(x,y);
      await p.mouse.down();
      await p.mouse.move(u,v,{steps:6});
      await p.mouse.up();
    };
    await p.goto(localURL + '#look=42321-p');
    await tap('#make');
    await tap('[data-tool=pearl]');
    await p.touchscreen.tap(180,315);
    const target = await shot();
    await tap('#undo');
    await p.touchscreen.tap(180,245);
    const start = await shot();
    await p.locator('#tray button').nth(5).tap();
    await slide(180,245,180,315);
    assert(target.equals(await shot()), 'Pearl duplicated or changed color');
    await slide(180,315,160,260);
    await tap('#undo');
    assert(target.equals(await shot()), 'Second move lost first position');
    await tap('#undo');
    assert(start.equals(await shot()), 'Undo lost original pearl');
    await slide(180,245,10,250);
    assert(start.equals(await shot()), 'Outside release deleted pearl');
    await tap('#redo');
    assert(target.equals(await shot()), 'Cancel invalidated redo');
    await p.goto('about:blank');
    await p.goto(localURL + '#look=42321-p');
    await tap('#keep');
    await tap('#compare');
    await tap('[data-tool=pearl]');
    const original = await shot();
    // Sample the bead itself, excluding shadows from adjacent pearls.
    const area = (x,y) => p.screenshot({clip:{x:x-6,y:y-6,width:12,height:12}});
    const neighbors = await Promise.all([area(148,253),area(164,268),area(196,298),area(212,313)]);
    const center = await area(180,283);
    const destination = await area(190,215);
    await slide(180,283,190,215);
    const moved = await shot();
    assert(!center.equals(await area(180,283)), 'Center was duplicated');
    assert(!destination.equals(await area(190,215)), 'Missing destination');
    assert.deepEqual(await Promise.all([area(148,253),area(164,268),area(196,298),area(212,313)]),neighbors);
    await tap('#undo');
    assert(original.equals(await shot()), 'Demo was not restored');
    await tap('#redo');
    assert(moved.equals(await shot()));
    await p.locator('header button').nth(1).tap();
    await p.locator('header button').nth(2).tap();
    await tap('#coat');
    await tap('#undo');
    assert(moved.equals(await shot()), 'Draft lost the moved pearl');
    await tap('#finish');
    await tap('#compare');
    await p.waitForSelector('#pair[open]');
    if (process.argv.includes('--photos')) {
      await p.waitForTimeout(350);
      await p.screenshot({path:'docs/peach-studio/pearl-move.png'});
    }
    console.log('Manual and demo pearl movement, cancel, neighbors and history passed');
  } finally { await browser.close(); }
}
run().catch((err)=>{console.error(err);process.exitCode=1;});
