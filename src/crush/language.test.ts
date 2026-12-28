import { afterEach, expect, it, vi } from 'vitest';
import { recipes } from './props';
import { Observation, Director } from './predictions';
import { verdict } from './challenge';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each(['en', 'ja', 'ko', 'zh-TW'])(
  'inherits lobby language %s',
  async (lang) => {
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === 'pawty_portal_locale' ? lang : null),
    });
    const { locale, t } = await import('./language');
    expect(locale).toBe(lang);
    const names = recipes.map(([name]) => t(name));
    expect(new Set(names).size).toBe(50);
    const obs = new Observation();
    const director = new Director();
    const labels = [
      obs.evidence,
      '第 20 輪 · 峰值 76%',
      '在 76% ±5% 按停壓',
      '剛才 · 正中 · 不會',
      '檔案超過 25 MB',
      '讀取中 · 重置可取消',
      ...[40, 75, 76, 93, 100].map((v) => verdict(v, 76)),
    ];
    obs.measure(123, 1);
    labels.push(obs.evidence);
    for (let i = 0; i < 12; i++) labels.push(director.ask(i % 2 === 0).title);
    for (const label of [...labels, ...recipes.map((r) => r[0])]) {
      if (lang === 'zh-TW') expect(t(label)).toBe(label);
      else if (lang !== 'ja') expect(t(label)).not.toMatch(/[一-龥]/);
      expect(t(label)).not.toContain('undefined');
    }
  },
);
