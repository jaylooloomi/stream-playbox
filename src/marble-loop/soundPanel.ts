import type { MarbleAudio } from './audio';
import type { SoundSettings } from './soundSettings';
import { S } from './strings';
import { AMBIENCE_IDS, MUSIC_IDS } from './themes';

const options = (ids: readonly string[], names: Readonly<Record<string, string>>) =>
  [['auto', S.auto], ...ids.map((id) => [id, names[id]]), ['off', S.off]].map(([v, t]) => `<option value="${v}">${t}</option>`).join('');

export function soundPanelHtml(): string {
  const row = (key: 'music' | 'ambience', label: string, list: string) => `
    <label for="ml-${key}">${label}</label>
    <select id="ml-${key}">${list}</select>
    <input id="ml-${key}-vol" type="range" min="0" max="100" step="5" aria-label="${S.volume(label)}" />`;
  return `<section class="ml-sound-panel" id="ml-sound-panel" aria-label="${S.sounds}" hidden>
    ${row('music', S.music, options(MUSIC_IDS, S.themes))}
    ${row('ambience', S.ambience, options(AMBIENCE_IDS, S.places))}
  </section>`;
}

export function bindSoundPanel(audio: MarbleAudio, onChange: () => void): { toggle(by: HTMLElement): void; close(): void } {
  const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const panel = get('ml-sound-panel');
  let opener: HTMLElement | null = null;
  const show = (open: boolean) => {
    panel.hidden = !open;
    opener?.setAttribute('aria-expanded', String(open));
  };
  for (const key of ['music', 'ambience'] as const) {
    const select = get<HTMLSelectElement>(`ml-${key}`);
    const volume = get<HTMLInputElement>(`ml-${key}-vol`);
    select.value = audio.settings[key];
    volume.value = String(Math.round(audio.settings[`${key}Volume`] * 100));
    const change = (c: Partial<SoundSettings>) => {
      // 已靜音時換曲，代表想聽，順手取消靜音
      if (audio.muted) audio.setMuted(false);
      audio.configure(c);
      onChange();
    };
    select.onchange = () => change({ [key]: select.value });
    volume.oninput = () => change({ [`${key}Volume`]: Number(volume.value) / 100 });
  }
  document.addEventListener('pointerdown', (e) => {
    const at = e.target as Node;
    if (!panel.hidden && !panel.contains(at) && !opener?.contains(at)) show(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || panel.hidden) return;
    show(false);
    opener?.focus();
  });
  return {
    toggle(by) {
      opener = by;
      show(panel.hidden);
    },
    close: () => show(false),
  };
}
