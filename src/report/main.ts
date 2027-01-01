import { PORTAL_GAMES } from '../portal/gamesCatalog';
import { languagePicker, locale, translator } from '../i18n/tr';
import { diagnostics, issueUrl, openIssuesUrl, PROBLEM_NAMES, PROBLEMS, reportText, type Problem, type Report, type Saved } from './issue';
import { table } from './lang';

declare global {
  interface Window {
    playboxReport: { cleanUrl(text: string): string; cleanText(text: string, max?: number): string };
  }
}
const { tr, localize } = translator(table);
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const game = $<HTMLSelectElement>('game');
const what = $<HTMLTextAreaElement>('what');
const diag = $<HTMLTextAreaElement>('diag');
const send = $<HTMLAnchorElement>('send');
const known = $<HTMLAnchorElement>('known');
const plain = $<HTMLTextAreaElement>('plain');

localize();
$('language').append(languagePicker());
document.querySelector<HTMLAnchorElement>('header a')!.href = '../';
const papers = document.createElement('optgroup');
papers.label = tr('紙雕童話館');
for (const g of PORTAL_GAMES) {
  if (g.status !== 'playable') continue;
  (g.id.startsWith('paper-') ? papers : game).append(new Option(g.copy[locale].title, g.id));
}
game.append(papers, new Option(tr('遊戲大廳'), 'lobby'));
for (const p of PROBLEMS) {
  const label = document.createElement('label');
  const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'problem', value: p });
  const text = document.createElement('span');
  text.textContent = tr(PROBLEM_NAMES[p]);
  label.append(input, text);
  $('problems').append(label);
}

function read(id: string): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(`pawty_report:${id}`)!) as Saved | null;
    return saved && Array.isArray(saved.errors) ? saved : null;
  } catch {
    return null;
  }
}
/** Opened from a game, or that game was played within the last half hour. */
function likelyGame(): string {
  const ids = new Set([...game.options].map((o) => o.value));
  const asked = new URLSearchParams(location.search).get('game') ?? '';
  if (asked && ids.has(asked)) return asked;
  try {
    const last = localStorage.getItem('pawty_report_last') ?? '';
    if (ids.has(last) && Date.now() - (read(last)?.at ?? 0) < 30 * 60e3) return last;
  } catch {
    /* Storage blocked: the player chooses. */
  }
  return '';
}
function graphicsName(): string {
  try {
    const gl = document.createElement('canvas').getContext('webgl');
    if (!gl) return 'WebGL unavailable';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return name;
  } catch {
    return 'unknown';
  }
}
const device = {
  browser: navigator.userAgent.slice(0, 240),
  gpu: graphicsName().slice(0, 120),
  view: `${innerWidth}x${innerHeight} @${devicePixelRatio}`,
};
const clean = (text: string) =>
  text.split('\n').map((line) => window.playboxReport.cleanText(line, 400)).join('\n');

const current = (): Report => ({
  game: game.value,
  problem: (document.querySelector<HTMLInputElement>('[name=problem]:checked')?.value ?? '') as Problem,
  what: what.value,
  diag: clean(diag.value),
});
const complete = (r: Report) => !!r.game && !!r.problem && !!r.what.trim();
function refresh(): void {
  const report = current();
  // A real link: phones open the GitHub app or a new tab without a blocked popup.
  if (complete(report)) {
    send.href = issueUrl(report);
    $('message').textContent = '';
  } else send.removeAttribute('href');
  send.tabIndex = 0;
  send.setAttribute('role', 'link');
  known.hidden = !report.game;
  if (report.game) known.href = openIssuesUrl(report.game);
  $('copied').textContent = '';
  if (!plain.hidden) plain.value = complete(report) ? reportText(report) : '';
}
function checkComplete(): boolean {
  if (complete(current())) return true;
  $('message').textContent = tr('請先選遊戲、選問題，再寫一句話。');
  (!game.value ? game : !current().problem ? document.querySelector<HTMLElement>('[name=problem]') : what)?.focus();
  return false;
}
game.onchange = () => {
  diag.value = diagnostics(game.value, game.value ? read(game.value) : null, device);
  refresh();
};
$('form').addEventListener('input', refresh);
$('form').addEventListener('submit', (e) => e.preventDefault());
send.addEventListener('click', (e) => {
  if (!checkComplete()) e.preventDefault();
});
send.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !checkComplete()) e.preventDefault();
});
$('copy').onclick = async () => {
  if (!checkComplete()) return;
  const text = reportText(current());
  try {
    await navigator.clipboard.writeText(text);
    $('copied').textContent = tr('已複製');
  } catch {
    plain.hidden = false;
    plain.value = text;
    plain.select();
    $('copied').textContent = tr('無法自動複製，請選取下面的文字。');
  }
};
game.value = likelyGame();
diag.value = diagnostics(game.value || 'unknown', game.value ? read(game.value) : null, device);
refresh();
