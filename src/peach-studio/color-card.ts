import { surface } from './art';
import { tr } from './lang';
import { colors, colorNames } from './polish';
import type { Finish } from './manicure';

export type CardAccent = { finish: Finish; color: string };
const tools: Record<CardAccent['finish'], string> = {
  gel: tr('指彩'), liner: tr('細筆'), french: tr('法式'), pearl: tr('珍珠'), ribbon: tr('金邊彩帶'),
};
export type ColorRow = { title: string; shades: string[] };

export function colorCard(photo: HTMLCanvasElement, base: ColorRow,
  accents: CardAccent[]) {
  const rows = [base];
  for (const [finish, title] of Object.entries(tools)) {
    const shades = [...new Set(accents.filter(a => a.finish === finish).map(a => a.color))];
    if (shades.length) rows.push({ title, shades });
  }
  const rowHeight = (row: ColorRow) => 70 + Math.max(1, Math.ceil(row.shades.length / 8)) *
    (row.shades.length <= 4 ? 164 : 100);
  const strip = base.shades.length === 3;
  const content = 230 + (strip ? 90 : 0) + rows.reduce((n, row) => n + rowHeight(row), 0);
  const height = Math.max(1200, content);
  const c = surface(1440, height);
  c.fillStyle = '#fff7f1';
  c.fillRect(0, 0, 1440, height);
  c.save();
  c.beginPath();
  c.roundRect(52, 58, 656, 1084, 44);
  c.clip();
  c.drawImage(photo, 52, 58);
  c.restore();
  c.translate(0, Math.floor((height - content) / 2));
  c.fillStyle = '#963b54';
  c.font = 'italic bold 36px Georgia, serif';
  c.fillText('Peach Studio', 764, 96);
  c.font = 'bold 52px sans-serif';
  c.fillText(tr('我的美甲配色'), 764, 164);
  let y = 200;
  if (strip) {
    const gradient = c.createLinearGradient(764, 0, 1380, 0);
    base.shades.forEach((shade, i) => gradient.addColorStop([0, .62, 1][i], shade));
    c.fillStyle = gradient;
    c.beginPath();
    c.roundRect(764, y, 616, 60, 30);
    c.fill();
    y += 90;
  }
  for (const row of rows) {
    const { title, shades } = row;
    const large = shades.length <= 4;
    c.fillStyle = '#eedbd7';
    c.fillRect(764, y, 616, 2);
    c.fillStyle = '#643343';
    c.font = 'bold 30px sans-serif';
    c.fillText(title, 764, y + 47);
    c.save();
    c.textAlign = 'center';
    shades.forEach((shade, i) => {
      const x = large ? 832 + i * 154 : 802 + (i % 8) * 77;
      const top = y + (large ? 122 : 90) + Math.floor(i / 8) * 100;
      c.beginPath();
      c.arc(x, top, large ? 48 : 26, 0, Math.PI * 2);
      c.fillStyle = shade;
      c.fill();
      c.strokeStyle = '#63354644';
      c.lineWidth = 2;
      c.stroke();
      c.fillStyle = '#643343';
      c.font = large ? '30px sans-serif' : '24px sans-serif';
      c.fillText(colorNames[colors.indexOf(shade)] ?? shade, x,
        top + (large ? 89 : 57), large ? 148 : 72);
    });
    c.restore();
    y += rowHeight(row);
  }
  return c.canvas;
}
