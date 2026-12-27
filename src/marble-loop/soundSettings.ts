import { AMBIENCE_IDS, AmbienceId, MUSIC_IDS, MusicId } from './themes';

export const SOUND_KEY = 'marble_sound';
export interface SoundSettings {
  music: MusicId | 'auto' | 'off';
  ambience: AmbienceId | 'auto' | 'off';
  /** 0–1 */
  musicVolume: number;
  ambienceVolume: number;
}
const DEFAULTS: SoundSettings = { music: 'auto', ambience: 'auto', musicVolume: 0.5, ambienceVolume: 0.5 };

/** 來源可能是網址或舊的儲存內容，任何不認得的值都退回預設 */
export function cleanSettings(raw: Partial<Record<keyof SoundSettings, unknown>> | null): SoundSettings {
  const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
  const vol = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : d);
  return {
    music: pick(raw?.music, [...MUSIC_IDS, 'auto', 'off'], DEFAULTS.music),
    ambience: pick(raw?.ambience, [...AMBIENCE_IDS, 'auto', 'off'], DEFAULTS.ambience),
    musicVolume: vol(raw?.musicVolume, DEFAULTS.musicVolume),
    ambienceVolume: vol(raw?.ambienceVolume, DEFAULTS.ambienceVolume),
  };
}

export function loadSettings(): SoundSettings {
  try {
    return cleanSettings(JSON.parse(localStorage.getItem(SOUND_KEY) ?? 'null'));
  } catch {
    return { ...DEFAULTS };
  }
}
