import type { CoinKind } from './choreography';

export type Mood = 'pinch' | 'pinchAgain' | 'jam' | 'perfect' | 'lucky' | 'bored' | 'fever' | 'late' | 'yum' | 'sneeze' | 'order' | 'feast' | 'calm' | 'tips' | 'nap' | 'yawn' | 'bat' | 'boo' | 'snoop' | 'laser' | 'wave';

/** 貓的台詞。貓是嘴賤的那個，玩家才是出糗的那個。 */
const LINES: Record<Mood, readonly string[]> = {
  pinch: ['喵哈哈哈！', '那是門，不是握手', '手借我當門擋？', '我什麼都沒看到'],
  pinchAgain: ['第幾次了？', '又來？', '學不會耶你'],
  jam: ['你是不是手滑', '兩枚？貪心喔', '卡住了啦', '快推，我拉不動', '門要壞了喵'],
  perfect: ['嗯，還行', '手速可以喔', '剛剛是運氣吧', '好啦，承認你厲害'],
  lucky: ['粉紅色！我的！', '這枚特別好吃', '再來一枚這個'],
  bored: ['……在嗎？', '餓了', '硬幣在桌上，看到沒', '我可以等，但會記仇'],
  fever: ['停不下來！', '再來！再來！', '肚子還有位子'],
  yum: ['好吃', '再來一枚', '存起來存起來', '這是我的房租', '謝謝老闆'],
  sneeze: ['哈……啾！', '有灰塵啦！', '這枚灑胡椒？'],
  feast: ['通通端上來！', '餓了，什麼都行！', '全部都要！'],
  calm: ['門懶得理你了', '趁現在，兩枚兩枚拿'],
  tips: ['戳得準，有小費！', '給我看完美的！'],
  nap: ['Zzz……', '呼……五分鐘就好……', 'Zzz……罐罐……'],
  yawn: ['哈——啊——', '數錢好累', '今天的班好長'],
  bat: ['按這裡！看到沒！', '投錢投錢投錢', '客人呢？'],
  snoop: ['那邊還有錢吧？', '三、五、八……都我的', '誰在偷看我的錢'],
  laser: ['有光點！', '別跑！', '抓到……沒有'],
  wave: ['錢在跳舞？', '不要動！在數了！', '我看到了喔'],
  boo: ['嚇到了吧！', '哇！', '收保護費！'],
  order: ['對，就是這個！', '你懂我', '服務生不錯'],
  late: ['快快快！', '最後幾口！'],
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
export type Riddle = 'count' | 'paw' | 'coin' | 'side';
export const RIDDLES: Record<Riddle, string> = {
  count: '猜猜看！\n下一口拿 1 枚還是 2 枚？',
  paw: '猜猜看！\n我會用左掌還是右掌？',
  coin: '猜猜看！\n下一枚是金、銀還是銅？',
  side: '猜猜看！\n會拿左邊還是右邊的錢？',
};

const COIN_NAME = { gold: '金幣', silver: '銀幣', copper: '銅幣' };

/** 錢堆左右的分界 */
export const PILE_MID = 0.75;

/** 左右以觀眾看到的畫面為準 */
export function riddleAnswer(riddle: Riddle, plan: { coins: 1 | 2; pawSide: -1 | 1 }, kind: CoinKind, fromX = 0): string {
  if (riddle === 'side') return `答案是${fromX < PILE_MID ? '左' : '右'}邊的錢！`;
  if (riddle === 'count') return plan.coins === 2 ? '答案是 2 枚！又貪心了' : '答案是 1 枚！今天很乖';
  if (riddle === 'paw') return `答案是畫面${plan.pawSide < 0 ? '左' : '右'}邊這隻！`;
  return kind === 'lucky' ? '是粉紅幸運幣！全部猜錯！' : `答案是${COIN_NAME[kind]}！你猜對了嗎？`;
}

/** 每日同題：全台灣同一天拿到同一份錢堆 */
export function dailySeed(now: Date): { seed: number; label: string; day: number } {
  const tw = new Date(now.getTime() + 8 * 3600_000);
  const [y, m, d] = [tw.getUTCFullYear(), tw.getUTCMonth() + 1, tw.getUTCDate()];
  return { seed: y * 10000 + m * 100 + d, label: `${m}/${d}`, day: Math.floor(tw.getTime() / 86400_000) };
}
