// Positions use the reader's unmirrored stage and bottom-centre prop pivots.
// A carried object travels with its owner's body; a planted one keeps its baseline.
const ease = (x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;
const lerp = (a, b, f) => a + (b - a) * f;
function rest(s, px, scale = s.scale, py = 11) {
  Object.assign(s, { px, py, scale, rot: 0, ground: true });
}
function tuck(s, dx = 4, scale = 0.72) {
  s.px = s.x + dx + Math.sin((s.angle * Math.PI) / 180) * s.h * 0.2;
  s.py = s.y + s.h * 0.13;
  s.rot = s.angle * 0.75;
  s.scale = scale;
}
function share(s, scale = 0.7) {
  const pass = ease((s.t - 0.22) / 0.56);
  s.x = 29 + 5 * s.arc;
  s.ox = 71 - 5 * s.arc;
  s.angle += 3 * s.arc;
  s.px = lerp(s.x + 9, s.ox - 9, pass);
  s.py = lerp(s.y + s.h * 0.15, s.oy + s.k * 0.15, pass) + 1.5 * s.arc;
  s.scale = scale;
}

function bedroom(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
    case 17: // Only the corner of the star stays outside the pillow.
      s.x = 32 + 5 * arc;
      s.angle += 10 * arc;
      s.px = lerp(s.x + 5, 50, t);
      s.py = lerp(s.y + 9, 18, t);
      break;
    case 1:
      s.ox = 60;
      s.x = 30 + 11 * t;
      s.angle += 10 * t;
      s.px = lerp(s.x + 6, s.ox - 11, t);
      s.py = s.y + 9 + 4 * t;
      break;
    case 2:
      rest(s, 63, 1.3, 14);
      s.behind = true;
      break;
    case 3:
      tuck(s, 6, 0.53);
      s.rot += beat * 11;
      break;
    case 4:
    case 19:
      rest(s, 49, 1.05);
      s.x = 31 + 4 * arc;
      s.angle += 12 * arc;
      s.rot = (p === 4 ? 12 : 3) * beat;
      break;
    case 6: // Hop clear of the pillow and land beside it.
      s.y = 14 + 12 * arc - 2 * t;
      s.x = 36 - 12 * t;
      s.ground = true;
      break;
    case 7:
      s.behind = true;
      s.py = 25;
      s.x = 30 + 9 * arc;
      s.angle += 8 * arc;
      break;
    case 10: // Slide the sharing plate along the table.
      rest(s, 42 + 15 * t, 1, 12);
      s.x = 30 + 5 * arc;
      s.angle += 8 * arc;
      s.ox = 70 - 4 * t;
      break;
    case 12:
    case 15:
      share(s);
      break;
    case 18:
      s.behind = true;
      break;
  }
}

function fox(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
      rest(s, 45, 1);
      s.angle += 15 * arc;
      break;
    case 1:
    case 12: // Hang the chime in the eaves rather than beside the snout.
      s.px = s.ox - 6;
      s.py = s.oy + s.k * 0.32;
      s.scale = 0.58;
      s.rot = beat * 11;
      break;
    case 2:
      rest(s, s.x + 17, 0.9);
      break;
    case 5:
      rest(s, 61, 0.8, 15);
      s.behind = true;
      break;
    case 6:
      s.px = s.ox - 4;
      s.py = s.oy + 4;
      s.scale = 0.43;
      break;
    case 7:
    case 13: // The thorn stays put while the fox pulls back.
      rest(s, 20, 0.6);
      s.x = p === 7 ? 37 - 4 * arc : 34 + 14 * t;
      s.angle = beat * 5;
      break;
    case 9:
      tuck(s, 7, 0.64);
      break;
    case 11:
      rest(s, 53, 0.6);
      s.rot = beat * 7;
      break;
    case 14:
      s.px = lerp(67, s.x + 7, t);
      s.py = lerp(48, s.y + 7, t) + 12 * arc;
      break;
    case 15:
      tuck(s, 7, 0.53);
      s.rot += 8 * beat;
      break;
    case 16:
      s.x = 29 + 12 * t;
      s.ox = 67;
      s.px = lerp(s.x + 6, s.ox - 5, t);
      s.py = lerp(s.y + 6, s.oy + 11, t);
      s.scale = 0.6;
      break;
    case 17:
      rest(s, 56, 0.66);
      s.angle = 9 * arc;
      break;
    case 18:
      s.px = s.ox;
      s.py = s.oy + 8;
      s.scale = 0.5;
      s.rot = beat * 16;
      break;
    case 19:
      rest(s, 45 + 8 * t, 0.96);
      s.x = 30 + 8 * arc;
      s.angle += 12 * arc;
      break;
  }
}

