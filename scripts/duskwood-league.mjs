// node scripts/duskwood-league.mjs 2 3 5000 = 10,000 games
import {cpuAction} from '../games/duskwood/cpu.js';
import {apply,createDuel,next,random,rollTurn} from '../games/duskwood/rules.js';
const [low,high,pairs,start=1]=process.argv.slice(2).map(Number);
function play(seed, swap){
  const s=createDuel(seed);
  const roll=random(seed^0x7ea214), tie=random(seed^0x9a3307);
  while(!s.win && s.round<=50){
    rollTurn(s,roll);
    const flip=!s.side;
    const view=flip?{...s,side:1,units:s.units.map(u=>({...u,team:1-u.team}))}:s;
    const a=cpuAction(view,s.side===swap?high:low,tie);
    if(!a) next(s);
    else {
      const original=u=>s.units[view.units.indexOf(u)];
      if(apply(s,{u:original(a.u),v:original(a.v),p:a.p})===false) throw Error('illegal');
    }
  }
  if(!s.win || s.win==='平局') return 2;
  return Number((s.win==='赤焰勝利')===Boolean(swap));
}
const wins=[0,0,0];
for(let i=start;i<start+pairs;i++){
  for(const side of [0,1]) wins[play(i,side)]++;
  if((i-start+1)%100===0) console.log(i,wins);
}
console.log({low,high,pairs,start,wins});
