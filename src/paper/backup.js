import {names} from './memories';
import {currentSlot,profileKey} from './profiles';
const keys = ['paper.favorites.v1','paper.recent.v1','paper.memories.v1',
  ...Array.from({length:20},(_,n)=>'paper.reader.v1.'+(n+1))];
const object = x => x && typeof x==='object' && !Array.isArray(x);
function ensure(value) {
  if(!value) throw new Error('Invalid reading archive');
}
function validPage(x) {
  ensure(Number.isInteger(x) && x>=0 && x<20);
}
function validateBookmark(row) {
  ensure(object(row));
  validPage(row.page);
  if(row.fullPage!=null) validPage(row.fullPage);
  if(row.profile!=null){
    const p=row.profile;
    ensure(object(p) && ['月兔','小熊','小狐狸'].includes(p.pal));
    ensure(typeof p.child==='string' && p.child.trim() && p.child.length<=32);
    ensure(typeof p.feeling==='string' && p.feeling.length<=100);
    ensure(/^(?:[1-9]|1[012])$/.test(String(p.age)));
    for(const field of ['cover','note','id','coat'])
      ensure(p[field]==null || (typeof p[field]==='string' && p[field].length<=500));
    ensure(p.defaults==null || (Array.isArray(p.defaults) && p.defaults.every(x=>['child','feeling'].includes(x))));
  }
}
export function validateBackup(data) {
  ensure(data?.version===1 && object(data.items));
  const list=Object.entries(data.items);
  ensure(list.length && list.every(([key])=>keys.includes(key)));
  for(const [key,value] of list) {
    if(key.startsWith('paper.reader.')){
      validateBookmark(value);
      if(value.other)validateBookmark(value.other);
      if(value.stories!=null){
        ensure(Array.isArray(value.stories));
        for(const story of value.stories){validateBookmark(story);ensure(story.profile);}
      }
    }else if(key==='paper.memories.v1'){
      ensure(object(value) && object(value.days));
      for(const [date,day] of Object.entries(value.days)){
        ensure(/^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(date).toISOString().startsWith(date) && object(day));
        for(const [id,entry] of Object.entries(day))
          ensure(/^(?:[1-9]|1\d|20)$/.test(id) && typeof entry?.actor==='string' && Object.hasOwn(names,entry.actor));
      }
    }else ensure(Array.isArray(value) && value.every(n=>Number.isInteger(n)&&n>=1&&n<=20));
  }
  return list;
}

export function exportBackup(){
  const items={};
  for(const key of keys){
    const raw=localStorage.getItem(profileKey(key));
    if(raw!==null)items[key]=JSON.parse(raw);
  }
  const data={version:1,items};
  validateBackup(data);
  return JSON.stringify(data);
}

// Restore only to an empty reader, with no mutation of existing profiles.
export function importBackup(data) {
  const list=validateBackup(data);
  const slot=[0,1,2,3].find(n=>n!==currentSlot && keys.every(k=>localStorage.getItem(profileKey(k,n))===null));
  if(slot===undefined) return null;
  const written=[];
  try{
    for(const [key,value] of list){
      const name=profileKey(key,slot);
      localStorage.setItem(name,JSON.stringify(value));
      written.push(name);
    }
  }catch(error){
    for(const name of written)localStorage.removeItem(name);
    throw error;
  }
  return slot;
}

export function clearInactive(slot) {
  ensure([0,1,2,3].includes(slot) && slot !== currentSlot);
  for(const key of keys)localStorage.removeItem(profileKey(key,slot));
}
