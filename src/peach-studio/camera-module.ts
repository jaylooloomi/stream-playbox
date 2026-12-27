import * as T from 'three';
import { dot, surface } from './art';

function opticalGlass() {
  const c = surface(256, 256);
  const iris = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [radius, color] of [
    [0, '#090a17'], [.29, '#050613'], [.31, '#283653'], [.36, '#111424'],
    [.53, '#292b46'], [.55, '#090d1a'], [.64, '#152438'], [.68, '#080915'],
    [.84, '#161725'], [.87, '#343644'], [.89, '#10111b'], [1, '#030610'],
  ] as const) iris.addColorStop(radius, color);
  c.fillStyle = iris;
  c.fillRect(0, 0, 256, 256);
  c.globalCompositeOperation = 'screen';
  for (const [x, y, size, color] of [
    [66, 50, 87, '#5276bb'], [173, 193, 60, '#51407b'], [100, 104, 31, '#378199'],
  ] as const) {
    const glow = c.createRadialGradient(x, y, 0, x, y, size);
    glow.addColorStop(0, color);
    glow.addColorStop(1, '#000');
    c.fillStyle = glow;
    c.fillRect(0, 0, 256, 256);
  }
  c.lineCap = 'round';
  for (const [r, start, end, width, color] of [
    [100, 3.64, 4.57, 6, '#96baff88'], [69, 0.78, 1.63, 3, '#bbadff77'],
    [79, 3.92, 4.34, 12, '#dbedff66'],
  ] as const) {
    c.beginPath();
    c.arc(128, 128, r, start, end);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  dot(c, 98, 98, 7, '#d4f5ff');
  dot(c, 156, 160, 4, '#887ab4');
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function addCameraOptics(parent: T.Group) {
  const positions = [[-208, 502], [-208, 383], [-95, 444]];
  // Turn a stepped bezel profile around the optical axis.
  const profile = [[56, 51], [56, 58], [55, 61], [52, 64], [50, 64],
    [49, 63], [48, 65], [46, 66], [45, 62]].map(([r, z]) => new T.Vector2(r, z));
  const rim = new T.LatheGeometry(profile, 72);
  rim.rotateX(Math.PI / 2);
  const rings = new T.InstancedMesh(rim, new T.MeshStandardMaterial({
    color: '#ab9280', metalness: .74, roughness: .28,
  }), positions.length);
  const glass = new T.InstancedMesh(new T.CircleGeometry(46, 72),
    new T.MeshBasicMaterial({map: opticalGlass()}), positions.length);
  positions.forEach(([x, y], i) => {
    rings.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, 0));
    glass.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y, 63));
  });
  parent.add(rings, glass);

  // Concentric diffuser grooves, recessed slightly inside the metal lip.
  const diffuser = surface(128, 128);
  const light = diffuser.createRadialGradient(57, 53, 6, 64, 64, 64);
  light.addColorStop(0, '#ffffee');
  light.addColorStop(.55, '#ffedae');
  light.addColorStop(.8, '#eac789');
  light.addColorStop(.84, '#fff8e0');
  light.addColorStop(.88, '#9c8174');
  light.addColorStop(1, '#cfae91');
  diffuser.fillStyle = light;
  diffuser.fillRect(0, 0, 128, 128);
  diffuser.strokeStyle = '#a4562840';
  diffuser.lineWidth = 2;
  for (let r = 14; r < 52; r += 6) {
    diffuser.beginPath();
    diffuser.arc(64, 64, r, 0, Math.PI * 2);
    diffuser.stroke();
  }
  const map = new T.CanvasTexture(diffuser.canvas);
  map.colorSpace = T.SRGBColorSpace;
  const flash = new T.Mesh(new T.CircleGeometry(21, 48), new T.MeshBasicMaterial({map}));
  flash.position.set(-90, 532, 55);
  parent.add(flash);
}
