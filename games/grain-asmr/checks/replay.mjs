import {build} from 'vite';
import fs from 'node:fs';
const root = import.meta.dirname;
await build({logLevel:'error',build:{outDir:process.argv[2]}, plugins:[{
 name:'challenge-check',enforce:'pre',
 transform(s,id){
 if(!id.includes('/games/grain-asmr/')||!id.endsWith('.js'))return;
 for(const [file,marker,label] of [
 ['main','function reset() {','reset'],['sounds','export function impulse(ctx, k, action, variant) {','sound'],['lens','focus(kind, position, grip) {','focus'],['reserve','fill(cells, pair, watch, round) {','bed'],['main','initPhysics().then(() => {','init']]){
 if(id.endsWith('/'+file+'.js'))s=s.replace(marker,marker+'window.stage?.("'+label+'");');
 }
 if(id.endsWith('/sounds.js'))s=s.replace('  return buf;', "  window.stage?.('soundEnd');return buf;");
 if(id.endsWith('/reserve.js'))s=s.replace('texture.needsUpdate = true;', "window.stage?.('bedEnd');texture.needsUpdate = true;");
 if(!id.endsWith('/main.js')) return s;
 s=s.replace('const rand = Math.random,','let testSeed;const rand = ()=>testSeed==null?Math.random():((testSeed=Math.imul(testSeed,1664525)+1013904223>>>0)/4294967296),')
 .replace('function frame(now) {','function frame(now) { frameMark(now);')
 .replace('      advance();','      advance(); inspectStep();')
 .replace('renderer.render(scene, camera);','renderer.render(scene, camera);inspectTip();')
 .replace('grip = { items,','window.attempt?.(items);grip = { items,')
 .replace('const result = scoreGrain(pair.indexOf(p.k), q.x, q.y);', "if(mode==='play') events.push({time:at(),id:particles.indexOf(p),k:p.k,x:q.x,y:q.y,chain:run.chain});const result = scoreGrain(pair.indexOf(p.k), q.x, q.y);")
 .replace("function endGrip(reason) {","function endGrip(reason) { if(grip) window.dropLog?.(reason);");
 s=s.replace('    while (debt >= dt)',"    if(timed)window.stage('physics');while (debt >= dt)")
 .replace("    pending.length = 0;\n    endGrip('drop');", "    window.finishMark=performance.now();pending.length=0;endGrip('drop');")
 .replace('  renderer.render(scene, camera);',"  if(timed)window.stage('render');renderer.render(scene, camera);")
 .replace(/  lens\.draw\(frameSeconds, .*\);/,(m)=>"  if(timed)window.stage('lens');"+m+"if(timed)window.stage('done');");
 return s+'\n'+['replay','stress'].map(n=>fs.readFileSync(root+'/'+n+'.js','utf8')).join('\n');
 }
}]});
