import type { CoinKind } from './choreography';

/** 每種硬幣的圖案（24×24 的 SVG 路徑）：不靠顏色也分得出來，桌上的硬幣和菜單共用 */
export const EMBLEM: Record<CoinKind, string> = {
  // 貓掌
  silver: 'M12 12c3.4 0 6 2.8 6 5.4 0 2-1.500 3.100-3.300 3.100-1.100 0-1.700-.5-2.700-.5s-1.600.5-2.700.5C7.500 20.500 6 19.400 6 17.400 6 14.800 8.600 12 12 12zM5 8.500a2 2.800 0 1 0 .01 0zM9.300 3.800a2 2.900 0 1 0 .01 0zM14.700 3.800a2 2.900 0 1 0 .01 0zM19 8.500a2 2.800 0 1 0 .01 0z',
  // 魚
  gold: 'M2 12c3-5.500 10-7 14.500-1.600L22 6v12l-5.500-4.400C12 19 5 17.500 2 12z',
  // 星星
  copper: 'M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700l-6.300 3.600 1.500-7.100L1.800 9.400 9 8.600z',
  // 愛心
  lucky: 'M12 21C5 15.500 2 12.200 2 8.300 2 5.300 4.300 3 7.200 3c1.900 0 3.700 1 4.800 2.700C13.100 4 14.900 3 16.800 3 19.700 3 22 5.300 22 8.300c0 3.900-3 7.200-10 12.700z',
};

export const COIN_KINDS = ['silver', 'gold', 'copper', 'lucky'] as const satisfies readonly CoinKind[];

export const emblemUrl = (kind: CoinKind): string =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 34 34"><path fill="#2e1c12" d="${EMBLEM[kind]}"/></svg>`)}")`;
