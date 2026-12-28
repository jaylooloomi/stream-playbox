/** 帶逾時的下載。不用 AbortSignal.timeout：iOS 15 沒有，會讓整個遊戲開不了 */
export async function download(url: string, ms: number, cache?: RequestCache): Promise<Response> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(url, { signal: stop.signal, cache });
    // 內容也算在逾時裡，不能只等到標頭
    const body = res.ok ? await res.arrayBuffer() : null;
    return new Response(body, { status: res.status, headers: res.headers });
  } finally {
    clearTimeout(timer);
  }
}
