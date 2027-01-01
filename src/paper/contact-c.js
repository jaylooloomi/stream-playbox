// Percentage coordinates before mirroring. All pivots sit at bottom centre.
// Keep the support motion on the same clock as its passenger.
function settle(s, px, scale, py = 12) {
  Object.assign(s, { px, py, scale, rot: 0, ground: true });
}

function rain(p, s) {
  const { t, arc, beat } = s;
  switch (p) {
    case 1:
    case 3:
    case 19: {
      // Put the drops on the pane, not under a separate floating window.
      const pair = p === 19;
      Object.assign(s, {
        px: 50,
        py: 13,
        scale: 1.85,
        behind: true,
        x: pair ? 48 - 7 * t : 46 + 4 * arc,
        y: 29 - (p === 1 ? 8 * t : 1.5 * arc),
        actorScale: 0.51,
        ox: 59 - 2 * t,
        oy: 35 - 10 * t,
        partnerScale: 0.32,
      });
      break;
    }
    case 2:
    case 18:
      s.ox = 50;
      s.oy = 14;
      s.partnerScale = 1.42;
      s.actorScale = 0.51;
      s.x = 42 + (p === 18 ? 6 * beat : 0);
      s.y = 39 - 23 * t;
      if (p === 2) Object.assign(s, { px: 57, py: 43 - 29 * t, rot: 0 });
      else Object.assign(s, { px: 55, py: 22, rot: 0, scale: 0.82, alpha: t });
      break;
    case 4:
      s.px = s.x;
      s.py = s.y + s.h * 0.73 + 13 * t;
      s.rot = 0;
      s.alpha = 0.9 - 0.65 * t;
      s.behind = true;
      break;
    case 6:
      settle(s, 43, 1.68);
      s.actorScale = 0.48;
      s.x = 43;
      s.y = 46 + 16 * (1 - t) + 3 * Math.abs(beat);
      break;
    case 7:
    case 16:
      s.px = s.ox = 63;
      s.py = 25;
      s.scale = 0.88;
      s.rot = 0;
      if (p === 16) {
        s.behind = true;
        s.scale = 1.75;
        s.py = 14;
        s.partnerScale = 0.6;
        s.oy = 26;
      }
      break;
    case 8:
      settle(s, 50, 1.32);
      s.behind = true;
      s.x = 26;
      s.ox = 74;
      break;
    case 9:
      s.x = s.ox - 6 + 6 * t;
      s.actorScale = 0.47;
      s.y = s.oy + s.k * 0.87;
      s.px = 22 + 20 * t;
      s.py = 46 + 4 * arc;
      break;
    case 10:
      s.oy = 38;
      s.partnerScale = 0.76;
      s.actorScale = 1 - 0.82 * t;
      s.px = s.x;
      s.py = s.y;
      s.rot = 0;
      s.alpha = t;
      break;
    case 11:
    case 12:
      s.x = 35;
      s.px = s.x;
      s.py = 10;
      s.behind = true;
      s.y = p === 11 ? 12 + 32 * (1 - t) ** 2 + 7 * arc : 12 + 3 * Math.abs(beat);
      s.scale = 0.6 + 0.85 * t;
      s.alpha = p === 11 ? t : 0.88;
      s.actorScale = 0.76;
      break;
    case 13:
      s.oy = 11;
      s.py = 13 + arc;
      s.px = s.ox;
      s.alpha = 1 - t;
      break;
    case 14:
      s.y = 12 + 33 * t;
      s.actorScale = 0.82;
      s.behind = true;
      break;
    case 15:
      s.py = 13 + 10 * t + 1.5 * beat;
      s.scale = 1.48;
      s.px = s.x;
      s.y = s.py + 16;
      s.actorScale = 0.65;
      break;
    case 20:
      s.px = s.x + 7 * t;
      s.py = 38 + 20 * t;
      s.scale = 0.57;
  }
}

