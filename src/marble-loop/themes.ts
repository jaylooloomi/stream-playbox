/** 五種情境音樂的樂譜。皆為本專案原創，由 music.ts 即時合成，不含任何取樣或第三方素材。 */
export const MUSIC_IDS = ['workshop', 'midnight', 'musicbox', 'bossa', 'caper'] as const;
export type MusicId = (typeof MUSIC_IDS)[number];
export const AMBIENCE_IDS = ['birds', 'rain', 'night', 'cafe', 'fire'] as const;
export type AmbienceId = (typeof AMBIENCE_IDS)[number];

export interface Theme {
  readonly bpm: number;
  /** 每小節幾個十六分音符 */
  readonly steps: 12 | 16;
  /** 後半個八分音符延後的比例 0–0.33 */
  readonly swing: number;
  /** 調內音（半音，C = 0），給測試檢查旋律用 */
  readonly scale: readonly number[];
  readonly chords: readonly string[];
  /** 旋律句：一行一小節，「.」是延續或休止 */
  readonly phrases: { readonly A: readonly string[]; readonly B: readonly string[] };
  /** 段落順序；「-」是沒有旋律、讓耳朵休息的段落 */
  readonly form: string;
  readonly ambience: AmbienceId;
  /** 比賽衝刺時最多加快幾成 */
  readonly rush: number;
  /** 響度校正：讓五首聽起來一樣大聲 */
  readonly gain: number;
}

/** 平時與比賽的預設曲：由五位評審評分選出，見 docs/design/marble-loop-music.md */
export const SCENE_MUSIC: MusicId = 'workshop';
export const RACE_MUSIC: MusicId = 'caper';

const C_MAJOR = [0, 2, 4, 5, 7, 9, 11];

