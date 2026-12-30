import { expect, it } from 'vitest';
import { addMemory, dayKey } from './memories';

it('keeps disabled journals empty and ignores out-of-range volumes', () => {
  const data = { days:{} };
  expect(addMemory(data, 1)).toBe(false);
  data.enabled = true;
  expect(addMemory(data, 21)).toBe(false);
  expect(data.days).toEqual({});
});

it('uses local calendar dates, not UTC rollover, and deduplicates by story', () => {
  const date = new Date(2024,1,29,0,1);
  const data = { enabled:true, days:{} };
  expect(dayKey(date)).toBe('2024-02-29');
  expect(addMemory(data, 1, null, date)).toBe(true);
  data.together = true;
  expect(addMemory(data, 1, '小熊', date)).toBe(false);
  data.together = false;
  expect(addMemory(data, 1, '小熊', date)).toBe(false);
  expect(data.days['2024-02-29']).toEqual({ 1:{actor:'bear',shared:true} });
  expect(addMemory(data, 1, '小狐狸', new Date(2024,2,1))).toBe(true);
  expect(data.days['2024-03-01'][1]).toEqual({actor:'fox',shared:false});
});

it('keeps only the fixed companion identity, never unfamiliar text', () => {
  const data = {enabled:true,days:{}};
  for (let n=1;n<=20;n++) expect(addMemory(data,n,'unknown text')).toBe(true);
  expect(JSON.stringify(data)).not.toContain('unknown text');
  expect(Object.keys(Object.values(data.days)[0])).toHaveLength(20);
});
