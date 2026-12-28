import { tr } from "./lang.js";
import { Vector2 } from "three";

// Re-render the scene at capture resolution without retaining a second WebGL
// context or changing the adaptive controller's quality history.
export function capturePhoto(
  renderer,
  scene,
  camera,
  card = null,
  navigation,
  draw = () => renderer.render(scene, camera),
) {
  const canvas = renderer.domElement;
  const ratio = renderer.getPixelRatio();
  const { x: width, y: height } = renderer.getSize(new Vector2());
  const target = Math.min(
    1920 / Math.max(width, height),
    Math.sqrt((1920 * 1080) / (width * height)),
  );
  const boost = Number.isFinite(target) && target > ratio;
  const visible = navigation?.visible;
  try {
    if (navigation) navigation.visible = false;
    if (boost) renderer.setPixelRatio(target);
    draw();
    // toBlob takes its snapshot synchronously, before async PNG encoding.
    const output = card ? printCard(canvas, card) : canvas;
    return new Promise((resolve) => output.toBlob(resolve, "image/png"));
  } finally {
    if (navigation) navigation.visible = visible;
    if (boost) {
      renderer.setPixelRatio(ratio);
    }
    if (boost || visible) {
      // A paused menu won't request another animation frame to refill the canvas.
      draw();
    }
  }
}

function printCard(scene, { world, count, names, qr, showcase }) {
  const paper = document.createElement("canvas");
  const w = (paper.width = scene.width);
  const h = (paper.height = scene.height);
  const u = Math.min(w, h) / 100;
  const ctx = paper.getContext("2d");
  ctx.drawImage(scene, 0, 0);
  const shade = ctx.createLinearGradient(0, h - 32 * u, 0, h);
  shade.addColorStop(0, "rgba(9,21,37,0)");
  shade.addColorStop(1, "rgba(9,21,37,.96)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, h - 32 * u, w, 32 * u);
  ctx.strokeStyle = "#ffe5ac";
  ctx.lineWidth = u * 0.16;
  ctx.strokeRect(2 * u, 2 * u, w - 4 * u, h - 4 * u);
  ctx.fillStyle = "#ffe5ac";
  ctx.font = "bold " + 4 * u + "px serif";
  ctx.fillText(
    tr("夢幻谷地") +
      "  ✦  " +
      (showcase ? tr("六景同堂") : tr`${count} 站巡禮`),
    5 * u,
    h - 10 * u,
  );
  ctx.textAlign = "right";
  ctx.font = "bold " + 2.8 * u + "px monospace";
  ctx.fillText("№ " + world, w - 5 * u, h - 10 * u);
  ctx.textAlign = "left";
  ctx.fillStyle = "#fffaf0";
  ctx.font = 2.7 * u + "px sans-serif";
  ctx.fillText(names, 5 * u, h - 5 * u, w - 10 * u);
  if (qr) {
    const size = Math.round(44 * u);
    const pad = Math.round(4 * u);
    ctx.drawImage(qr, w - pad - size, pad, size, size);
  }
  return paper;
}
