/** 1A2B 的聊天室投票：解析留言、一人一票。只讀聊天室，與畫面無關。 */

/** 整句就是四個不重複的數字才算一票（可加 ! 或用全形），否則回傳空字串。 */
export function parseGuess(text: string): string {
  const s = text
    .trim()
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/^[!！]\s*/, '');
  return /^\d{4}$/.test(s) && new Set(s).size === 4 ? s : '';
}

/** 第一票進來才倒數；改投會覆蓋；同票時先投的組合勝出。 */
export class GuessRound {
  private byUser = new Map<string, string>();
  private left = 0;

  constructor(readonly seconds: number) {}

  get voters(): number {
    return this.byUser.size;
  }

  get remaining(): number {
    return Math.max(0, this.left);
  }

  cast(user: string, guess: string): void {
    if (!this.byUser.size) this.left = this.seconds;
    this.byUser.delete(user);
    this.byUser.set(user, guess);
  }

  tally(): { guess: string; votes: number }[] {
    const count = new Map<string, number>();
    for (const guess of this.byUser.values()) count.set(guess, (count.get(guess) ?? 0) + 1);
    return [...count].map(([guess, votes]) => ({ guess, votes })).sort((a, b) => b.votes - a.votes);
  }

  /** 時間到回傳得票最高的組合並清空；還沒到回傳空字串。 */
  tick(dt: number): string {
    if (!this.byUser.size) return '';
    this.left -= dt;
    if (this.left > 0) return '';
    const winner = this.tally()[0].guess;
    this.clear();
    return winner;
  }

  clear(): void {
    this.byUser.clear();
    this.left = 0;
  }
}
