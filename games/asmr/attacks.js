// Onsets (milliseconds) in the original eight-second foley files. Stop
// before the next stroke, keeping a little pre-roll for a soft attack.
export const materials = {
  wheel: [76, 369, 1869, 3429],
  keys: [85, 86, 1686, 5936, 1336],
  click: [80, 220, 1490, 5430, 2220],
  glass: [130, 845, 1465, 2125],
  wood: [110, 165, 475, 1095],
  fx25: [165, 675, 945, 1215],
  metal: [175, 483, 815, 1735],
  fx26: [112, 285, 585, 1445],
  fx27: [188, 305, 655, 955],
  fx28: [85, 225, 485, 735],
  fx29: [175, 355, 705, 985],
}
// Window lengths and distinct bite/sip positions in ms. Each onset sits
// shortly before an energy peak, leaving room for a gentle attack.
export const food = {
  fx38: [340, 6810, 3110, 410, 5830],
  ice: [240, 2650, 4630, 3310, 810],
  fx39: [260, 2270, 3910, 1590, 750],
  fx40: [390, 1770, 7210, 4910, 950],
  fx41: [300, 2310, 4130, 6130, 7050],
  fx42: [310, 370, 990, 3350, 2250],
  fx43: [480, 3670, 1730, 2550, 690],
  soda: [280, 390, 4210, 1650, 3570],
}
// Six separated leading edges per carving bed, in milliseconds.
export const carving = {
  sand: [154, 2010, 1040, 2800, 460, 5140, 3710],
  fx44: [116, 740, 3770, 6240, 2160, 7020, 5300],
  fx46: [132, 5040, 1240, 780, 4050, 2000, 5690],
  fx47: [184, 690, 2180, 4170, 7020, 6250, 1180],
}
export function carvingVariants(key, buffer) {
  return carving[key] ? excerpts(carving[key], buffer) : []
}
export function carvingStrength(amount) {
  return 0.32 + (0.68 * amount) / (amount + 8)
}
// Lower thuds, tacky crackle and bright snaps from slime.mp3.
const gel = {
  press: [158, 700, 3350, 3540, 4000],
  stretch: [130, 1000, 1650, 5340, 5980],
  release: [124, 1330, 2010, 3800, 6720],
}
export function gelVariants(buffer) {
  return Object.fromEntries(
    Object.entries(gel).map(([phase, entry]) => [
      phase,
      excerpts(entry, buffer),
    ]),
  )
}
export function tapVariants(key, buffer) {
  const entry = materials[key] || food[key]
  if (!entry) return []
  return excerpts(entry, buffer)
}
function excerpts(entry, buffer) {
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

export const pawAttacks = [
  0.929, 1.691, 2.163, 3.454, 3.894, 5.236, 6.399, 7.587, 8.881,
]

export function pawVariants(buffer) {
  return excerpts(
    [210, ...pawAttacks.map((t) => Math.round(t * 1000) + 9)],
    buffer,
  )
}
