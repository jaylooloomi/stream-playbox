/** Builds the prefilled GitHub form address. The player still presses Submit on GitHub. */
export const REPO = 'https://github.com/jaylooloomi/vtuber-playbox';
export const PROBLEMS = ['black-screen', 'stuck', 'slow', 'no-sound', 'controls', 'display', 'connection', 'other'] as const;
export type Problem = (typeof PROBLEMS)[number];
/** Read by whoever fixes it, so always Traditional Chinese. */
export const PROBLEM_NAMES: Record<Problem, string> = {
  'black-screen': '黑畫面或打不開',
  stuck: '卡住不能玩',
  slow: '很慢或會頓',
  'no-sound': '沒聲音',
  controls: '操作沒反應',
  display: '畫面或文字怪怪的',
  connection: '連線問題',
  other: '其他',
};
/** Signed-out players go through a login redirect that fails somewhere between 6,900 and 7,600 characters. */
export const MAX_LOGIN_URL = 6000;
export const loginUrl = (url: string) => `https://github.com/login?return_to=${encodeURIComponent(url)}`;

export interface Report {
  game: string;
  problem: Problem;
  what: string;
  diag: string;
}

/** Cut by whole characters, so an emoji is never split in half. */
const cut = (text: string, max: number) => {
  const all = [...text];
  return all.length > max ? all.slice(0, max - 1).join('') + '…' : text;
};

export function issueTitle({ game, problem, what }: Report): string {
  return `[${game}] ${PROBLEM_NAMES[problem]}：${cut(what.replace(/\s+/g, ' ').trim(), 40)}`;
}

export function issueUrl(report: Report): string {
  const build = (diag: string) =>
    `${REPO}/issues/new?${new URLSearchParams({
      template: 'bug.yml',
      title: issueTitle(report),
      game: report.game,
      problem: `${report.problem} ${PROBLEM_NAMES[report.problem]}`,
      what: report.what.trim(),
      diag,
    })}`;
  // Too long: shorten the diagnostics from the end. The player's own words always stay whole.
  const lines = report.diag.trim().split('\n');
  let url = build(lines.join('\n'));
  while (loginUrl(url).length > MAX_LOGIN_URL && lines.length) {
    const last = lines.pop()!;
    if (last.length > 60) lines.push(cut(last, Math.floor(last.length / 2)));
    url = build([...lines, '(shortened)'].join('\n'));
  }
  return url;
}

export const openIssuesUrl = (game: string) =>
  `${REPO}/issues?${new URLSearchParams({ q: `is:issue is:open label:"game:${game}"` })}`;

/** The same report as plain text, for pasting anywhere. */
export const reportText = (report: Report) =>
  `${issueTitle(report)}\n\n${report.what.trim()}\n\n${report.diag.trim()}`;

export interface Saved {
  at: number;
  build: string;
  url: string;
  lang: string;
  view: string;
  errors: { text: string; second: number }[];
}

/** Most useful lines first: `issueUrl` drops from the end. */
export function diagnostics(game: string, saved: Saved | null, device: { browser: string; gpu: string; view: string }): string {
  return [
    `game: ${game}`,
    `build: ${saved?.build ?? 'unknown (game not opened in this browser)'}`,
    ...(saved ? [`page: ${saved.url}`, `language: ${saved.lang}`] : []),
    `screen: ${saved?.view ?? device.view}`,
    `graphics: ${device.gpu}`,
    ...(saved?.errors.length ? saved.errors.map((e) => `error at ${e.second}s: ${e.text}`).reverse() : ['errors: none recorded']),
    `browser: ${device.browser}`,
  ].join('\n');
}
