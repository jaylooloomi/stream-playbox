import { existsSync, readdirSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { runInNewContext } from 'vm';
import { describe, expect, it } from 'vitest';
import { parseTable } from '../i18n/tr';
import { diagnostics, issueUrl, loginUrl, MAX_LOGIN_URL, PROBLEM_NAMES, PROBLEMS, type Report } from './issue';
import { table } from './lang';

const ROOT = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');
const source = read('public/report.js');
interface Cleaner {
  cleanUrl(t: string): string;
  cleanText(t: string, max?: number): string;
  pageId(p: string): string;
}
const window = {} as { playboxReport: Cleaner };
runInNewContext(source, { window, document: { currentScript: null }, URL });
const { cleanUrl, cleanText, pageId } = window.playboxReport;

describe('cleaning', () => {
  const secret = 'Zm9vYmFyYmF6cXV4MTIzNDU2Nzg5MA';
  it('never keeps a room key, in an address or inside an error', () => {
    const link = `https://x.io/vtuber-playbox/games/duskwood/?mode=duel&token=${secret}#room=abc.${secret}`;
    for (const out of [cleanUrl(link), cleanText(`Failed at ${link}:12:3`), cleanText(`#room=short.key`), cleanText(`key ${secret} bad`)]) {
      expect(out).not.toContain(secret);
      expect(out).not.toMatch(/abc|short\.key|token/);
    }
    expect(cleanUrl(link)).toBe('x.io/vtuber-playbox/games/duskwood/?mode=duel (# removed)');
  });
  it('drops email addresses and unknown settings, keeps useful ones', () => {
    expect(cleanText('hi someone@example.com!')).toBe('hi [removed]!');
    expect(cleanUrl('https://x.io/a/?name=Amy&lang=ja&seed=42')).toBe('x.io/a/?lang=ja&seed=42');
  });
  it('keeps the file and line of an error', () => {
    expect(cleanText('at f (https://x.io/assets/duskwood-BvJ9h6FG.js:10:2041)')).toBe('at f (x.io/assets/duskwood-BvJ9h6FG.js:10:2041)');
    expect(cleanText("Cannot read properties of undefined (reading 'x')")).toBe("Cannot read properties of undefined (reading 'x')");
  });
  it('knows which game a page is', () => {
    expect(pageId('/vtuber-playbox/games/1a2b/')).toBe('1a2b');
    expect(pageId('/vtuber-playbox/serpent-apex/')).toBe('serpent-apex');
    expect(pageId('/vtuber-playbox/duskwood/')).toBe('duskwood');
    expect(pageId('/vtuber-playbox/')).toBe('lobby');
  });
});

describe('issue form', () => {
  const report: Report = { game: 'cat-bank', problem: 'stuck', what: '按下開始後，貓就不動了', diag: 'game: cat-bank' };
  it('fills exactly the fields the GitHub form has', () => {
    const form = read('.github/ISSUE_TEMPLATE/bug.yml');
    const ids = [...form.matchAll(/^ {4}id: (\w+)/gm)].map((m) => m[1]);
    const q = new URL(issueUrl(report)).searchParams;
    expect(q.get('template')).toBe('bug.yml');
    for (const key of q.keys()) if (!['template', 'title'].includes(key)) expect(ids).toContain(key);
    expect(q.get('title')).toBe('[cat-bank] 卡住不能玩：按下開始後，貓就不動了');
    expect(q.get('problem')!.split(' ')[0]).toBe('stuck');
  });
  it('stays short enough to survive the login redirect without cutting the player off', () => {
    for (const what of ['貓'.repeat(200), '😿'.repeat(100), 'a b '.repeat(50)]) {
      const saved = { at: 0, build: 'a1b2c3d4', url: 'x', lang: 'ko', view: '390x844', errors: [1, 2, 3].map((second) => ({ second, text: '錯'.repeat(300) })) };
      const url = issueUrl({ ...report, what, diag: diagnostics('cat-bank', saved, { browser: 'B'.repeat(240), gpu: 'G'.repeat(120), view: '' }) });
      expect(loginUrl(url).length).toBeLessThanOrEqual(MAX_LOGIN_URL);
      expect(new URL(url).searchParams.get('what')).toBe(what.trim());
      expect(new URL(url).searchParams.get('diag')).toContain('build: a1b2c3d4');
    }
  });
  it('uses the same problem list in the label workflow', () => {
    const workflow = read('.github/workflows/label-reports.yml');
    for (const p of PROBLEMS) expect(workflow).toContain(`'${p}'`);
  });
});

describe('coverage', () => {
  it('has all four languages for every text on the page', () => {
    const map = parseTable(table);
    for (const [key, cells] of map) {
      expect(cells.length, key).toBe(4);
      expect(cells.every(Boolean), key).toBe(true);
      expect(cells[1] + cells[3], key).not.toMatch(/[\u4e00-\u9fff]/);
    }
    for (const name of Object.values(PROBLEM_NAMES)) expect(map.has(name), name).toBe(true);
    const html = read('report/index.html').replace(/<!--.*?-->/gs, '');
    for (const [, text] of html.matchAll(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g)) expect(map.has(text.trim()), text).toBe(true);
    for (const [, text] of read('src/report/main.ts').matchAll(/tr\('([^']+)'\)/g)) expect(map.has(text), text).toBe(true);
  });
  it('gives every game a place for its link', () => {
    for (const id of readdirSync(resolve(ROOT, 'games'))) {
      if (!existsSync(resolve(ROOT, 'games', id, 'index.html')) || id.startsWith('paper-')) continue;
      expect(source, id).toContain(`'${id}': [[`);
    }
    expect(read('public/serpent-apex/index.html')).toContain('src="../report.js"');
  });
});
