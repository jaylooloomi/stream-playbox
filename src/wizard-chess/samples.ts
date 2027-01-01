import { Chess, type PieceSymbol, type Color } from 'chess.js';
import { styles } from './motion';

export type Sample = keyof typeof styles;
export function sampleMatch(id: Sample) {
  const game = new Chess();
  game.clear();
  const color = id[0] as Color,
    type = id[1] as PieceSymbol,
    white = color === 'w';
  const to = white ? 'e5' : 'e4';
  const from = white
    ? ({ k: 'd4', q: 'b2', b: 'c3', n: 'd3', r: 'e2', p: 'd4' } as const)[type]
    : ({ k: 'd5', q: 'b7', b: 'c6', n: 'd6', r: 'e7', p: 'd5' } as const)[type];
  if (id !== 'wk') game.put({ type: 'k', color: 'w' }, 'a1');
  if (id !== 'bk') game.put({ type: 'k', color: 'b' }, 'a8');
  game.put({ type, color }, from);
  game.put({ type: type === 'r' ? 'n' : 'r', color: white ? 'b' : 'w' }, to);
  game.setTurn(color);
  return { game, from, to };
}
