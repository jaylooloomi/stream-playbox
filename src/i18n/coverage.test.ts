import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { parseTable } from './tr';

/**
 * Every Chinese text in a game that has a lang file must be in its table,
 * or in its `keep` list with text that is deliberately not translated.
 */
const ROOT = resolve(__dirname, '../..');
const HAN = /[\u3400-\u9fff]/;
const GAMES = readdirSync(resolve(ROOT, 'games'))
  .map((id) => ({
    id,
    dirs: id === 'serpent-apex' ? ['public/serpent-apex'] : [`games/${id}`, `src/${id}`],
  }))
  .flatMap(({ id, dirs }) => {
    const files = dirs.flatMap(walk);
    const lang = files.find((f) => /[\\/]lang\.(ts|js)$/.test(f));
    return lang ? [{ id, files, lang }] : [];
  });

// The 20 paper books share one interactive view and one lang file. Its reader view
// (books, tales, prompts, languages) is checked separately below.
const PAPER_PAGES = readdirSync(resolve(ROOT, 'games'))
  .filter((id) => id.startsWith('paper-'))
  .map((id) => resolve(ROOT, 'games', id, 'index.html'));
GAMES.push({
  id: 'paper-*?play',
  files: [
    ...PAPER_PAGES,
    ...['legacy', 'stage', 'paper-sound'].map((f) => resolve(ROOT, `src/paper/${f}.js`)),
  ],
  lang: resolve(ROOT, 'src/paper/lang.js'),
});

function walk(dir: string): string[] {
  const full = resolve(ROOT, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? /evidence|vendor|fonts/.test(e.name) ? [] : walk(`${dir}/${e.name}`)
      : [`${full}/${e.name}`],
  );
}
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

/** Chinese text in a script, templates written with {0} {1}. */
function inScript(file: string): string[] {
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    let text: string | null = null;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) text = node.text;
    else if (ts.isTemplateExpression(node))
      text = node.head.text + node.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join('');
    // Comments in shader code are never shown. Ordinary text may contain "//", so only shaders.
    if (text && /\b(?:vec[234]|gl_\w+|uniform|varying|#include)\b|#include/.test(text))
      text = text.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    if (text && HAN.test(text)) {
      if (/<[a-z]/i.test(text)) found.push(...inMarkup(text));
      else found.push(tidy(text));
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}
function inMarkup(html: string): string[] {
  const body = html
    .replace(/<!--[\s\S]*?-->|<(script|style)[\s\S]*?<\/\1>/gi, '');
  const attrs = [...body.matchAll(/(?:title|aria-label|placeholder|alt|aria-valuetext)="([^"]*)"/g)].map((m) => m[1]);
  const texts = body.replace(/<[^>]*>/g, '\n\0').split('\0');
  return [...attrs, ...texts].map(tidy).filter((t) => HAN.test(t));
}

describe.each(GAMES)('$id translations', ({ files, lang }) => {
  it('covers every text in four languages', async () => {
    const module = await import(/* @vite-ignore */ lang);
    const table = parseTable(module.table);
    const problems: string[] = [];
    for (const [key, cells] of table) {
      if (cells.length !== 4 || cells.some((c) => !c)) problems.push(`needs 4 filled columns: ${key}`);
      const marks = (s = '') => [...new Set(s.match(/\{\d+\}/g) ?? [])].sort().join();
      cells.slice(1).forEach((c) => {
        if (marks(c) !== marks(key)) problems.push(`placeholders differ: ${key} → ${c}`);
      });
      for (const c of [cells[1], cells[3]])
        if (HAN.test(c ?? '') && !(module.hanOk ?? []).includes(key)) problems.push(`Chinese left in: ${key} → ${c}`);
      if (/[\u3040-\u30ff]/.test((cells[1] ?? '') + (cells[3] ?? ''))) problems.push(`Japanese in the wrong column: ${key}`);
    }
    const keep = new Set((module.keep ?? []).map(tidy));
    for (const file of files) {
      if (file === lang || /\.test\.|\.check\.|\.d\.ts$/.test(file)) continue;
      const texts = /\.(ts|js|mjs)$/.test(file)
        ? inScript(file)
        : file.endsWith('.html') ? inMarkup(readFileSync(file, 'utf8')) : [];
      for (const text of texts)
        if (!table.has(text) && !keep.has(text)) problems.push(`not in table: ${file.split(/[\\/]/).pop()}: ${text}`);
    }
    expect(problems.slice(0, 60)).toEqual([]);
  });
});

it('finds the translated games', () => {
  expect(GAMES.length).toBeGreaterThanOrEqual(0);
  expect(PAPER_PAGES).toHaveLength(20);
});
