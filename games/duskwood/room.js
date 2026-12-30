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
    reconnectPeriod: 2000,
    resubscribe: false,
    connectTimeout: 15000,
    keepalive: 25,
  });
  // Keep unacknowledged game commands in this tab only. MQTT reconnects
  // with a clean session, so the broker never retains a match.
  const unsent = new Map();
  let sent = 0,
    received = 0,
    rejoining = false;
  function resend() {
    for (const data of unsent.values()) send('game', data);
  }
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
    ready((data) => {
      if (ended) return;
      if (unsent.size >= 128) return finish('同步失敗');
      const message = { ...data, index: ++sent };
      unsent.set(sent, message);
      if (!rejoining) send('game', message);
    });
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
    if (m.kind === 'resume') resend();
    if (m.kind === 'ack' && Number.isSafeInteger(m.data)) unsent.delete(m.data);
    if (m.kind === 'game') {
      const index = m.data?.index;
      if (!Number.isSafeInteger(index) || index < 1) return finish('同步失敗');
      if (index > received + 1) {
        send('resume');
        return;
      }
      if (index === received + 1) {
        if (!receive(m.data)) return finish('棋局不同步，請重新開房');
        received = index;
      }
      send('ack', index);
    }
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
      if (other) {
        rejoining = false;
        send('resume');
        resend();
        return;
      }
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
  client.on('error', () => {
    if (!other) finish('無法連線，請檢查網路後重試');
  });
  client.on('close', () => {
    if (ended) return;
    if (!other) return finish('連線中斷，請重新開房');
    if (!rejoining)
      deadline = setTimeout(() => finish('連線中斷，請重新開房'), 45000);
    rejoining = true;
  });
  window.addEventListener('pagehide', () => finish('已離開房間', true), {
    once: true,
  });
  return (reason) => finish(reason, true);
}
