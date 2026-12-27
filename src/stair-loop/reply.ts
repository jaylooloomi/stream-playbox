import { MathUtils, Matrix4, type Group, type Mesh } from "three";
import { hinge } from "./motion";
import type { Strike } from "./foley";
import "./reply.css";
type Dancer = {
  id: number;
  lastTime: number;
  root: Group;
  body: Group;
  feet: Mesh[];
  wings: Mesh[];
};
const planted = new Matrix4(),
  inverse = new Matrix4();
// Bend the torso over feet that stay exactly where the walk cycle put them,
// so a reaction can be large without sliding toes or moving a footfall.
function bend(b: Dancer, lean: number, turn: number, stretch: number) {
  b.body.updateMatrix();
  planted.copy(b.body.matrix);
  const wide = 1 / Math.sqrt(stretch);
  b.body.rotation.x += lean;
  b.body.rotation.y += turn;
  b.body.scale.x *= wide;
  b.body.scale.y *= stretch;
  b.body.scale.z *= wide;
  b.body.updateMatrix();
  planted.premultiply(inverse.copy(b.body.matrix).invert());
  for (const foot of b.feet) {
    foot.position.applyMatrix4(planted);
    foot.rotation.x -= lean;
    foot.scale.x /= wide;
    foot.scale.y /= stretch;
    foot.scale.z /= wide;
  }
}
export class Reply {
  kind: Strike = "miss";
  age = 2;
  streak = 0;
  final = false;
  recovered = false;
  private flare = document.createElement("div");
  constructor() {
    this.flare.id = "chime";
    this.flare.hidden = true;
    this.flare.ariaHidden = "true";
    document.body.append(this.flare);
  }
  private slump = false;
  reset(team: Dancer[], bell: Group) {
    this.age = 2;
    this.slump = false;
    this.rest(team, bell);
  }
  private rest(team: Dancer[], bell: Group) {
    this.flare.hidden = true;
    bell.rotation.z = 0;
    for (const b of team) b.body.position.y = 0;
  }
  strike(kind: Strike, streak: number, final: boolean, target: HTMLElement) {
    this.kind = kind;
    this.age = 0;
    this.streak = streak;
    this.final = final;
    this.slump = kind === "miss";
    this.recovered = target.dataset.rescue === "true" && kind !== "miss";
    this.flare.classList.toggle("recovered", this.recovered);
    this.flare.hidden = false;
    this.flare.dataset.kind = kind;
    this.flare.style.transform = target.style.transform;
  }
  track(target: HTMLElement) {
    if (!this.flare.hidden) this.flare.style.transform = target.style.transform;
  }
  pose(team: Dancer[], bell: Group, reduced: boolean) {
    const { age, kind, streak } = this;
    // A missed bell deflates the whole team until the next one is answered.
    const waiting =
      kind === "miss" && this.slump && !this.final
        ? MathUtils.smoothstep(age, 0.3, 0.6)
        : 0;
    const length = this.final ? 1.5 : 0.78;
    if (age >= length) {
      if (!this.flare.hidden) this.rest(team, bell);
      if (waiting)
        for (const b of team) if (b.root.visible) bend(b, 0.12, 0, 0.88);
      return;
    }
    const perfect = kind === "perfect",
      missed = kind === "miss";
    const direction = kind === "early" ? -1 : 1;
    const swing = perfect
      ? 1.24
      : missed
        ? 0.11
        : kind === "early"
          ? 0.82
          : 0.57;
    const scale = reduced ? 0.24 : 1;
    bell.rotation.z =
      direction *
      swing *
      Math.cos(age * (missed ? 8 : 16)) *
      Math.max(0, 1 - age / length) ** 2 *
      scale;
    this.flare.style.opacity = String(Math.min(1, 2.5 * (1 - age / length)));
    this.flare.style.setProperty(
      "--pulse",
      String(1 + scale * Math.min(0.6, age * 1.5) * (this.final ? 1.5 : 1)),
    );
    // The last cheer climbs from whoever is lowest, who answers at once.
    let lowest = 10;
    for (const b of team)
      if (b.root.visible) lowest = Math.min(lowest, b.lastTime);
    for (const b of team) {
      if (!b.root.visible) continue;
      // A growing streak brings both flippers and the heel accent onto the
      // same pulse. The challenge clock and landing positions never change.
      const delay =
        this.final && !missed
          ? 0.052 * (Math.min(10, b.lastTime) - lowest)
          : (b.id % 4) * 0.046 * Math.max(0, 1 - streak / 5);
      if (waiting) bend(b, 0.12 * waiting, 0, 1 - 0.12 * waiting);
      if (age < delay) continue;
      const t = age - delay;
      const accent = Math.max(0, 1 - t / (this.final ? 0.95 : 0.56));
      const kick = scale * accent * (0.56 + 0.44 * Math.cos(t * 19));
      // Keep one planted foot and the landing sound on the real tread.
      // Only add vertical motion while the runner is in flight.
      const flight =
        b.lastTime < 10 ? Math.max(0, ((b.lastTime % 1) - 0.24) / 0.76) : 0;
      b.body.position.y = missed
        ? 0
        : (perfect ? 0.12 : 0.055) * kick * 4 * flight * (1 - flight);
      if (!accent) continue;
      // Hold the pose for a moment, then settle: a decaying oscillation here
      // reads as noise from behind, where most of the team is seen.
      const hold = scale * MathUtils.smoothstep(accent, 0, 0.72);
      bend(
        b,
        hold *
          (perfect ? -0.06 : missed ? 0.16 : kind === "early" ? 0.34 : -0.4),
        missed ? hold * 0.5 * Math.sin(t * 21) : 0,
        1 + hold * (perfect ? 0.2 : missed ? -0.26 : 0),
      );
      for (let i = 0; i < 2; i++) {
        const sign = i ? 1 : -1;
        const reach = perfect ? 0.95 : missed ? 0.08 : 0.8;
        const wing = b.wings[i],
          foot = b.feet[i];
        wing.rotation.z += (sign * reach - wing.rotation.z) * hold;
        // Swing along the stairs too: most of the team is seen side-on.
        const swing = perfect
          ? -2.35
          : missed
            ? 0
            : kind === "early"
              ? -1.25
              : 1.3;
        wing.rotation.x += (swing - wing.rotation.x) * hold;
        hinge(wing, sign);
        if (
          b.lastTime < 10 &&
          (i === Math.floor(b.lastTime) % 2 || flight > 0)
        ) {
          foot.position.y +=
            kick *
            (missed
              ? 0.01
              : perfect
                ? 0.07
                : sign === direction
                  ? 0.14
                  : 0.012);
          foot.position.z +=
            kick * (missed ? -0.04 : perfect ? 0.064 : direction * 0.08);
        }
      }
    }
  }
}
