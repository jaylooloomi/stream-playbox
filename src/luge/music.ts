import { tr } from "./lang";
export const playlist = [
  ["C", "夕照巡航", "合成器浪潮"],
  ["A", "浪花公路", "衝浪搖滾"],
  ["B", "逆風超車", "鼓打貝斯"],
  ["D", "彎道派對", "爵士放克"],
  ["E", "雪嶺決戰", "管弦電音"],
] as const;

type Playing = {
  source: AudioBufferSourceNode;
  gain: GainNode;
  started: number;
};
const crossfade = 0.18;
export class Soundtrack {
  private music: GainNode;
  private ocean: GainNode;
  private active?: Playing;
  private serial = 0;

  private alive = true;
  private ending = false;
  private levels = [0.48, 0.36];
  private cache = new Map<string, Promise<AudioBuffer>>();
  constructor(
    private ctx: AudioContext,
    private warn: (text: string) => void,
  ) {
    this.music = ctx.createGain();
    this.ocean = ctx.createGain();
    this.music.connect(ctx.destination);
    this.ocean.connect(ctx.destination);
    this.apply();
    void this.load("F")
      .then((b) => {
        this.play(b, this.ocean);
      })
      .catch(() => warn(tr("海岸環境聲載入失敗")));
  }
  private load(key: string) {
    const cached = this.cache.get(key);
    if (cached) return cached;
    const url =
      document.getElementById("audio-" + key)?.textContent ||
      import.meta.env.BASE_URL + "luge/audio/" + key + ".mp3";
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) throw Error(String(response.status));
        return response.arrayBuffer();
      })
      .then((bytes) => this.ctx.decodeAudioData(bytes));
    this.cache.set(key, request);
    // A decoded track is about 18 MB. Retain only the two latest music buffers.
    const musicKeys = [...this.cache.keys()].filter((k) => k !== "F");
    if (musicKeys.length > 2) this.cache.delete(musicKeys[0]);
    return request;
  }
  private play(buffer: AudioBuffer, bus: GainNode) {
    const source = this.ctx.createBufferSource(),
      gain = this.ctx.createGain();
    source.buffer = buffer;
    source.loop = true;
    source.connect(gain).connect(bus);
    const now = this.ctx.currentTime;
    // Matching time constants keep the sum of the mix weights stable.
    // A second target continues from the current value even mid-transition.
    gain.gain.setValueAtTime(0, now).setTargetAtTime(1, now, crossfade);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start();
    return { source, gain, started: now };
  }
  async switchTo(index: number) {
    const key = playlist[index][0],
      id = ++this.serial;
    try {
      const buffer = await this.load(key);
      if (id !== this.serial) return;
      const old = this.active;
      this.active = this.play(buffer, this.music);
      this.rate = 1;
      if (old) {
        const now = this.active.started;
        old.gain.gain.setTargetAtTime(0, now, crossfade);
        old.source.stop(now + 10 * crossfade);
      }
    } catch {
      this.cache.delete(key);
      if (id === this.serial) this.warn(tr("配樂載入失敗，請重新選曲"));
    }
  }
  level(music: number, ocean: number) {
    this.levels = [music, ocean];
    this.apply();
  }
  // Gradual tempo rise, independent of the volume sliders.
  private rate = 1;
  approach(progress: number) {
    const target = 1 + 0.065 * progress * progress;
    if (!this.active || target === this.rate) return;
    this.rate = target;
    this.active?.source.playbackRate.setTargetAtTime(
      target,
      this.ctx.currentTime,
      0.32,
    );
  }
  state(audible: boolean, ending: boolean) {
    if (this.alive === audible && this.ending === ending) return;
    this.alive = audible;
    this.ending = ending;
    this.apply();
  }
  private apply() {
    const now = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(
      this.alive ? this.levels[0] * (this.ending ? 0.48 : 1) : 0,
      now,
      0.09,
    );
    this.ocean.gain.setTargetAtTime(this.alive ? this.levels[1] : 0, now, 0.09);
  }
}
