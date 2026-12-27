// Build native playback fallback assets from the same cuts as Web Audio.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { materials, tapVariants } from '../games/asmr/attacks.js'
const root = 'games/asmr'
mkdirSync(root + '/taps', { recursive: true })
const rate = 24000
for (const key of Object.keys(materials)) {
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
  const clips = tapVariants(key, {
    sampleRate: rate,
    numberOfChannels: 1,
    getChannelData: () => raw,
  })
  if (clips.length !== 3) throw Error(key)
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
