/**
 * 依幀時間調整解析度倍率。
 * 連降兩階都沒變快，代表是系統鎖幀（例如 iPhone 低耗電模式鎖 30 fps），還原並暫停一陣子再試；
 * 只降一階看不出來，因為垂直同步會把 26 毫秒和 33 毫秒都湊成 33。
 * 只是一時卡頓的話，順了一陣子會試著升回來，長時間直播才不會一直糊著。
 */
export class QualityGovernor {
  private readonly max: number;
  private slow = 0;
  private smooth = 0;
  private frames = 0;
  private sum = 0;
  private raises = 0;
  /** 不再升回之後連續順跑了幾次評估；夠久就再給機會，直播掛一天才不會越來越糊 */
  private calm = 0;
  private calmNeed = 800;
  /** 剛升回來的觀察期（評估次數） */
  private raised = 0;
  private trial: { from: number; before: number; steps: number } | null = null;
  private rest = 0;
  private nextRest = 200;
  /** 直播軟體本來就常設 30 fps：穩定的 33 毫秒當成正常，不降畫質去試 */
  trust30 = false;
  private worst = 0;

  constructor(public ratio: number, private readonly min = 0.75) {
    this.max = ratio;
  }

  /** 已經降了不少：陰影也該跟著省 */
  get low(): boolean {
    // 一般螢幕的倍率上限是 1、下限 0.75，只看比例永遠降不到
    return this.ratio < this.max && this.ratio <= Math.max(this.min, this.max * 0.7);
  }

  /** dt 要傳沒截斷的真實幀時間；回傳 true 代表 ratio 有變 */
  sample(dt: number): boolean {
    // 半秒以上是切分頁或載入造成的單次停頓，不算
    if (dt > 0.5) return false;
    this.sum += dt;
    this.worst = Math.max(this.worst, dt);
    // 湊滿 45 幀或 2 秒就評一次；極慢的機器才不用等太久
    if (++this.frames < 45 && this.sum < 2) return false;
    const avg = this.sum / this.frames;
    const locked = this.trust30 && avg > 0.031 && this.worst < 0.037;
    this.frames = this.sum = this.worst = 0;
    if (locked && !this.trial) return false;
    if (this.rest > 0) {
      this.rest--;
      return false;
    }
    if (this.trial) {
      const t = this.trial;
      if (avg <= t.before * 0.92) this.trial = null;
      else if (t.steps < 2 && this.ratio > this.min) {
        t.steps++;
        return this.lower();
      } else {
        this.trial = null;
        this.ratio = t.from;
        // 隔幾分鐘再試一次（可能是過熱降頻），每次隔更久
        this.rest = this.nextRest;
        this.nextRest *= 2;
        return true;
      }
    }
    if (this.raised > 0) this.raised--;
    if (avg > 0.024) {
      this.smooth = 0;
      // 一升就變慢：這台就只能到這裡，別再來回跳
      if (this.raised > 0) {
        this.raises = 3;
        // 給過機會還是撐不住，下次隔更久
        this.calmNeed = Math.min(6400, this.calmNeed * 2);
        this.raised = 0;
      }
      this.calm = 0;
      if (++this.slow < 2 || this.ratio <= this.min) return false;
      this.slow = 0;
      this.trial = { from: this.ratio, before: avg, steps: 1 };
      return this.lower();
    }
    this.slow = 0;
    if (++this.calm >= this.calmNeed) this.calm = this.raises = 0;
    if (this.ratio >= this.max || this.raises >= 3 || ++this.smooth < 40) return false;
    this.smooth = 0;
    this.raises++;
    this.raised = 5;
    this.ratio = Math.min(this.max, this.ratio + 0.4);
    return true;
  }

  private lower(): boolean {
    this.ratio = Math.max(this.min, this.ratio - 0.4);
    return true;
  }
}
