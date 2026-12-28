import { expect, it } from 'vitest';
import { describe, previewGroup, record } from './recap.js';

it('keeps the largest lost chain with real time and food',()=>{
 const miss=record(null,'wrong',1,5,13.824);
 expect(describe(record(miss,'out',0,2,21))).toBe('13.8 秒 · 玉米進了錯碗 · 5 連中斷');
 expect(describe(record(miss,'slip',0,6,22))).toContain('白米滑走了 · 6 連中斷');
});
it('does not invent a mistake or a broken chain',()=>{
 expect(describe(null)).toContain('尚未落碗');
 expect(describe(record(null,'right',0,0,12))).toBe('12.0 秒 · 白米穩穩入碗');
});
it('shows the exact selected particle and only intact neighbours of the same ingredient',()=>{
 const grain=(x,k=0,broken=false)=>({body:{translation:()=>({x,y:0})},k,broken});
 const p=grain(0), a=grain(.1), b=grain(.7);
 const all=[p,grain(.2,1),b,grain(.15,0,true),grain(.82),a];
 const hit={p,v:p.body.translation()};
 expect(previewGroup(all,hit,false)).toEqual([p]);
 expect(previewGroup(all,hit,true)).toEqual([p,a,b]);
});
it('limits a handful to five grains',()=>{
 const all=Array.from({length:9},(_,i)=>({body:{translation:()=>({x:i/16,y:0})},k:0}));
 expect(previewGroup(all,{p:all[0],v:{x:0,y:0}},true)).toEqual(all.slice(0,5));
});
