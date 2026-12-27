// 從 owner_woman.glb 切出右前臂與五指骨架，存成 cat-bank 專用的小模型。
// 用法：先 npm run dev，再 node tools/cat-bank-hand/cut.mjs http://localhost:5173
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] ?? 'http://localhost:5173';
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${base}/games/cat-bank/`);
const data = await page.evaluate(async () => {
  const [{ RealisticAssetLoader }, { HandActor }, { GLTFExporter }] = await Promise.all([
    import('/src/skins/cat/assetLoader.ts'),
    import('/src/cat-bank/actors.ts'),
    import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js'),
  ]);
  const loader = new RealisticAssetLoader();
  await loader.init();
  const { scene } = await loader.loadGLB('/assets/models/owner_woman.glb');
  new HandActor(scene);
  scene.traverse((o) => {
    if (o.isMesh && !o.isSkinnedMesh) o.userData.drop = true;
  });
  const drop = [];
  scene.traverse((o) => o.userData.drop && drop.push(o));
  drop.forEach((o) => o.removeFromParent());
  scene.removeFromParent();
  const out = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 1024 });
  let s = '';
  for (const b of new Uint8Array(out)) s += String.fromCharCode(b);
  return btoa(s);
});
writeFileSync('public/assets/models/cat_bank_hand.glb', Buffer.from(data, 'base64'));
await browser.close();
