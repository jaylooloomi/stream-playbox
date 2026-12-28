// The two localized action words on each spread land on these poses of
// directions.js. Motion is concentrated around each verb, not stretched
// over the whole page. The named paper pieces carry the spoken reactions.
const scenes = [
  ['child heart', 'rabbit window 2.23', 'rabbit lit 1.4', 'child lamp'],
  ['fox map', 'fox thorn .52', 'bell fox 1', 'fox bell 1.3'],
  ['bear candy .8', 'flower bear 1.34', 'bear candy 2', 'bear child 1'],
  ['books camera .7', 'ticket rail', 'train heart', 'camera ticket 1.05'],
  ['wind flame 1.32', 'ripple dolphin .66', 'boat bow', 'child flame 1.57'],
  ['letter earth', 'mount letter', 'sun cloud', 'cloud mars'],
  ['duck apple .42', 'duck basket 1.5', 'dolphin basket 1.13', 'cow slice 1'],
  ['bird mount', 'child rail', 'train cloud .54', 'mount train'],
  ['ticket heart', 'quill snow 1.1', 'quill lit 1.15', 'letter fan 1.2', 'child star .58'],
  ['apple apple 1', 'cow duck 1', 'duck seed .52', 'plant tree5'],
  ['rotor wind .63', 'rotor root', 'cloud apple .59', 'tree5 rotor 1.32'],
  ['palm boat', 'dolphin palm', 'boat books .24', 'beam lit'],
  ['books lamp', 'gift key', 'child window', 'books lit'],
  ['cat yarn .75', 'cat yarn .36', 'yarn cat 1', 'yarn cat 1'],
  ['cup snow .52', 'snow flame', 'drop cloud .72', 'cup drop'],
  ['swan swanLeft', 'ripple flower 1.25', 'child swan', 'ring note 2'],
  ['leaf wind', 'leaf child .62', 'tree0 letter', 'cap train'],
  ['sun plant .3', 'plant basket', 'gear bean', 'cup sun'],
  ['bird sun .65', 'bird moon', 'beam bird', 'bird mount'],
  ['quill rabbit 1.2', 'rabbit lit', 'ladder lit', 'bed quill'],
];
const clamp = x => Math.max(0, Math.min(1,x));
const actors = new Set('rabbit fox duck bear cow child dolphin swan swanLeft cat bird'.split(' '));

export function nightMotion(book, page, deck, end) {
  const [a,b,split='1'] = scenes[book-1][page].split(' ');
  const pivot = Math.min(Number(split), end);
  const pieces = Array.from(deck.children, el => ({
    el, name: el.dataset.actor, pivot: Number.parseFloat(el.style.getPropertyValue('--x')) < 50 ? 1 : -1,
  })).filter(p=>actors.has(p.name) || [a,b].includes(p.name));
  let active = false;
  return score => {
    if (!score) {
      if (active) for (const {el} of pieces) {
        el.style.translate = el.style.rotate = el.style.scale = '';
      }
      active = false;
      return;
    }
    active = true;
    const {beats:[first,second],time,duration,phrase,index} = score;
    const distance = Math.max(.1,second-first);
    const firstProgress = clamp((time-first)/Math.min(4.2,distance));
    const secondProgress = clamp((time-second)/Math.max(.15, Math.min(4.8,duration-second)));
    const breath = Math.sin(time*1.8);
    const syllable = phrase>0 ? Math.sin(Math.PI*clamp(phrase/1.4)) : 0;
    const react = t => Math.sin(Math.PI*clamp((time-t)/1.35));
    for (const {el,name,pivot:side} of pieces) {
      const response = (name===a?react(first):0)+(name===b?react(second):0);
      const turn = index%2 ? a : b;
      const talk = name===turn || actors.has(name) && side===(index%2?1:-1);
      const nod = talk ? syllable : 0;
      const sway = actors.has(name) ? breath : Math.sin(time*.93);
      el.style.rotate = side*(sway*1.4 + 4*nod - 8*response)+'deg';
      el.style.translate = '0 '+(sway*1.4 - response*6 - nod*2.4)+'%';
      el.style.scale = String(1 + response*.065 + nod*.018);
    }
    return pivot*firstProgress + (end-pivot)*secondProgress;
  };
}
