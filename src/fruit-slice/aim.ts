import * as THREE from 'three';

const ray = new THREE.Raycaster();
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/**
 * 畫面座標（-1～1）投影到指定高度的水平面。
 * 高度要用水果中心，不能用砧板：鏡頭是斜的，用砧板高度會讓橫切整個偏掉。
 */
export function screenToPlane(camera: THREE.Camera, x: number, y: number, height: number): THREE.Vector3 | null {
  ray.setFromCamera(new THREE.Vector2(x, y), camera);
  plane.constant = -height;
  return ray.ray.intersectPlane(plane, new THREE.Vector3());
}
