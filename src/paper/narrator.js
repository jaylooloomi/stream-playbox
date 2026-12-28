// Each volume has a byte bundle of unmodified, independently encoded MP3 clips.
export function narrator(
  book,
  caption,
  mouth,
  status,
  finish,
  direct,
  locale,
  labels,
) {
  const path =
    import.meta.env.BASE_URL +
    'paper/voice/' +
    (locale === 'zh-TW' ? '' : locale + '/');
  const requests = new AbortController();
  let ctx,
    analyser,
    library,
    src,
    run = 0,
    frame,
    captionTimer;
  let paused = false;
  const samples = new Float32Array(1024);
  async function preload() {
    const get = async (file) => {
      const controller = new AbortController();
      const abort = () => controller.abort();
      requests.signal.addEventListener('abort', abort, { once: true });
      const timer = setTimeout(abort, 15000);
      try {
        const r = await fetch(path + file, { signal: controller.signal });
        if (!r.ok) throw Error(file);
        return await (file.endsWith('.json') ? r.json() : r.arrayBuffer());
      } finally {
        clearTimeout(timer);
        requests.signal.removeEventListener('abort', abort);
      }
    };
    const [pages, data] = await Promise.all([
      get(book + '.json'),
      get(book + '.bin'),
    ]);
    return Promise.all(
      pages.map((page) =>
        Promise.all(
          page.map(async (line) => {
            const audio = await ctx.decodeAudioData(
              data.slice(line.offset, line.offset + line.size),
            );
            if (
              !audio.length ||
              !(line.onset_s >= 0 && line.onset_s < audio.duration)
            )
              throw Error(line.file);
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
    clearTimeout(captionTimer);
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
      status.textContent = labels.loading;
      await unlock();
      if (id !== run) return;
      library ??= preload();
      const pages = await library;
      if (id !== run) return;
      status.textContent = message;
      let level = 0;
      function next(i) {
        if (id !== run) return;
        const line = pages[page][i];
        if (!line) {
          mouth.setAttribute('ry', '1');
          finish();
          return;
        }
        src = ctx.createBufferSource();
        src.buffer = line.audio;
        src.connect(analyser);
        const when = ctx.currentTime + 0.055;
        src.start(when);
        function clock() {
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
          return audible - when;
        }
        // A delayed paint must not also delay caption scheduling.
        function reveal() {
          if (id !== run || src !== source || shown) return;
          const remaining = line.onset_s - clock();
          if (paused || remaining > 0) {
            captionTimer = setTimeout(
              reveal,
              paused ? 50 : Math.max(1, remaining * 1000),
            );
            return;
          }
          shown = true;
          caption.textContent = line.text;
        }
        const source = src;
        let shown = false;
        reveal();
        function tick() {
          if (id !== run) return;
          if (paused) {
            frame = requestAnimationFrame(tick);
            return;
          }
          const elapsed = clock();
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
          if (!shown && elapsed >= line.onset_s) {
            clearTimeout(captionTimer);
            reveal();
          }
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
      status.textContent = labels.silent;
      finish(false);
    }
  }
  return {
    unlock,
    dispose() {
      requests.abort();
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
