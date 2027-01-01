import { build } from "vite";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("../games/dumpling/", import.meta.url));
const load = name => readFile(join(root, name), "utf8");
const result = await build({
  root,
  configFile: false,
  publicDir: false,
  base: "./",
  build: {
    write: false,
    modulePreload: false,
    assetsInlineLimit: () => true,
    rollupOptions: {
      input: join(root, "boot.js"),
      output: { inlineDynamicImports: true },
    },
  },
});
const [entry] = result.output;
if (result.output.length !== 1 || entry.type !== "chunk" || entry.imports.length)
  throw Error("Offline build must have one self-contained script");
const css = await load("ui.css");
const license = await load("../../node_modules/three/LICENSE");
const source = (await load("index.html")).replaceAll("%LOBBY%", "./");
const html = source
  .replace("<!doctype html>", () => `<!doctype html>\n<!-- three.js\n${license}\n-->`)
  .replace('<link rel="stylesheet" href="./ui.css" />', () => `<style>${css}</style>`)
  .replace('<script type="module" src="./boot.js"></script>', () =>
    `<script type="module">${entry.code.replace(/<\/script/gi, "<\\/script")}</script>`);
if (html.includes('src="./boot.js"') || !html.includes("<style>") || !html.includes("data:video/mp4"))
  throw Error("Offline assets missing");
const directory = fileURLToPath(new URL("../offline.local/", import.meta.url));
await mkdir(directory, { recursive: true });
await writeFile(join(directory, "dumpling.html"), html);
const revision = process.env.PLAYTEST_REVISION || "";
if (revision && !/^[0-9a-f]{40}$/.test(revision)) throw Error("Invalid playtest revision");
const review = await load("../../public/dumpling-review.html");
await writeFile(join(directory, "review.html"), review.replace(
  '<html lang="zh-Hant">',
  `<html lang="zh-Hant" data-offline="true" data-revision="${revision.slice(0, 10)}">`,
));
console.log("offline.local/dumpling.html", Buffer.byteLength(html), "bytes");
