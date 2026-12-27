import { it, expect } from 'vitest';
import { newOrder, fillOrder, orderLabel, playHint } from './orders.js';
it('keeps the streak rule visible when an optional order appears or a streak breaks', () => {
  const order = fillOrder(newOrder(), 0);
  for (const count of [0, 1, 2]) {
    expect(playHint(order, count)).toContain('第 3 粒起每粒 +1');
    expect(playHint(order, count)).toContain('玉米 → 白米');
  }
  expect(playHint(order, 3)).toContain('連夾中，每粒 +1');
});
it('lets a player skip an order without losing progress', () => {
  let order = newOrder();
  order = fillOrder(order, 0);
  expect(orderLabel(order)).toContain('玉米 → 白米');
  expect(fillOrder(order, 0)).toBe(order);
  order = fillOrder(order, 1);
  expect(order.matched).toBe(true);
  expect(fillOrder(order, 1)).toBe(order);
  order = fillOrder(order, 0);
  expect(order).toEqual({ ...newOrder(), extra: 3 });
});
it('issues another order only after a new correct grain', () => {
  let order = newOrder();
  for (const kind of [1, 0, 1, 0, 1, 0]) order = fillOrder(order, kind);
  expect(order.extra).toBe(6);
  expect(order.visible).toBe(false);
});
