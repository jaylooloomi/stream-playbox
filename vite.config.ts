import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { paperGames } from './src/portal/paperCatalog';
import { resolve } from 'path';
import { defineConfig, type Plugin } from 'vite';
import { lobbyUrl } from './src/shared/lobby';

/** Every page remembers its own errors and links to /report/ (public/report.js). */
function reportScript(): Plugin {
  let base = '/';
  return {
    name: 'report-script',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler: (_, ctx) => [
        {
          tag: 'script',
          attrs: { async: ctx.path.startsWith('/games/paper-') || ctx.path.includes('/wizard-chess/'), src: `${base}report.js`, 'data-build': (process.env.GITHUB_SHA ?? 'local').slice(0, 8) },
          injectTo: 'head-prepend',
        },
      ],
    },
  };
}

let siteBase = '/';

export default defineConfig({
  plugins: [reportScript(), {
    name: 'lobby-url',
    configResolved(config) { siteBase = config.base; },
    transformIndexHtml: { order: 'pre', handler: (html) => html.replaceAll('%LOBBY%', lobbyUrl(siteBase)) },
  }, {
    name: 'paper-offline-index',
    apply: 'build',
    enforce: 'post',
    writeBundle(options, bundle) {
      // Follow the actual hashed chunks, including the lazy reader and its CSS.
      const shared = new Set<string>(['paper-tales/', 'paper/mark.svg','paper/manifest.webmanifest']);
      const visit = (name: string) => {
        if (shared.has(name)) return;
        shared.add(name);
        const item = bundle[name];
        if (item?.type !== 'chunk') return;
        item.imports.forEach(visit);
        item.dynamicImports.forEach(visit);
        item.viteMetadata?.importedCss.forEach(visit);
      };
      const dir = options.dir!;
      const pages = ['index.html', 'paper-tales/index.html', ...paperGames.map(game => game.route + 'index.html')];
      for (const file of pages) {
        const html = readFileSync(resolve(dir, file), 'utf8');
        for (const [, asset] of html.matchAll(/(?:src|href)="[^"]*?(assets\/[^"]+\.(?:css|js))"/g)) visit(asset);
      }
      for (const folder of ['paper', 'paper/art']) {
        for (const file of readdirSync(resolve(dir, folder))) {
          if (file.endsWith('.webp')) shared.add(folder + '/' + file);
        }
      }
      // Keep the old array available to books opened before the upgrade.
      writeFileSync(resolve(dir, 'paper-offline.json'), JSON.stringify([...shared]));
      const routes = paperGames.map(game => game.route);
      const entries = new Set(['', ...routes, ...shared]);
      for (const folder of ['paper/night', 'paper/leads', 'paper/voice']) {
        for (const name of readdirSync(resolve(dir, folder), { recursive: true, encoding: 'utf8' })) {
          if (/\.(bin|json)$/.test(name)) entries.add(folder + '/' + name.replaceAll('\\', '/'));
        }
      }
      const files = Object.fromEntries([...entries].map(path => {
        const data = readFileSync(resolve(dir, path || '.', !path || path.endsWith('/') ? 'index.html' : ''));
        return [path, [createHash('sha256').update(data).digest('hex'), data.length]];
      }));
      writeFileSync(resolve(dir, 'paper-revisions.json'), JSON.stringify({ routes, shared: [...shared], files }));
    },
  }],
  worker: { format: 'es' },
  base: process.env.VITE_BASE_PATH || '/',
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      input: {
        tales: resolve(__dirname, 'paper-tales/index.html'),
        report: resolve(__dirname, 'report/index.html'),
        crush: resolve(__dirname, 'games/crush/index.html'),
        dumpling: resolve(__dirname, 'games/dumpling/index.html'),
        asmr: resolve(__dirname, 'games/asmr/index.html'),
        livingPixels: resolve(__dirname, 'games/living-pixels/index.html'),
        ...Object.fromEntries(paperGames.map(game => [game.id, resolve(__dirname, game.route, 'index.html')])),
        portal: resolve(__dirname, 'index.html'),
        pawtyCrasher: resolve(__dirname, 'games/pawty-crasher/index.html'),
        snackSneak: resolve(__dirname, 'games/snack-sneak/index.html'),
        fruitSlice: resolve(__dirname, 'games/fruit-slice/index.html'),
        mrtDash: resolve(__dirname, 'games/mrt-dash/index.html'),
        bubbleRush: resolve(__dirname, 'games/bubble-rush/index.html'),
        inkDrop: resolve(__dirname, 'games/ink-drop/index.html'),
        catBank: resolve(__dirname, 'games/cat-bank/index.html'),
        ringSort: resolve(__dirname, 'games/ring-sort/index.html'),
        stairLoop: resolve(__dirname, 'games/stair-loop/index.html'),
        peachStudio: resolve(__dirname, 'games/peach-studio/index.html'),
        grainAsmr: resolve(__dirname, 'games/grain-asmr/index.html'),
        luge: resolve(__dirname, 'games/luge/index.html'),
        beadPen: resolve(__dirname, 'games/bead-pen/index.html'),
        stairDrop: resolve(__dirname, 'games/stair-drop/index.html'),
        wildMagic: resolve(__dirname, 'games/wild-magic/index.html'),
        sugarSand: resolve(__dirname, 'games/sugar-sand/index.html'),
        marbleLoop: resolve(__dirname, 'games/marble-loop/index.html'),
        duskwoodLanding: resolve(__dirname, 'duskwood/index.html'),
        duskwood: resolve(__dirname, 'games/duskwood/index.html'),
        bulls: resolve(__dirname, 'games/1a2b/index.html'),
        sliceParade: resolve(__dirname, 'games/slice-parade/index.html'),
        tsmcLive: resolve(__dirname, 'games/tsmc-live/index.html'),
        wizardChessLanding: resolve(__dirname, 'wizard-chess/index.html'),
        wizardChess: resolve(__dirname, 'games/wizard-chess/index.html'),
        spinArena: resolve(__dirname, 'games/spin-arena/index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three';
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
