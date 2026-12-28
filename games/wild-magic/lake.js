import * as T from "three";
import { stream } from "./seasons.js";

// Reuse a pair of top-cap textures across all casts and worlds.
export function lakeTextures() {
  const random = stream(135, 31);
  function surface(ice) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d");
    c.translate(256, 256);
    const wash = c.createRadialGradient(0, 0, 0, 0, 0, 256);
    wash.addColorStop(0, ice ? "#74cbe7" : "#261e68");
    wash.addColorStop(0.72, ice ? "#49b1d9" : "#6244ad");
    wash.addColorStop(1, ice ? "#d5faff" : "#a482e9");
    c.fillStyle = wash;
    c.fillRect(-256, -256, 512, 512);
    if (ice) {
      c.rotate(-0.48);
      for (let i = 0; i < 32; i++) {
        c.fillStyle = i % 2 ? "#dbffff20" : "#ffffff38";
        c.fillRect(
          random() * 480 - 300,
          random() * 512 - 256,
          random() * 240 + 20,
          random() * 6 + 1,
        );
      }
      c.strokeStyle = "#dfffffba";
      for (let i = 0; i < 15; i++) {
        c.rotate(0.42);
        c.beginPath();
        c.moveTo(256, 0);
        let x = 256,
          y = 0;
        for (let j = 0; j < 5; j++) {
          x -= 10 + random() * 35;
          y += random() * 56 - 28;
          c.lineTo(x, y);
          if (j === 2) {
            c.lineTo(x - 24, y + 26);
            c.moveTo(x, y);
          }
        }
        c.lineWidth = 1 + random() * 2;
        c.stroke();
      }
    } else {
      for (let i = 0; i < 3; i++) {
        c.rotate(2.1);
        c.strokeStyle = "#e2cbff99";
        c.lineWidth = 1.8;
        c.beginPath();
        c.ellipse(0, 0, 208, 82, 0, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = "#ffe794";
        c.beginPath();
        c.arc(208, 0, 7, 0, Math.PI * 2);
        c.fill();
      }
      for (let i = 0; i < 155; i++) {
        c.rotate(2.4);
        const x = Math.sqrt(random()) * 248,
          s = 1 + random() ** 4 * 5;
        c.fillStyle = i % 3 ? "#f9f2ff" : "#ffdd89";
        c.fillRect(x - s, -0.9, 2 * s, 1.8);
        c.fillRect(x - 0.9, -s, 1.8, 2 * s);
      }
    }
    const texture = new T.CanvasTexture(canvas);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }
  return { 1: surface(true), 3: surface(false) };
}
