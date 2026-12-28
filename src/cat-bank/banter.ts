import { tr } from '../../games/cat-bank/lang';
import type { BankEvent, CoinKind, CyclePlan } from './choreography';

export type Mood = 'pinch' | 'pinchAgain' | 'jam' | 'perfect' | 'lucky' | 'bored' | 'fever' | 'late' | 'yum' | 'order' | 'feast' | 'calm' | 'tips';

/** 貓的台詞。貓是嘴賤的那個，玩家才是出糗的那個。 */
const LINES: Record<Mood, readonly string[]> = {
  pinch: [tr('喵哈哈哈！'), tr('那是門，不是握手'), tr('手借我當門擋？'), tr('我什麼都沒看到')],
  pinchAgain: [tr('第幾次了？'), tr('又來？'), tr('學不會耶你')],
  jam: [tr('你是不是手滑'), tr('兩枚？貪心喔'), tr('卡住了啦'), tr('快推，我拉不動'), tr('門要壞了喵')],
  perfect: [tr('嗯，還行'), tr('手速可以喔'), tr('剛剛是運氣吧'), tr('好啦，承認你厲害')],
  lucky: [tr('粉紅色！我的！'), tr('這枚特別好吃'), tr('再來一枚這個')],
  bored: [tr('……在嗎？'), tr('餓了'), tr('硬幣在桌上，看到沒'), tr('我可以等，但會記仇')],
  fever: [tr('停不下來！'), tr('再來！再來！'), tr('肚子還有位子')],
  yum: [tr('好吃'), tr('再來一枚'), tr('存起來存起來'), tr('這是我的房租'), tr('謝謝老闆')],
  feast: [tr('通通端上來！'), tr('餓了，什麼都行！'), tr('全部都要！')],
  calm: [tr('門懶得理你了'), tr('趁現在，兩枚兩枚拿')],
  tips: [tr('戳得準，有小費！'), tr('給我看完美的！')],
  order: [tr('對，就是這個！'), tr('你懂我'), tr('服務生不錯')],
  late: [tr('快快快！'), tr('最後幾口！')],
};

/** 挑台詞：同一種情緒連續兩次不會講一樣的話 */
export class Banter {
  private last = new Map<Mood, number>();

  constructor(private rand: () => number = Math.random) {}

  say(mood: Mood): string {
    const lines = LINES[mood];
    const prev = this.last.get(mood);
    let i = Math.floor(this.rand() * (prev === undefined ? lines.length : lines.length - 1));
    if (prev !== undefined && i >= prev) i++;
    this.last.set(mood, i);
    return lines[i];
  }
}

/** 直播猜謎：先給觀眾時間在聊天室打字，下一口演到一半才揭曉 */
export type Riddle = 'count' | 'paw' | 'coin' | 'side' | 'taps' | 'pokes' | 'twins' | 'pat' | 'jam' | 'gold' | 'tugs' | 'hesitate';
/** 火氣燈三格；超過三格（貓膩了還硬貪心）也只有三格 */
export const fire = (heat: number): string => '●'.repeat(Math.min(3, heat)) + '○'.repeat(Math.max(0, 3 - heat));

export const RIDDLES: Record<Riddle, string> = {
  count: tr('下一口拿 1 枚還是 2 枚？'),
  paw: tr('我會用左掌還是右掌？'),
  coin: tr('下一枚是金、銀還是銅？'),
  side: tr('會拿左邊還是右邊的錢？'),
  pokes: tr('下一口會卡住，推第幾下才通？'),
  twins: tr('下一口兩枚，會一樣還是不一樣？'),
  taps: tr('我會先拍幾下才拿？'),
  jam: tr('下一口兩枚，會並排卡住還是疊著卡住？'),
  gold: tr('下一口兩枚，裡面有沒有金幣？'),
  tugs: tr('卡住之後，我會拉幾下才放棄？'),
  hesitate: tr('手會直接放錢，還是先猶豫一下？'),
  pat: tr('推完之後，我會不會拍你的手？'),
};

const COIN_NAME = { gold: tr('金幣'), silver: tr('銀幣'), copper: tr('銅幣') };

/** 要拿兩枚才成立的題目 */
export const NEEDS_TWO: readonly Riddle[] = ['pokes', 'twins', 'pat', 'jam', 'gold', 'tugs'];

/** 哪個時間點畫面上才看得到答案 */
export const REVEAL: Record<Riddle, BankEvent> = { count: 'drop', coin: 'drop', side: 'drop', twins: 'drop', paw: 'drag', taps: 'drag', pokes: 'pop', pat: 'purr', jam: 'jam', gold: 'drop', tugs: 'confused', hesitate: 'drop' };

/** 錢堆左右的分界 */
export const PILE_MID = 0.75;

/** 左右以觀眾看到的畫面為準 */
export function riddleAnswer(riddle: Riddle, plan: Pick<CyclePlan, 'coins' | 'pawSide' | 'taps' | 'pokes' | 'patsFinger' | 'jamStyle' | 'tugs' | 'hesitate'>, kinds: readonly CoinKind[], fromX = 0): string {
  const kind = kinds[0];
  if (riddle === 'taps') return plan.taps ? tr`答案是拍 ${plan.taps} 下！` : tr('答案是 0 下！直接拿');
  if (riddle === 'pokes') return tr`答案是第 ${plan.pokes} 下！`;
  if (riddle === 'twins') return kinds[0] === kinds[1] ? tr('答案是一樣！') : tr('答案是不一樣！');
  if (riddle === 'pat') return plan.patsFinger ? tr('答案是會！拍下去了') : tr('答案是不會！今天很乖');
  if (riddle === 'jam') return plan.jamStyle === 'stacked' ? tr('答案是疊著卡住！') : tr('答案是並排卡住！');
  if (riddle === 'gold') return kinds.includes('gold') ? tr('答案是有金幣！') : tr('答案是沒有金幣！');
  if (riddle === 'tugs') return tr`答案是拉 ${plan.tugs} 下！`;
  if (riddle === 'hesitate') return plan.hesitate ? tr('答案是猶豫了一下！') : tr('答案是直接放！');
  if (riddle === 'side') return fromX < PILE_MID ? tr('答案是左邊的錢！') : tr('答案是右邊的錢！');
  if (riddle === 'count') return plan.coins === 2 ? tr('答案是 2 枚！又貪心了') : tr('答案是 1 枚！今天很乖');
  if (riddle === 'paw') return plan.pawSide < 0 ? tr('答案是畫面左邊這隻！') : tr('答案是畫面右邊這隻！');
  return kind === 'lucky' ? tr('是粉紅幸運幣！全部猜錯！') : tr`答案是${COIN_NAME[kind]}！你猜對了嗎？`;
}

/** 每日同題：全台灣同一天拿到同一份錢堆 */
export function dailySeed(now: Date): { seed: number; label: string; day: number } {
  const tw = new Date(now.getTime() + 8 * 3600_000);
  const [y, m, d] = [tw.getUTCFullYear(), tw.getUTCMonth() + 1, tw.getUTCDate()];
  return { seed: y * 10000 + m * 100 + d, label: `${m}/${d}`, day: Math.floor(tw.getTime() / 86400_000) };
}
