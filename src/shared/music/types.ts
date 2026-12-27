/**
 * 共用程序化配樂規格（純 Web Audio 合成，不需外部音檔、無授權問題）。
 *
 * - MusicTrack：情境音樂（BGM），以「步進音序器」描述：每個 layer 一條 pattern，
 *   pattern 長度 = track.steps，步長為 16 分音符。
 * - AmbientSpec：環境音（底噪、空調嗡鳴、人聲嘈雜、雨聲、遠處鐘聲等隨機事件）。
 */

/** 一步：null = 休止；number = 相對 root 的半音；number[] = 和弦（同時發聲） */
export type Step = number | number[] | null;

export type SynthWave = OscillatorType; // 'sine' | 'square' | 'sawtooth' | 'triangle'

export interface SynthLayer {
  kind: 'synth';
  name: string;
  wave: SynthWave;
  /** 相對 root 的八度位移（-2..+2） */
  octave?: number;
  pattern: Step[];
  /** 每個音持續幾步（預設 1） */
  length?: number;
  gain: number;
  attack?: number;
  release?: number;
  /** 低通濾波截止頻率 Hz（預設 6000） */
  cutoff?: number;
  /** 兩支振盪器的音分差，做出合唱厚度（預設 0） */
  detune?: number;
  /** 強度 0..1，setIntensity 大於等於此值才會發聲（預設 0 = 永遠） */
  minIntensity?: number;
  /** 強度大於此值時靜音（用於只在平靜時出現的層），預設 1.01 */
  maxIntensity?: number;
}

export interface DrumLayer {
  kind: 'drum';
  name: string;
  drum: 'kick' | 'snare' | 'hat' | 'clap' | 'shaker' | 'tom';
  /** 1 = 擊打（可用 0..1 表示力度），0 / null = 休止 */
  pattern: (number | null)[];
  gain: number;
  minIntensity?: number;
  maxIntensity?: number;
}

export type MusicLayer = SynthLayer | DrumLayer;

export interface MusicTrack {
  id: string;
  /** 中文曲名 */
  name: string;
  /** 一句話描述風格與情境 */
  mood: string;
  bpm: number;
  /** root 音的 MIDI 編號（60 = C4） */
  root: number;
  /** pattern 長度（16 = 一小節） */
  steps: number;
  /** 搖擺 0..0.5：偶數 16 分音符延遲比例 */
  swing?: number;
  /** 整體音量 0..1 */
  volume?: number;
  layers: MusicLayer[];
}

export interface NoiseLayer {
  kind: 'noise';
  name: string;
  color: 'white' | 'pink' | 'brown';
  filter: BiquadFilterType;
  freq: number;
  q?: number;
  gain: number;
  /** 緩慢起伏（Hz）與深度（0..1），模擬風、人潮、海浪 */
  lfoRate?: number;
  lfoDepth?: number;
}

export interface DroneLayer {
  kind: 'drone';
  name: string;
  freqs: number[];
  wave: SynthWave;
  gain: number;
  cutoff?: number;
  lfoRate?: number;
  lfoDepth?: number;
}

export interface EventLayer {
  kind: 'event';
  name: string;
  /** 隨機間隔秒數 [min, max] */
  every: [number, number];
  /** 每次事件依序播放的音（Hz） */
  notes: number[];
  /** 每音間隔秒數 */
  gap?: number;
  wave: SynthWave;
  dur: number;
  gain: number;
  /** 音高隨機抖動比例（0..0.5） */
  jitter?: number;
  /** true = 用濾波噪音短脈衝代替音高（腳步、滴水、拍擊） */
  noisy?: boolean;
}

export type AmbientLayer = NoiseLayer | DroneLayer | EventLayer;

export interface AmbientSpec {
  id: string;
  name: string;
  mood: string;
  volume?: number;
  layers: AmbientLayer[];
}

/** 每款遊戲的配樂候選與評審選出的結果 */
export interface GameSoundtrack {
  game: string;
  tracks: MusicTrack[];
  ambients: AmbientSpec[];
  selectedTrack: string;
  selectedAmbient: string;
}
