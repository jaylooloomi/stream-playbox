import { Vector3, type Camera, type Object3D } from "three";
import { Derby, events } from "./story";
import { tr } from "./lang";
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
  const touch = matchMedia("(hover: none)").matches;
  help.innerHTML =
    tr("先點「敲鈴挑戰」") +
    "<br><b>" +
    tr("登頂光圈變金") +
    "</b>" +
    (touch ? tr("，點鈴") : tr("，點鈴或按空白鍵"));
  document.body.append(band, ...labels, help);
  const stand = document.createElement("section");
  stand.id = "support";
  stand.innerHTML =
    '<div></div><div><b></b><button id="backOne"></button><button id="backTwo"></button></div>';
  const [podium, ballot] = Array.from(stand.children) as HTMLElement[];
  const picks = Array.from(stand.querySelectorAll("button"));
  document.body.append(stand);
  let current: Derby;
  picks.forEach((pick, i) => {
    pick.onclick = () => {
      const pair = current.next ?? current;
      current.back(i ? pair.front : pair.rear);
    };
    labels[i].onclick = () => current.back(i ? current.front : current.rear);
  });
  const points = [new Vector3(), new Vector3()];
  const summit = new Vector3();
  const pixels = [new Vector3(NaN, NaN), new Vector3(NaN, NaN)];
  let elapsed = 0;
  function hide(node: HTMLElement, value: boolean) {
    if (node.hidden !== value) node.hidden = value;
  }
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
    if (help.hidden !== elapsed > 12) help.hidden = elapsed > 12;
    current = race;
    hide(stand, !enabled);
    if (enabled) {
      const leader = race.lastWinner;
      hide(podium, leader < 0);
      if (leader >= 0)
        write(
          podium,
          (race.winner >= 0 ? tr("本輪") : tr("上輪")) +
            "  ♛ " +
            names[leader] +
            "   ★" +
            tr`${race.wins[leader]} 勝` +
            (race.streaks[leader] > 1
              ? "   " + tr`${race.streaks[leader]} 連勝`
              : ""),
        );
      const pair = race.next ?? race;
      const choice = race.next ? race.nextSupport : race.support;
      hide(ballot, !race.open && !race.next);
      if (!ballot.hidden) {
        write(ballot.firstElementChild!, race.next ? tr("下場挺誰") : tr("挺誰"));
        for (let i = 0; i < 2; i++) {
          const id = i ? pair.front : pair.rear;
          const picked = choice === id;
          write(picks[i], i + 1 + " " + (picked ? "♥ " : "") + names[id]);
          if (picks[i].ariaPressed !== String(picked))
            picks[i].ariaPressed = String(picked);
        }
      }
    }
    hide(band, !enabled);
    const result = race.winner >= 0;

    for (let i = 0; i < 2; i++) {
      const tag = labels[i],
        id = i ? race.front : race.rear;
      hide(
        tag,
        !enabled || (result && (id !== race.winner || race.progress > 11)),
      );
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
      const record =
        race.streaks[id] >= 2
          ? "  " + tr`${race.streaks[id]}連勝`
          : race.wins[id]
            ? " ★" + race.wins[id]
            : "";
      tag.classList.toggle("backed", race.support === id);
      tag.classList.toggle("pickable", race.open);
      write(
        tag,
        (race.support === id ? "♥ " : "") +
          (result ? "★ " : race.revenge === id ? tr("復仇 ") : sign) +
          names[id] +
          record,
      );
    }
    if (!enabled) return;
    const [a, b] = points;
    if (!result && Math.abs(a.x - b.x) < 156 && Math.abs(a.y - b.y) < 34) {
      const upper = a.y < b.y ? a : b;
      upper.y = Math.min(a.y, b.y) - 34;
    }
    // Ease a climber's tag to the left as it nears the bell and flag.
    summit.set(3.11, 5, -2.87).project(camera);
    const flagX = ((summit.x + 1) * innerWidth) / 2;
    const flagY = ((1 - summit.y) * innerHeight) / 2;
    for (let i = 0; i < 2; i++) {
      const tag = labels[i];
      if (tag.hidden) continue;
      const near = Math.max(0, 1 - Math.abs(points[i].y - flagY) / 90);
      const clear = Math.min(
        points[i].x,
        flagX - (innerWidth < 701 ? 62 : 104),
      );
      points[i].x += (clear - points[i].x) * near * near * (3 - 2 * near);
      // Keep percentage anchoring in CSS. Do not ask Blink to parse a
      // new transform when subpixel motion lands on the same screen pixel.
      const edge = innerWidth < 701 ? 46 : 80;
      const x = Math.round(
        Math.min(innerWidth - edge, Math.max(edge, points[i].x)),
      );
      const y = Math.round(points[i].y);
      if (pixels[i].x === x && pixels[i].y === y) continue;
      pixels[i].set(x, y, 0);
      tag.style.transform = `translate(${x}px,${y}px)`;
    }
    const [theme, tension] = events[race.kind];
    const won = race.support === race.winner;
    const backed = result && race.support >= 0;
    write(
      title,
      "#" +
        race.round +
        "　" +
        (race.revenge >= 0 ? tr`${names[race.revenge]}復仇` : theme),
    );
    write(
      match,
      result
        ? "★ " + tr`${names[race.winner]} 先登頂`
        : names[race.rear] + "　vs　" + names[race.front],
    );
    write(
      caption,
      result
        ? backed
          ? won
            ? tr("♥ 你挺的贏了！")
            : tr`再戰！${names[race.support]}加油`
          : race.revenge >= 0
            ? race.winner === race.revenge
              ? tr("復仇成功！")
              : tr("衛冕成功！")
            : race.winner === race.rear
              ? tr("逆轉成功！")
              : tr("守住領先！")
        : race.progress < 1.8
          ? race.support >= 0
            ? "♥ " + names[race.support]
            : race.revenge >= 0
              ? theme
              : tr("你挺誰？")
          : race.progress < 5.9
            ? tension
            : tr("衝線！誰先到？"),
    );
    band.classList.toggle("won", result);
    band.classList.toggle("celebrate", backed && won);
    band.classList.toggle("rally", backed && !won);
  };
}
