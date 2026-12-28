import { dot } from './art';
import type { Decal } from './collage';

// Use the recipe's existing specks so changing paper never advances the
// random stream used for bubble placement or tilt.
export function twilight(
  c: CanvasRenderingContext2D, palette: string[],
  stars: {x: number; y: number; r: number}[],
) {
  c.save();
  const sky = c.createLinearGradient(0, 0, 240, 1200);
  sky.addColorStop(0, '#222144');
  sky.addColorStop(.38, '#454789');
  sky.addColorStop(.76, palette[3]);
  sky.addColorStop(1, palette[1]);
  c.fillStyle = sky;
  c.fillRect(0, 0, 600, 1200);
  for (const [x, y] of [[20, 400], [585, 805]]) {
    const haze = c.createRadialGradient(x, y, 0, x, y, 380);
    haze.addColorStop(0, palette[0] + '63');
    haze.addColorStop(1, palette[0] + '00');
    c.fillStyle = haze;
    c.fillRect(0, 0, 600, 1200);
  }
  for (const [i, { x, y, r }] of stars.entries()) {
    if (i % 11) {
      dot(c, x, y, r * .7, '#fffc');
      continue;
    }
    const size = 6 + 2 * r;
    c.fillStyle = i % 2 ? '#ffefb8' : '#deecff';
    c.beginPath();
    c.moveTo(x, y - size);
    c.quadraticCurveTo(x, y, x + size * .8, y);
    c.quadraticCurveTo(x, y, x, y + size);
    c.quadraticCurveTo(x, y, x - size * .8, y);
    c.quadraticCurveTo(x, y, x, y - size);
    c.fill();
  }
  c.restore();
}

// The blade and air pockets are drawn over this static wallpaper.
export function wallpaper(
  c: CanvasRenderingContext2D,
  style: number,
  palette: string[],
  deck: number[],
  draw: (n: number) => number,
  stamp: (item: Decal) => void,
) {
  const [pastel, bright, gold, ink, cream] = palette;
  const place = (i: number, x: number, y: number, r: number) =>
    stamp({ k: deck[i], x, y, r, a: draw(0.36) - 0.18 });
  c.save();
  c.lineCap = 'round';
  if (style === 0) {
    const y = 580 + draw(60);
    // Scalloped seal with a stitched inset.
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      dot(c, 300 + 210 * Math.cos(a), y + 210 * Math.sin(a), 65, cream);
    }
    dot(c, 300, y, 230, cream);
    dot(c, 300, y, 217, pastel);
    c.strokeStyle = '#ffffff';
    c.lineWidth = 6;
    c.setLineDash([9, 14]);
    c.beginPath();
    c.arc(300, y, 201, 0, Math.PI * 2);
    c.stroke();
    place(0, 300, y, 143);
    for (let i = 0; i < 6; i++)
      place(i + 1, 112 + (i % 3) * 188,
        y + (i < 3 ? -1 : 1) * (i % 3 === 1 ? 402 : 336), 55);
  } else if (style === 1) {
    const side = draw(1) < 0.5 ? 1 : -1;
    const x = (offset: number) => 300 + side * offset;
    const wave = () => {
      c.beginPath();
      c.moveTo(x(150), -100);
      c.bezierCurveTo(x(200), 250, x(-250), 360, x(-105), 600);
      c.bezierCurveTo(x(50), 820, x(330), 930, x(-130), 1300);
      c.stroke();
    };
    for (const [width, color] of [[268, '#ffffffbd'], [238, bright + '55'],
      [190, gold + '66'], [140, '#ffffff99']] as const) {
      c.lineWidth = width;
      c.strokeStyle = color;
      wave();
    }
    c.setLineDash([1, 25]);
    c.lineWidth = 9;
    c.strokeStyle = ink + '66';
    wave();
    place(0, x(94), 245, 111);
    place(1, x(-96), 585, 127);
    place(2, x(100), 945, 116);
    place(3, x(-158), 200, 49);
    place(4, x(186), 538, 54);
    place(5, x(-165), 930, 55);
  } else {
    c.fillStyle = bright + '1a';
    for (let i = 0; i < 12; i++) {
      c.fillRect(i * 104, 0, 52, 1200);
      c.fillRect(0, i * 104, 600, 52);
    }
    for (let i = 0; i < 6; i++) {
      const x = 162 + (i % 2) * 276;
      const y = 245 + Math.floor(i / 2) * 342 + (i % 2 ? 38 : 0);
      c.save();
      c.translate(x, y);
      c.rotate(draw(0.22) - 0.11);
      c.fillStyle = '#ffffffde';
      c.strokeStyle = ink + '66';
      c.lineWidth = 3;
      c.setLineDash([7, 9]);
      c.beginPath();
      c.roundRect(-115, -136, 230, 272, 52);
      c.fill();
      c.stroke();
      c.restore();
      place(i, x, y, 78);
    }
  }
  c.restore();
}
