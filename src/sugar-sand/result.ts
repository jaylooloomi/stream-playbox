import { locale } from '../i18n/tr';
import { named, tr } from './lang';

export function personalBest(id: string, value: number) {
  try {
    const key = 'sugar-sand:best:' + id;
    const best = Math.max(value, Number(localStorage.getItem(key)) || 0);
    localStorage.setItem(key, String(best));
    return best;
  } catch {
    return value;
  }
}

export function reward(progress: number, gold = false) {
  return (gold ? 25 : 0) + Math.ceil(100 * Math.max(0, Math.min(1, 1 - progress)));
}
export class GuessRun {
  streak = 0;
  total = 0;
  reset() {
    this.streak = this.total = 0;
  }
  submit(correct: boolean, progress: number, gold = false) {
    if (!correct) {
      this.reset();
      return 0;
    }
    const earned = reward(progress, gold);
    this.streak++;
    this.total += earned;
    return earned;
  }
}

// Called synchronously after the WebGL draw, before the swap chain clears it.
export function saveCard(
  board: HTMLCanvasElement,
  name: string,
  flavor: string,
  score: number | null,
  grade: string,
) {
  const card = document.createElement('canvas');
  card.width = 1080;
  card.height = 1280;
  const ctx = card.getContext('2d')!;
  ctx.fillStyle = '#f6debd';
  ctx.fillRect(0, 0, 1080, 1280);
  ctx.fillStyle = '#fffbf3';
  ctx.beginPath();
  ctx.roundRect(32, 32, 1016, 1216, 54);
  ctx.fill();
  ctx.fillStyle = '#693c2b';
  ctx.font = 'bold 40px serif';
  ctx.fillText(tr('糖砂書房'), 92, 121);
  const subtitle = Math.max(290, 92 + ctx.measureText(tr('糖砂書房')).width + 38);
  ctx.font = 'bold 24px system-ui';
  ctx.fillText('S U G A R   S A N D', subtitle, 119);
  ctx.drawImage(board, 50, 133, 980, 980);
  ctx.fillStyle = '#aa301e';
  ctx.save();
  ctx.translate(924, 1025);
  ctx.rotate(-0.13);
  ctx.lineWidth = 5;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.strokeRect(-55, -38, 110, 76);
  ctx.font = 'bold 40px serif';
  if (locale === 'zh-TW') ctx.fillText(grade, -40, 13);
  else {
    ctx.font = 'bold 30px serif';
    ctx.textAlign = 'center';
    ctx.fillText(grade, 0, 10, 96);
  }
  ctx.restore();
  ctx.fillRect(90, 1110, 900, 2);
  ctx.fillStyle = '#693c2b';
  ctx.font = 'bold 36px system-ui';
  ctx.fillText(tr`「${named(name)}」` + '  ' + flavor, 82, 1190);
  ctx.textAlign = 'right';
  ctx.fillText(score === null ? tr('手繪作品') : tr`${score} 分`, 982, 1190);
  const link = document.createElement('a');
  link.download = tr('糖砂書房') + '-' + (name.length > 1 ? tr(name) : name) + (score === null ? '' : '-' + score) + '.png';
  link.href = card.toDataURL();
  link.click();
}
