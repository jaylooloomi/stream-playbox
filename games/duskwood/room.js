// Only ciphertext and a random topic pass through the public broker.
// The invitation secret stays in the fragment, outside the HTTP request.
const randomHex = (n) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
const encoder = new TextEncoder();
const decoder = new TextDecoder();
export async function connectRoom(id, ui, receive, ready, stop) {
  const { connect } = await import('mqtt');
  const guest = !!id;
  const token = id || randomHex(48);
  if (!/^[a-f0-9]{96}$/.test(token)) throw Error('Invalid invite');
  const key = await crypto.subtle.importKey(
    'raw',
    Uint8Array.from(token.slice(32).match(/../g), (h) => parseInt(h, 16)),
    'AES-GCM',
    false,
    ['encrypt', 'decrypt'],
  );
  const topic = 'duskwood/v1/' + token.slice(0, 32);
  const me = randomHex(16);
  const client = connect('wss://broker.emqx.io:8084/mqtt', {
    reconnectPeriod: 0,
    connectTimeout: 15000,
    keepalive: 25,
  });
  let other,
    ended = false,
    serial = 0,
    last = 0,
    seen = Date.now(),
    out = Promise.resolve(),
    incoming = Promise.resolve();
  let deadline = setTimeout(() => finish('連線逾時，請重試'), 20000);
  const beat = setInterval(() => {
    if (!other) return;
    if (Date.now() - seen > 90000) finish('對方連線逾時');
    else send('ping');
  }, 12000);
  function finish(reason, notify = false) {
    if (ended) return;
    if (notify && other) send('bye');
    ended = true;
    clearTimeout(deadline);
    clearInterval(beat);
    stop(reason);
    out.finally(() => client.end(!notify));
  }
  function send(kind, data, to = other) {
    const bytes = encoder.encode(
      JSON.stringify({ kind, data, to, from: me, serial: ++serial }),
    );
    out = out
      .then(async () => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const cipher = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv },
          key,
          bytes,
        );
        const body = new Uint8Array(12 + cipher.byteLength);
        body.set(iv);
        body.set(new Uint8Array(cipher), 12);
        client.publish(topic, body, { qos: 1 });
      })
      .catch(() => finish('訊息傳送失敗'));
  }
  function begin(from) {
    other = from;
    seen = Date.now();
    clearTimeout(deadline);
    ready((data) => send('game', data));
  }
  async function read(body) {
    let m;
    try {
      m = JSON.parse(
        decoder.decode(
          await crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: body.slice(0, 12) },
            key,
            body.slice(12),
          ),
        ),
      );
    } catch {
      return;
    }
    if (ended || !m || m.from === me || (m.to && m.to !== me)) return;
    if (!guest && m.kind === 'join') {
      if (other) {
        if (other !== m.from) send('full', null, m.from);
        return;
      }
      send('welcome', null, m.from);
      begin(m.from);
    } else if (guest && !other && m.to === me) {
      if (m.kind === 'full') return finish('房間已滿');
      if (m.kind !== 'welcome') return;
      begin(m.from);
    }
    if (!other || other !== m.from || m.serial <= last) return;
    last = m.serial;
    seen = Date.now();
    if (m.kind === 'bye') finish('對方已離開房間');
    if (m.kind === 'game' && !receive(m.data)) finish('棋局不同步，請重新開房');
  }
  client.on('message', (name, body, packet) => {
    if (name !== topic || body.length > 2048 || packet.retain) return;
    incoming = incoming.then(() => read(body)).catch(() => finish('同步失敗'));
  });
  client.on('connect', () =>
    client.subscribe(topic, { qos: 1 }, (err, granted) => {
      if (ended) return;
      if (err || !granted?.length || granted[0].qos > 2)
        return finish('無法加入房間');
      clearTimeout(deadline);
      if (guest) {
        send('join');
        deadline = setTimeout(() => finish('房間已關閉或房主未回應'), 18000);
      } else {
        const link = new URL(location.href);
        link.search = '?mode=duel';
        link.hash = 'room=' + token;
        ui(link.href);
      }
    }),
  );
  client.on('error', () => finish('無法連線，請檢查網路後重試'));
  client.on('close', () => finish('連線中斷，請重新開房'));
  window.addEventListener('pagehide', () => finish('已離開房間', true), {
    once: true,
  });
  return (reason) => finish(reason, true);
}
