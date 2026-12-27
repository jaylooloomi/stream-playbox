"""Probe the actual Three.js pen geometry during deterministic Vite playback."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

PROBE = """
  barrel.updateWorldMatrix(true,true);
  const inverse = barrel.matrixWorld.clone().invert();
  const result = window.stats;
  const phase = wait ? 'turn' : up ? 'write' : 'erase';
  const r = result[phase] ??= {frames:0, board:0, tip:0, shaft:0, cap:0};
  r.frames++;
  const m = new T.Matrix4(), v = new T.Vector3();
  const parts = barrel.children.map(o=>o.geometry.parameters);
  const origin = new T.Vector3().applyMatrix4(barrel.matrixWorld);
  const axis = new T.Vector3(0,0,1).transformDirection(barrel.matrixWorld);
  const slope = Math.hypot(axis.x,axis.y);
  for (let i=0;i<parts.length;i++) {
    const g=parts[i], z=barrel.children[i].position.z;
    const bottom=g.radius ? z*axis.z-g.radius : Math.min(
       (z-g.height/2)*axis.z-slope*g.radiusBottom,
       (z+g.height/2)*axis.z-slope*g.radiusTop);
    r.board=Math.max(r.board,0.013-origin.z-bottom);
  }
  for(let b=0;b<count;b++) {
    beads.getMatrixAt(b,m);
    v.setFromMatrixPosition(m).applyMatrix4(inverse);
    const x=Math.hypot(v.x,v.y);
    if(x>1.15)continue;
    for(let i=0;i<parts.length;i++){
      const g=parts[i], z=v.z-barrel.children[i].position.z;
      if(g.radius){
        r.cap=Math.max(r.cap,g.radius+0.437-Math.hypot(z,x));
        continue;
      }
      // Distance to the side segment and both end disks of the frustum.
      const h=g.height, y=z+h/2, a=g.radiusBottom, d=g.radiusTop-a;
      const t=Math.max(0,Math.min(1,((x-a)*d+y*h)/(d*d+h*h)));
      const distance=Math.min(Math.hypot(x-a-t*d,y-t*h),
        Math.hypot(y,Math.max(0,x-a)),Math.hypot(y-h,Math.max(0,x-a-d)));
      const key=i===0?'tip':'shaft';
      r[key]=Math.max(r[key],0.437-distance);
    }
  }
"""

def instrument(route):
    response = route.fetch()
    js = response.text().replace('const random = Math.random;', 'const random = () => Math.random();')
    assert 'renderer.render(scene, camera);' in js
    assert 'const random = () => Math.random();' in js
    assert 'frameSeconds(clock.getDelta(), live)' in js
    js = js.replace('renderer.render(scene, camera);', PROBE)
    js = js.replace('frameSeconds(clock.getDelta(), live)', '1/60')
    js = js.replace('if (!document.hidden) drawFrame();', '''
      window.check = (text) => {
        window.stats={};
        drawing = Array.isArray(text) ? text : undefined;
        begin(drawing ? '' : text);
        let n=0;
        while ((up || queue.length || wait) && n++<20000) drawFrame();
        if(n>=20000) throw Error('cycle did not finish');
        return window.stats;
      };''')
    route.fulfill(response=response, body=js)

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=p.chromium.executable_path,args=['--enable-unsafe-swiftshader'])
    t=b.new_page()
    t.route('**/src/bead-pen/main.ts*', instrument)
    t.add_init_script('Math.random=()=>0.5')
    t.goto(urljoin(sys.argv[1], 'games/bead-pen/'))
    t.wait_for_function('!!window.check')
    failures = []
    frames = 0
    cases = {
        'corners': [0, 588, 30, 558, 294],
        'edge': [row * 31 + 30 for row in range(19)],
        'crossings': [i for row in range(19) for i in (31 * row, 31 * row + 30)],
        'filled': [row * 31 + (30 - col if row % 2 else col)
                   for row in range(19) for col in range(31)],
    }
    for seed in [0, 0.5, 0.999]:
        t.evaluate('seed => Math.random = () => seed', seed)
        for label in ['73', '88', '2027', *range(16), *cases]:
            data = t.evaluate('text => check(text)', cases.get(label, label))
            assert set(data) == {'write', 'turn', 'erase'}
            for phase, stats in data.items():
                frames += stats['frames']
                for part in ['board', 'tip', 'shaft', 'cap']:
                    if stats[part] > 0.001:
                        failures.append((seed, label, phase, part, stats[part]))
    b.close()
    print(f'Checked {frames} frames')
    assert not failures, failures