function lake(p, s) {
  const { t, arc, beat } = s;
  if (s.prop === 'ripple') {
    s.px = s.x + (p === 7 ? 12 + 7 * t : 2);
    s.py = 10;
    s.behind = true;
    s.scale = 1.1 + 0.4 * arc;
    if (p === 7) s.alpha = 1 - t * t;
    if (p === 6) {
      s.oy = 46;
      s.partnerScale = 0.8;
    }
    if (p === 1 || p === 16) s.ox = 61 + 13 * t;
  } else if (p === 4 || p === 13) {
    settle(s, 50, 0.82);
    s.x = p === 4 ? 32 - 10 * t : 31 + 6 * arc;
    s.ox = p === 4 ? 68 + 10 * t : 69;
  } else if (p === 9 || p === 17) {
    s.py = 54 + 3 * arc;
    s.px = 40 + 20 * t;
    s.behind = true;
    if (p === 17) {
      s.x = 30 + 5 * t;
      s.ox = 70 - 5 * t;
    }
  } else if (p === 10) {
    s.px = s.x + 10;
    s.py = s.y + s.h * 0.59 * (1 - t);
    s.alpha = 1 - t * t;
  } else if (s.prop === 'ring' || s.prop === 'flower') {
    // Dip towards the reflection. The circle stays on the surface.
    settle(s, 50, 0.83 + 0.06 * arc, 11);
    s.angle += 6 * arc;
    if (p === 19 || p === 20) {
      s.x = 31 + 3 * arc;
      s.ox = 69 - 3 * arc;
    }
  }
}

function train(p, s) {
  const { t, arc, beat } = s;
  if ([1, 2, 7, 10, 16, 17, 18].includes(p)) {
    // Tickets and leaves arrive at the hat brim, then settle.
    const brim = s.y + 4;
    s.px = s.x + 7 + (p === 1 || p === 7 ? 21 * (1 - t) : 0);
    s.py = brim + (p === 1 || p === 7 ? 19 * (1 - t) : 0) + arc * 4;
    s.rot = p === 2 || p === 7 ? 360 * t : 8 * beat;
    s.scale = 0.71;
    s.angle += arc * 4;
    if (p === 17) {
      s.px = 33 + 33 * t;
      s.alpha = 1 - t * t;
    }
    if (p === 18) {
      s.oy = 39;
      s.partnerScale = 0.74;
      s.scale = 0.5 + 0.47 * t;
    }
  } else if (s.prop === 'window' || s.prop === 'gate') {
    settle(s, 50, 1.26, 14);
    s.behind = true;
    s.x = 27 + 5 * arc;
    s.ox = 74;
  } else if (p === 14 || p === 20) {
    settle(s, 50, 1.26);
    s.behind = true;
  } else if (p === 6 || p === 13) {
    s.px = s.x + 10;
    s.py = s.y + 8 + 2 * beat;
    s.rot = beat * 16;
  } else if (p === 11) {
    s.px = s.x + 9 + 21 * t;
    s.py = s.y + 10 + 12 * arc;
    s.rot = 34 * beat;
  } else if (p === 12) {
    s.y = 12;
    s.angle = beat * 5;
    s.px = 20 + 60 * t;
    s.py = 32 + 5 * arc;
  }
}

function coffee(p, s) {
  const { t, arc, beat } = s;
  if (s.actor === 'sun') {
    s.y = 38 + 7 * arc;
    s.actorScale = 0.78;
  }
  if (s.partner === 'sun') {
    s.oy = 40 + 5 * arc;
    s.partnerScale = 0.78;
  }
  switch (p) {
    case 1:
    case 16:
      settle(s, 66, 0.91, 13);
      s.behind = true;
      if (p === 16) {
        s.ox = 71;
        s.px = 72;
        s.py = 25;
        s.scale = 0.49;
        s.behind = false;
        s.ground = false;
      }
      break;
    case 2:
    case 18:
      settle(s, p === 2 ? 46 : 39 + 14 * t, 0.88);
      if (p === 2) {
        s.x = 25;
        s.y = 12 + 4 * arc;
      } else {
        s.x = 27 + 7 * t;
        s.angle += 8 * arc;
        s.ox = 72;
      }
      break;
    case 3:
      settle(s, 49, 1.2);
      s.y = 16 + 30 * t;
      break;
    case 4:
    case 5:
    case 19:
      s.px = s.x + 5;
      s.py = s.y + 9 + arc;
      s.scale = 0.55 + 0.08 * arc;
      break;
    case 6:
    case 7:
    case 8: {
      const plant = p === 8;
      s.px = (plant ? s.x : s.ox) + (plant ? 6 : -6);
      s.py = (plant ? s.y : s.oy) + (plant ? s.h : s.k) * 0.44;
      s.scale = 0.48 + 0.2 * t;
      if (plant) {
        s.oy = 53 - 42 * t;
        s.partnerScale = 0.5;
        s.y = 12;
      } else {
        s.x = 36 + 9 * arc;
        s.y -= 3 * Math.abs(beat);
      }
      break;
    }
    case 9:
    case 10:
      settle(s, 57, 1.23);
      s.partnerScale = 0.34;
      s.ox = 57;
      s.oy = 21 + (p === 9 ? 15 * (1 - t) : 0);
      s.x = 32 + 5 * Math.abs(beat);
      break;
    case 11:
      s.px = s.x + 11 * t;
      s.py = s.y + 4 * (1 - t);
      s.scale = 0.36 + 0.56 * t;
      s.alpha = t;
      break;
    case 12:
      s.center = true;
      s.px = s.x + 14;
      s.py = s.y + s.h * 0.5 - 11;
      s.scale = 0.86;
      s.rot = -540 * t;
      break;
    case 13:
    case 15:
    case 17:
      settle(s, 48, 0.86);
      s.angle += 4 * arc;
      if (p === 15) {
        s.px = s.x + 19 * t;
        s.py += 13 * arc;
        s.alpha = t;
        s.ground = t > 0.92;
      }
      break;
    case 20:
      s.px = s.x;
      s.py = s.y + s.h * 0.41 + 27 * t;
      s.scale = 0.48 + 0.38 * t;
      s.behind = true;
  }
}

