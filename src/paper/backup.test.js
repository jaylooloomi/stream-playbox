import {beforeEach,afterEach,it,expect,vi} from 'vitest';
import {clearInactive,exportBackup,importBackup,validateBackup} from './backup';
const key='paper.reader.v1.1';
const saved=JSON.stringify({page:2,format:'full'});
let items;
beforeEach(()=>{
  items=new Map([[key,saved],['unrelated','other']]);
  vi.stubGlobal('localStorage',{
    getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)
  });
});
afterEach(()=>vi.unstubAllGlobals());
it('restores to a new slot only and excludes unrelated keys',()=>{
  const file=JSON.parse(exportBackup());
  expect(Object.keys(file.items)).toEqual([key]);
  expect(importBackup(file)).toBe(1);
  expect(items.get('paper.slot.1.'+key)).toBe(saved);
  expect(items.get(key)).toBe(saved);
  expect(importBackup(file)).toBe(2);
  expect(importBackup(file)).toBe(3);
  expect(importBackup(file)).toBeNull();
});
it('rejects invalid bookmarks and foreign settings',()=>{
  for(const data of [{[key]:{page:20}},{[key]:{page:0,profile:{}}},{other:1},{[key]:{page:5,stories:[{}]}}])
    expect(()=>validateBackup({version:1,items:data})).toThrow();
});
it('rolls back when the second write fails',()=>{
  const write=localStorage.setItem;
  localStorage.setItem=(k,v)=>{if(k.endsWith(key))throw Error('quota');write(k,v);};
  expect(()=>importBackup({version:1,items:{'paper.favorites.v1':[1],[key]:{page:1}}})).toThrow();
  expect(items.size).toBe(2);
});
it('frees only a specified inactive slot',()=>{
  const data=JSON.parse(exportBackup());
  importBackup(data);
  importBackup(data);
  expect(()=>clearInactive(0)).toThrow();
  clearInactive(1);
  expect(items.get(key)).toBe(saved);
  expect(items.get('paper.slot.2.'+key)).toBe(saved);
  expect(importBackup(data)).toBe(1);
});
