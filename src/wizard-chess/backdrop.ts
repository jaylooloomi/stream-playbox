import * as T from 'three';

import { greatHall } from './hall';
export function backdrop(refresh: () => void) {
  const group = new T.Group();
  const hall = greatHall(refresh);
  group.add(hall.group);
  const strokes: number[] = [],
    fine: number[] = [];
  const tau = 2 * Math.PI;
  function segment(
    out: number[],
    angle: number,
    radius: number,
    end: number,
    r: number,
  ) {
    out.push(
      Math.cos(angle) * radius,
      0,
      Math.sin(angle) * radius,
      Math.cos(end) * r,
      0,
      Math.sin(end) * r,
    );
  }
  function ring(radius: number, out = fine) {
    for (let i = 0; i < 384; i++)
      segment(out, (i * tau) / 384, radius, ((i + 1) * tau) / 384, radius);
  }
  ring(6.28);
  ring(6.38, strokes);
  ring(6.84);
  ring(7.46);
  ring(9.4);
  for (let i = 0; i < 240; i++) {
    const a = (i * tau) / 240;
    const major = i % 10 === 0;
    segment(
      major ? strokes : fine,
      a,
      6.4,
      a,
      major ? 6.79 : i % 5 === 0 ? 6.65 : 6.52,
    );
    if (!major) continue;
    for (const s of [-1, 1]) {
      segment(strokes, a, 6.92, a + s * 0.014, 7.12);
      segment(strokes, a + s * 0.014, 7.12, a, i % 30 === 0 ? 7.68 : 7.32);
    }
    if (i % 30 === 0) {
      segment(fine, a, 7.68, a, 9.4);
      segment(fine, a - 0.065, 7.46, a, 8.06);
      segment(fine, a + 0.065, 7.46, a, 8.06);
    }
  }
  function lines(data: number[], opacity: number) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(data, 3));
    const material = new T.LineBasicMaterial({
      transparent: true,
      opacity,
      depthWrite: false,
    });
    const mesh = new T.LineSegments(geometry, material);
    mesh.position.y = -0.68;
    group.add(mesh);
    return material;
  }
  const trim = lines(strokes, 0.53),
    engraving = lines(fine, 0.2);

  // Two depths of starlight give the orbit parallax, even at a low angle.
  let seed = 87;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function stars(count: number, size: number, opacity: number) {
    const vertices = [];
    for (let i = 0; i < count; i++) {
      const a = random() * tau,
        r = Math.sqrt(random()) * 34;
      vertices.push(r * Math.cos(a), -0.95 - random() * 12, r * Math.sin(a));
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute(vertices, 3),
    );
    const material = new T.PointsMaterial({
      size,
      transparent: true,
      opacity,
      depthWrite: false,
    });
    group.add(new T.Points(geometry, material));
    return material;
  }
  const dust = stars(4900, 0.027, 0.48),
    sparks = stars(600, 0.055, 0.78);
  function theme(id: string) {
    const [edge, light] =
      id === 'mist'
        ? [0x846236, 0x346e69]
        : id === 'forge'
          ? [0xf38740, 0xff6027]
          : [0xd7b377, 0x9ecfff];
    hall.group.visible = id === 'orbit';
    for (const child of group.children)
      if (child instanceof T.LineSegments) {
        child.scale.setScalar(hall.group.visible ? 0.69 : 1);
        child.position.y = hall.group.visible ? -0.426 : -0.68;
      }
    trim.color.setHex(edge);
    engraving.color.setHex(edge);
    dust.color.setHex(light);
    sparks.color.setHex(id === 'orbit' ? 0xffe6ac : light);
  }
  theme('orbit');
  return { group, theme, orient: hall.orient };
}
