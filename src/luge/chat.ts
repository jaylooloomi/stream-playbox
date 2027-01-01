/** 潮風滑車的聊天室押隊：喊紅／藍／黃（或車手名稱），一人一票。只讀聊天室。 */
const words = [
  ['紅', '红', '紅隊', '红队', 'red', '赤', '레드'],
  ['藍', '蓝', '藍隊', '蓝队', 'blue', '青', '블루'],
  ['黃', '黄', '黃隊', '黄队', 'yellow', '옐로', '옐로우'],
];

export function parseTeam(text: string, names: string[] = []): number {
  const s = text.trim().replace(/^[!！]\s*/, '').toLowerCase();
  if (!s) return -1;
  const named = names.findIndex((name) => name.trim().toLowerCase() === s);
  return named >= 0 ? named : words.findIndex((list) => list.includes(s));
}

export class TeamVotes {
  private byUser = new Map<string, number>();

  cast(user: string, team: number): void {
    this.byUser.set(user, team);
  }

  counts(): [number, number, number] {
    const n: [number, number, number] = [0, 0, 0];
    for (const team of this.byUser.values()) n[team]++;
    return n;
  }

  /** 唯一最高票的隊伍；沒人投或平手回傳 -1。 */
  favourite(): number {
    const n = this.counts();
    const top = Math.max(...n);
    return top && n.filter((v) => v === top).length === 1 ? n.indexOf(top) : -1;
  }

  clear(): void {
    this.byUser.clear();
  }
}
