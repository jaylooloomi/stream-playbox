import { Vector2 } from "three";

// Re-render the scene at capture resolution without retaining a second WebGL
// context or changing the adaptive controller's quality history.
export function capturePhoto(renderer, scene, camera) {
  const canvas = renderer.domElement;
  const ratio = renderer.getPixelRatio();
  const { x: width, y: height } = renderer.getSize(new Vector2());
  const target = Math.min(
    1920 / Math.max(width, height),
    Math.sqrt((1920 * 1080) / (width * height)),
  );
  const boost = Number.isFinite(target) && target > ratio;
  try {
    if (boost) renderer.setPixelRatio(target);
    renderer.render(scene, camera);
    // toBlob takes its snapshot synchronously, before async PNG encoding.
    return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } finally {
    if (boost) {
      renderer.setPixelRatio(ratio);
      // A paused menu won't request another animation frame to refill the canvas.
      renderer.render(scene, camera);
    }
  }
}
