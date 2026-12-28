import { list, tr } from "./lang.js";
import { decodeLayout, recipes } from "./habitats.js";
import { seedFrom } from "./seasons.js";

export function layoutTitles(sites) {
  const counts = new Map();
  for (const { id } of sites) counts.set(id, (counts.get(id) ?? 0) + 1);
  const titles = Array.from(
    counts,
    ([id, n]) => tr(recipes[id][1]) + (n > 1 ? " ×" + n : ""),
  );
  return list(titles);
}

export function gardenFiles($, snapshot, load) {
  const input = $("gardenFile"),
    preview = $("gardenPreview"),
    options = $("gardenOptions");
  let revision = 0;
  function clear() {
    revision++;
    options.hidden = true;
    $("visitGarden").onclick = $("loadGarden").onclick = null;
    preview.textContent = "";
    input.value = "";
  }
  $("exportGarden").onclick = () => {
    const { world, layout } = snapshot();
    if (!layout) return;
    const blob = new Blob(
      [JSON.stringify({ format: "wild-magic-1", world, layout })],
      { type: "application/json" },
    );
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "wild-magic-" + world + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
  $("chooseGarden").onclick = () => {
    clear();
    input.click();
  };
  input.onchange = async () => {
    const file = input.files[0];
    clear();
    if (!file) return;
    const request = revision;
    try {
      if (file.size > 2048) throw Error();
      const data = JSON.parse(await file.text());
      if (request !== revision) return;
      if (
        data?.format !== "wild-magic-1" ||
        typeof data.world !== "string" ||
        typeof data.layout !== "string"
      )
        throw Error();
      const code = seedFrom(data.world),
        sites = decodeLayout(data.layout);
      if (code === null || !sites) throw Error();
      preview.textContent =
        tr`世界 ${data.world}` +
        " · " +
        tr`${sites.length} 片地景` +
        "\n" +
        layoutTitles(sites);
      $("visitGarden").onclick = () => load(code, data.layout, false);
      $("loadGarden").onclick = () => load(code, data.layout, true);
      options.hidden = false;
    } catch {
      if (request === revision)
        preview.textContent = tr("無法讀取，請選擇夢幻谷地下載的地景檔。");
    }
  };
  return () => {
    clear();
    $("gardenFiles").open = false;
    $("exportGarden").disabled = !snapshot().layout;
  };
}