function school(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
      s.px = s.x + 5 * (1 - t);
      s.py = s.y + s.h * 0.47;
      s.alpha = 1 - t;
      break;
    case 3:
    case 4:
      tuck(s, 3, 0.7);
      break;
    case 5:
    case 8:
      s.px = (p === 5 ? s.x : s.ox) - 4;
      s.py = 19 + beat;
      s.rot = beat * 9;
      break;
    case 6:
    case 15:
    case 16: // Flower nods at bear; the pot never moves.
      rest(s, 52, 1.12);
      s.rot = -12 * arc;
      s.x = 29 + 7 * arc;
      s.angle = 13 * arc;
      if (p === 16) {
        s.x = 29 + 3 * arc;
        s.ox = 76;
        s.angle = 7 * arc;
      }
      break;
    case 10:
    case 13:
      tuck(s, 1, 0.82);
      break;
    case 11:
      tuck(s, 6 - 5 * arc, 0.57);
      s.py += s.h * 0.27 * arc;
      s.rot = -24 * arc;
      break;
    case 14:
      s.px = s.x + 3;
      s.py = s.y + s.h * 0.43;
      s.scale = 0.45 * (1 - t);
      break;
    case 17:
    case 19:
      rest(s, 50, 1.1);
      s.x = 27 + 2 * arc;
      s.ox = 73 - 2 * arc;
      s.angle = 5 * arc;
      break;
    case 18:
      rest(s, 42 + 12 * t, 0.87);
      s.x = 29 + 4 * t;
      s.ox = 76;
      s.angle = 7 * arc;
      break;
  }
}

function album(p, s) {
  const { t, arc } = s;
  switch (p) {
    case 0:
      s.px = s.x + 4;
      s.py = s.y + 6 + 16 * (1 - t) ** 2;
      s.rot = 8 * (1 - t);
      s.angle -= 8 * arc;
      break;
    case 1:
    case 2:
    case 9:
    case 17:
      tuck(s, 3, 0.78);
      break;
    case 3:
      s.px = s.ox;
      s.py = s.oy + s.k * 0.54;
      s.scale = 0.87;
      break;
    case 4:
    case 12:
      tuck(s, 4, 0.68);
      s.py += s.h * 0.25 * arc;
      break;
    case 5:
    case 8: {
      const f = p === 5 ? 1 - t : t;
      s.x = 30 + 5 * arc;
      s.ox = 68;
      s.px = lerp(s.x + 5, s.ox, f);
      s.py = lerp(s.y + 7, s.oy + 6, f);
      break;
    }
    case 6:
      tuck(s, 5, 0.63);
      break;
    case 10:
      s.behind = true;
      break;
    case 14:
    case 15:
      rest(s, 50, 0.94);
      s.angle += 7 * arc;
      break;
    case 19:
      share(s);
      break;
  }
}

function birthday(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
      rest(s, 55, 1.2, 14);
      s.behind = true;
      break;
    case 1:
    case 15:
      rest(s, 54, 1.18);
      break;
    case 2:
      s.behind = true;
      break;
    case 3:
    case 17: // Flame and wick share the same spot on the cake.
      s.px = s.ox + 1;
      s.py = s.oy + s.k * 0.47;
      s.rot = 0;
      s.scale = 0.97;
      break;
    case 4:
    case 14:
    case 19:
      rest(s, 50, 1.09);
      s.x = 26 + 8 * arc;
      break;
    case 5:
    case 11:
      s.px = s.x;
      s.py = 10 + beat;
      s.scale = 1.4;
      s.behind = true;
      break;
    case 6:
    case 7:
      s.px = (p === 6 ? s.x : s.ox) - 3;
      s.py = p === 6 ? s.y + s.h * 0.57 : s.oy + s.k * 0.57;
      break;
    case 8:
    case 9:
    case 10:
      s.py = 11 + beat;
      s.px = 45 + 14 * t;
      break;
    case 12:
      s.px = s.ox;
      s.py = s.oy + s.k * 0.08;
      s.scale = 0.66;
      break;
    case 13:
      s.px = lerp(s.ox, s.ox - 10, t);
      s.py = s.oy + s.k * 0.65 + 12 * arc;
      s.rot = -25 * arc;
      s.scale = 0.6;
      break;
    case 18:
      share(s, 0.65);
      break;
  }
}

