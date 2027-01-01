import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const result = await build({
  configFile: false,
  publicDir: false,
  build: {
    target: "es2022",
    write: false,
    lib: {
      entry: "src/luge/main.ts",
      name: "CoastRush",
      formats: ["iife"],
    },
  },
});
const chunks = [result].flat().flatMap(bundle => bundle.output);
if (chunks.length !== 1 || chunks[0].type !== "chunk")
  throw Error("Offline build must produce one JavaScript bundle");
const html = (await readFile("games/luge/index.html", "utf8")).replaceAll("%LOBBY%", "./");
const license = await readFile("node_modules/three/LICENSE", "utf8");
const tags = [];
for (const key of "ABCDEF") {
  const mp3 = await readFile(`public/luge/audio/${key}.mp3`);
  tags.push(`<script id="audio-${key}" type="application/octet-stream">data:audio/mpeg;base64,${mp3.toString("base64")}</script>`);
}
const entry = html.match(/<script type="module">\s*import\("\/src\/luge\/main\.ts"\)[^<]*<\/script>/)?.[0];
if (!entry) throw Error("Missing game entry");
const code = chunks[0].code.replace(/<\/script/gi, "<\\/script");
const output = html.replace(entry, () =>
  `<!-- Three.js\n${license} -->\n${tags.join("\n")}\n<script>try {\n${code}\nstartup.remove();\n} catch (error) { launchFailed(error); }</script>`);
await mkdir(".local-d1", {recursive: true});
await writeFile(".local-d1/Coast-Rush.html", output);
console.log("Offline game saved to .local-d1/Coast-Rush.html");
