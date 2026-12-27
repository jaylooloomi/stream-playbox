import * as T from "three";
import preview from "../../docs/dumpling-preview.mp4?url";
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
    link.textContent = "下載 24 秒預覽";
  }
  const message = document.querySelector("#graphics");
  message.hidden = false;
  message.querySelector("span").textContent =
    "無法啟動 3D 場景，可觀看預覽或重新載入。";
  message.querySelector("div").hidden = false;
}
export const renderer = createRenderer();

if (renderer)
  import("./table.js").then(({ setupTable }) => setupTable()).catch((error) => {
    console.error(error);
    showFallback();
  });
