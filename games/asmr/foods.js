// Eight snacks as signed distance fields. The shader and the hit test share
// one description, so a bite lands exactly where the picture shows food.
export const mostBites = 14
export const foods = [
  { name: '炸雞', skin: 0xb8621b, inside: 0xffe6bd, solid: 0xfff3df, tilt: 0.5, pitch: 0.1, yaw: 0.3 },
  { name: '咬冰塊', skin: 0x8fdcff, inside: 0xe6f9ff, solid: 0xffffff, tilt: 0.35, pitch: 0.5, yaw: 0.65 },
  { name: '糖葫蘆', skin: 0xc9141f, inside: 0xffdfae, solid: 0xd8ab6b, tilt: 0.42, pitch: 0.1, yaw: 0 },
  { name: '蜂巢蜜', skin: 0xe08c0c, inside: 0xffcf4d, solid: 0xffffff, tilt: 0.25, pitch: 0.2, yaw: 0.55 },
  { name: '果凍', skin: 0xe23a78, inside: 0xff94bd, solid: 0xffffff, tilt: 0.1, pitch: 0.5, yaw: 0 },
  { name: '咬水果', skin: 0x74b82c, inside: 0xf6ffd9, solid: 0x6b4423, tilt: 0.16, pitch: 0.42, yaw: 0.2 },
  { name: '吸麵', skin: 0xf0c56c, inside: 0xffe9ae, solid: 0x2b5fa8, tilt: 0, pitch: 0.72, yaw: 0 },
  { name: '碳酸氣泡', skin: 0x2fc4cf, inside: 0xc4f7f5, solid: 0xb9dc4a, tilt: 0.14, pitch: 0.3, yaw: 0 },
]
const { abs, max, min, sqrt, cos, sin, hypot, atan2 } = Math
const segment = (x, y, z, a, b, r) =>
  hypot(x, y - max(a, min(b, y)), z) - r
