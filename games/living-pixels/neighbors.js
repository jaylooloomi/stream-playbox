import { t as translate } from "./locale.js";
import { unlock } from "./collection.js";
import * as T from "three";
import { setLabel } from "./hud.js";
import {
  requests,
  match,
  visitPoint,
  residentTarget,
  savedCount,
} from "./wishes.js";

export function createNeighbors(scene) {
  const figures = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshLambertMaterial(),
    8 * 24,
  );
  figures.castShadow = true;
  figures.frustumCulled = false;
  scene.add(figures);
  const floats = new T.InstancedMesh(
    figures.geometry,
    new T.MeshBasicMaterial(),
    8 * 7,
  );
  floats.frustumCulled = false;
  scene.add(floats);
  const pose = new T.Object3D(),
    color = new T.Color();
  let count = 0,
    people = [],
    bits = 0,
    notice = "",
    until = 0;
  const hairColors = [0x382633, 0x60332b, 0xe4e1cc];
  const key = "glyph-harbor.friends.v1";
  try {
    bits = Number(localStorage.getItem(key)) & 255;
  } catch {}
  function cube(x, y, z, w, h, d, c, rot = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.z = rot;
    pose.updateMatrix();
    figures.setMatrixAt(count, pose.matrix);
    figures.setColorAt(count++, color.set(c));
  }
  function updateLanterns(time) {
    let n = 0;
    for (const p of people) {
      if (!(bits & (1 << p.row))) continue;
      const a = time * 0.68 + p.phase;
      const x = p.center + Math.cos(a) * 1.6;
      const z = p.side * (0.93 + 0.26 * Math.sin(a * 2));
      const y = -0.22 + 0.04 * Math.sin(a * 4);
      function light(dx, dy, dz, w, h, d, shade) {
        pose.position.set(x + dx, y + dy, z + dz);
        pose.rotation.z = 0.09 * Math.sin(a * 3);
        pose.scale.set(w, h, d);
        pose.updateMatrix();
        floats.setMatrixAt(n, pose.matrix);
        floats.setColorAt(n++, color.set(shade));
      }
      light(0, 0, 0, 0.8, 0.12, 0.8, 0x8e4c32);
      light(0, 0.36, 0, 0.38, 0.61, 0.38, 0xffed9a);
      for (let sign = -1; sign <= 1; sign += 2) {
        light(0.32 * sign, 0.18, 0, 0.19, 0.23, 0.57, p.color);
        light(0, 0.18, 0.32 * sign, 0.56, 0.23, 0.19, p.color);
      }
      light(0, 0.69, 0, 0.13, 0.18, 0.13, 0xff8d48);
    }
    floats.count = n;
    floats.instanceMatrix.needsUpdate = true;
    if (floats.instanceColor) floats.instanceColor.needsUpdate = true;
  }
  function reset(seed) {
    people = requests(seed);
    for (const p of people) {
      Object.assign(p, residentTarget(p, "", 0), {
        wave: 0,
        walk: 0,
        aside: 0,
        met: false,
      });
    }
    notice = "";
    until = 0;
  }
  function update(plan, hero, time, dt, manual, editing, following) {
    count = 0;
    figures.visible = !editing;
    if (editing) {
      updateLanterns(time);
      return;
    }
    let nearest = null;
    for (const p of people) {
      const goal = residentTarget(p, plan, time);
      const dx = goal.x - p.x,
        dz = goal.z - p.z,
        dist = Math.hypot(dx, dz);
      const step = Math.min(dist, dt * (p.speed + 0.88));
      if (dist > 0.0001) {
        p.x += (step * dx) / dist;
        p.z += (step * dz) / dist;
      }
      p.walk += step * 5;
      const arrived = goal.seat >= 0 && dist < 0.12;
      const range = Math.hypot(hero.x - p.x, hero.z - p.z);
      if (range < 2.65 && (!nearest || range < nearest.range))
        nearest = { p, range, arrived };
      if (manual && !following && arrived && range < 2.65 && !p.met) {
        p.met = true;
        p.wave = time + 3;
        const known = bits & (1 << p.row);
        bits = unlock(key, bits, p.row, 255);
        const responses = [
          translate("這盞燈留給晚歸的人。", "A light for late travelers.", "夜道を照らす灯りだね。", "늦게 오는 이를 위한 등불이야."),
          translate("花香飄到橋上了！", "The scent reaches the bridge!", "橋まで花の香りが届いた！", "다리까지 꽃향기가 나!"),
          translate("來杯熱茶吧。", "Have some hot tea.", "お茶をどうぞ。", "따뜻한 차 한잔해."),
          translate("一起歇會兒吧。", "Rest here with me.", "一緒に休もう。", "같이 좀 쉬자."),
          translate("聽，風鈴響了。", "Hear the chimes?", "風鈴が鳴ったよ。", "풍경 소리가 들려."),
          translate("這棵松好有精神。", "Such a lively pine!", "元気な松だね。", "소나무가 싱싱하네."),
        ];
        notice =
          p.name +
          "：「" +
          responses[p.pair[0] - 1] +
          "」" +
          (known ? "" : translate(" ◆ 新朋友・花燈 +1", " ◆ New friend · Lantern +1", " ◆ 新しい友達・灯り +1", " ◆ 새 친구 · 등불 +1"));
        until = time + 4;
      }
      // Stroll, stop at a shop, then lift a cup or wave to a visitor.
      // On tour and during every finale, give way instead of passing between the traveller and camera.
      const ahead = p.z - hero.z,
        across = p.x - hero.x - 0.23 * ahead;
      const crowding = !manual && !(arrived && p.pair[0] === 4) && ahead > -2.2 && ahead < 3 && Math.abs(across) < 1.9;
      const aside = crowding ? (across < 0 ? -1.9 : 1.9) - across : 0;
      p.aside += (aside - p.aside) * (1 - Math.exp(-11 * dt));
      const x = p.x + p.aside, { z } = p;
      const swing = arrived ? 0 : Math.sin(p.walk);
      const y =
        0.06 * Math.abs(swing) -
        (arrived && p.pair[0] === 4 && time >= p.wave ? 0.17 : 0);
      const coat = p.color;
      const hair = hairColors[p.row % hairColors.length];
      const waving = time < p.wave;
      const sip = arrived && p.pair[0] === 3;
      const flowers = arrived && p.pair[0] === 2;
      const carrying = arrived && p.pair[0] === 1;
      const resting = arrived && p.pair[0] === 4;
      const arm = waving
        ? 1.55 + 0.26 * Math.sin(time * 10)
        : sip
          ? 1.12 + 0.2 * Math.sin(time * 3)
          : 0.84;
      if (flowers && !waving) {
        cube(x + 0.5, arm + 0.16, z + 0.24, 0.06, 0.41, 0.07, 0x69c978);
        for (let i = 0; i < 3; i++)
          cube(
            x + 0.34 + i * 0.16,
            arm + 0.37 + 0.1 * (i % 2),
            z + 0.25,
            0.19,
            0.21,
            0.16,
            i === 1 ? 0xffec76 : 0xff698e,
          );
      }
      if (carrying && !waving) {
        cube(x + 0.53, arm - 0.23, z + 0.13, 0.35, 0.38, 0.36, 0xffb328);
        cube(x + 0.53, arm - 0.23, z + 0.13, 0.38, 0.16, 0.38, 0xfffabc);
      }
      if (resting && !waving) {
        cube(x, 0.36, z, 0.95, 0.16, 0.61, 0xa06d50);
        for (let sign = -1; sign <= 1; sign += 2)
          cube(x + 0.36 * sign, 0.18, z, 0.11, 0.36, 0.46, 0x6b4e34);
      }
      cube(x, 0.78 + y, z, 0.6, 0.68, 0.48, coat);
      cube(x, 0.63 + y, z, 0.63, 0.12, 0.5, 0x432036);
      cube(x, 1.35 + y, z, 0.54, 0.51, 0.5, 0xffc783);
      cube(x, 1.6 + y, z, 0.65, 0.24, 0.61, hair);
      if (p.row % 2) cube(x + 0.21, 1.79 + y, z, 0.32, 0.26, 0.31, hair);
      else cube(x, 1.56 + y, z, 0.91, 0.09, 0.83, coat);
      for (let side = -1; side <= 1; side += 2) {
        cube(x + 0.14 * side, 1.36 + y, z + 0.26, 0.073, 0.1, 0.04, 0x352539);
        cube(
          x + 0.17 * side,
          0.24,
          z + 0.17 * side * swing + (resting && !waving ? 0.34 : 0),
          0.2,
          0.48,
          0.22,
          0x302739,
        );
        const hand = side === 1 ? arm : 0.85;
        cube(
          x + side * 0.42,
          (1.06 + hand) * 0.5 + y,
          z,
          0.21,
          0.26 + Math.abs(hand - 1.06),
          0.25,
          coat,
          side * 0.29,
        );
        cube(x + side * 0.5, hand + y, z + 0.1, 0.18, 0.18, 0.19, 0xffc783);
      }
      if (sip && !waving)
        cube(x + 0.48, arm + 0.14, z + 0.16, 0.21, 0.23, 0.2, 0xfff4cc);
      if (arrived) {
        const h = 2.18 + 0.09 * Math.sin(time * 3);
        if (p.met) {
          cube(x - 0.09, h, z, 0.23, 0.37, 0.14, 0xff4876, 0.72);
          cube(x + 0.09, h, z, 0.23, 0.37, 0.14, 0xff4876, -0.72);
        } else {
          cube(x, h, z, 0.14, 0.36, 0.16, 0xffe071);
          cube(x, h - 0.34, z, 0.15, 0.15, 0.15, 0xffe071);
        }
      }
    }
    updateLanterns(time);
    figures.count = count;
    figures.instanceMatrix.needsUpdate = true;
    figures.instanceColor.needsUpdate = true;
    const hint = document.getElementById("neighbor");
    const nearby = nearest?.p;
    const message = following
      ? ""
      : time < until
        ? notice
        : manual && nearby && !nearby.met
          ? nearby.name +
            " ・ " +
            (nearest.arrived
              ? nearby.greeting
              : match(plan, nearby) >= 0
                ? translate("正在前往新街景", "On my way!", "向かっています", "가는 중")
                : translate("希望相鄰擺放 ", "Together: ", "隣同士に ", "나란히 놓기 ") + nearby.wish)
          : "";
    setLabel(hint, message);
  }
  return {
    reset,
    update,
    celebrating(time) {
      return time < until;
    },
    request(row, plan) {
      const p = people[row],
        v = visitPoint(p, plan);
      return {
        name: p.name,
        wish: p.wish,
        greeting: p.greeting,
        visit: v,
        known: !!(bits & (1 << row)),
        friends: savedCount(bits),
      };
    },
  };
}
