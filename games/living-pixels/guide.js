import { bridges, sites } from "./routes.js";

import { t } from "./locale.js";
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
  function page(map) {
    $("mapPage").hidden = !map;
    $("tipsPage").hidden = map;
    $("mapTab").setAttribute("aria-pressed", String(map));
    $("tipsTab").setAttribute("aria-pressed", String(!map));
    if (!map) return;
    const { pos, lights } = snapshot();
    port.querySelectorAll("button").forEach((b) => b.remove());
    locate($("marker"), pos.x, pos.z);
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
