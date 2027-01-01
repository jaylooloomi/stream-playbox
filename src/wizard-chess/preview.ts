import { attackNames } from './attacks';
const pieces = {
  k: '國王',
  q: '皇后',
  b: '主教',
  n: '騎士',
  r: '城堡',
  p: '兵',
};
type Piece = keyof typeof pieces;
let side: 'w' | 'b' = 'w',
  piece: Piece = 'n';
const sideButtons = document.querySelectorAll<HTMLButtonElement>('[data-side]');
const list = document.querySelector('#pieces')!;
const image = document.querySelector<HTMLImageElement>('#preview')!;
const demo = document.querySelector<HTMLAnchorElement>('#demo')!;
function select() {
  const id = `${side}${piece}` as const;
  sideButtons.forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.side === side)),
  );
  for (const b of list.querySelectorAll('button')) {
    const key = b.dataset.piece as Piece;
    b.setAttribute('aria-pressed', String(key === piece));
    b.textContent = pieces[key] + '　' + attackNames[`${side}${key}`];
  }
  image.src =
    import.meta.env.BASE_URL + 'wizard-chess/previews/' + id + '.webp';
  image.alt = pieces[piece] + '　·　' + attackNames[id];
  document.querySelector('figcaption')!.textContent = image.alt;
  demo.href = '../games/wizard-chess/?theme=orbit&attack=' + id;
}
for (const key of Object.keys(pieces) as Piece[]) {
  const button = document.createElement('button');
  button.dataset.piece = key;
  button.onclick = () => {
    piece = key;
    select();
  };
  list.append(button);
}
sideButtons.forEach(
  (b) =>
    (b.onclick = () => {
      side = b.dataset.side === 'b' ? 'b' : 'w';
      select();
    }),
);
select();