export const THEMES: Record<MusicId, Theme> = {
  /** 木工坊的午後：馬林巴木琴＋尼龍吉他，溫暖、不趕 */
  workshop: {
    bpm: 84, steps: 16, swing: 0, scale: [7, 9, 11, 0, 2, 4, 6], ambience: 'birds', rush: 0.18, gain: 1.6,
    chords: ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D'],
    phrases: {
      A: [
        'D5 . . B4 . . G4 . A4 . B4 . . . . .', 'B4 . . G4 . . E4 . G4 . . . . . . .',
        'E5 . . D5 . . C5 . E5 . D5 . . . B4 .', 'A4 . . . . . F#4 . A4 . . . . . . .',
        'D5 . . B4 . . G4 . B4 . D5 . . . . .', 'F#5 . . D5 . . B4 . D5 . . . . . . .',
        'E5 . D5 . C5 . B4 . G4 . A4 . . . . .', 'A4 . . B4 . . A4 . F#4 . . . . . . .',
      ],
      B: [
        'G5 . . . . . D5 . . . . . B4 . . .', 'G5 . . . . . E5 . . . . . . . . .',
        'E5 . . . . . G5 . . . . . E5 . . .', 'F#5 . . . . . D5 . . . . . . . . .',
        'B5 . . . . . G5 . . . . . D5 . . .', 'D5 . . . . . F#5 . . . . . . . . .',
        'E5 . . D5 . . C5 . . . . . E5 . . .', 'D5 . . . . . . . . . . . . . . .',
      ],
    },
    form: '-ABA',
  },
  /** 深夜兩點：電鋼琴、軟鼓刷、拇指琴，慢搖 */
  midnight: {
    bpm: 74, steps: 16, swing: 0.24, scale: [5, 7, 9, 10, 0, 2, 4, 11], ambience: 'rain', rush: 0.14, gain: 1.38,
    chords: ['Fmaj7', 'Em7', 'Dm7', 'Cmaj7', 'Bbmaj7', 'Am7', 'Gm7', 'C7'],
    phrases: {
      A: [
        'C5 . . . A4 . . . . . E5 . . . C5 .', 'B4 . . . . . G4 . . . . . . . . .',
        'A4 . . . F4 . . . . . C5 . . . A4 .', 'G4 . . . . . E4 . . . . . . . . .',
        'D5 . . . F5 . . . . . D5 . . . A4 .', 'C5 . . . . . E5 . . . . . . . . .',
        'D5 . . . Bb4 . . . G4 . . . . . Bb4 .', 'C5 . . . . . G4 . . . . . . . . .',
      ],
      B: [
        'E5 . . . . . . . C5 . . . . . . .', 'D5 . . . . . . . . . . . G4 . B4 .',
        'C5 . . . . . . . A4 . . . . . . .', 'B4 . . . . . . . . . . . E4 . G4 .',
        'A4 . . . . . . . F4 . . . . . . .', 'G4 . . . . . . . . . . . C5 . E5 .',
        'F5 . . . . . . . D5 . . . . . . .', 'E5 . . . . . . . . . . . . . . .',
      ],
    },
    form: '-ABA',
  },
  /** 音樂盒童話：三拍子圓舞曲，像機台裡藏著發條 */
  musicbox: {
    bpm: 96, steps: 12, swing: 0, scale: [2, 4, 6, 7, 9, 11, 1], ambience: 'night', rush: 0.18, gain: 1.58,
    chords: ['D', 'A', 'Bm', 'F#m', 'G', 'D', 'G', 'A'],
    phrases: {
      A: [
        'F#5 . . . A5 . . . D6 . . .', 'C#6 . . . A5 . . . E5 . . .', 'D6 . . . B5 . . . F#5 . . .', 'A5 . . . . . . . C#5 . . .',
        'B5 . . . G5 . . . D5 . . .', 'A5 . . . F#5 . . . D5 . . .', 'G5 . . . B5 . A5 . G5 . . .', 'E5 . . . . . . . A5 . . .',
      ],
      B: [
        'D6 . . . . . A5 . F#5 . . .', 'E6 . . . . . C#6 . A5 . . .', 'F#6 . . . D6 . . . B5 . . .', 'C#6 . . . . . . . . . . .',
        'D6 . C#6 . B5 . . . G5 . . .', 'A5 . . . D6 . . . F#5 . . .', 'B5 . . . A5 . . . G5 . . .', 'A5 . . . . . . . . . . .',
      ],
    },
    form: '-AAB',
  },
  /** 巷口咖啡館：Bossa Nova，尼龍吉他切分、沙鈴、口哨 */
  bossa: {
    bpm: 68, steps: 16, swing: 0, scale: [...C_MAJOR, 1], ambience: 'cafe', rush: 0.2, gain: 2.26,
    chords: ['Dm9', 'G13', 'Cmaj9', 'A7', 'Dm9', 'G13', 'Cmaj9', 'Cmaj9'],
    phrases: {
      A: [
        'A4 . . C5 . . E5 . . . D5 . . C5 . .', 'B4 . . . . . D5 . . . E5 . . . . .',
        'E5 . . D5 . . B4 . . . G4 . . . . .', 'G4 . . A4 . . C#5 . . . E5 . . . . .',
        'F5 . . E5 . . D5 . . . A4 . . C5 . .', 'B4 . . . . . A4 . . . F4 . . . . .',
        'G4 . . B4 . . D5 . . . E5 . . . . .', '. . . . . . . . . . . . . . . .',
      ],
      B: [
        'F5 . . . . . . . . . E5 . . D5 . .', 'E5 . . . . . D5 . . . B4 . . . . .',
        'D5 . . . . . . . . . B4 . . G4 . .', 'A4 . . . . . . . . . C#5 . . . . .',
        'C5 . . . . . . . . . D5 . . F5 . .', 'E5 . . . . . B4 . . . D5 . . . . .',
        'G5 . . . . . E5 . . . D5 . . B4 . .', 'E5 . . . . . . . . . . . . . . .',
      ],
    },
    form: '-ABA',
  },
  /** 溜溜大作戰：撥弦與木魚的俏皮偵探風，比賽時最有戲 */
  caper: {
    bpm: 104, steps: 16, swing: 0.12, scale: [...C_MAJOR, 8], ambience: 'fire', rush: 0.28, gain: 1.88,
    chords: ['Am', 'F', 'C', 'G', 'Am', 'Dm', 'E7', 'Am'],
    phrases: {
      A: [
        'A4 . C5 . E5 . . . C5 . B4 . A4 . . .', 'F4 . A4 . C5 . . . A4 . G4 . F4 . . .',
        'G4 . C5 . E5 . . . G5 . E5 . C5 . . .', 'D5 . B4 . G4 . . . B4 . . . D5 . . .',
        'E5 . C5 . A4 . . . C5 . D5 . E5 . . .', 'F5 . D5 . A4 . . . D5 . E5 . F5 . . .',
        'E5 . . E5 . . D5 . B4 . . . G#4 . . .', 'A4 . . . E5 . . . A5 . . . . . . .',
      ],
      B: [
        'E5 . . . . . A5 . . . E5 . . . . .', 'F5 . . . . . C5 . . . A4 . . . . .',
        'G5 . . . . . E5 . . . C5 . . . . .', 'B4 . . . . . D5 . . . G5 . . . . .',
        'A5 . G5 . E5 . . . C5 . . . E5 . . .', 'D5 . . . . . F5 . . . A5 . . . . .',
        'G#5 . . . E5 . . . D5 . . . B4 . . .', 'C5 . . . A4 . . . . . . . . . . .',
      ],
    },
    form: '-ABA',
  },
};

/** 環境聲的響度校正：約比音樂小 15 dB，墊底而不搶戲 */
export const AMBIENCE_GAIN: Record<AmbienceId, number> = { birds: 3.5, rain: 0.8, night: 4.4, cafe: 3.4, fire: 2.3 };

const PITCH: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUALITY: Record<string, readonly number[]> = {
  '': [0, 4, 7], m: [0, 3, 7], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '7': [0, 4, 7, 10],
  m9: [0, 3, 7, 10, 14], maj9: [0, 4, 7, 11, 14], '13': [0, 4, 10, 14, 21],
};
const accidental = (s: string) => (s === '#' ? 1 : s === 'b' ? -1 : 0);

/** 音名 → MIDI 編號 */
export function midi(note: string): number {
  const m = /^([A-G])([#b]?)(\d)$/.exec(note);
  if (!m) throw new Error(`音名不對：${note}`);
  return PITCH[m[1]] + accidental(m[2]) + (Number(m[3]) + 1) * 12;
}

/** 和弦名 → 根音（0–11）與各音距離 */
export function chord(name: string): { root: number; tones: readonly number[] } {
  const m = /^([A-G])([#b]?)(.*)$/.exec(name);
  const tones = m && QUALITY[m[3]];
  if (!m || !tones) throw new Error(`和弦不對：${name}`);
  return { root: (PITCH[m[1]] + accidental(m[2]) + 12) % 12, tones };
}

export function barNotes(line: string): (number | null)[] {
  return line.trim().split(/\s+/).map((n) => (n === '.' ? null : midi(n)));
}
