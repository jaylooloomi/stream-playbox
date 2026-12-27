// Optional side order. Only newly credited, correctly sorted grains count.
export function newOrder() {
  return { visible: false, first: 0, matched: false, extra: 0 };
}
export function fillOrder(o, kind) {
  if (!o.visible) return { ...o, visible: true, first: 1 - kind };
  if (kind !== (o.matched ? 1 - o.first : o.first)) return o;
  if (!o.matched) return { ...o, matched: true };
  return { visible: false, first: 0, matched: false, extra: o.extra + 3 };
}
export function orderLabel(o) {
  const names = ['白米', '玉米'];
  return (
    '點單 +3　' +
    (o.matched ? '✓ ' : '') +
    names[o.first] +
    ' → ' +
    names[1 - o.first] +
    '（可略）'
  );
}

export function playHint(order, chain) {
  const goal = chain >= 3 ? '連夾中，每粒 +1' : '連對第 3 粒起每粒 +1';
  const action = order.visible ? orderLabel(order) : '左米右玉米，拖入碗後放手';
  return goal + ' · ' + action;
}
