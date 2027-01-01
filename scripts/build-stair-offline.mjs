import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";

// Isolate the review copy from the multi-page site and its deploy directory.
const { output } = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: "es2022",
    assetsInlineLimit: Infinity,
    rollupOptions: {
      input: "src/stair-loop/main.ts",
      output: { inlineDynamicImports: true },
    },
  },
});
const script = output.find((file) => file.type === "chunk");
const sheet = output.find((file) => file.fileName.endsWith(".css"));
if (!script || !sheet || output.length !== 2 || script.imports.length) {
  throw Error("Review build must contain only one script and one stylesheet");
}
const template = (await readFile("games/stair-loop/index.html", "utf8")).replaceAll("%LOBBY%", "./");
const license = await readFile("node_modules/three/LICENSE", "utf8");
const tag = '<script type="module" src="/src/stair-loop/main.ts"></script>';
if (!template.includes(tag)) throw Error("Stair Loop entry point changed");
const html = template
  .replace("</title>", () => `</title>\n<style>${sheet.source}</style>`)
  .replace(
    tag,
    () =>
      `<!-- Three.js\n${license}\n-->\n<script type="module">${script.code.replace(/<\/script/gi, "<\\/script")}</script>`,
  );
const dir = "artifacts/stair-loop";
await mkdir(dir, { recursive: true });
await writeFile(`${dir}/Stair-Loop.html`, html);
console.log(`Saved ${dir}/Stair-Loop.html (${Buffer.byteLength(html)} bytes)`);
