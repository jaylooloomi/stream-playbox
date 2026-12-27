import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

it('the bundled font subset covers every character the game can show', () => {
  const dir = 'src/cat-bank';
  const have = new Set(readFileSync(`${dir}/fonts/chars.txt`, 'utf8'));
  const files = [...readdirSync(dir).filter((f) => /\.(ts|css)$/.test(f) && !f.includes('.test.')).map((f) => `${dir}/${f}`), 'games/cat-bank/index.html'];
  const missing = new Set<string>();
  for (const f of files) {
    const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    // 表情符號交給系統字型
    for (const c of text) if (c > ' ' && !have.has(c) && !/\p{Extended_Pictographic}/u.test(c)) missing.add(c);
  }
  expect([...missing].join('')).toBe('');
});
