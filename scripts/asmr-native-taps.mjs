// Build native playback fallback assets from the same cuts as Web Audio.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import {
  carving,
  carvingVariants,
  materials,
  food,
  gelVariants,
  pawVariants,
  tapVariants,
} from '../games/asmr/attacks.js'
const root = 'games/asmr'
mkdirSync(root + '/taps', { recursive: true })
const rate = 24000
for (const key of [
  ...Object.keys(carving),
  ...Object.keys(materials),
  ...Object.keys(food),
  'slime',
  'paw-pad',
]) {
  const bytes = execFileSync('ffmpeg', [
    '-v',
    'error',
    '-i',
    root + '/' + key + '.mp3',
    '-ac',
    '1',
    '-ar',
    String(rate),
    '-f',
    'f32le',
    '-',
  ])
  const raw = new Float32Array(bytes.buffer, bytes.byteOffset, bytes.length / 4)
  const buffer = {
    sampleRate: rate,
    numberOfChannels: 1,
    getChannelData: () => raw,
  }
  if (carving[key]) writeClips(key, carvingVariants(key, buffer), 6, raw)
  else if (key === 'slime') {
    for (const [phase, clips] of Object.entries(gelVariants(buffer)))
      writeClips(key + '-' + phase, clips, 4, raw)
  } else if (key === 'paw-pad') writeClips(key, pawVariants(buffer), 9, raw)
  else
    writeClips(
      key,
      tapVariants(key, buffer),
      (food[key] || materials[key]).length - 1,
      raw,
    )
}
function writeClips(key, clips, expected, raw) {
  if (clips.length !== expected) throw Error(key + ' ' + clips.length)
  clips.forEach(({ duration, offset, gain }, index) => {
    const start = Math.round(offset * rate)
    const length = Math.round(duration * rate)
    const data = Buffer.alloc(length * 2 + 44)
    data.write('RIFF')
    data.writeUInt32LE(data.length - 8, 4)
    data.write('WAVEfmt ', 8)
    data.writeUInt32LE(16, 16)
    data.writeUInt16LE(1, 20)
    data.writeUInt16LE(1, 22)
    data.writeUInt32LE(rate, 24)
    data.writeUInt32LE(rate * 2, 28)
    data.writeUInt16LE(2, 32)
    data.writeUInt16LE(16, 34)
    data.write('data', 36)
    data.writeUInt32LE(length * 2, 40)
    for (let i = 0; i < length; i++) {
      const fade = Math.min(
        1,
        i / (rate * 0.002),
        (length - 1 - i) / (length * 0.25),
      )
      data.writeInt16LE(
        Math.round(raw[start + i] * fade * gain * 32767),
        44 + 2 * i,
      )
    }
    writeFileSync(root + '/taps/' + key + '-' + index + '.wav', data)
  })
}
