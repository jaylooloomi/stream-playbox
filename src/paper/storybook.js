import { perform } from './performance';
import { propURL } from './props';
import './storybook.css';

const friends = { 月兔: 'rabbit', 小熊: 'bear', 小狐狸: 'fox' };
export const companion = profile => propURL(friends[profile.pal]);
const decor = [
  'lamp books bed pine2', 'pine2 basket bell pine9', 'house1 flower books bush3',
  'camera books train ticket', 'cake bow gift balloon', 'earth cloud sun mars',
  'basket apple anchor bush0', 'mount tree6 train house1', 'tower pagoda taipei house4',
  'tree5 apple basket plant', 'rotor bush7 plant tree6', 'palm anchor house1 beam',
  'books lamp key gift', 'basket ball yarn house0', 'teapot lamp snow house1',
  'flower ripple note bush3', 'tree10 leaf cap train', 'plant basket gear cup',
  'pine9 sun mount tree5', 'quill books ladder bed',
];
const tones = [
  ['#101632','#354979','#ffc486','#252749','#14233b'],
  ['#193047','#497b78','#ffc481','#22525b','#123339'],
  ['#482444','#b66265','#ffdd9a','#663c57','#352039'],
  ['#0b2147','#397e9b','#ffe8af','#285477','#142c50'],
];
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
// A separate print for each spread. Nothing from the original cast is baked in.
export function backdrop(book,page) {
  const lake = (book===5 && page>=7 && page<15) || [6,7,12,15,16,19].includes(book);
  const city = !lake && !(book===20 && page>=5 && page<18) && [1,3,4,5,8,9,13,14,17,20].includes(book);
  const [sky,haze,light,ridge,ink] = tones[page>=17 ? 0 : book===19 && page<9 ? 2 : lake ? 3 :
    [3,5,9,14,18].includes(book) ? 2 : city ? 0 : 1];
  let seed = book*97 + Math.floor(page/5)*457;
  const random = n => (seed = seed*16807 % 2147483647) % n;
  const act=Math.floor(page/5);
  const indoors=[1,3,4,5,13,14,15,18,20].includes(book) && [0,3].includes(act);
  const x = 190 + (book*67+page*29)%575;
  const hills = repeat(3,k=>{
    const path = repeat(14,i=>'L'+(i*98-135)+' '+(280+k*61-random(130)));
    return `<path d="M-150 560 ${path} L1140 560Z" fill="${[haze,ridge,ink][k]}" stroke="${light}" stroke-width="2" opacity="${.63+k*.15}"/>`;
  });
  const skyline = repeat(32,i=>{
    const px = i*37-90, y = 347-random(40)+Math.round(30*Math.sin(i/3));
    const h = 28+random(78);
    return city ? `<g transform="translate(${px} ${y-h})"><path d="M0 0h42v${h}H0Z" fill="${ridge}"/><path d="M-5 3 19 -29 48 3Z" fill="${ink}" stroke="#e7ad6c"/><path d="M20 2h22v${h}H20Z" fill="#080d2e66"/>${repeat(2,a=>`<path d="M${7+a*20} 12h7v12h-7Z" fill="${random(3)?light:ink}"/>`)}</g>` :
    `<use href="#pine" transform="translate(${px} ${y}) scale(${h/130})"/>`;
  });
  const water = lake ? `<path d="M0 340H960V540H0Z" fill="${haze}"/>${repeat(68,i=>`<path d="M${random(940)} ${344+i*2}h${random(96)}" stroke="${light}" opacity=".36" stroke-width="2"/>`)}` : '';
  const details = [4,8,17].includes(book) ?
    '<path d="M0 304Q480 270 960 304" stroke="#512d35" stroke-width="19" fill="none"/>'+repeat(14,i=>`<path d="M${i*75} 303v115" stroke="#38243a" stroke-width="19"/>`) :
    book===12 || book===19 ? '<path fill="#ffecaa66" d="M198 216 888 92 888 252Z"/><path fill="#ffead3" stroke="#502235" stroke-width="4" d="M154 346 170 215H205L224 346Z"/><path d="M167 218 160 252 217 266 221 300 156 285" fill="#a03223"/><path fill="#ffdc75" stroke="#502235" stroke-width="7" d="M166 215v-27l19 -16 24 16v27Z"/>' :
    [6,9,20].includes(book) ? repeat(3,i=>`<ellipse rx="${235+i*36}" ry="${48+i*22}" cx="480" cy="135" transform="rotate(-12 480 135)" stroke="#ffefb6" opacity=".55" fill="none"/>`) : '';
  const framing = indoors ? repeat(2,k=>`<g transform="translate(${k*960} 0) scale(${k?-1:1} 1)"><path fill="#6b2637" stroke="#e3ac63" stroke-width="6" d="M0 0H365Q267 127 114 192L162 454H0Z"/><path d="M255 0Q203 116 92 173L108 422H0V0Z" fill="#371c32"/><path d="M168 0Q126 127 54 174L38 413M304 0Q206 129 107 161" fill="none" stroke="#a86040" stroke-width="9"/><path d="M0 153 135 192 125 224 0 191Z" fill="#e0a958"/></g>`) :
    repeat(2,k=>`<g transform="translate(${k*960} 0) scale(${k?-1:1} 1)">${repeat(18,i=>`<path d="M${i*15} 0q-8 ${45+random(40)} 35 ${63+random(40)-i*3}q20 -51 -35 -95" fill="${[ink,ridge,haze][random(3)]}" stroke="#ffa85e88" stroke-width="1.4"/>`)}</g>`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice">
  <defs><linearGradient id="dawn" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".38" stop-color="${haze}"/><stop offset=".67" stop-color="${light}"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#ffe5a3"/><stop offset="1" stop-color="#ffe5a3" stop-opacity="0"/></radialGradient>
  <g id="pine"><path d="M0 -160 -32 -91 -17 -95 -48 -47 -30 -51 -62 0H62L30 -51 48 -47 17 -95 32 -91Z" fill="${ink}" stroke="#e4b67b" stroke-width="1.5"/><path d="M0 -160 0 0H62L30 -51 48 -47 17 -95 32 -91Z" fill="#0003"/></g>
  <path id="gleam" d="M0 -10 2 -2 8 0 2 2 0 10 -2 2 -8 0 -2 -2Z" fill="#ffecb8"/></defs>
  <path fill="url(#dawn)" d="M0 0H960V540H0Z"/><circle cx="${x}" cy="128" r="170" fill="url(#halo)"/><circle cx="${x}" cy="128" r="61" fill="#fff1ba" stroke="#f2bd65" stroke-width="5"/>
  ${repeat(107,i=>`<use href="#gleam" transform="translate(${random(960)} ${random(230)}) scale(${.08+random(11)/15})"/>`)}
  <g transform="translate(${(page%5-2)*26} 0)">${hills}${skyline}</g>${water}${details}
  ${[0,1].map(k=>`<g transform="translate(${k*960} 0) scale(${k?-1:1} 1)"><use href="#pine" transform="translate(48 448) scale(2.5)"/><use href="#pine" transform="translate(151 409) scale(1.2)"/><path d="M0 205 Q135 4 487 -19H0Z" fill="${ink}" stroke="#e6b474" stroke-width="5"/><path d="M0 176Q135 0 480 -27" fill="none" stroke="#e6b474" stroke-width="2"/>${repeat(4,i=>`<path d="M${86+i*50} 0V${145-i*24}" stroke="#f7cd82" stroke-width="2"/><use href="#gleam" transform="translate(${86+i*50} ${145-i*24}) scale(1.6)"/>`)}</g>`).join('')}
  ${framing}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}
const clamp = x=>Math.max(0,Math.min(1,x));
const scenery = new Set(['house0','palm','plant','tree0','pine2','mount','tower','pagoda','ladder','beacon','bed','rail','gate','window']);
const airborne = new Set(['sun','moon','mars','earth','cloud','wind','snow','star','bird','note']);
const ease = x=>(1-Math.cos(Math.PI*clamp(x)))/2;
export function spreadCast(book,page,scene) {
  const {actor,action,prop,profile}=scene;
  const original = !profile;
  const pal=original ? scene.partner : friends[profile.pal];
  const deck=document.createElement('div');
  deck.className='paper-stage directed story-cast';
  if (original) {
    deck.classList.add('original-stage');
    deck.dataset.action=action;
    deck.dataset.beat=String(page+1);
  }
  deck.dataset.scene=book+'-'+(page+1);
  deck.setAttribute('aria-hidden','true');
  function piece(name,x,y,h,z) {
    const el=document.createElement('div');
    el.className='stand';
    el.dataset.actor=name;
    el.style.cssText=`--x:${x}%;--y:${y}%;--h:${h}%;--w:${h*.77}%;--i:${deck.childElementCount%4};z-index:${z}`;
    const img=new Image();
    img.src=propURL(name==='swanLeft' ? 'swan' : name==='gate' && !original ? 'window' : (name==='lamp' && book===12 ? 'lit' : name));
    if((name==='fox'||(original && ['duck','sheep'].includes(name))) && x>50) img.style.scale='-1 1';
    if(book===7 && page===7 && name==='basket') {
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M16 56Q50 -30 84 56" fill="none" stroke="#b9742c" stroke-width="7"/><path fill="#bc7430" stroke="#ffda8a" stroke-width="4" d="M6 45H94L81 87H19Z"/><path fill="#482319" d="M7 45Q50 32 93 45Q50 63 7 45"/><path fill="none" stroke="#fac871" stroke-width="3" d="M14 61H86M18 75H82M26 52L33 86M45 52V86M63 52L57 86M79 52L70 86"/></svg>');
    }
    if (original) {
      if (name==='dolphin' && x<50) img.style.scale='-1 1';
      if (name==='bed') img.src=propURL('emptyBed');
      if (name==='bird' && x<50) img.style.scale='-1 1';
      if (book===16 && page===8 && name.startsWith('swan'))
        img.style.scale=name==='swanLeft'?'1 1':'-1 1';
      if (book===17 && name==='leaf' && [1,15,16].includes(page)) el.style.filter='hue-rotate(85deg)';
      if (book===19 && name==='bird' && page>=1 && page<=6)
        el.style.filter='sepia(.92) saturate(2.3) hue-rotate(-16deg)';
      if (book===15 && name==='wind') el.style.filter='sepia(.9) saturate(3)';
      if (name==='beam') el.classList.add('ray');
    }
    img.alt='';
    el.append(img);
    deck.append(el);
    return el;
  }
  const lead=original ? actor : actor==='C'?'child':pal;
  const partner=original ? pal : actor==='C'?pal:'child';
  const dressing=original ? decor[book-1].replace('beam','bush0').replace('anchor','bush3').replace('bed','pine9') : decor[book-1].replace('beam',prop==='beam'?'bush0':'beacon');
  const set=dressing.split(' ').filter(x=>x!==prop && (!original || (x!==lead && x!==partner)));
  if (original && book===10 && [0,1,6,11,12].includes(page)) {
    const third=['cow','sheep','duck'].find(x=>![lead,partner,prop].includes(x));
    if(third) piece(third,[11,12].includes(page)?91:11,22,[11,12].includes(page)?19:26,1);
  } else if (!original && set.length) {
    piece(set[page%set.length],original?8:12,18,original?17:25,1);
    if (set.length>1) piece(set[(page+1)%set.length],original?92:87,21,original?16:23,1);
  }
  const reversed=(page%5===3 || page%5===4);
  const sign=original ? (lead==='swanLeft' || (partner!=='swanLeft' && reversed) ? -1:1) :
    (actor==='C')!==reversed?1:-1;
  const zoom=[0,5,11,4,8][page%5];
  const solo=partner==='-';
  const active=piece(lead,50-sign*21,12,solo?52:41+zoom,3);
  const other=solo ? null : piece(partner,50+sign*21,14,38+zoom,2);
  active.classList.add('cast-member');
  other?.classList.add('cast-member');
  if(original) {
    active.classList.add('principal');
    other?.classList.add('supporting');
    if(['rotor','gear','earth','yarn'].includes(lead))active.style.transformOrigin='center';
  }
  const door = prop==='window' || prop==='gate';
  const item=piece(prop,50,21,door?34:22,4);
  item.classList.add("story-prop");
  if(prop==='gate')item.classList.add('door');
  if(door && (!original || prop!=='gate'))item.insertAdjacentHTML('beforeend','<div class="shutters"><i></i><i></i></div>');
  if (book===5 && prop==='cap') {
    item.firstChild.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g fill="#bceeff" stroke="#fff" stroke-width="4"><circle cx="29" cy="70" r="19"/><circle cx="47" cy="52" r="22"/><circle cx="73" cy="67" r="18"/><circle cx="51" cy="73" r="18"/></g><circle fill="white" cx="40" cy="43" r="7"/></svg>');
  }
  if(original && ['drop','bean','snow','wind','cap'].includes(lead)) {
    const face=document.createElement('i');
    face.className='little-face';
    active.append(face);
  }
  const signal=!original && prop==='beam';
  if(signal) {
    item.firstChild.src=propURL('beacon');
    item.insertAdjacentHTML('beforeend','<i class="lantern-ray"></i>');
  }
  const candle=!original && (prop==='flame'||prop==='candle');
  if(candle){
    item.firstChild.src=propURL('candle');
    item.insertAdjacentHTML('beforeend','<i class="candle-light"></i>');
  }
  const worn=!original && prop==='cap' && (book===5 || action==='lift');
  if(worn){
    const wearer=book===5 && actor==='C' ? other : active;
    wearer.append(item);
    wearer.classList.add('wearer');
    item.classList.add('hat');
    wearer.style.setProperty('--toward',wearer===active?sign:-sign);
  }
  const shine=document.createElement('div');
  shine.className='glints';
  shine.innerHTML='<i>✦</i><i>✧</i><i>✦</i>';
  item.append(shine);
  // A rolling prop turns around its centre, but its contact shadow stays level.
  const shadow=document.createElement('i');
  shadow.className='contact-shadow';
  deck.append(shadow);
  const act=original && perform(book,page,deck,active,other,item,sign,scene);
  function pose(t,count,score) {
    const u=score?.fraction??0;
    const progress=ease((u-.1)/.72);
    const arc=Math.sin(progress*Math.PI);
    const breath=Math.sin((score?.elapsed||0)*2.6);
    if(act) {
      const scale=act(u,breath,score?.elapsed || 0,score?.phrase);
      shine.style.opacity=String(['shine','give','lift'].includes(action)?arc:0);
      return scale;
    }
    let x=0,y=0,r=0,size=1,step=0,jump=0,tilt=0;
    switch(action){
      case 'give':
      case 'roll':
      case 'drop': break;
      case 'open': step=7*arc;tilt=4*arc;break;
      case 'blow': x=41+22*progress;y=56+19*progress;r=24*progress;tilt=12*arc;break;
      case 'hop': jump=Math.abs(Math.sin(progress*2*Math.PI))*14;y=42;break;
      case 'hide': step=5*progress;break;
      case 'look': y=57+9*arc;tilt=-11*arc;size=1+.24*arc;break;
      case 'turn': r=22*Math.sin(2*Math.PI*progress);tilt=-12*arc;break;
      case 'lift': step=4*progress;break;
      case 'hug': step=2*progress;tilt=9*progress;break;
      case 'shine': y=51+15*progress;size=1+arc*.55;break;
      case 'walk': step=8*progress;jump=4*Math.abs(Math.sin(3*Math.PI*progress));break;
      case 'sleep': tilt=24*progress;y=18;step=5*progress;break;
      default: step=6*arc;tilt=10*arc;y=45+7*arc;
    }
    const gap=solo ? 16 : (pal==='fox'||lead==='fox')?24:21;
    let approach=0;
    let grounded=false;
    if (lead==='fox') step*=.45;
    // Resolve the scene before mirroring both characters and the prop.
    if (signal) {
      x=50; y=13; size=1.65; r=0; grounded=true;
      item.style.zIndex='1';
      item.style.setProperty('--sweep',(progress*42-21)+'deg');
      item.style.setProperty('--light',action==='shine' ? .2+.8*arc : .85);
      step=-3; approach=-3;
    } else if (candle) {
      x=50; y=13; r=0; size=.94; grounded=true;
      const light=action==='blow' ? 1-ease(clamp((progress-.32)/.28)) :
        action==='shine' ? ease(clamp((progress-.2)/.3)) : Number(prop==='flame');
      item.style.setProperty('--light',light);
      tilt=action==='blow'?11*arc:5*arc;
      step=4*arc;
    } else if(prop==='ripple') {
      x=50; y=9; r=0; size=.45+1.25*progress;
      item.style.opacity=String(1-.78*progress);
      step=5*arc;tilt=6*arc;
    } else if (prop==='boat' && action==='blow') {
      x=37+26*progress; y=12; size=.9; grounded=true; r=4*Math.sin(4*Math.PI*progress);
    } else if (scenery.has(prop)) {
      x=50; y=16; r=0; size=door ? 1.55 : 1.1; grounded=true;
      item.style.zIndex='1';
      if(door) {
        const opening=action==='open'?progress:book===17 && page===13?1-progress:
          (book===8 && page===14)||(book===17 && page===17)?1:0;
        item.style.setProperty('--opening',opening*119+'deg');
      }
      step=door ? -4+3*arc : 4*arc; approach=door ? -4 : 0; tilt=5*arc;
    } else if (action==='give') {
      const pass=ease(clamp((progress-.34)/.32));
      // Set the gift down before sliding it across the book, then lift it.
      const meet=ease(clamp(progress/.32))-ease(clamp((progress-.68)/.32));
      step=approach=(gap-15)*meet;
      x=50+(gap-step-5)*(2*pass-1);
      y=19-6*meet; grounded=meet>.95; size=.72; tilt=4*arc;
    } else if(action==='hug'||action==='lift'||action==='hide') {
      const draw=action==='lift'?1:progress;
      x=50-gap+step+5-2*draw;
      y=14+(action==='lift'?11*progress:action==='hug'?5*draw:0);
      size=action==='hide' ? .78-.74*draw : .74;
      tilt+=4*arc;
    } else if(action==='drop') {
      const fall=Math.min(1,progress/.72);
      x=50-gap+6+10*fall; y=13+7*(1-fall*fall);
      grounded=fall===1; r=12*arc; size=.72;
    } else if(!airborne.has(prop)||action==='roll') {
      grounded=true; size=.82; y=14;
      if(action==='roll') {
        x=50-gap+10+(gap*2-20)*progress;
        item.style.transformOrigin='center';
        r=['gear','yarn','apple','candy'].includes(prop)?310*progress:8*arc;
        step=5*arc;approach=4*progress;
      } else if(action==='sleep') {
        x=50-gap+10; step=5*progress;
      } else {
        x=50; step+=Math.max(0,gap-13-step)*arc;
        if(action==='open'||action==='turn')tilt+=8*arc;
      }
    } else if(action==='sleep'||!y) {x=50;y=67;size=.85;}
    item.classList.toggle('grounded',grounded);
    if(worn) {
      item.classList.remove('grounded');
      step=0;tilt=3*arc;
      r=book===5?(page===8?-17:page===9?-17*(1-progress):0):0;
      size=book===5 && page===10?1-progress:1;
    }
    active.style.left=50-sign*(gap-step)+'%';
    if(other) other.style.left=50+sign*(gap-approach)+'%';
    active.style.bottom=12+jump+'%';
    active.style.transform='rotate('+sign*(tilt+breath*1.8)+'deg)';
    if(other) other.style.transform='rotate('+(-sign*(arc*6+breath*1.7))+'deg)';
    item.style.left=worn?'var(--hat-x,50%)':50+sign*((x||50)-50)+'%';
    item.style.bottom=worn?'var(--hat-y,89%)':Math.min(y+((grounded||prop==='ripple')?0:breath*.6),96-(door?34:22)*size)+'%';
    item.style.transform='rotate('+sign*r+'deg) scale('+size+')';
    shine.style.opacity=String(candle||signal||worn||prop==="ripple"?0:arc*.96);
    shine.style.transform='scale('+(1+arc*.4)+')';
    return size;
  }
  function seek(t,count,score) {
    const scale=pose(t,count,score);
    shadow.hidden=!item.classList.contains('grounded');
    if(shadow.hidden)return;
    shadow.style.left=item.style.left;
    shadow.style.bottom=(parseFloat(item.style.bottom)+(item.style.transformOrigin==='center' ? 11*(1-scale) : 0))+'%';
    shadow.style.opacity=item.style.opacity;
    shadow.style.width=(door?26:17)*scale+'%';
  }
  seek(0);
  return {deck,seek};
}