function planets(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
    case 16: // An orbiting letter crosses the gap and docks.
      s.px = lerp(s.x + 6, s.ox - 6, t);
      s.py = lerp(s.y + s.h * 0.22, s.oy + s.k * 0.22, t) + 11 * arc;
      s.rot = beat * 7;
      break;
    case 1:
      s.px = s.x + 6 * arc;
      s.py = s.y + s.h * 0.3;
      break;
    case 2:
    case 3:
      rest(s, 50, 0.86);
      break;
    case 4:
    case 9:
    case 11:
      tuck(s, 7, 0.85);
      break;
    case 6:
    case 10:
      rest(s, 50, 1.04);
      s.angle += 6 * arc;
      break;
    case 7:
      s.px = s.ox;
      s.py = s.oy + 13;
      s.scale = 0.46 + 0.2 * t;
      s.rot = 3 * beat;
      break;
    case 8:
      s.px = lerp(s.x + 7, s.ox, t);
      s.py = lerp(32, 23, t) + 17 * arc;
      s.scale = 0.65 - 0.35 * t;
      break;
    case 14:
      s.px = lerp(s.x, s.ox - 6, t);
      s.py = 64 - 41 * t * t;
      break;
    case 15:
      s.px = s.ox;
      s.py = s.oy + 12;
      s.scale = 0.31 + 0.35 * t;
      s.rot = 2 * beat;
      break;
    case 17:
      s.px = s.ox;
      s.py = s.oy + 11;
      s.scale = 0.55;
      break;
  }
}

function orchard(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 0:
    case 1:
      rest(s, 50, 0.83);
      s.x = 31 + 7 * arc;
      s.angle += 9 * arc;
      break;
    case 2:
      s.px = 53;
      s.py = 53 - 42 * t * t;
      s.ground = t > 0.94;
      break;
    case 3:
      rest(s, 52 + 10 * t, 0.87);
      s.rot = beat * 7;
      break;
    case 4:
      s.px = s.x + 6;
      s.py = s.y + 5;
      s.scale = 0.62;
      break;
    case 5:
    case 6: {
      const place = p === 5 ? ease(t / 0.6) : 1;
      s.ox = 54 + 19 * (p === 5 ? ease((t - 0.6) / 0.4) : t);
      s.x = s.ox - 25;
      s.oy = 12 + beat;
      s.px = lerp(s.x + 10, s.ox, place);
      s.py = s.oy + 13 + 10 * Math.sin(place * Math.PI);
      break;
    }
    case 7:
    case 9:
      s.px = s.x + Math.sin((s.angle * Math.PI) / 180) * 11 + (p === 9 ? 2 * beat : 0);
      s.py = s.y + 14;
      s.rot = s.angle;
      break;
    case 8:
    case 10:
    case 19:
      s.px = s.ox;
      s.py = 10;
      s.scale = 1.36;
      s.behind = true;
      break;
    case 11:
      s.px = s.x + 8;
      s.py = s.y + 10 + arc;
      s.scale = 0.76;
      break;
    case 12:
      s.x = 23 + 10 * t;
      s.ox = s.x + 41;
      s.px = s.x + 21;
      s.py = 16 + beat;
      s.scale = 1.07;
      break;
    case 14:
      rest(s, 50, 0.8);
      break;
    case 15:
    case 16:
      s.px = lerp(s.x + 8, s.x + 1, t);
      s.py = s.y + s.h * (0.18 + 0.27 * t);
      s.scale = 0.82 - 0.46 * t;
      break;
    case 17:
      s.px = lerp(s.x + 9, s.ox, t);
      s.py = 24 + 9 * arc;
      break;
    case 18:
      s.py = 10 + beat;
      s.rot = beat * 4;
      break;
  }
}

const chapters = [bedroom, fox, school, album, birthday, planets, orchard];
export function contact(n, p, s) {
  chapters[n - 1](p, s);
  // Touch shoulders without stacking faces when the stage is square.
  if (s.verb === 'hug' && s.prop === 'heart') {
    s.x = 29 + 5 * s.t;
    s.ox = 71 - 5 * s.t;
    s.angle *= 0.55;
  }
}
