// Leave room for the player marker at the 33 m exploration boundary.
const units = 1.65;
const bearings = [
  ["↑", "前方"],
  ["↗", "右前方"],
  ["→", "右方"],
  ["↘", "右後方"],
  ["↓", "後方"],
  ["↙", "左後方"],
  ["←", "左方"],
  ["↖", "左前方"],
];
export function radarBearing(right, back) {
  const sector = Math.round((Math.atan2(right, -back) * 4) / Math.PI);
  return bearings[(sector + 8) % 8];
}
export function bearingTo(pos, point, angle) {
  const dx = point.x - pos.x,
    dz = point.z - pos.z;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return radarBearing(dx * c - dz * s, dx * s + dz * c);
}
export function radarTarget(x, y, angle, sites) {
  const dx = (x - 60) / units,
    dy = (y - 60) / units;
  const worldX = dx * Math.cos(angle) + dy * Math.sin(angle);
  const worldZ = dy * Math.cos(angle) - dx * Math.sin(angle);
  let best = 6.5,
    selected = null;
  for (const p of sites) {
    const range = Math.hypot(worldX - p.x, worldZ - p.z);
    if (range <= best) {
      selected = p;
      best = range;
    }
  }
  return selected;
}

// A habitat and a landmark can occupy the same few pixels. Only pair
// stationary sites, leaving time-sensitive fox and spell taps untouched.
export function radarAlternate(selected, sites, habitatCount) {
  const index = sites.indexOf(selected);
  if (index < 0) return null;
  let nearest = null,
    best = 4;
  for (const [i, point] of sites.entries()) {
    if (i < habitatCount === index < habitatCount) continue;
    const d = Math.hypot(point.x - selected.x, point.z - selected.z);
    if (d <= best) {
      nearest = point;
      best = d;
    }
  }
  return nearest;
}

export function drawRadar(
  ctx,
  angle,
  pos,
  path,
  target,
  shrines,
  colors,
  chambers,
  fox,
  returnPoint,
  markers = [],
) {
  const scale = ctx.canvas.width / 120;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, 120, 120);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const x = (p) => 60 + units * (p.x * c - p.z * s);
  const y = (p) => 60 + units * (p.x * s + p.z * c);
  function circle(p, radius, fill, stroke) {
    ctx.beginPath();
    ctx.arc(x(p), y(p), radius, 0, 2 * Math.PI);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  ctx.lineWidth = 1.5;
  if (target && path.length) {
    ctx.beginPath();
    ctx.moveTo(x(pos), y(pos));
    for (const p of path) ctx.lineTo(x(p), y(p));
    ctx.strokeStyle = "#fff2b5";
    ctx.setLineDash([3, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    circle(path.at(-1), 7, null, "#fff");
  }
  for (const { point, color } of markers) {
    const left = x(point) - 4.5,
      top = y(point) - 4.5;
    ctx.fillStyle = "#11213b";
    ctx.fillRect(left, top, 9, 9);
    ctx.strokeStyle = color;
    ctx.strokeRect(left, top, 9, 9);
    ctx.fillStyle = color;
    ctx.fillRect(left + 3, top + 3, 3, 3);
  }
  for (const { p, done, i } of shrines)
    circle(
      p,
      4.5,
      done ? "#172137" : "#" + colors[i].toString(16).padStart(6, "0"),
      done ? "#83edcc" : "#142036",
    );
  for (const {
    tower: { p },
    step,
  } of chambers) {
    const a = x(p),
      b = y(p);
    ctx.beginPath();
    ctx.moveTo(a, b - 5);
    ctx.lineTo(a + 4, b);
    ctx.lineTo(a, b + 5);
    ctx.lineTo(a - 4, b);
    ctx.closePath();
    ctx.fillStyle = step === 2 ? "#83edcc" : "#241b32";
    ctx.fill();
    ctx.strokeStyle = step === 2 ? "#143547" : "#ffdb80";
    ctx.stroke();
  }
  if (fox.active) circle(fox.point, 4, "#e77735", "#ffed9b");
  if (returnPoint) {
    ctx.lineWidth = 2;
    circle(returnPoint, 5, "#3c1e12", "#ff9138");
    circle(returnPoint, 1.5, "#fff4b6");
  }
  circle(pos, 3.5, "#fff", "#132038");
}
