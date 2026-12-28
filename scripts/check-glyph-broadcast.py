"""GT 710 broadcast audit. Run against a local production build only.
Arguments: build directory, output tag, minutes or profile/ids/shots/play.
Diagnostic modes profile, ids and shots require a non-minified Vite build.
Windows dependencies: playwright, numpy, psutil, pywin32.
"""
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from pathlib import Path
import threading,sys,json,tempfile
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
folder,tag,mode=sys.argv[1:4]
minutes=int(mode) if mode.isdecimal() else 0
assert minutes>0 or mode in ('profile','ids','shots','play')
out=Path(tempfile.gettempdir())/('harbor-'+tag)
out.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=folder))
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/games/living-pixels/?seed=16'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=False,channel="chromium",args=["--enable-gpu","--window-size=1300,850"])
 p=b.new_page(viewport={'width':1280,'height':720})
 p.set_default_timeout(20000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("""window.meters=[];window.AudioContext=class extends AudioContext{
 constructor(){super();this.m=this.createAnalyser();meters.push(this.m)}
 createGain(){let g=super.createGain(),c=g.connect.bind(g);g.connect=n=>{if(n===this.destination)c(this.m);return c(n)};return g}
 }""")
 p.goto(url)
 p.wait_for_function("document.querySelector('#score').textContent.includes('/6')")
 print(p.evaluate("""()=>{let gl=document.querySelector('canvas').getContext('webgl2');return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),innerWidth,innerHeight,document.visibilityState]}"""),flush=True)
 if int(minutes)>0:
  p.locator('#music').click()
  p.locator('#mixOpen').click()
  if p.locator('#sound').get_attribute('aria-pressed')!='true':p.locator('#sound').click()
  p.locator('#mixClose').click()
  p.wait_for_function("meters.some(m=>{let a=new Float32Array(2048);m.getFloatTimeDomainData(a);return a.some(x=>Math.abs(x)>.001)})")
  p.keyboard.press('h')
  assert p.locator('footer').is_hidden()
  c=p.context.new_cdp_session(p)
  import win32pdh as w,time,psutil
  processes=b.new_browser_cdp_session().send("SystemInfo.getProcessInfo")["processInfo"]
  gpu=next(x['id'] for x in processes if x['type'].lower()=='gpu')
  q=w.OpenQuery()
  counter=w.AddEnglishCounter(q,r'\GPU Engine(*)\Utilization Percentage')
  stop=threading.Event()
  def monitor():
   w.CollectQueryData(q)
   with (out/'engine.csv').open('w') as f:
    print("elapsed,gameGPU,otherGPU",file=f)
    while not stop.wait(1):
     try:
      w.CollectQueryData(q)
      samples=w.GetFormattedCounterArray(counter,w.PDH_FMT_DOUBLE)
     except Exception:
      continue
     own=other=0
     for k,v in samples.items():
      if not k.endswith('engtype_3D'):continue
      if k.startswith(f"pid_{gpu}_"):own+=v
      else:other+=v
     print("%.3f,%.2f,%.2f"%(time.monotonic()-t0,own,other),file=f,flush=True)
  t0=time.monotonic()
  watcher=threading.Thread(target=monitor,daemon=True)
  watcher.start()
  p.evaluate("""()=>{let score=document.querySelector('#score'),canvas=document.querySelector('canvas'),a=new Float32Array(2048),start,last,prev,width,secs=-1;
  window.log={frames:[],events:[],audio:[],visible:[],sizes:[],slow:[]};
  new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.duration>=80)log.slow.push([e.startTime-start,e.duration,e.blockingDuration,e.scripts.map(s=>[s.sourceFunctionName,s.duration])])}).observe({type:'long-animation-frame'});
  document.addEventListener('visibilitychange',()=>log.visible.push([performance.now(),document.visibilityState]));
  function frame(t){start??=t;const ms=Math.round(t-start);
  if(last!==undefined)log.frames.push([ms,Math.round((t-last)*100)/100]);
  last=t;
  if(width!==canvas.width)log.sizes.push([ms,width=canvas.width]);
  if(prev!==score.textContent)log.events.push([ms,prev=score.textContent,document.querySelector('#hint').textContent]);
  if(Math.floor(ms/1000)>secs){secs=Math.floor(ms/1000);log.audio.push(meters.map(m=>{m.getFloatTimeDomainData(a);return a.some(x=>Math.abs(x)>.0001)}))}
  requestAnimationFrame(frame)}requestAnimationFrame(frame)}""")
  for minute in range(1,minutes+1):
   p.wait_for_function("t=>log.frames.at(-1)?.[0]>=t",arg=minute*60000,timeout=90000,polling=200)
   data=p.evaluate("""m=>({frames:log.frames.splice(0,log.frames.findLastIndex(x=>x[0]<=m*60000)+1),slow:log.slow.splice(0),events:log.events.filter(x=>x[0]>=(m-1)*60000&&x[0]<m*60000),sizes:log.sizes,visible:log.visible,audio:log.audio.slice((m-1)*60,m*60)})""",minute)
   data['heap']=c.send("Runtime.getHeapUsage")['usedSize']/1048576
   data['errors']=errors
   data['memory']=[[x['type'],round(psutil.Process(x['id']).memory_info().rss/1048576,2)] for x in processes if psutil.pid_exists(x['id'])]
   data['rss']=sum(x[1] for x in data['memory'])
   data['songs']=p.evaluate("performance.getEntriesByType('resource').filter(e=>e.name.endsWith('.mp3')).length")
   (out/f'{minute}.json').write_text(json.dumps(data),encoding='utf8')
   d=sorted(v for _,v in data['frames'])
   print(minute,len(d)/60,d[int(.95*len(d))],max(d),round(data['heap'],1),data['sizes'][-1],sum(any(x) for x in data['audio']),data['visible'],errors,flush=True)
  stop.set()
  watcher.join()
  w.CloseQuery(q)
  assert not errors,errors
 elif mode=="profile":
  def profile(route):
   s=route.fetch()
   js=s.text()
   def inject(token,rep):
    nonlocal js
    assert token in js,token
    js=js.replace(token,rep)
   inject('function renderHarbor(view = cam) {',"""
  const timings=window.timings={}, gx=r.getContext(), ext=gx.getExtension("EXT_disjoint_timer_query_webgl2"), queue=[];
  function saveTime(name,ms){(timings[name]??=[]).push(ms)}
  function gpu(name,fn){
   const q=gx.createQuery();
   gx.beginQuery(ext.TIME_ELAPSED_EXT,q);
   const ts=performance.now();fn();saveTime(name+'CPU',performance.now()-ts);
   gx.endQuery(ext.TIME_ELAPSED_EXT);
   queue.push({name,q})
  }
  const shadows=r.shadowMap.render.bind(r.shadowMap);
  r.shadowMap.render=(...args)=>r.shadowMap.needsUpdate ? gpu('shadow',()=>shadows(...args)):shadows(...args);
  function renderHarbor(view = cam) {
   if(gx.getParameter(ext.GPU_DISJOINT_EXT)){for(const e of queue)gx.deleteQuery(e.q);queue.length=0}
   while(queue.length&&gx.getQueryParameter(queue[0].q,gx.QUERY_RESULT_AVAILABLE)){
   const {name,q}=queue.shift();saveTime(name,gx.getQueryParameter(q,gx.QUERY_RESULT)/1e6);gx.deleteQuery(q)}
  """)
   inject('r.render(scene, view);',"if(!r.shadowMap.needsUpdate)gpu('scene',()=>r.render(scene,view));else r.render(scene,view);")
   inject('renderer.render(scene2, mirror);',"if(!renderer.shadowMap.needsUpdate)gpu('mirror',()=>renderer.render(scene2,mirror));else renderer.render(scene2,mirror);")
   for var,label in [('bloom','glow'),('post','glyph')]:
    inject('r.render('+var+', screen);',"gpu('"+label+"',()=>r.render("+var+",screen));")
   inject('  const progress = nightTitle()', '  const uiTime=performance.now(); const progress = nightTitle()')
   inject('  const budget = schedulePasses','  saveTime("ui",performance.now()-uiTime); const budget = schedulePasses')
   inject('function reset() {','function reset(){const x=performance.now();rebuild();if(night>1)saveTime("night",performance.now()-x)} function rebuild() {')
   route.fulfill(response=s,body=js)
  p.route('**/assets/livingPixels-*.js',profile)
  p.goto(url+'&mode=full')
  p.wait_for_function('window.timings?.glyph?.length>=1100',timeout=120000)
  for i in range(15):
   p.locator('#options').click()
   p.locator('#next').click()
  stats=p.evaluate('timings')
  for name,v in stats.items():
   d=sorted(v[10:] if name!='night' else v)
   print(name,len(d),round(sum(d)/len(d),3),round(d[int(.95*len(d))],3))
  (out/'profile.json').write_text(json.dumps(stats))
  assert not errors,errors
 elif mode=="play":
  import time
  def shot(name):
   p.screenshot(path=out/(name+'.png'))
  p.goto(url+'&clean=1')
  p.wait_for_function("document.querySelector('#score').textContent.includes('/6')")
  t=time.monotonic()
  for sec in [.3,2,4,5,6,8,9.8]:
   time.sleep(max(0,t+sec-time.monotonic()))
   shot('open'+str(sec))
  p.keyboard.press("h")
  p.locator('#music').click()
  p.keyboard.press('ArrowRight')
  p.locator('#options').click()
  p.locator('#next').click()
  p.set_default_timeout(45000)
  for n in range(2,5):
   p.keyboard.press('d')
   p.locator('#seed').select_option(str(n-2))
   p.locator('#build').click()
   p.locator('#shootingStar').wait_for(state='visible')
   p.keyboard.press('f')
   shot('catch'+str(n))
   p.locator('#zoom').click()
   p.wait_for_timeout(800)
   shot('zoom'+str(n))
   p.locator('#zoom').click()
   for i in [1,0,3,4,5,2]:
    p.keyboard.press('m')
    pin=p.locator('.pin').nth(i)
    if 'lit' in pin.get_attribute('class'):
     p.keyboard.press('Escape')
     continue
    old=p.locator('#score').inner_text()
    pin.click()
    p.wait_for_function("x=>document.querySelector('#score').innerText!==x",arg=old)
    if i in (3,5):shot(f'walk{n}-{i}')
    if '6/6' in p.locator('#score').inner_text():break
   p.wait_for_timeout(2200)
   shot('final'+str(n))
   print(p.locator('#score').inner_text(),p.locator('#hint').inner_text(),flush=True)
   p.wait_for_function("n=>document.querySelector('#score').innerText.includes(' '+n+' ')",arg=n+1)
  assert not errors,errors
 else:
  import re,base64,numpy as np
  def hook(route):
   res=route.fetch()
   js=res.text()
   js=js.replace('toggle(true);','toggle(false);')
   js=re.sub(r'const dt = last \? Math.min\(0.25, .*? : 0;', 'if(!window.steps)return;window.steps--;const dt=1/60;',js)
   if mode=='ids':
    js=js.replace('gl_FragColor=vec4(c*(1.-.65*dot(v-.5,v-.5)),1.);','gl_FragColor=vec4(vec3(id/15.),1.);')
    js=js.replace('gl_FragColor=vec4(c*(1.-(.65+1.05*hush)*dot(v-.5,v-.5)),1.);','gl_FragColor=vec4(vec3(id/15.),1.);')
    assert 'vec3(id/15.)' in js,'glyph shader changed'
    js=re.sub(r' gl_FragColor=vec4\(\(c\*.*?\n #include <colorspace_fragment>', ' gl_FragColor=vec4(vec3(id/15.),1.);',js)
    js=js.replace('  renderHarbor();','''  renderHarbor();
    const g=r.getContext(),a=new Uint8Array(1280*720*4);g.readPixels(0,0,1280,720,g.RGBA,g.UNSIGNED_BYTE,a);
    const ids=[];for(let y=716;y>0;y-=6)for(let x=2;x<1280;x+=4)ids.push(a[(y*1280+x)*4]/17);
    (window.seq??=[]).push(String.fromCharCode(...ids.slice(0,19200))+String.fromCharCode(...ids.slice(19200)));''')
   else:
    js=js.replace('  renderHarbor();','''  renderHarbor();
    if(!window.steps){
     window.far=r.domElement.toDataURL();
     near=true;resize();cam.zoom=cam.top/closeHeight;
     cam.position.set(6,13.15,26).add(pos);cam.lookAt(pos.clone().add(pos.clone().set(0,1.15,0)));
     cam.updateProjectionMatrix();renderHarbor();
     window.nearShot=r.domElement.toDataURL();
    }''')
   route.fulfill(response=res,body=js)
  p.route("**/assets/livingPixels-*.js",hook)
  for seed in ([16] if mode=='ids' else [16,17,18,19]):
   p.goto(url.replace('=16','='+str(seed))+'&mode=full&clean=1')
   p.evaluate('window.steps=121')
   p.wait_for_function('window.steps===0',timeout=60000)
   if mode=='ids':
    seq=p.evaluate("seq.join('')")
    a=np.frombuffer(seq.encode('latin1'),dtype='u1').reshape(-1,120,320)
    print(a.shape,np.unique(a),np.mean(a[1:]!=a[:-1]))
    assert a.shape==(121,120,320) and a.max()<=15
    np.save(out/'ids.npy',a)
   else:
    assert not errors,errors
    for name in ['far','nearShot']:
     (out/f'{name}{seed}.png').write_bytes(base64.b64decode(p.evaluate('window.'+name).split(',')[1]))
   print(seed,errors,flush=True)

  assert not errors, errors
 b.close()
server.shutdown()
