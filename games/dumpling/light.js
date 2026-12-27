import * as T from "three";

// A kitchen seen only in reflections: one tall window, a warm ceiling and a
// dim room. Prefiltered once at startup, so frames only pay for the lookup.
export function kitchenLight(renderer) {
  const room = new T.Scene();
  const panel = (color, strength, w, h, x, y, z) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(strength), side: T.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  room.background = new T.Color(0x6a5a50).multiplyScalar(0.6);
  // Four panes. The bars between them read as a window on wet dough.
  for (const u of [-1, 1])
    for (const v of [-1, 1]) panel(0xfff6ea, 10, 2.5, 2.2, -6 + 0.7 * u, 5.4 + 1.25 * v, -4 + 1.5 * u);
  panel(0xffeedb, 1.6, 9, 9, 0, 9, 1);
  panel(0xa9c4dd, 1.1, 5, 3, 8, 3, 3);
  panel(0x77574a, 0.6, 20, 20, 0, -5, 0);
  const pmrem = new T.PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(room, 0.025);
  pmrem.dispose();
  room.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return texture;
}
