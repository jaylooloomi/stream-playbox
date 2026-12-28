// Back row, left player, centrepiece, right player, foreground.
// Numbers follow the illustrated spreads, including pages shared by two books.
const casts = [
  'pine9 rabbit bed moon lamp pine11',
  'tree6 mushroom fox tree5 bush3',
  'tree4 flower bear house1 flower',
  'pine2 map camera mount books',
  'balloon gift cake balloon bow',
  'star sun earth mars star',
  'tree4 apple duck cow basket',
  'mount pine2 train house2 rail',
  'mount tower map pyramid camera',
  'tree0 apple basket tree5 apple',
  'tree4 flower house0 tree0 fence',
  'palm boat palm beacon rock',
  'books key lamp window books',
  'plant basket cat ball bush0',
  'window books cup lamp teapot',
  'flower bow ring heart flower',
  'tree5 gate train pagoda flower',
  'plant bean cup teapot bean',
  'mount pine11 bird sun rock',
  'tree6 quill books star flower',
  'pine11 rabbit window lit books',
  'pine2 rabbit star moon bush3',
  'window lamp bed moon books',
  'pine11 moon bear window lamp',
  'tree6 bush3 fox pine9 mushroom',
  'palm boat dolphin sun rock',
  'tree5 fox house3 tree0 lamp',
  'rock dolphin beacon sun boat',
  'tree4 bear flower house1 bush7',
  'window lamp bear moon books',
  'tree4 quill books flower camera',
  'balloon bow gift balloon cake',
  'mount pine11 rail tree0 fence',
  'house2 anchor train mount rail',
  'tree0 flower plant sun fence',
  'tree4 basket tree5 apple flower',
  'pine9 gate mount sun rock',
  'tree6 flower tower house3 bush3',
  'mount house3 taipei tree4 bush7',
  'palm rock pyramid sun rock',
  'window key books lamp star',
  'window moon cat lamp basket',
  'plant basket cat cup ball',
  'pine11 mount house4 pine9 lamp',
  'tree5 bird heart bird flower',
  'flower bow cake ring flower',
  'tree5 gate pagoda mount bush7',
  'tree0 rock gate tree6 bush0',
  'mount bean plant sun bush7',
  'tree0 cherry basket plant bean',
  'plant flame gear bean cup',
  'pine9 rabbit lit tree0 mushroom',
];

export function popups(id) {
  const deck = document.createElement('div');
  deck.className = 'paper-stage';
  deck.setAttribute('aria-hidden', 'true');
  for (const name of casts[id - 1].split(' ')) {
    const stand = document.createElement('div');
    stand.className = 'stand';
    const cut = new Image();
    cut.alt = '';
    cut.src = import.meta.env.BASE_URL + 'paper/' + name + '.webp';
    cut.draggable = false;
    if (['sun', 'lit', 'moon', 'star'].includes(name))
      stand.classList.add('sky-piece');
    stand.append(cut);
    deck.append(stand);
  }
  return deck;
}

// The fixed leaf covers half the new panorama. The rotating sheet carries the
// outgoing print on the front and the other half of the incoming print on its back.
export function turn(previous, current, backwards) {
  const book = document.createElement('div');
  book.className = 'book-turn' + (backwards ? ' backwards' : '');
  const leaf = document.createElement('div');
  leaf.className = 'turning';
  const face = (type, print) => {
    const side = document.createElement('div');
    side.className = type;
    const picture = print.cloneNode();
    picture.removeAttribute('id');
    const frame = document.createElement('div');
    frame.append(picture);
    side.append(frame);
    return side;
  };
  leaf.append(face('recto', previous), face('verso', current));
  book.append(face('fixed-page', previous), leaf);
  leaf.onanimationend = (e) => {
    if (e.target === leaf) book.remove();
  };
  return book;
}
