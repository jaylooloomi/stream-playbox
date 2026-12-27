import * as T from 'three';

// UV details are shared across instances, independent of the layout RNG.
export function surface(kind) {
  const wood = kind === 'wood';
  const canvas = document.createElement('canvas');
  canvas.width = wood ? 128 : 512;
  canvas.height = wood ? 512 : 256;
  const c = canvas.getContext('2d');
  const { width: w, height: h } = canvas;
  let seed = 321;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  c.fillStyle = wood ? '#f3d7b2' : kind === 1 ? '#ffb012' : '#fff3d7';
  c.fillRect(0, 0, w, h);
  if (wood) {
    for (let i = 0; i < 190; i++) {
      const x = noise() * w;
      c.beginPath();
      c.moveTo(x, 0);
      c.bezierCurveTo(x + 9, 150, x - 8, 370, x, h);
      c.lineWidth = 0.3 + noise() * 1.6;
      c.strokeStyle = i % 3 ? 'rgba(95,42,14,.17)' : 'rgba(255,247,207,.36)';
      c.stroke();
    }
  } else {
    for (const center of [128, 384]) {
      const corn = kind === 1;
      const x = center + (corn ? 1 : -1) * (center === 128 ? -1 : 1) * 32;
      c.save();
      c.translate(x, 128);
      c.scale(corn ? 45 : 52, corn ? 71 : 28);
      const spot = c.createRadialGradient(0, 0, 0.05, 0, 0, 1);
      spot.addColorStop(0, corn ? '#fff1a7' : '#fffefa');
      spot.addColorStop(0.65, corn ? '#ffd366' : '#fffaf1');
      spot.addColorStop(1, corn ? '#c3760033' : '#c5a88015');
      c.fillStyle = spot;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
      for (let i = 0; i < 58; i++) {
        const y = 55 + noise() * 146;
        c.beginPath();
        c.moveTo(center - 67, y);
        c.quadraticCurveTo(center, y + noise() * 16 - 8, center + 67, y);
        c.lineWidth = noise() * 2;
        c.strokeStyle = corn ? '#97481427' : '#97683126';
        c.stroke();
      }
      c.beginPath();
      c.moveTo(center - 56, 135);
      c.bezierCurveTo(center - 14, 113, center + 28, 138, center + 65, 122);
      c.strokeStyle = corn ? '#ac580c65' : '#dfc37859';
      c.lineWidth = corn ? 3 : 1.6;
      c.stroke();
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
