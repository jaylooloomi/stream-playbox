import * as T from "three";
import { languagePicker } from "../../src/i18n/tr.ts";
import { localize, tr } from "./lang.js";
import preview from "../../docs/dumpling-preview.mp4?url";
localize();
// 離線單檔版沒有大廳可回
if (location.protocol === "file:") document.getElementById("toLobby")?.remove();
document.querySelector("#controls").append(languagePicker());
function createRenderer() {
  try {
    return new T.WebGLRenderer({ antialias: false });
  } catch {
    showFallback();
    return null;
  }
}
export function showFallback() {
  const link = document.querySelector("#preview");
  link.href = preview;
  if (location.protocol === "file:") {
    link.download = "dumpling-preview.mp4";
    link.textContent = tr("下載 24 秒預覽");
  }
  const message = document.querySelector("#graphics");
  message.hidden = false;
  message.querySelector("span").textContent =
    tr("無法啟動 3D 場景，可觀看預覽或重新載入。");
  message.querySelector("div").hidden = false;
}
export const renderer = createRenderer();

if (renderer)
  import("./table.js").then(({ setupTable }) => setupTable()).catch((error) => {
    console.error(error);
    showFallback();
  });
