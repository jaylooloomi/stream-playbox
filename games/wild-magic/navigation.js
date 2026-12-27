// Use the actual cutaway geometry, so hidden roof sections never intercept taps.
export function pickDestination(ray, floor, shrines, chambers) {
  const ground = ray.intersectObject(floor, false)[0];
  let nearest = ground?.distance ?? Infinity;
  let goal = ground?.point.setY(0).clampLength(0, 33);
  function consider(mesh, destination) {
    if (!mesh.visible) return;
    const hit = ray.intersectObject(mesh, false)[0];
    if (hit && hit.distance < nearest) {
      nearest = hit.distance;
      goal = destination;
    }
  }
  for (const shrine of shrines) {
    consider(shrine.stone, shrine.p);
    consider(shrine.halo, shrine.p);
  }
  for (const { tower, panels, windows, roof } of chambers) {
    consider(panels, tower.p);
    consider(windows, tower.p);
    if (roof.visible)
      for (const part of roof.children)
        if (part.isMesh) consider(part, tower.p);
  }
  return goal;
}
