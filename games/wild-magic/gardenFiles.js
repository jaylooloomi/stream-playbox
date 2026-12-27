import { decodeLayout } from "./habitats.js";
import { seedFrom } from "./seasons.js";

export function gardenFiles($, snapshot, load) {
  const input = $("gardenFile"),
    preview = $("gardenPreview"),
    confirm = $("loadGarden");
  let revision = 0;
  function clear() {
    revision++;
    confirm.hidden = true;
    confirm.onclick = null;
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
        "世界 " + data.world + " · " + sites.length + " 片地景";
      confirm.onclick = () => load(code, data.layout);
      confirm.hidden = false;
    } catch {
      if (request === revision)
        preview.textContent = "無法讀取，請選擇星露谷地下載的地景檔。";
    }
  };
  return () => {
    clear();
    $("gardenFiles").open = false;
    $("exportGarden").disabled = !snapshot().layout;
  };
}
