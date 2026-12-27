// Rebuild committed web textures from the original atlases with Node + FFmpeg.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { library } from '../games/asmr/library.js'
const cwd = fileURLToPath(new URL('../games/asmr/', import.meta.url))
mkdirSync(new URL('../games/asmr/paintings/', import.meta.url), {
  recursive: true,
})
for (const { id } of library) {
  // Standalone paintings for the opening and the canal replace the original tiles.
  if (id === 0 || id === 18) continue
  const [url, index, n] = frame(id)
  const x = index % n,
    y = Math.floor(index / n)
  // Skip the painted border between cells. Round dimensions to even pixels.
  const crop = `crop=trunc(iw/${n}/2)*2-6:trunc(ih/${n}/2)*2-6:iw*${x}/${n}+3:ih*${y}/${n}+3`
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-y',
      '-i',
      url,
      '-vf',
      crop,
      '-c:v',
      'libwebp',
      '-quality',
      '93',
      '-compression_level',
      '5',
      'paintings/' + (id + 1) + '.webp',
    ],
    { cwd },
  )
}
export function frame(id) {
  if (id >= 105 && id <= 112)
    return [id < 109 ? 'vistaLake0.png' : 'vistaLake1.png', (id - 105) % 4, 2]
  const set = [17, 42, 65, 89, 113, 138].findIndex((end) => id < end)
  const offset = id - [0, 17, 42, 65, 89, 113][set]
  const index =
    set === 1
      ? [
          5, 18, 4, 6, 15, 3, 16, 23, 7, 11, 2, 0, 1, 8, 9, 10, 12, 13, 14, 17,
          19, 20, 21, 22, 24,
        ][offset]
      : offset
  if (id === 0 || set < 0) return ['world.png', id === 0 ? 2 : id - 138 + 3, 3]
  return ['vista' + set + '.png', index, 5]
}
