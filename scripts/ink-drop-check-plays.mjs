// Replay the exact manually chosen control strings. Count attack events
// separately from rows and verify the last displayed score and counters.
import {readFileSync, writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {createPair,DURATION,tick,winner,STEP} from '../games/ink-drop/duel.js';
import {suggest} from '../games/ink-drop/board.js';
const dir='docs/ink-drop/rookie/';
const stats={};
for (const version of ['old','new'])for (const pad of ['k','t'])for(let n=1;n<=10;n++){
const id=version+pad+n;
const {seed,ms,record}=JSON.parse(readFileSync(dir+id+'.json','utf8'));
const difficulty=n<=5?0:1;
const pair=createPair(1,seed,false,version==='old'?2:difficulty);
const [b,cpu]=pair;
let elapsed=0,done=false,locks=0,first=null;
const sends=[];
function advance(time,hard=false){
 for(let t=0;t<time&&!done;t+=STEP){
 elapsed+=STEP;
 const events=tick(pair,DURATION-elapsed,[hard,false],difficulty?1.9:3.4);
 hard=false;
 const e=events?.[0];
 if(e){
 locks++;
 if(e.lines)first??=locks;
 if(e.sent)sends.push([elapsed,e.sent]);
 }
 done=winner(pair,DURATION-elapsed)!==null;
 }
}
for(const [commands] of record.slice(1)){
 for(const key of commands){
 if(done)break;
 if(key==='!'){advance(DURATION);break;}
 // An unbound character still used one input slot in the screen driver.
 let hard=key==='d';
 if(key==='g'){
 for(const {dx,shape} of suggest(b).path)assert(b.move(dx,0,shape));
 hard=!b.cleared;
 }else if(key==='l'||key==='r')b.move(key==='l'?-1:1,0);
 else if(key==='u')b.turn();
 else if(key==='a')b.move(0,1);
 advance(260,hard);
 }
 advance(1040);
}
const [text,...raw]=record.at(-1)[1];
assert(done&&text.includes(b.score+' : '+cpu.score),id+' '+b.score+' '+text);
assert.deepEqual([b.cleared,b.attacks,b.bestCombo,cpu.cleared,cpu.attacks,cpu.bestCombo],raw.slice(0,6),id);
assert(ms>=elapsed&&ms-elapsed<100,id+' '+ms+' '+elapsed);
stats[id]={elapsed,first,locks,sends};
}
writeFileSync(process.argv[2],JSON.stringify(stats,null,1));
console.log('Verified',Object.keys(stats).length,'games');
