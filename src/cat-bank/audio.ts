import type { BankEvent } from './choreography';
import { download } from './net';
import { MusicPlayer, type MusicStyle } from './music';

/** 真實錄音（CC0，來源見 docs/assets.md）與各自的變化數 */
const CLIPS = { ask: 3, happy: 4, chirp: 3, yelp: 3, purr: 2, door: 2, open: 1, coin: 4, tin: 3 } as const;
const VOLUME = 1.25;
type Clip = keyof typeof CLIPS;
type Act = [AudioScheduledSourceNode, GainNode];
export type Skit = 'nap' | 'yawn' | 'bat' | 'boo' | 'snoop' | 'sneeze' | 'laser' | 'wave';

/** 貓叫、硬幣、門用真實錄音，介面音用 Web Audio 合成；錄音還沒載完或載入失敗就退回合成音。 */
export class BankSound {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private clips = new Map<string, { buffer: AudioBuffer; from: number }>();
  muted = false;
  private music: MusicPlayer | null = null;
  /** master 是音效，musicOut 是音樂，兩條匯到 top；靜音關 top */
  private top: GainNode | null = null;
  private musicOut: GainNode | null = null;
  private readonly levels = { music: 1, sfx: 1 };
  private style: MusicStyle | 'off' = 'off';

