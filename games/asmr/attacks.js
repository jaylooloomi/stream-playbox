// Onsets (milliseconds) in the original eight-second foley files. Stop
// before the next stroke, keeping a little pre-roll for a soft attack.
export const materials = {
  glass: [130, 845, 1465, 2125],
  wood: [110, 165, 475, 1095],
  fx25: [165, 675, 945, 1215],
  metal: [175, 483, 815, 1735],
  fx26: [112, 285, 585, 1445],
  fx27: [188, 305, 655, 955],
  fx28: [85, 225, 485, 735],
  fx29: [175, 355, 705, 985],
}
export function tapVariants(key, buffer) {
  const entry = materials[key]
  if (!entry) return []
  const [length, ...onsets] = entry
  const rate = buffer.sampleRate
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
    buffer.getChannelData(i),
  )
  return onsets
    .map((ms) => {
      const start = Math.round(((ms - 9) * rate) / 1000)
      const frames = Math.round((rate * length) / 1000)
      const attack = Math.round(rate * 0.065)
      let peak = 0,
        power = 0
      for (const data of channels) {
        for (let i = 0; i < frames; i++) {
          const x = data[start + i]
          if (i < attack) power += x * x
          peak = Math.max(peak, Math.abs(x))
        }
      }
      const rms = Math.sqrt(power / (channels.length * attack))
      return {
        offset: start / rate,
        duration: frames / rate,
        gain: Math.min(0.9, 0.42 / peak, 0.065 / rms),
        rms,
      }
    })
    .filter((v) => v.rms > 0.003 && Number.isFinite(v.gain))
}
