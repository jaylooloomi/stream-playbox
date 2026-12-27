import * as T from "three";

// One reusable decal. Draw only on spell changes, animate the mesh in world space.
export function spellSeal(scene, colors) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    depthWrite: false,
  });
  const seal = new T.Mesh(new T.PlaneGeometry(1, 1), material);
  seal.rotation.x = -Math.PI / 2;
  seal.visible = false;
  scene.add(seal);
  const tau = Math.PI * 2;
  // A fixed edge marks the cast radius while the inner arc measures time.
  const segments = 128;
  function circle(inner, outer, opacity) {
    const mesh = new T.Mesh(
      new T.RingGeometry(inner, outer, segments, 1, Math.PI / 2),
      new T.MeshBasicMaterial({ transparent: true, opacity, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }
  const edge = circle(0.99, 1, 0.6);
  const timer = circle(0.963, 0.982, 0.94);
  // Flame, wave, sun, star, leaf, crescent. Paths are centred on the upper rim.
  const marks = [
    "M0 21 Q-25 14 -10 -9 L-6 0 Q3 -9 0 -22 Q30 11 0 21Z",
    "M-20 3 Q-7 -23 9 -9 Q-5 -10 3 1 Q10 10 21 -2 Q11 22 -20 3Z",
    "M-9 0 A9 9 0 1 0 9 0 A9 9 0 1 0 -9 0 M-20 0H-14 M14 0H20 M0 -20V-14 M0 14V20 M-14 -14L-10 -10 M10 10L14 14 M-14 14L-10 10 M10 -10L14 -14",
    "M0 -22 L6 -6 L19 0 L6 6 L0 22 L-6 6 L-19 0 L-6 -6Z",
    "M-10 15 Q-21 -7 12 -20 Q23 10 -10 15 L5 -8",
    "M7 -18 A19 19 0 1 0 17 10 Q-8 10 7 -18Z",
  ].map((d) => new Path2D(d));
  let last = -1;
  function draw(i) {
    c.setTransform(1, 0, 0, 1, 256, 256);
    c.clearRect(-256, -256, 512, 512);
    const tint = "#" + colors[i].toString(16).padStart(6, "0");
    const halo = c.createRadialGradient(0, 0, 30, 0, 0, 251);
    halo.addColorStop(0, tint + "00");
    halo.addColorStop(0.76, tint + "39");
    halo.addColorStop(0.92, tint + "82");
    halo.addColorStop(1, tint + "00");
    c.fillStyle = halo;
    c.fillRect(-256, -256, 512, 512);
    c.strokeStyle = tint;
    c.lineWidth = 6;
    c.lineJoin = "round";
    c.lineCap = "round";
    for (const r of [161, 227]) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    c.strokeStyle = "#fffee2";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 0, 236, 0, tau);
    c.stroke();
    for (let k = 0; k < 8; k++) {
      c.save();
      c.translate(0, -194);
      c.stroke(marks[i]);
      c.restore();
      c.beginPath();
      c.arc(0, 0, 193, 0.18, 0.605);
      c.stroke();
      c.rotate(tau / 8);
    }
    map.needsUpdate = true;
  }
  return {
    marks,
    cast(i, pos, lift) {
      if (i !== last) {
        draw(i);
        last = i;
      }
      seal.position.set(pos.x, lift + 0.16, pos.z);
    },
    update(age, reduced, casting) {
      edge.visible = timer.visible = !!casting;
      if (casting) {
        const { center, radius, fraction, inside } = casting;
        edge.position.set(center.x, 0.14, center.z);
        timer.position.copy(edge.position);
        edge.scale.setScalar(radius);
        timer.scale.setScalar(radius);
        edge.material.color.set(inside ? 0xdfffee : 0xff975a);
        timer.material.color.set(inside ? 0xffe592 : 0xff975a);
        timer.geometry.setDrawRange(0, Math.ceil(fraction * segments) * 6);
      }
      seal.visible = age >= 0 && age < 1.9;
      if (!seal.visible) return;
      const open = 1 - (1 - Math.min(age / 0.48, 1)) ** 3;
      seal.scale.setScalar(reduced ? 4.6 : 1.1 + 3.5 * open + 0.4 * age);
      seal.rotation.z = reduced ? 0 : age * 0.32;
      material.opacity = Math.min(1, age * 8, (1.9 - age) * 1.6);
    },
  };
}
