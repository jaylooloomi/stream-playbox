/**
 * 依幀時間調整解析度倍率。
 * 降了卻沒變快，代表是系統鎖幀（例如 iPhone 低耗電模式鎖 30 fps），還原並停手。
 * 只是一時卡頓的話，順了一陣子會試著升回來，長時間直播才不會一直糊著。
 */
export class QualityGovernor {
  private readonly max: number;
  private slow = 0;
  private smooth = 0;
  private frames = 0;
  private sum = 0;
  private raises = 0;
  private trial: { from: number; before: number } | null = null;
  private locked = false;

  constructor(public ratio: number, private readonly min = 0.75) {
    this.max = ratio;
  }

  /** dt 要傳沒截斷的真實幀時間；回傳 true 代表 ratio 有變 */
  sample(dt: number): boolean {
    // 半秒以上是切分頁或載入造成的單次停頓，不算
    if (this.locked || dt > 0.5) return false;
    this.sum += dt;
    // 湊滿 45 幀或 2 秒就評一次；極慢的機器才不用等太久
    if (++this.frames < 45 && this.sum < 2) return false;
    const avg = this.sum / this.frames;
    this.frames = this.sum = 0;
    if (this.trial) {
      const { from, before } = this.trial;
      this.trial = null;
      if (avg > before * 0.92) {
        this.locked = true;
        this.ratio = from;
        return true;
      }
    }
    if (avg > 0.024) {
      this.smooth = 0;
      if (++this.slow < 2 || this.ratio <= this.min) return false;
      this.slow = 0;
      this.trial = { from: this.ratio, before: avg };
      this.ratio = Math.max(this.min, this.ratio - 0.4);
      return true;
    }
    this.slow = 0;
    if (this.ratio >= this.max || this.raises >= 3 || ++this.smooth < 40) return false;
    this.smooth = 0;
    this.raises++;
    this.ratio = Math.min(this.max, this.ratio + 0.4);
    return true;
  }
}
