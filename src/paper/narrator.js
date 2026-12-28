// Each volume has a byte bundle of unmodified, independently encoded MP3 clips.
export function narrator(book, caption, mouth, status, finish, direct) {
  const path = import.meta.env.BASE_URL + 'paper/voice/';
  let ctx,
    analyser,
    library,
    src,
    run = 0,
    frame;
  let paused = false;
  const samples = new Float32Array(1024);
  async function preload() {
    const get = async (file) => {
      const r = await fetch(path + file, {
        signal: AbortSignal.timeout(12000),
      });
      if (!r.ok) throw Error(file);
      return r;
    };
    const [pages, data] = await Promise.all([
      get(book + '.json').then((r) => r.json()),
      get(book + '.bin').then((r) => r.arrayBuffer()),
    ]);
    return Promise.all(
      pages.map((page) =>
        Promise.all(
          page.map(async (line) => {
            const audio = await ctx.decodeAudioData(
              data.slice(line.offset, line.offset + line.size),
            );
            return { ...line, audio };
          }),
        ),
      ),
    );
  }
  function stop() {
    paused = false;
    run++;
    cancelAnimationFrame(frame);
    if (src) {
      src.stop();
      src.disconnect();
      src = null;
    }
    caption.textContent = '';
    mouth.setAttribute('ry', '1');
  }
  async function unlock() {
    if (!ctx) {
      ctx = new AudioContext();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.connect(ctx.destination);
    }
    return ctx.resume();
  }
  async function play(page, fallback, message = '') {
    stop();
    const id = run;
    try {
      status.textContent = '正在準備全書語音…';
      await unlock();
      library ??= preload();
      const pages = await library;
      if (id !== run) return;
      status.textContent = message;
      let level = 0;
      function next(i) {
        if (id !== run) return;
        const line = pages[page][i];
        if (!line) {
          finish();
          return;
        }
        src = ctx.createBufferSource();
        src.buffer = line.audio;
        src.connect(analyser);
        const when = ctx.currentTime + 0.055;
        src.start(when);
        function tick() {
          if (id !== run) return;
          if (paused) {
            frame = requestAnimationFrame(tick);
            return;
          }
          const time = ctx.getOutputTimestamp?.();
          // Clamp stale output timestamps after resuming a suspended device.
          const estimate =
            ctx.currentTime - (ctx.outputLatency || 0) - (ctx.baseLatency || 0);
          const projected =
            time?.contextTime > 0
              ? time.contextTime +
                (performance.now() - time.performanceTime) / 1000
              : estimate;
          const audible = Math.min(
            ctx.currentTime,
            Math.max(estimate, projected),
          );
          const elapsed = audible - when;
          direct(
            i +
              Math.max(
                0,
                Math.min(
                  1,
                  (elapsed - line.onset_s) /
                    Math.max(0.01, line.audio.duration - line.onset_s),
                ),
              ),
            pages[page].length,
          );
          if (elapsed >= line.onset_s && caption.textContent !== line.text)
            caption.textContent = line.text;
          analyser.getFloatTimeDomainData(samples);
          let energy = 0;
          for (const sample of samples) energy += sample * sample;
          const target = Math.min(1, 6 * Math.sqrt(energy / samples.length));
          level =
            target < 0.06
              ? 0
              : level + (target - level) * (target > level ? 0.84 : 0.28);
          mouth.setAttribute('ry', String(1 + level * 6));
          if (elapsed >= line.audio.duration) {
            src.disconnect();
            src = null;
            next(i + 1);
          } else frame = requestAnimationFrame(tick);
        }
        tick();
      }
      next(0);
    } catch {
      library = null;
      if (id !== run) return;
      caption.textContent = fallback;
      status.textContent = '旁白暫時無法播放，可繼續閱讀。';
      finish(false);
    }
  }
  return {
    unlock,
    dispose() {
      ctx?.close().catch(() => {});
    },
    play,
    stop,
    pause() {
      paused = true;
      ctx?.suspend();
      mouth.setAttribute('ry', '1');
    },
    resume() {
      paused = false;
      ctx?.resume();
    },
  };
}
