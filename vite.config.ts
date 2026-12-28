import { paperGames } from './src/portal/paperCatalog';
import { resolve } from 'path';
import { defineConfig } from 'vite';

export default defineConfig({
  worker: { format: 'es' },
  base: process.env.VITE_BASE_PATH || '/',
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      input: {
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
