// Local coordinates, before the stage mirror. The page numbers here match the folio.
function rest(s, x = 50, floor = 12, scale = s.scale) {
  Object.assign(s, { px: x, py: floor, scale, rot: 0, ground: true });
}

// Place a light cone's narrow end on the light source, not at its centre.
// The ray's centre is 21.5 stage units from its tip and 9 above its base.
function beam(s, x, y, sweep) {
  const r = (sweep * Math.PI) / 180;
  Object.assign(s, {
    px: x + 21.5 * Math.cos(r),
    py: y - 9 - 21.5 * Math.sin(r),
    rot: sweep,
    scale: 1,
    behind: true,
  });
}

export function contact(n, p, s) {
  const page = p + 1;
  const { t, arc, beat, prop, h, k } = s;
  if (n === 8) {
    // Train wheels follow the track; a knock is a short nod towards the frame.
    if (s.actor === 'mount') s.angle *= 0.28;
    if (s.actor === 'train') {
      s.y = 13 + 0.4 * beat;
      s.angle *= 0.18;
    }
    if (prop === 'rail') {
      rest(s, page === 11 ? s.x + 8 : 49, 11, 1.15);
      s.behind = true;
      if (page === 6) {
        s.x = 33 + 6 * arc;
        s.angle = 13 * Math.abs(beat);
      }
    }
    if (prop === 'window') {
      s.x = 33 + 5 * arc;
      s.px = 44;
      s.py = s.y + 0.19 * h;
      s.behind = true;
      s.scale = 1.08;
    }
    if (prop === 'cloud') {
      s.px = s.x + 7 + t * 9;
      s.py = s.y + 0.82 * h + 8 * t;
      s.scale = 0.3 + 0.4 * t;
      s.alpha = arc;
    }
    if (page === 2) rest(s, 48, 12, 0.65 + 0.35 * arc);
  } else if (n === 9) {
    if (page === 1) {
      // A small stamp settles into the top corner of the envelope.
      s.angle = 0;
      s.px = s.x + 11;
      s.py = s.y + 0.47 * h + 12 * (1 - t);
      s.scale = 0.5;
      s.rot = 12 * (1 - t);
    }
    if (page === 2 || page === 20) rest(s, 52, 11, 0.75);
    if (page === 3) {
      s.px = s.x + 6;
      s.py = s.y + h * 0.16;
      s.rot = s.angle;
    }
    if (page === 6) {
      s.x = s.ox - 10;
      s.y = s.oy + k * 0.65;
      s.angle = 3 * beat;
    }
    if (page === 7) {
      s.px = s.x;
      s.py = s.y + h * 0.7;
      s.angle = 2 * arc;
    }
    if (page === 8 || page === 10) {
      s.x = 36 + 5 * t;
      s.px = s.x - 1;
      s.py = s.y;
      s.rot = 0;
      s.angle = 4 * beat;
      s.scale = 0.42 + 0.35 * t;
    }
    if (page === 14) {
      s.px = s.x + 10;
      s.py = s.y + h * 0.32;
      s.rot = beat * 24;
    }
    if (page === 15) {
      s.px = s.x;
      s.py = s.y + h * 0.32;
      s.scale = 0.5;
    }
    if (page === 18) {
      s.px = s.x + 6;
      s.py = s.y + h * 0.14;
      s.scale = 0.56 + 0.27 * t;
    }
  } else if (n === 10) {
    if (s.actor === 'tree5') s.angle *= 0.24;
    if (page === 1 || page === 14) {
      // Roll the fruit between friends. The slice rests on its flat edge.
      rest(s, 39 + 21 * t, 12, 0.69);
      s.rot = page === 1 ? 110 * t : 5 * beat;
      if (page === 1) {
        s.center = true;
        s.py -= 11 * (1 - s.scale);
      }
      s.angle = 11 * arc;
    }
    if (page === 2) rest(s, s.x + 9, 12);
    if (page === 3) {
      s.px = s.x + 8 + 21 * t;
      s.py = 12 + 0.63 * h * (1 - t * t);
      s.scale = 0.74;
      s.ground = t > 0.98;
    }
    if (page === 4) {
      s.px = s.ox - 5;
      s.py = s.oy + 0.42 * k;
      s.scale = 0.39;
    }
    if (page === 5) {
      s.behind = true;
      rest(s, 41, 11, 0.68);
    }
    if ([6, 10, 11, 12, 13].includes(page)) rest(s, 50, 12, 0.8);
    if (page === 8) {
      s.px = s.x + 9 + (s.ox - s.x - 13) * t + 4 * beat;
      s.py = 65 * (1 - t) + (s.oy + 0.45 * k) * t;
      s.rot = beat * 24;
    }
    if (page === 9) {
      s.px = s.ox - 5;
      s.py = s.oy + 0.57 * k;
      s.scale = 0.55;
    }
    if (page === 15) {
      s.px = s.x + 2;
      s.py = s.y + 0.26 * h;
      s.scale = 0.48 * t;
    }
    if (page === 16) {
      s.px = 42;
      s.py = 10 + 6 * (1 - t);
      s.ground = true;
    }
    if (page === 18) rest(s, 43 + 12 * t, 12);
    if (page === 19 || page === 20) {
      s.px = s.x + 5;
      s.py = s.y + 0.47 * h;
      s.rot = 6 * beat;
      s.scale = 0.56;
    }
  } else if (n === 11) {
    if (page === 2) {
      rest(s, 52, 14, 1.42);
      s.behind = true;
    }
    if (page === 3) s.angle = 3 * t;
    if (page === 6 || page === 8) {
      s.y = 20;
      s.px = s.x;
      s.py = s.y - 12 * t;
      s.scale = 0.63 * t;
      s.behind = true;
    }
    if (page === 7) s.angle = 28 * (2 * t - t * t);
    if (page === 12) {
      s.y = 48;
      s.angle = 6 * arc;
      s.px = s.x;
      s.py = 48 - 36 * t;
      s.scale = 0.5;
    }
    if (page === 13) rest(s, 54);
    if (page === 14) {
      s.px = s.x + 6 * t;
      s.py = s.y + 0.53 * h * (0.45 + 0.55 * t);
    }
    if (page === 15) {
      s.x = 29;
      s.angle = 1.5 * beat;
    }
    if (page === 17) {
      rest(s, s.ox, 6, 0.58);
      s.behind = true;
    }
    if (page === 18) {
      s.px = s.x + 11 + 8 * arc;
      s.py = s.y + 0.56 * h;
      s.rot = beat * 12;
    }
    if (page === 19) rest(s, 52, 11, 0.65 + 0.4 * arc);
  } else if (n === 12) {
    if (s.actor === 'palm' || s.actor === 'beacon') {
      s.y = 12;
      s.angle *= 0.16;
    }
    if (prop === 'ripple') rest(s, page === 3 ? s.x - 8 : s.ox - 6, 10, 1 + 0.2 * arc);
    if (prop === 'lit') {
      const aboard = s.actor === 'boat';
      s.px = (aboard ? s.x : s.ox) - 10;
      s.py = (aboard ? s.y : s.oy) + 6;
      s.rot = 10 * beat;
      s.scale = 0.54;
      s.alpha = 0.5 + 0.5 * Math.sin(2 * Math.PI * t) ** 2;
    }
    if (page === 8 || page === 14) rest(s, 50, 11, page === 14 ? 0.52 + 0.9 * t : 0.92);
    if (page === 11) rest(s, 36 + 21 * t, 13 + beat * 0.6);
    if (page === 12) {
      s.px = s.x + 8;
      s.py = s.y + 3;
      s.scale = 0.58;
    }
    if (page === 13) {
      rest(s, s.x + 7, s.y + 4 * (1 - t));
      s.ground = t > 0.85;
    }
    if (prop === 'beam') {
      s.angle = 0;
      beam(s, s.x, s.y + 0.78 * h, 8 * beat);
    }
  } else if (n === 13) {
    if (s.actor === 'lamp' || s.actor === 'books') {
      s.angle *= 0.25;
      s.y = 12;
    }
    if (page === 2 || page === 3) rest(s, 53, 12, 0.9);
    if (page === 6 || page === 7) {
      s.x = 33 + 7 * t;
      s.px = s.ox - 9;
      s.py = s.oy + 0.27 * k;
      s.rot = page === 7 ? 180 * t : 0;
      if (page === 7) {
        s.center = true;
        s.py -= 11 * (1 - s.scale);
      }
    }
    if (page === 8 || page === 17) {
      s.px = s.x + 8;
      s.py = s.y + 5;
      s.rot = 9 * beat;
    }
    if (page === 9 || page === 10 || page === 13) rest(s, 48, 12, page === 13 ? 0.86 - 0.72 * t : 0.8);
    if (page === 14) {
      rest(s, 48, 12, 1.35);
      s.x = 34 + 6 * arc;
      s.behind = true;
    }
    if (prop === 'beam') {
      const last = page === 19;
      if (last) {
        s.x = 70;
        s.ox = 30;
      }
      beam(s, last ? s.ox : s.x, last ? s.oy + 0.61 * k : s.y + 0.61 * h, page === 12 ? 21 : 3 * beat);
      if (page === 4) s.alpha = 0.2 + 0.8 * Math.sin(2 * Math.PI * t) ** 2;
    }
    if (page === 20) {
      s.px = s.x;
      s.py = s.y + 0.42 * h;
      s.scale = 0.43;
    }
  } else if (n === 14) {
    if (page === 1 || page === 10 || page === 18) {
      s.angle = 180 * t;
      s.x = 24 + 20 * t;
      s.y = 13;
    }
    if (page === 2 || page === 19) {
      s.oy = 12;
      s.ox = s.x + (page === 2 ? 40 - 9 * t : 33);
    }
    if (page === 3 || page === 4) {
      rest(s, 50, 12, 0.83);
      s.rot = page === 3 ? 8 * beat : 0;
      s.y = 12 + (page === 4 ? 24 * arc : 2 * arc);
    }
    if (page === 5 || page === 6) {
      rest(s, 47, 12, 1.4);
      s.x = page === 5 ? 26 + 21 * t : 47;
      s.y = 14 + (page === 5 ? 9 * arc : 0);
      s.angle = 0;
    }
    if (page === 7) rest(s, s.ox - 8 - t * 14, 12, 0.6);
    if (page === 9 || page === 10) rest(s, page === 9 ? s.x + 8 : s.ox - 6, 12, 0.68);
    if (page === 11) {
      rest(s, 61 - 21 * t, 11 - 11 * 0.35, 0.65);
      s.rot = -220 * t;
      s.center = true;
    }
    if (page === 12) {
      s.behind = true;
      s.py = 24;
      s.scale = 1.2;
    }
    if (page === 13 || page === 16) rest(s, page === 13 ? 41 + 16 * t : s.x, 10, 1.27);
    if (page === 16) s.behind = true;
    if (page === 14 || page === 15) {
      s.x = 35 + (page === 14 ? 20 * t : 20);
      s.ox = 65;
      s.y = 13 + (page === 14 ? 10 * arc : 0);
      rest(s, s.x + 6, 11, 0.77);
    }
  }
}
