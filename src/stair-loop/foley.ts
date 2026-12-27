import type { Summit } from "./summit";

export type Strike = "perfect" | "early" | "late" | "miss";
export function verdict({ zone, offset }: Summit["history"][number]): Strike {
  return zone === "miss"
    ? "miss"
    : zone === "perfect"
      ? "perfect"
      : offset! > 0
        ? "early"
        : "late";
}

// Distinct, non-pitched contact sounds. Noise is local to the sound bank so
// enabling audio never advances the race or stunt random sequence.
const length = { step: 0.072, up: 0.055, ice: 0.32, jump: 0.15, land: 0.14 };
type Contact = keyof typeof length;
function sample(ctx: AudioContext, kind: Contact) {
  const seconds = length[kind];
  const buffer = ctx.createBuffer(
    1,
    Math.round(ctx.sampleRate * seconds),
    ctx.sampleRate,
  );
  const wave = buffer.getChannelData(0);
  let state = 31,
    low = 0,
    mid = 0;
  for (let i = 0; i < wave.length; i++) {
    const t = i / ctx.sampleRate,
      p = i / wave.length;
    state = (1664525 * state + 1013904223) >>> 0;
    const noise = state / 2147483648 - 1;
    low += 0.039 * (noise - low);
    mid += 0.32 * (noise - mid);
    const air = mid - low;
    const thud = Math.sin(
      2 * Math.PI * t * (kind === "land" ? 139 - 44 * p : 288 - 91 * p),
    );
    const hiss = kind === "ice" || kind === "jump";
    const envelope = hiss
      ? Math.sin(p * Math.PI) ** 2
      : Math.min(1, t * 1000) * (1 - p) ** 3;
    wave[i] =
      envelope *
      (hiss
        ? air * (0.65 + 0.24 * Math.sin(t * 91))
        : kind === "up"
          ? air
          : thud * 0.55 + air * 0.55 + low);
  }
  return buffer;
}
// An AudioBufferSourceNode is single-use. Keep the samples and mixers
// alive instead of connecting a separate gain to the output on every footfall.
const volume = { step: 0.14, up: 0.05, ice: 0.055, jump: 0.084, land: 0.15 };
export class Foley {
  private bank = new Map<
    Contact,
    { sound: AudioBuffer; lead: GainNode; crowd: GainNode }
  >();
  constructor(private ctx: AudioContext) {
    const channel = (level: number) => {
      const gain = ctx.createGain();
      gain.gain.value = level;
      gain.connect(ctx.destination);
      return gain;
    };
    for (const kind of Object.keys(length) as Contact[]) {
      this.bank.set(kind, {
        sound: sample(ctx, kind),
        lead: channel(volume[kind]),
        crowd: channel(volume[kind] * 0.115),
      });
    }
  }
  contact(kind: Contact, id: number, focus: boolean, step: number) {
    const { sound, lead, crowd } = this.bank.get(kind)!;
    const source = this.ctx.createBufferSource();
    source.buffer = sound;
    source.playbackRate.value =
      0.89 + ((id * 7 + step * 3) % 13) * 0.018 + (focus ? 0.07 : 0);
    source.connect(focus ? lead : crowd);
    source.start(this.ctx.currentTime);
  }
}
export function ring(
  ctx: AudioContext,
  kind: Strike,
  streak: number,
  final: boolean,
) {
  const hit = kind !== "miss";
  const pitch =
    kind === "early" ? 790 : kind === "late" ? 674 : hit ? 905 : 164;
  const now = ctx.currentTime;
  const decay = hit ? (final ? 1.04 : kind === "perfect" ? 0.63 : 0.32) : 0.16;
  for (const ratio of hit ? [1, 2.43, 3.87, 5.2] : [1, 1.49]) {
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = pitch * ratio * (1 + 0.002 * streak);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(
      (0.092 + 0.003 * streak) / ratio,
      now + 0.002,
    );
    gain.gain.exponentialRampToValueAtTime(
      0.00005,
      now + decay / Math.sqrt(ratio),
    );
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + decay + 0.01);
  }
}
