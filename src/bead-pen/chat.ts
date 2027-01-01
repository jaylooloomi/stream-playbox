/** 直播猜圖的聊天室作答：留言是 1、2、3 才算，一人一票，可改。只讀聊天室。 */
export function parseChoice(text: string): number {
  const s = text
    .trim()
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/^[!！]\s*/, '');
  return /^[123]$/.test(s) ? Number(s) - 1 : -1;
}

export class ChoiceVotes {
  private byUser = new Map<string, number>();

  cast(user: string, choice: number): void {
    this.byUser.set(user, choice);
  }

  counts(): [number, number, number] {
    const n: [number, number, number] = [0, 0, 0];
    for (const choice of this.byUser.values()) n[choice]++;
    return n;
  }

  clear(): void {
    this.byUser.clear();
  }
}
