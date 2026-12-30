import './film.css';

// The first six columns in each print plan describe the actual setting.
// Do not use an atlas quadrant to decide whether it rains inside a room.
export function atmosphere([place, tone, ...set]) {
  if (set.includes('rain')) return 'rain';
  if (place === 'snow') return 'snow';
  if (set.includes('petals')) return 'petals';
  if (place === 'space' || place === 'night') return 'stars';
  if (set.includes('waves') || ['lake','river','sea','harbor','island'].includes(place)) return 'water';
  if (set.includes('fog')) return 'mist';
  if (tone === 'night' || set.includes('stars')) return 'fireflies';
  if (place === 'garden' && !set.includes('cry')) return 'garden';
  if (place === 'sky' && !set.includes('fly')) return 'flight';
  return 'dust';
}

const lenses = {
  close: ['cry','shiver','listen','laugh','sleep','hug','bow','peek','drink'],
  track: ['chase','run','sail','fly','sneak','climb','fall','carry','dance'],
  handoff: ['offer','catch','pocket','point','light','open','blow','push','pull','knock','wave'],
};
export function lens(verb) {
  return Object.keys(lenses).find(key => lenses[key].includes(verb)) || 'detail';
}

// Keep the actors, their hands and any held prop in the same camera space.
// Distant scenery moves more slowly. The printed horizon remains stationary.
export function cameraPose(shot, fraction, sign) {
  const u = Math.max(0, Math.min(1, (fraction - .04) / .92));
  const strength = Math.sin(Math.PI * u) ** 2;
  const pan = Math.cos(Math.PI * u);
  const [x, y, push] = {
    close: [sign * 2.35, -.95, .122],
    track: [sign * 2.85 * pan, -.46, .081],
    handoff: [sign * 2.4 * pan, -1.15, .089],
    detail: [sign * .85, -1.8, .10],
  }[shot];
  return [x * strength, y * strength, push * strength];
}

// Eye anchors measured in the original cutouts. The drawing is aligned with
// the image's bottom-centred object-fit box so phone and desktop share a rig.
const faces = {
  child: [228,314,77,146,115,'#f5e1b0'],
  rabbit: [220,355,73,142,156,'#f6e4b9'],
  bear: [228,295,77,146,96,'#f1d8a5'],
};
function expression(stand, mood, delay) {
  const anchors = faces[stand?.dataset.actor];
  if (!anchors) return null;
  const [w,h,left,right,y,paper] = anchors;
  const mask = document.createElementNS('http://www.w3.org/2000/svg','svg');
  mask.classList.add('expression');
  mask.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  mask.style.aspectRatio = w + '/' + h;
  const happy = mood === 'laugh' || mood === 'hug';
  const upset = stand.dataset.actor === 'child' && ['cry','shiver'].includes(mood);
  mask.innerHTML = (upset ? '<ellipse cx="112" cy="130" rx="15" ry="9" fill="'+paper+'"/>' +
    '<path d="M103 133 Q112 125 121 133" stroke="#5c3430" stroke-width="4" fill="none" stroke-linecap="round"/>' : '') +
    '<g>' + [left,right].map(x =>
    '<g transform="translate('+ x +' '+ y +')">' +
    '<ellipse rx="8" ry="10" fill="'+paper+'"/>' +
    '<path d="M-8 0 Q0 '+(happy ? -9 : 8)+' 8 0" stroke="#45232a" stroke-linecap="round" stroke-width="4" fill="none"/></g>'
  ).join('') + '</g>';
  const lids = mask.lastElementChild;
  stand.append(mask);
  return (u, seconds) => {
    const beat = (seconds + delay) % 4.3;
    const rest = mood === 'sleep' && u > .27;
    const smile = happy && u > .28 && u < .8;
    // Keep the face attached while the paper figure is rising.
    const blink = beat > 2.2 && beat < 2.39;
    mask.style.visibility = seconds > .85 ? '' : 'hidden';
    lids.style.opacity = rest || smile || blink ? '1' : '0';
  };
}

export function frameScene(deck, active, other, sign, plan) {
  const [place,tone,...parts] = plan;
  const verb = plan[6];
  const shot = lens(verb);
  deck.dataset.lens = shot;
  deck.dataset.air = atmosphere(plan);
  const wings = deck.querySelector('.cut-wings');
  const key = document.createElement('div');
  key.className = 'scene-light';
  const lamp = parts.findIndex(x => ['lamp','lit','moon','sun','window','candle','beacon'].includes(x));
  key.style.left = ([10,50,90,50][lamp] ?? (sign > 0 ? 26 : 74)) + '%';
  if ((tone === 'blue' || tone === 'night' || place === 'snow') && lamp < 0)
    key.classList.add('moonlit');
  wings.prepend(key);
  const lead = expression(active,verb,0);
  const response = expression(other,verb === 'hug' ? verb : '',1.54);
  const reveal = ['open','blow','light','offer'].includes(verb);
  return (u, seconds) => {
    const [x,y,push] = cameraPose(shot,u,sign);
    deck.style.transform = 'translate('+x+'%,'+y+'%) scale('+(1+push)+')';
    wings.style.transform = 'translate('+(-.52*x)+'%,'+(-.55*y)+'%) scale('+(1-.48*push)+')';
    const pulse = Math.sin(Math.PI*u);
    key.style.opacity = String(.35 + (reveal ? .51 : .16)*pulse + .065*Math.sin(seconds*3.7));
    lead?.(u,seconds);
    response?.(u,seconds);
  };
}
