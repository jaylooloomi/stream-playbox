import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { library } from '../games/asmr/library.js'

// A single contact sheet keeps the full-size paintings off the library screen.
const cwd = fileURLToPath(new URL('../games/asmr/', import.meta.url))
const tiles = library.map((s) =>
  execFileSync(
    'ffmpeg',
    [
      '-loglevel',
      'error',
      '-i',
      existsSync(cwd + 'paintings/' + (s.id + 1) + '-hd.webp')
        ? 'paintings/' + (s.id + 1) + '-hd.webp'
        : 'paintings/' + (s.id + 1) + '.webp',
      '-vf',
      'scale=128:72:flags=lanczos',
      '-f',
      'rawvideo',
      '-pix_fmt',
      'rgb24',
      'pipe:1',
    ],
    { cwd },
  ),
)
execFileSync(
  'ffmpeg',
  [
    '-loglevel',
    'error',
    '-y',
    '-f',
    'rawvideo',
    '-s',
    '128x72',
    '-pixel_format',
    'rgb24',
    '-i',
    'pipe:0',
    '-vf',
    'tile=12x12',
    '-c:v',
    'libwebp',
    '-quality',
    '80',
    '-frames:v',
    '1',
    'thumbs.webp',
  ],
  { cwd, input: Buffer.concat(tiles) },
)