function box(x, y, z, a, b, c, r) {
  const u = abs(x) - a + r,
    v = abs(y) - b + r,
    w = abs(z) - c + r
  return (
    hypot(max(u, 0), max(v, 0), max(w, 0)) + min(max(u, v, w), 0) - r
  )
}
const blend = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k
  return min(a, b) - h * h * k * 0.25
}
// Edible part, before any bites.
function meat(kind, x, y, z) {
  const flat = hypot(x, z)
  if (kind === 0)
    return blend(hypot(x, y - 0.24, z) - 0.47, segment(x, y, z, -0.3, 0, 0.2), 0.36)
  if (kind === 1) return box(x, y, z, 0.5, 0.5, 0.5, 0.1)
  if (kind === 2)
    return min(
      hypot(x, y - 0.5, z) - 0.29,
      hypot(x, y, z) - 0.29,
      hypot(x, y + 0.5, z) - 0.29,
    )
  if (kind === 3) {
    const u = abs(x),
      v = abs(y)
    return max(u * 0.866 + v * 0.5, v) < 2
      ? max(max(u * 0.866 + v * 0.5, v) - 0.6, abs(z) - 0.24) * 0.9
      : 1
  }
  if (kind === 4)
    return (
      max(
        flat - 0.52 + 0.17 * y - 0.035 * cos(9 * atan2(z, x)),
        abs(y) - 0.42,
      ) * 0.8
    )
  if (kind === 5) return hypot(flat - 0.2, y * 0.96) - 0.5
  if (kind === 6)
    return (
      (hypot(x, (y - 0.02) * 1.35, z) -
        0.6 -
        0.022 * sin(24 * x + 7 * sin(5 * z + 3 * y))) *
      0.62
    )
  return max(flat - 0.36 - 0.1 * y, abs(y) - 0.6) * 0.95
}
// Bones, sticks and bowls stay behind after the meal.
function rest(kind, x, y, z) {
  if (kind === 0)
    return min(
      segment(x, y, z, -0.74, -0.2, 0.075),
      hypot(x - 0.07, y + 0.77, z) - 0.1,
      hypot(x + 0.07, y + 0.77, z) - 0.1,
    )
  if (kind === 2) return segment(x, y, z, -1, 0.86, 0.035)
  if (kind === 5) return segment(x, y, z, 0.3, 0.66, 0.035)
  if (kind === 6)
    return max(abs(hypot(x, y - 0.06, z) - 0.68) - 0.03, y - 0.02)
  if (kind === 7)
    return min(
      segment(x - 0.12, y, z, -0.6, 0.94, 0.04),
      max(hypot(x, z) - 0.31, abs(y + 0.65) - 0.05),
      max(hypot(x + 0.34, y - 0.58) - 0.21, abs(z) - 0.04),
    )
  return 9
}
export function distance(kind, bites, size, p, solid = true) {
  let d = meat(kind, p.x, p.y, p.z)
  for (const b of bites)
    d = max(d, size - hypot(p.x - b.x, p.y - b.y, p.z - b.z))
  return solid ? min(d, rest(kind, p.x, p.y, p.z)) : d
}
// March from the edge of the bounding sphere. Null means open air.
export function march(kind, bites, size, o, d, clean = false) {
  const b = o.x * d.x + o.y * d.y + o.z * d.z
  const h = b * b - (o.x * o.x + o.y * o.y + o.z * o.z) + 1.21
  if (h < 0) return null
  const far = -b + sqrt(h)
  let t = -b - sqrt(h)
  for (let i = 0; i < 80 && t < far; i++) {
    const p = { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t }
    const gap = clean
      ? rest(kind, p.x, p.y, p.z)
      : distance(kind, bites, size, p)
    if (gap < 0.003)
      return { ...p, solid: clean || rest(kind, p.x, p.y, p.z) <= gap + 1e-6 }
    t += gap
  }
  return null
}
export function createMeal(kind) {
  const bites = []
  // Evenly spread points inside the food measure what is left.
  let crumbs = []
  for (let i = 1; i < 6000; i++) {
    const p = {
      x: ((i * 0.8191725134) % 1) * 1.9 - 0.95,
      y: ((i * 0.6710436067) % 1) * 1.9 - 0.95,
      z: ((i * 0.5497004779) % 1) * 1.9 - 0.95,
    }
    if (meat(kind, p.x, p.y, p.z) < -0.01) crumbs.push(p)
  }
  const whole = crumbs.length
  // Aim for roughly the same number of mouthfuls whatever the shape.
  const volume = (whole / 5999) * 1.9 ** 3
  const size = Math.min(0.46, Math.max(0.3, Math.cbrt(volume / 9)))
  let done = false
  return {
    kind,
    bites,
    size,
    take(o, d) {
      if (done) return { hit: null, finished: false }
      let hit = march(kind, bites, size, o, d)
      if (!hit || hit.solid) {
        // Never waste a tap: take the piece closest to the finger instead.
        let nearest = Infinity
        for (const p of crumbs) {
          const x = p.x - o.x,
            y = p.y - o.y,
            z = p.z - o.z
          const along = x * d.x + y * d.y + z * d.z
          const off =
            hypot(x - along * d.x, y - along * d.y, z - along * d.z) +
            along * 0.02
          if (off < nearest) {
            nearest = off
            hit = p
          }
        }
      }
      hit = { x: hit.x, y: hit.y, z: hit.z }
      bites.push(hit)
      crumbs = crumbs.filter(
        (p) => hypot(p.x - hit.x, p.y - hit.y, p.z - hit.z) > size,
      )
      done = bites.length >= mostBites || crumbs.length <= whole * 0.14
      return { hit, finished: done }
    },
    progress: () => ({
      percent: done ? 0 : Math.max(1, Math.round((crumbs.length / whole) * 100)),
      strokes: bites.length,
      done,
    }),
  }
}
// The same shapes in GLSL. Keep every constant in step with the code above.
export const foodShader = `
 uniform int kind,count;uniform bool clean;uniform float size;
 uniform vec3 bites[${mostBites}];
 float seg(vec3 p,float a,float b,float r){return length(vec3(p.x,p.y-clamp(p.y,a,b),p.z))-r;}
 float box(vec3 p,vec3 s,float r){vec3 q=abs(p)-s+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
 float blend(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
 float meat(vec3 p){
 float flatten=length(p.xz);
 if(kind==0)return blend(length(p-vec3(0.,.24,0.))-.47,seg(p,-.3,0.,.2),.36);
 if(kind==1)return box(p,vec3(.5),.1);
 if(kind==2)return min(length(p-vec3(0.,.5,0.)),min(length(p),length(p+vec3(0.,.5,0.))))-.29;
 if(kind==3){vec2 q=abs(p.xy);return max(max(q.x*.866+q.y*.5,q.y)-.6,abs(p.z)-.24)*.9;}
 if(kind==4)return max(flatten-.52+.17*p.y-.035*cos(9.*atan(p.z,p.x)),abs(p.y)-.42)*.8;
 if(kind==5)return length(vec2(flatten-.2,p.y*.96))-.5;
 if(kind==6)return (length(vec3(p.x,(p.y-.02)*1.35,p.z))-.6-.022*sin(24.*p.x+7.*sin(5.*p.z+3.*p.y)))*.62;
 return max(flatten-.36-.1*p.y,abs(p.y)-.6)*.95;
 }
 float rest(vec3 p){
 if(kind==0)return min(seg(p,-.74,-.2,.075),min(length(p-vec3(.07,-.77,0.)),length(p-vec3(-.07,-.77,0.)))-.1);
 if(kind==2)return seg(p,-1.,.86,.035);
 if(kind==5)return seg(p,.3,.66,.035);
 if(kind==6)return max(abs(length(p-vec3(0.,.06,0.))-.68)-.03,p.y-.02);
 if(kind==7)return min(seg(p-vec3(.12,0.,0.),-.6,.94,.04),min(max(length(p.xz)-.31,abs(p.y+.65)-.05),max(length(p.xy-vec2(-.34,.58))-.21,abs(p.z)-.04)));
 return 9.;
 }
 float left(vec3 p){
 if(clean)return 9.;
 float d=meat(p);
 for(int i=0;i<${mostBites};i++){if(i>=count)break;d=max(d,size-length(p-bites[i]));}
 return d;
 }
 float field(vec3 p){return min(left(p),rest(p));}
`
