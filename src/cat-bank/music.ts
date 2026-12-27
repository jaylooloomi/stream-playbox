import { download } from './net';
/** 順序＝五位評審的平均分排名；第一首是預設曲。音檔由 tools/cat-bank-music 產生。 */
export const MUSIC_STYLES = ['sneaky', 'bossa', 'lofi', 'maneki', 'toybox'] as const;
export type MusicStyle = (typeof MUSIC_STYLES)[number];

export const MUSIC_LABEL: Record<MusicStyle, string> = {
  sneaky: '偷偷摸摸',
  bossa: '貓咖啡',
  lofi: '深夜雨聲',
  maneki: '招財貓',
  toybox: '玩具盒',
};

export function parseMusic(v: string | null | undefined): MusicStyle | 'off' | null {
  return v === 'off' || MUSIC_STYLES.includes(v as MusicStyle) ? (v as MusicStyle | 'off') : null;
}

/** 每首一圈的秒數：[音樂, 環境音] */
export const LOOP_SECONDS: Record<MusicStyle, [number, number]> = {
  sneaky: [(128 * 60) / 108, 23],
  bossa: [(128 * 60) / 126, 23],
  lofi: [(128 * 60) / 76, 23],
  maneki: [(128 * 60) / 100, 23],
  toybox: [(128 * 60) / 116, (44 * 60) / 116],
};

/** 音檔前後各多錄這麼多秒，循環點避開 MP3 編碼在頭尾塞的空白 */
export const LOOP_PAD = 0.25;

/** 音樂墊在音效下面，硬幣和貓叫要聽得清楚 */
const LEVEL = 0.5;

/** 音樂＋環境音循環播放，換曲時淡入淡出；載入失敗就安靜，不影響遊戲。 */
export class MusicPlayer {
  private bus: GainNode;
  private current: { gain: GainNode; nodes: AudioBufferSourceNode[] } | null = null;
  private wanted: MusicStyle | 'off' = 'off';
  private request = 0;
  private fast = false;

  constructor(private ctx: AudioContext, out: AudioNode) {
    this.bus = ctx.createGain();
    this.bus.gain.value = LEVEL;
    this.bus.connect(out);
  }

  /** 想播的那首沒載到；不能借用 'off' 記，否則玩家真的選無音樂時會被當成沒變 */
  private failed = false;
  private retryAt = 0;

  play(style: MusicStyle | 'off'): void {
    if (style === this.wanted && (!this.failed || performance.now() < this.retryAt)) return;
    this.wanted = style;
    this.failed = false;
    const mine = ++this.request;
    if (style === 'off') this.fadeOut();
    else {
      this.start(style).catch((e: unknown) => {
        console.warn('背景音樂載入失敗', e);
        if (this.request !== mine) return;
        // 舊的那首還在播就讓它繼續；直播沒人會去點，所以自己過一會再試
        this.failed = true;
        // 斷線時每點一下都重抓沒有意義
        this.retryAt = performance.now() + 8000;
        setTimeout(() => {
          if (this.request !== mine) return;
          this.retryAt = 0;
          this.play(style);
        }, 20000);
      });
    }
  }

  hurry(on: boolean): void {
    this.fast = on;
    for (const n of this.current?.nodes ?? []) n.playbackRate.setTargetAtTime(on ? 2 ** (1 / 12) : 1, this.ctx.currentTime, on ? 0.4 : 0.03);
  }

  private ducked = { depth: 1, until: 0 };

  /** 重要音效出現時，音樂先讓開一下 */
  duck(depth = 0.5, hold = 0.45, delay = 0): void {
    const t = this.ctx.currentTime + delay;
    const g = this.bus.gain;
    // 接連出現的音效沿用同一個深度，音樂才不會忽大忽小
    if (depth < 1 && t < this.ducked.until) {
      depth = Math.min(depth, this.ducked.depth);
      hold = Math.max(hold, this.ducked.until - t - 0.4);
    }
    this.ducked = { depth, until: depth < 1 ? t + hold + 0.4 : 0 };
    g.cancelScheduledValues(t);
    g.setTargetAtTime(LEVEL * depth, t, 0.03);
    g.setTargetAtTime(LEVEL, t + hold, 0.25);
  }

  private readonly files = new Map<string, ArrayBuffer>();

  private async load(name: string): Promise<AudioBuffer> {
    // 壓縮檔留著（全部約 3.6 MB）：直播每幾分鐘換曲，不必每次都靠網路；解碼會吃掉原檔，要給副本
    let raw = this.files.get(name);
    if (!raw) {
      const res = await download(`${import.meta.env.BASE_URL}audio/cat-bank/${name}.mp3`, 60000);
      if (!res.ok) throw new Error(`${name} ${res.status}`);
      this.files.set(name, (raw = await res.arrayBuffer()));
    }
    try {
      return await this.ctx.decodeAudioData(raw.slice(0));
    } catch (e) {
      // 登入頁之類的假內容也會回 200：留著壞檔就永遠救不回來，下次要重抓
      this.files.delete(name);
      throw e;
    }
  }

  private async start(style: MusicStyle): Promise<void> {
    const mine = this.request;
    // 環境音抓不到就每 20 秒再試，直到換曲
    const amb = this.load(`${style}-amb`).catch(async () => {
      while (this.request === mine) {
        await new Promise((ok) => setTimeout(ok, 20000));
        const late = this.request === mine && (await this.load(`${style}-amb`).catch(() => null));
        if (late) return late;
      }
      return null;
    });
    const main = await this.load(style);
    // 載入期間玩家又換了曲子；繞一圈換回同一首也算新的請求，才不會疊播
    if (this.request !== mine) return;
    this.fadeOut();
    const gain = this.ctx.createGain();
    const t = this.ctx.currentTime + 0.05;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + 1.2);
    gain.connect(this.bus);
    const loop = (buffer: AudioBuffer, i: number, out: AudioNode): AudioBufferSourceNode => {
      const s = this.ctx.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      s.loopStart = LOOP_PAD;
      s.loopEnd = LOOP_PAD + LOOP_SECONDS[style][i];
      s.connect(out);
      s.start(Math.max(t, this.ctx.currentTime), LOOP_PAD);
      return s;
    };
    const nodes = [loop(main, 0, gain)];
    // 主曲先播；環境音晚到就淡入，沒有也沒關係
    void amb.then((buffer) => {
      if (!buffer || this.current?.gain !== gain) return;
      const soft = this.ctx.createGain();
      soft.gain.setValueAtTime(0, this.ctx.currentTime);
      soft.gain.linearRampToValueAtTime(1, this.ctx.currentTime + 1.2);
      soft.connect(gain);
      nodes.push(loop(buffer, 1, soft));
      if (this.fast) this.hurry(true);
    });
    this.current = { gain, nodes };
    if (this.fast) this.hurry(true);
  }

  private fadeOut(): void {
    const c = this.current;
    if (!c) return;
    this.current = null;
    const t = this.ctx.currentTime;
    // 淡入到一半就換曲時，從當下的音量往下淡，不能突然跳掉
    const now = c.gain.gain.value;
    c.gain.gain.cancelScheduledValues(t);
    c.gain.gain.setValueAtTime(now, t);
    c.gain.gain.setTargetAtTime(0, t, 0.15);
    c.nodes.forEach((n) => n.stop(t + 1));
  }
}
