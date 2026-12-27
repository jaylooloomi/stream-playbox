import { Vector3, type Camera, type Object3D } from "three";
import { Derby, events } from "./story";
import "./broadcast.css";

export function broadcast(names: readonly string[]) {
  const band = document.createElement("div");
  band.id = "derby";
  band.innerHTML = "<strong></strong><b></b><span></span>";
  const [title, match, caption] = Array.from(band.children);
  const labels = ["coral", "ocean"].map((t) => {
    const tag = document.createElement("div");
    tag.className = "runner " + t;
    return tag;
  });
  const help = document.createElement("div");
  help.id = "ringGuide";
  help.innerHTML = "先點「敲鈴挑戰」<br><b>登頂光圈變金</b>，點鈴或按空白鍵";
  document.body.append(band, ...labels, help);
  const points = [new Vector3(), new Vector3()];
  let elapsed = 0;
  function write(node: Element, value: string) {
    if (node.textContent !== value) node.textContent = value;
  }
  return (
    race: Derby,
    team: { root: Object3D }[],
    camera: Camera,
    enabled: boolean,
    dt: number,
  ) => {
    elapsed += dt;
    help.hidden = elapsed > 12;
    band.hidden = !enabled;
    const result = race.winner >= 0;
    const ids = [race.rear, race.front];
    for (let i = 0; i < 2; i++) {
      const tag = labels[i],
        id = ids[i];
      tag.hidden =
        !enabled || (result && (id !== race.winner || race.progress > 11));
      if (tag.hidden) continue;
      const point = points[i].copy(team[id].root.position);
      point.y += 1.53;
      point.project(camera);
      point.x = ((point.x + 1) * innerWidth) / 2;
      point.y = ((1 - point.y) * innerHeight) / 2;
      const key = race.progress > 1.8 && race.progress < 5;
      const sign = key
        ? [i === 1 ? "! " : "", i === 0 ? "↑ " : "", "≋ "][race.kind]
        : "";
      write(tag, (result ? "★ " : sign) + names[id]);
    }
    if (!enabled) return;
    const [a, b] = points;
    if (!result && Math.abs(a.x - b.x) < 74 && Math.abs(a.y - b.y) < 34) {
      const upper = a.y < b.y ? a : b;
      upper.y = Math.min(a.y, b.y) - 34;
    }
    labels.forEach((tag, i) => {
      const p = points[i];
      tag.style.transform =
        "translate(" +
        Math.round(p.x) +
        "px," +
        Math.round(p.y) +
        "px) translate(-50%,-100%)";
    });
    const [theme, tension] = events[race.kind];
    write(title, "#" + race.round + "　" + theme);
    write(
      match,
      result
        ? "★ " + names[race.winner] + " 先登頂"
        : names[race.rear] + "　vs　" + names[race.front],
    );
    write(
      caption,
      result
        ? race.winner === race.rear
          ? "逆轉成功！"
          : "守住領先！"
        : race.progress < 1.8
          ? "你挺誰？"
          : race.progress < 5.9
            ? tension
            : "衝線！誰先到？",
    );
    band.classList.toggle("won", result);
  };
}
