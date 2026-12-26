import { it, expect } from 'vitest';
import { newOrder, fillOrder, orderLabel } from './orders.js';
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
