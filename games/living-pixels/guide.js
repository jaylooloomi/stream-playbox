import { bridges, sites } from "./routes.js";

import { t } from "./locale.js";
import { blooms } from "./festival.js";
export function setupGuide(snapshot, travel, startTour) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("guide"),
    port = $("port");
  const horizontal = (x) => 50 + x * 1.26 + "%";
  const vertical = (z) => 50 + z * 4.55 + "%";
  function locate(node, x, z) {
    node.style.left = horizontal(x);
    node.style.top = vertical(z);
  }
  for (const x of bridges) {
    const span = document.createElement("i");
    span.style.left = horizontal(x);
    $("channel").append(span);
  }
  function destination(x, z, name, label, style) {
    const button = document.createElement("button");
    button.className = style;
    button.textContent = name;
    button.setAttribute("aria-label", label);
    locate(button, x, z);
    button.onclick = () => {
      dialog.close();
      travel(x, z);
    };
    port.append(button);
    return button;
  }
  const choice = $("groveChoice");
  choice.setAttribute("aria-label", t("選擇要拜訪的樹", "Choose a tree", "訪ねる木を選択", "찾아갈 나무 선택"));
  $("visitTree").textContent = t("去看樹", "Visit tree", "木へ行く", "나무로");
  function selectedTree() {
    return snapshot().trees[Number(choice.value)].position;
  }
  choice.onchange = () => {
    const { x, z } = selectedTree();
    locate($("treeMarker"), x, z);
  };
  $("visitTree").onclick = () => {
    const { x, z } = selectedTree();
    dialog.close();
    travel(x, z);
  };
  function page(map) {
    $("mapPage").hidden = !map;
    $("tipsPage").hidden = map;
    $("mapTab").setAttribute("aria-pressed", String(map));
    $("tipsTab").setAttribute("aria-pressed", String(!map));
    if (!map) return;
    const { pos, lights, trees } = snapshot();
    $("groveVisit").hidden = $("treeMarker").hidden = !trees.length;
    choice.replaceChildren();
    trees.forEach(({ userData }, index) => {
      const bloom = blooms[userData.kind];
      const ending = index === trees.length - 1 ? " · " + bloom.event : "";
      choice.add(new Option(`${index + 1} · ${bloom.name}${ending}`, String(index)));
    });
    if (trees.length) {
      choice.selectedIndex = trees.length - 1;
      choice.onchange();
    }
    port.querySelectorAll("button").forEach((b) => b.remove());
    const marker = $("marker");
    locate(marker, pos.x, pos.z);
    // Keep the anchor at the actual position. Move only its diamond when
    // standing on a destination, leaving the checkmark or name readable.
    const closeTo = (point, dx, dz) =>
      Math.abs(pos.x - point.x) < dx && Math.abs(pos.z - point.z) < dz;
    const site = sites.find(point => closeTo(point, 8, 2.5));
    const nearby = site ?? lights.find(point => closeTo(point, 4.5, 2));
    let lift = 0;
    if (nearby) {
      const dz = pos.z - nearby.z;
      const side = Math.abs(dz) < 0.25 ? Math.sign(pos.z) : Math.sign(dz);
      // At the outer edge even the 180px landscape map has 32px of margin.
      lift = side * (site ? (Math.abs(pos.z) > 6 ? 25 : 31) : 23);
    }
    marker.style.setProperty("--lift", lift + "px");
    for (const site of sites)
      destination(site.x, site.z, site.name, site.name, "site");
    lights.forEach(({ x, z, on }, i) =>
      destination(
        x,
        z,
        on ? "✓" : "○",
        t("第", "Light ", "灯り ", "등불 ") + (i + 1) +
          t("盞燈，", ", ", "、", ", ") +
          (on ? t("已亮", "lit", "点灯済み", "켜짐") : t("未亮", "unlit", "未点灯", "꺼짐")),
        on ? "pin lit" : "pin",
      ),
    );
  }
  function open(map) {
    $("mix").hidden = true;
    page(map);
    dialog.showModal();
  }
  $("mapOpen").onclick = () => open(true);
  $("options").onclick = () => open(false);
  $("mapOpen").disabled = $("options").disabled = false;
  $("mapTab").onclick = () => page(true);
  $("tipsTab").onclick = () => page(false);
  $("closeGuide").onclick = () => dialog.close();
  $("watch").onclick = () => {
    dialog.close();
    startTour();
    document.body.classList.add("clean");
  };
  dialog.addEventListener("keydown", (e) => {
    if (e.code === "Space" && e.target instanceof HTMLButtonElement) {
      e.preventDefault();
      if (!e.repeat) e.target.click();
    }
  });
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        if (dialog.classList.contains("replaying")) $("returnJournal").click();
        else dialog.close();
      }
    }
  };
  return dialog;
}