function crane(p, s) {
  const { t, arc, beat } = s;
  if (s.partner === 'sun' || s.partner === 'moon') {
    s.oy = 41;
    s.partnerScale = 0.78;
  }
  if (s.prop === 'window') {
    s.py = 17;
    s.px = p === 7 ? s.ox : 50;
    s.behind = true;
    s.rot = 0;
    s.scale = p === 7 ? 0.62 : 1.12;
    if (p === 7) {
      s.behind = false;
      s.py = s.oy + 12;
      s.y += 12 * arc;
    }
    if (p === 15) {
      s.px = 54;
      s.py = 32;
      s.y = 15 + 18 * t;
    }
  } else if (s.prop === 'beam') {
    s.px = s.x + 8;
    s.py = s.y + s.h * 0.8 - 11;
    s.rot = p === 11 ? 12 * beat : 0;
    s.scale = 1.36;
  } else if (p === 3) {
    settle(s, 49, 0.98);
    s.x = 32 + 8 * arc;
  } else if (p === 13) {
    s.px = s.x + 10 + 6 * t;
    s.py = s.y + 8 + 9 * arc - 8 * t;
    s.scale = 0.42;
    s.alpha = 1 - t * t;
  } else if (p === 17) {
    s.ox = 68 - 22 * t;
    s.oy = 34 + 8 * arc - 20 * t;
    s.px = s.x + 4;
    s.py = s.y + 9;
    s.scale = 0.53;
  } else if (p === 18) {
    s.px = s.x + 6;
    s.py = s.y + 7 + 2 * arc;
    s.scale = 0.55;
  }
}

function dreams(p, s) {
  const { t, arc, beat } = s;
  if (s.partner === 'quill') {
    s.partnerScale = 0.55;
    s.ox = 64;
    s.oy = 12;
  }
  switch (p) {
    case 1:
    case 4:
      s.ox = 54;
      s.oy = 10;
      s.partnerScale = 0.62;
      s.x = 33;
      s.px = s.x + 14 + 3 * t;
      s.py = 16 + Math.abs(beat);
      s.angle = 7 + 3 * beat;
      s.rot = 6 * beat;
      s.scale = 0.78;
      break;
    case 2:
    case 3:
    case 14:
      settle(s, 50, 0.44 + 0.52 * t);
      s.alpha = 1 - t ** 4;
      s.angle += 5 * arc;
      break;
    case 5:
    case 6:
    case 7:
      settle(s, 51, p === 7 ? 1.2 : 1);
      if (p === 6) {
        s.x = 24 + 12 * t;
        s.angle += 6 * t;
      }
      break;
    case 8:
      s.px = s.ox - 5;
      s.py = s.oy + 13;
      s.scale = 0.66;
      s.rot = 4 * beat;
      break;
    case 11:
    case 12:
    case 13:
      settle(s, 49, p === 12 ? 0.24 + 1.64 * t : 1.88);
      s.behind = true;
      if (p === 12) {
        s.ox = 49;
        s.oy = 13 + 33 * t;
        s.partnerScale = 0.73;
      }
      if (p === 13) {
        s.x = 48 + beat * 1.3;
        s.y = 12 + 26 * t;
        s.actorScale = 0.55;
        s.ox = 72;
      }
      break;
    case 15:
    case 19:
    case 20:
      settle(s, 44, 1.02);
      s.x = 31 + 2 * t;
      if (p === 20) s.rot = 6 * arc;
      break;
    case 17:
      s.px = s.ox;
      s.py = s.oy + 13 - 9 * t;
      s.scale = 0.5;
      s.alpha = 1 - t;
      s.y = 41 - 6 * t;
      s.actorScale = 0.66;
      break;
  }
}

const books = [rain, lake, train, coffee, crane, dreams];
export function contact(n, p, s) {
  books[n - 15](p + 1, s);
}
