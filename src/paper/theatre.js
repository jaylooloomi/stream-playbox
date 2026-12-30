import { spreadCast } from './storybook';
import { popups, turn } from './popup';
// Scene cues follow the illustration atlas. Folded shapes are drawn independently
// of the print so the original artwork is never stretched or morphed.
function theme(id) {
  if ([4, 5, 16, 17, 31, 32, 45, 46, 47].includes(id)) return 'petals';
  if ([8, 9, 12, 19, 26, 28, 33, 34, 37, 38, 39, 40].includes(id))
    return 'flight';
  if ([2, 3, 7, 10, 11, 18, 25, 27, 29, 35, 36, 48, 49, 50, 52].includes(id))
    return 'garden';
  if (id === 15) return 'rain';
  if (id === 44) return 'snow';
  return 'stars';
}

export function theatre(spread) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  canvas.className = 'puppets';
  spread.insertBefore(canvas, spread.querySelector('#folio'));
  const c = canvas.getContext('2d');
  let mode,
    frame,
    elapsed = 0,
    last = 0,
    playing = false;
  const tau = Math.PI * 2;
  function fold(color, ...points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.lineWidth = 0.9;
    c.strokeStyle = '#ffedba99';
    c.stroke();
  }
  function wing(side, phase, small) {
    const tip = side * (small ? 60 : 88) * Math.cos(phase);
    const y = -30 - 55 * Math.sin(phase);
    fold(
      small ? '#ee923a' : '#f9e3c4',
      0,
      0,
      tip,
      y,
      tip * 0.65,
      y + 33,
      -12,
      7,
    );
    fold(
      small ? '#ffcd6d' : '#fffbee',
      0,
      0,
      tip,
      y,
      tip * 0.36,
      y * 0.35 + 12,
    );
    fold(
      small ? '#aa4737' : '#bc7954',
      -12,
      7,
      tip * 0.65,
      y + 33,
      tip * 0.36,
      y * 0.35 + 12,
    );
  }
  function fly(t, small) {
    const u = (t / (small ? 10 : 8) + 0.14) % 1;
    c.save();
    c.translate(
      1200 * u - 120,
      136 + 65 * Math.sin(u * tau + 1) + 14 * Math.sin(t * 3),
    );
    c.rotate(0.18 * Math.cos(u * tau + 1));
    const scale = small ? 0.53 : 0.84;
    c.scale(scale, scale);
    c.shadowColor = '#31170577';
    c.shadowBlur = 8;
    c.shadowOffsetY = 6;
    const phase = 1.15 * Math.sin(t * (small ? 10 : 5));
    wing(1, phase, small);
    if (small) {
      fold('#804324', -6, 16, 1, -23, 6, 12, 0, 24);
      wing(-1, phase, true);
    } else {
      fold('#d5ab85', -82, -20, -8, -2, 26, 2, -8, 17);
      fold('#fff9ec', -67, -9, 18, -8, -9, 17);
      fold('#f2cf99', -9, 17, 43, -42, 22, 4);
      fold('#fff8ec', 43, -42, 66, -24, 37, -29);
      wing(-1, phase, false);
    }
    c.restore();
  }
  function draw(now) {
    if (!playing || reduced.matches) return;
    if (last && now - last < 32) {
      frame = requestAnimationFrame(draw);
      return;
    }
    if (last) elapsed += Math.min(80, now - last);
    last = now;
    const t = elapsed / 1000;
    c.clearRect(0, 0, 960, 540);
    if (mode === 'stars' && t % 5 < 2.8) {
      const progress = (t % 5) / 2.8;
      c.save();
      c.translate(990 - progress * 1080, 18 + progress * 250);
      c.rotate(-0.23);
      const trail = c.createLinearGradient(0, 0, 200, 0);
      trail.addColorStop(0, '#fff6b8');
      trail.addColorStop(1, '#ffca6500');
      c.fillStyle = trail;
      c.beginPath();
      c.moveTo(0, 5);
      c.lineTo(200, 0);
      c.lineTo(0, -5);
      c.fill();
      c.rotate(t * 2.2);
      for (let k = 0; k < 5; k++) {
        fold('#fffad5', 0, 0, 0, -24, 6, -7);
        fold('#ffbe43', 0, 0, 0, -24, -6, -7);
        c.rotate(tau / 5);
      }
      c.restore();
    }
    if (mode === 'flight' || mode === 'garden') fly(t, mode === 'garden');
    if (mode === 'water' || mode === 'mist') {
      const mist = mode === 'mist';
      for (let i = 0; i < (mist ? 5 : 22); i++) {
        const phase = t * .86 + i * 2.23;
        const width = (mist ? 285 : 38) * (1 + .38 * Math.sin(phase));
        const x = (i * 241 + 51 * Math.sin(phase * .38)) % 960;
        const y = (mist ? 185 : 255) + (i * 49 % 119) + 4 * Math.sin(phase);
        const shade = c.createLinearGradient(x-width,0,x+width,0);
        shade.addColorStop(0, '#fff6db00');
        shade.addColorStop(.5, mist ? '#e0f2ff29' : '#fffac9bc');
        shade.addColorStop(1, '#fff6db00');
        c.fillStyle = shade;
        c.beginPath();
        c.ellipse(x,y,width,mist ? 16 : 1.8,0,0,tau);
        c.fill();
      }
    }
    const falling = ['snow', 'petals', 'rain'].includes(mode);
    const count = mode === 'dust' ? 26 : mode === 'rain' ? 72 : mode === 'snow' ? 48 : 19;
    for (let i = 0; i < count; i++) {
      const s = i * 2.399,
        speed = mode === 'rain' ? 390 : falling ? 42 : 18;
      const x = (i * 173 + 80 + 52 * Math.sin(t * 0.7 + s)) % 960;
      const y = ((i * 93 + t * speed * (1 + (i % 4) * 0.26)) % 610) - 35;
      c.save();
      c.translate(x, falling ? y : 540 - y);
      c.globalAlpha = 0.62 + 0.34 * Math.sin(s + t * 2);
      if (mode === 'petals') {
        c.rotate(s + t * 0.8);
        c.scale(0.6 + 0.4 * Math.sin(t * 2 + s), 1);
        fold('#ffe2d9', 0, -16, 10, -6, 0, 13, -7, -3);
        fold('#ef937e', 0, -16, 10, -6, 0, 13);
      } else if (mode === 'rain') {
        c.fillStyle = '#dff6ff80';
        c.rotate(0.14);
        c.fillRect(0, 0, 2, 24);
      } else if (mode === 'fireflies' || mode === 'dust') {
        const glow = c.createRadialGradient(0,0,0,0,0,9 + (i%4)*4);
        glow.addColorStop(0,mode === 'dust' ? '#ffda8352' : '#ffd875b0');
        glow.addColorStop(1,'#ffc64200');
        c.fillStyle=glow;
        c.fillRect(-22,-22,44,44);
        c.fillStyle='#fff5cd';
        c.beginPath();
        c.arc(0,0,1.1+i%3,0,tau);
        c.fill();
      } else if (mode === 'stars' && i % 4 === 0) {
        c.rotate(t * 0.35 + s);
        const glow = c.createRadialGradient(0, 0, 0, 0, 0, 28);
        glow.addColorStop(0, '#ffbd33cb');
        glow.addColorStop(1, '#ffbd3300');
        c.fillStyle = glow;
        c.fillRect(-28, -28, 56, 56);
        const r = 10 + 6 * Math.sin(t * 2 + s);
        for (let k = 0; k < 5; k++) {
          fold('#fff2a8', 0, 0, 0, -r, r * 0.26, -r * 0.35);
          fold('#f6ab39', 0, 0, 0, -r, -r * 0.26, -r * 0.35);
          c.rotate(tau / 5);
        }
      } else {
        c.fillStyle = mode === 'snow' ? '#fff' : '#fff5bd';

        c.beginPath();
        c.arc(0, 0, 1.4 + (i % 4), 0, tau);
        c.fill();
      }
      c.restore();
    }
    frame = requestAnimationFrame(draw);
  }
  function setPlaying(on) {
    playing = on;
    cancelAnimationFrame(frame);
    last = 0;
    if (on && !reduced.matches) frame = requestAnimationFrame(draw);
    if (reduced.matches) c.clearRect(0, 0, 960, 540);
  }
  reduced.onchange = () => setPlaying(playing);
  let previous, seek;
  function direct(time, count, score) {
    if (!reduced.matches) seek?.(time, count, score);
  }
  function scene(id, backwards, book, page, trip) {
    const plate = spread.querySelector('#plate');
    spread.querySelector('.book-turn')?.remove();
    spread.querySelector('.paper-stage')?.remove();
    const flip = previous && !reduced.matches;
    if (flip) spread.append(turn(previous, plate, backwards));
    const props = trip ? spreadCast(book, page, trip) : popups(book, page);
    const deck = props.deck;
    seek = props.seek;
    if (flip) deck.classList.add('following');
    spread.insertBefore(deck, canvas);
    previous = plate.cloneNode();
    elapsed = 0;
    mode = deck.dataset.air || theme(id);
    canvas.classList.toggle('behind-cast', !!deck.dataset.air);
    c.clearRect(0, 0, 960, 540);
  }
  return {
    scene,
    setPlaying,
    direct,
    dispose() {
      reduced.onchange = null;
      cancelAnimationFrame(frame);
    },
  };
}