  /** 瀏覽器規定要有使用者手勢才能出聲 */
  unlock(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      // 沒有音訊裝置時照樣能玩，只是沒聲音
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = this.levels.sfx;
      // 好幾個音效疊在一起時壓住峰值，不破音
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 0;
      limiter.ratio.value = 20;
      limiter.attack.value = 0.003;
      this.top = this.ctx.createGain();
      this.top.gain.value = this.muted ? 0 : VOLUME;
      this.top.connect(limiter).connect(this.ctx.destination);
      this.master.connect(this.top);
      this.musicOut = this.ctx.createGain();
      this.musicOut.gain.value = this.levels.music;
      this.musicOut.connect(this.top);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, len);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.prefetch();
      for (const [file, data] of this.files) void this.decode(file, data);
    }
    // iOS 來電後會變成 interrupted，不只 suspended
    if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    if (!this.music) {
      this.music = new MusicPlayer(this.ctx, this.musicOut!);
    }
    // 已在播同一首時不會重來；上次載入失敗則藉這次操作再試
    if (!this.muted) this.music.play(this.style);
  }

  private files = new Map<string, Promise<ArrayBuffer | null>>();
  /** 一進場就先下載錄音，第一次點擊才不會聽到合成的替代音；解碼要等聲音解鎖 */
  prefetch(): void {
    for (const [name, n] of Object.entries(CLIPS)) {
      for (let i = 1; i <= n; i++) {
        const file = `${name}-${i}`;
        if (this.files.has(file)) continue;
        const get = (left: number): Promise<ArrayBuffer | null> =>
          download(`${import.meta.env.BASE_URL}audio/cat-bank/sfx/${file}.mp3`, 30000)
            .then((res) => {
              // 伺服器忙線也值得再試；404 就不必了
              if (res.status >= 500 || res.status === 429) throw new Error(String(res.status));
              return res.ok ? res.arrayBuffer() : null;
            })
            .catch(() => (left ? new Promise<void>((ok) => setTimeout(ok, 8000)).then(() => get(left - 1)) : (this.files.delete(file), null)));
        this.files.set(file, get(3));
      }
    }
  }

  /** 斷線太久放棄的錄音，恢復連線時補抓，不會整場只剩合成音 */
  retry(): void {
    const had = new Set(this.files.keys());
    this.prefetch();
    if (this.ctx) for (const [file, data] of this.files) if (!had.has(file)) void this.decode(file, data);
  }

  private async decode(file: string, data: Promise<ArrayBuffer | null>): Promise<void> {
    try {
      const raw = await data;
      if (!raw) return;
      const buffer = await this.ctx!.decodeAudioData(raw);
      // MP3 開頭會多一小段空白，跳過才跟動作對得上
      const d = buffer.getChannelData(0);
      const head = d.findIndex((v) => Math.abs(v) > 0.02);
      this.clips.set(file, { buffer, from: Math.max(0, head / buffer.sampleRate - 0.003) });
    } catch {
      // 沒有這段錄音就用合成音；壞檔丟掉，恢復連線後才會重抓
      this.files.delete(file);
    }
  }

  /** 呼嚕很長，新的一段進來時舊的要讓開 */
  private purring: GainNode | null = null;
  /** 小劇場排在後面的聲音；中途開始投幣就全部取消 */
  private acting: Act[] | null = null;
  private fast = false;

  private lastClip = new Map<Clip, number>();

  /** 播一段錄音，音高帶一點亂數；還沒載好回傳 false */
  private clip(name: Clip, gain: number, rate = 1, delay = 0): boolean {
    // 只從載好的裡面抽，缺一段不會退回合成音；同一段不連播兩次
    const all = Array.from({ length: CLIPS[name] }, (_, i) => i + 1).filter((n) => this.clips.has(`${name}-${n}`));
    const fresh = all.length > 1 ? all.filter((n) => n !== this.lastClip.get(name)) : all;
    const pick = fresh[Math.floor(Math.random() * fresh.length)];
    const c = this.clips.get(`${name}-${pick}`);
    if (!c) return false;
    this.lastClip.set(name, pick);
    const ctx = this.ctx!;
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    s.buffer = c.buffer;
    s.playbackRate.value = rate * (0.93 + Math.random() * 0.14);
    // 第二段呼嚕錄得比較小聲
    const loud = gain * (name === 'purr' && pick === 2 ? 1.45 : 1);
    g.gain.value = loud;
    // 呼嚕是從長錄音中間剪下來的，直接切入會爆一聲
    if (name === 'purr') {
      g.gain.setValueAtTime(0, ctx.currentTime + delay);
      g.gain.linearRampToValueAtTime(loud, ctx.currentTime + delay + 0.05);
    }
    s.connect(g).connect(this.master!);
    s.start(ctx.currentTime + delay, c.from);
    this.acting?.push([s, g]);
    if (name === 'purr') {
      this.purring?.gain.setTargetAtTime(0, ctx.currentTime, 0.06);
      this.purring = g;
    }
    return true;
  }

  /** 換背景音樂；還沒解鎖聲音時先記著，解鎖後才開始下載 */
  setMusic(style: MusicStyle | 'off'): void {
    this.style = style;
    // 靜音時先不下載
    if (!this.muted) this.music?.play(style);
  }

  /** 最後十秒音樂變急 */
  hurry(on: boolean): void {
    this.fast = on;
    this.music?.hurry(on);
  }

  /** 切到別的分頁就暫停，不要在背景繼續放音樂 */
  setHidden(hidden: boolean): void {
    if (this.ctx) void (hidden ? this.ctx.suspend() : this.ctx.resume()).catch(() => {});
  }

  /** 音樂、音效各自的音量，0～1 */
  setLevel(kind: 'music' | 'sfx', v: number): void {
    this.levels[kind] = v;
    const bus = kind === 'music' ? this.musicOut : this.master;
    if (this.ctx && bus) bus.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (!m) this.music?.play(this.style);
    if (this.ctx && this.top) this.top.gain.setTargetAtTime(m ? 0 : VOLUME, this.ctx.currentTime, 0.02);
  }

  private tone(f0: number, f1: number, dur: number, gain: number, type: OscillatorType = 'sine', delay = 0): void {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    // 起音前先歸零：排好還沒響就被取消時才不會爆一聲
    g.gain.value = 0;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
    this.acting?.push([o, g]);
  }

  private hiss(freq: number, dur: number, gain: number, q = 1, delay = 0): void {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const s = c.createBufferSource();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    s.buffer = this.noise;
    f.type = 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    g.gain.value = 0;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master!);
    s.start(t, Math.random() * 0.5, dur + 0.02);
    this.acting?.push([s, g]);
  }

  private metal(base: number, gain: number, dur: number, delay = 0): void {
    // 硬幣的非諧波泛音
    for (const [r, a] of [[1, 1], [1.52, 0.6], [2.31, 0.45], [3.17, 0.25]]) {
      this.tone(base * r, base * r * 0.995, dur / Math.sqrt(r), gain * a, 'sine', delay);
    }
  }

  private meow(question: boolean): void {
    const c = this.ctx!;
    const t = c.currentTime;
    const k = 0.92 + Math.random() * 0.2;
    const dur = question ? 0.5 : 0.36;
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(520 * k, t);
    o.frequency.linearRampToValueAtTime(760 * k, t + dur * 0.35);
    o.frequency.linearRampToValueAtTime((question ? 860 : 430) * k, t + dur);
    f.type = 'bandpass';
    f.Q.value = 3.2;
    f.frequency.setValueAtTime(800, t);
    f.frequency.linearRampToValueAtTime(1900, t + dur * 0.4);
    f.frequency.linearRampToValueAtTime(900, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.2, t + dur * 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private get ready(): boolean {
    return !!this.ctx && !this.muted && this.ctx.state === 'running';
  }

  /** 最後十秒音樂升一個半音，有音高的獎勵音都要跟著升才不會走音 */
  private get key(): number {
    return this.fast ? 2 ** (1 / 12) : 1;
  }

  /** 連擊越高、音階越往上爬（Do Re Mi La，跟五首曲子的和弦都不打架） */
  streak(n: number): void {
    if (!this.ready) return;
    const scale = [0, 2, 4, 9];
    // 封頂後在最高那組音裡來回走，不會每一枚都是同一聲尖音
    const i = n <= 8 ? n - 1 : 4 + [3, 1, 2, 0][n % 4];
    const f = 523 * this.key * 2 ** ((scale[i % 4] + 12 * Math.floor(i / 4)) / 12);
    this.tone(f, f, 0.22, 0.13, 'triangle');
    this.tone(f * 2, f * 2, 0.14, 0.05, 'sine', 0.03);
  }

  /** 挖到幸運幣：全場最值錢，要有自己的聲音 */
  lucky(): void {
    if (!this.ready) return;
    this.music?.duck(0.35, 0.8);
    [523, 784, 1047, 1319, 1568, 2093].forEach((f, i) => this.tone(f * this.key, f * this.key, i === 5 ? 0.6 : 0.2, 0.13, 'triangle', i * 0.07));
    for (let i = 0; i < 6; i++) this.metal(3000 + i * 260, 0.03, 0.3, 0.42 + i * 0.05);
  }

  /** 特別時段開場：短號角 */
  event(): void {
    if (!this.ready) return;
    this.music?.duck(0.35, 0.7);
    [[392, 0], [523, 0.12], [784, 0.24], [784, 0.42]].forEach(([f, at], i) => {
      this.tone(f * this.key, f * this.key, i === 3 ? 0.5 : 0.14, 0.12, 'triangle', at);
      this.tone((f * this.key) / 2, (f * this.key) / 2, i === 3 ? 0.4 : 0.12, 0.09, 'triangle', at);
    });
  }

  /** 倍率封頂後每多連吃幾枚：一串往上滑的硬幣聲 */
  combo(): void {
    if (!this.ready) return;
    [1047, 1175, 1319, 1568].forEach((f, i) => this.tone(f * this.key, f * this.key, 0.12, 0.09, 'sine', i * 0.04));
    if (!this.clip('tin', 0.4, 1.3, 0.16)) this.metal(2800, 0.06, 0.3, 0.16);
  }

  perfect(bullseye = false): void {
    if (!this.ready) return;
    this.music?.duck();
    if (bullseye) [1760, 2637].forEach((f, i) => this.tone(f * this.key, f * this.key, 0.4, 0.07, 'sine', 0.2 + i * 0.08));
    [659, 880, 988, 1319].forEach((f, i) => this.tone(f * this.key, f * this.key, 0.22, 0.12, 'triangle', i * 0.055));
  }

  pinch(): void {
    if (!this.ready) return;
    this.music?.duck();
    this.hiss(300, 0.12, 0.9, 1.5);
    this.clip('door', 0.9, 1.1);
    this.tone(220, 60, 0.18, 0.4, 'square');
    // 夾到的是玩家，叫的是幸災樂禍的貓
    if (!this.clip('yelp', 0.62, 1.05, 0.12)) this.meow(true);
  }

  /** 點到硬幣、切換穩拿貪心：立刻給一聲，不必等動畫 */
  pick(): void {
    const play = (): void => this.tone(880, 1180, 0.05, 0.05, 'sine');
    if (this.ready) play();
    else if (this.ctx && !this.muted) {
      // 第一下點擊時聲音還在喚醒，醒得夠快就補播
      const from = performance.now();
      void this.ctx.resume().then(() => performance.now() - from < 150 && this.ready && play(), () => undefined);
    }
  }

  /** 小劇場的音效，對著動作的時間點 */
  act(kind: Skit): void {
    this.stopAct();
    if (!this.ready) return;
    this.acting = [];
    this.perform(kind);
    this.acted = this.acting;
    this.acting = null;
  }

  private acted: Act[] = [];
  stopAct(): void {
    // 直接切斷會爆一聲，先用 30 毫秒收掉
    const t = this.ctx?.currentTime ?? 0;
    for (const [s, g] of this.acted) {
      // 先釘住當下音量，取消排程才不會跳回峰值
      const now = g.gain.value;
      g.gain.cancelScheduledValues(t);
      g.gain.setValueAtTime(now, t);
      g.gain.setTargetAtTime(0, t, 0.01);
      s.stop(t + 0.05);
    }
    if (this.acted.length) this.music?.duck(1, 0);
    this.acted = [];
  }

  private perform(kind: Skit): void {
    if (kind === 'nap') {
      this.clip('purr', 0.85, 0.86, 0.4);
      this.music?.duck(0.5, 3);
    } else if (kind === 'sneeze') this.sneeze();
    else if (kind === 'laser') {
      for (const at of [0.7, 1.35, 2, 2.65]) this.tone(190, 90, 0.08, 0.3, 'sine', at);
      this.voice('chirp', 0.75, 1.05, 0.3);
    } else if (kind === 'wave') {
      for (let i = 0; i < 14; i++) this.metal(2300 + (i % 5) * 180, 0.03, 0.25, 0.45 + i * 0.17);
      this.voice('ask', 0.75, 1, 1.2);
    } else if (kind === 'snoop') this.voice('chirp', 0.75, 0.9, 0.9);
    else if (kind === 'yawn') this.voice('ask', 0.75, 0.68, 0.7);
    else if (kind === 'bat') {
      // 掌落在 |sin(7t)| 的零點
      for (let n = 1; n <= 5; n++) {
        const at = (n * Math.PI) / 7;
        this.tone(190, 90, 0.08, 0.3, 'sine', at);
        this.metal(2700, 0.02, 0.1, at);
      }
      this.voice('chirp', 0.7, 1, 2.5);
    } else {
      this.clip('door', 0.6, 1.1, 0.3);
      this.clip('door', 0.8, 1.25, 1.76);
      this.voice('yelp', 0.8, 1.1, 1.84);
    }
  }

  /** 小劇場的叫聲：音樂先讓開，才聽得到貓 */
  private voice(name: Clip, gain: number, rate: number, delay: number): void {
    this.music?.duck(0.45, 0.9, delay);
    this.clip(name, gain, rate, delay);
  }

  private sneeze(): void {
    this.music?.duck(0.45, 0.7);
    this.tone(700, 980, 0.16, 0.08, 'triangle');
    this.hiss(2600, 0.16, 0.6, 0.8, 0.42);
    this.tone(620, 240, 0.12, 0.2, 'sawtooth', 0.42);
  }

  /** 餵對貓點的菜 */
  order(): void {
    if (!this.ready) return;
    // 叫聲要壓得過音樂，但只讓開一下子
    if (Math.random() < 0.6) {
      this.music?.duck(0.7, 0.2);
      this.clip('chirp', 0.8);
    }
    [1047, 1319, 1760].forEach((f, i) => this.tone(f * this.key, f * this.key, 0.16, 0.09, 'sine', i * 0.045));
  }

  tick(): void {
    if (this.ready) this.tone(1250, 1150, 0.05, 0.12, 'triangle');
  }

  /** 抓門縫的節拍：0 關上、1 可以戳、2 全開；火氣越高音越高，聽得出越來越急 */
  gate(step: 0 | 1 | 2, heat: number): void {
    if (!this.ready) return;
    const up = 1 + Math.min(8, heat) * 0.04;
    if (step === 0) this.tone(170, 110, 0.05, 0.16, 'triangle');
    else this.tone((step === 1 ? 620 : 930) * up, (step === 1 ? 640 : 960) * up, 0.05, step === 1 ? 0.07 : 0.11, 'sine');
  }

  /** 連對斷了 */
  unchain(): void {
    if (!this.ready) return;
    this.tone(420, 300, 0.1, 0.1, 'triangle');
    this.tone(320, 200, 0.16, 0.1, 'triangle', 0.09);
  }

  finish(best: boolean): void {
    if (!this.ready) return;
    this.music?.duck();
    const notes = best ? [523, 659, 784, 1047, 1319] : [784, 659, 523];
    notes.forEach((f, i) => this.tone(f, f, 0.35, 0.16, 'triangle', i * 0.13));
  }

  /** busy：挑戰中一口接一口，呼嚕不壓音樂，不然整首會忽大忽小 */
  play(e: BankEvent, busy = false, speed = 1): void {
    if (!this.ready) return;
    const r = 0.94 + Math.random() * 0.12;
    switch (e) {
      case 'pick': if (!this.clip('coin', 0.22, 1.25)) this.metal(2900 * r, 0.05, 0.16); break;
      case 'refill':
        // 一整堆錢落桌：跟畫面同時落下（掉 0.42 秒，一枚接一枚）、越來越小聲
        for (let i = 0; i < 9; i++) {
          const at = (0.42 + 0.77 * (i / 8) ** 1.1) / speed + Math.random() * 0.03;
          const loud = 0.42 * (1 - i / 14);
          if (!this.clip('coin', loud, 0.95 + Math.random() * 0.35, at)) this.metal((2200 + Math.random() * 700) * r, 0.05, 0.16, at);
        }
        break;
      case 'drop':
        if (this.clip('coin', 0.75)) break;
        this.metal(2300 * r, 0.09, 0.3);
        this.hiss(900, 0.05, 0.25);
        break;
      case 'whirr':
        for (let i = 0; i < 16; i++) this.hiss(1500 + (i % 2) * 500, 0.022, 0.13, 5, i * 0.05);
        break;
      case 'doorOpen':
        if (this.clip('open', 0.55, 1.2)) break;
        this.hiss(700, 0.07, 0.4); this.tone(260 * r, 170, 0.1, 0.16, 'triangle'); break;
      case 'tap':
      case 'pat': this.tone(190 * r, 90, 0.08, 0.3); this.metal(2700 * r, 0.02, 0.1); break;
      case 'drag': this.hiss(3200, 0.36, 0.13, 2); break;
      case 'jam':
      case 'tug':
        this.hiss(420, 0.1, 0.5, 2);
        this.metal(1500 * r, 0.05, 0.12);
        for (let i = 0; i < 4; i++) this.hiss(2100, 0.02, 0.2, 6, 0.04 + i * 0.035);
        break;
      case 'confused': this.music?.duck(0.55, 0.6); if (!this.clip('ask', 0.8)) this.meow(true); break;
      case 'poke': this.tone(150 * r, 80, 0.07, 0.35); this.metal(1900 * r, 0.04, 0.12); break;
      case 'pop': this.tone(330 * r, 880 * r, 0.09, 0.22, 'triangle'); break;
      case 'clink':
        if (this.clip('tin', 0.6)) break;
        [0, 0.07, 0.12].forEach((d, i) => this.metal((2500 + i * 320) * r, 0.08 / (i + 1), 0.4, d)); break;
      case 'doorClose':
        if (this.clip('door', 0.75, 1.15)) break;
        this.hiss(520, 0.08, 0.55); this.tone(170 * r, 90, 0.1, 0.25, 'triangle'); break;
      case 'purr':
        // 滿足的呼嚕：低頻脈動，偶爾才喵一聲
        if (this.clip('purr', busy ? 0.72 : 0.8)) {
          this.music?.duck(busy ? 0.7 : 0.6, busy ? 0.7 : 1.4);
          if (Math.random() < 0.3) this.clip('happy', 0.55, 1, 0.25);
          break;
        }
        for (let i = 0; i < 20; i++) this.hiss(260, 0.03, 0.5 * Math.sin((i / 20) * Math.PI), 1.4, i * 0.042);
        if (Math.random() < 0.3) this.meow(false);
        break;
    }
  }
}
