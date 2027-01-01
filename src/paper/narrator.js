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
  mix = {},
) {
  const root = import.meta.env.BASE_URL + 'paper/';
  const language = locale === 'zh-TW' ? 'zh' : locale;
  let edition, paragraph = 0;
  const requests = new AbortController();
  let ctx = mix.ctx, gain, changeRate, fade = 1;
  let speed = mix.rate ?? 1, volume = mix.volume ?? 1;
  function adjust() {
    if (gain) gain.gain.setTargetAtTime(volume * fade, ctx.currentTime, .08);
  }
  let
    analyser,
    library,
    src,
    run = 0,
    frame,
    captionTimer;
  let paused = false;
  let resumeLine;
  const samples = new Float32Array(1024);
  // Keep one result per edition for the whole continuous performance. Even a
  // failed manifest is a result: auto-advance must not start a new download.
  function load(long) {
    const entry = { missing: false };
    entry.ready = preload(long).catch(() => null).then(pages => {
      entry.pages = pages;
      entry.missing = !pages || pages.some(rows => rows.some(row => row.silent));
      return pages;
    });
    return entry;
  }

  function retry() {
    const entry = library;
    if (!entry || entry.recovering || requests.signal.aborted) return;
    entry.recovering = true;
    entry.ready.then(async () => {
      if (entry !== library || !entry.missing || requests.signal.aborted) return;
      const recovered = await load(edition).ready;
      if (entry !== library || !recovered || requests.signal.aborted) return;
      // Never cut a line or throw away a working clip on partial recovery.
      if (!entry.pages) entry.pages = recovered;
      else entry.pages.forEach((rows, p) => rows.forEach((line, i) => {
        const replacement = recovered[p]?.[i];
        if (line.silent && replacement && !replacement.silent) rows[i] = replacement;
      }));
      entry.missing = entry.pages.some(rows => rows.some(row => row.silent));
    }).finally(() => { entry.recovering = false; });
  }

  async function preload(long) {
    const custom = !!long?.[0]?.[0]?.source;
    const path = root + (custom ? 'leads/' + language + '/' : long ? 'night/' + language + '/' : 'voice/' +
      (language === 'zh' ? '' : language + '/'));
    const get = async (file) => {
      const controller = new AbortController();
      const abort = () => controller.abort();
      requests.signal.addEventListener('abort', abort, { once: true });
      const timer = setTimeout(abort, 10000);
      try {
        const r = await fetch(path + file, { signal: controller.signal });
        if (!r.ok) throw Error(file);
        return await (file.endsWith('.json') ? r.json() : r.arrayBuffer());
      } finally {
        clearTimeout(timer);
        requests.signal.removeEventListener('abort', abort);
      }
    };
    const [pages, data, extras, cast] = await Promise.all([
      long || get(book + '.json'),
      get(book + '.bin').catch(() => null),
      custom
        ? get('../../night/voyage/' + language + '.bin').catch(() => null)
        : null,
      custom ? get('0.bin').catch(() => null) : null,
    ]);
    // Several spreads can share a single paragraph recording.
    const decoded = new Map();
    return Promise.all(
      pages.map((page) =>
        Promise.all(
          page.map(async (line) => {
            try {
              const bundle = line.source === 'cast' ? cast :
                line.source === 'mood' ? extras : data;
              if (!bundle) throw Error('missing audio');
              const key = (line.source || 'original') + ':' + line.offset;
              if (!decoded.has(key)) decoded.set(key, ctx.decodeAudioData(
                bundle.slice(line.offset, line.offset + line.size),
              ));
              const audio = await decoded.get(key);
              if (!audio.length || !(line.onset_s >= 0 && line.onset_s < audio.duration))
                throw Error('invalid audio');
              return { ...line, audio };
            } catch {
              // Keep precisely the same caption/animation clock even for a missing clip.
              const audio = ctx.createBuffer(1, Math.ceil(line.sec * 8000), 8000);
              return { ...line, begin:0, audio, silent: true };
            }
          }),
        ),
      ),
    );
  }
  function stop() {
    paused = false;
    resumeLine = null;
    changeRate = null;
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
    if (!analyser) {
      ctx ??= new AudioContext();
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      if (ctx.createGain) {
        gain = ctx.createGain();
        gain.gain.value = volume * fade;
        analyser.connect(gain);
        gain.connect(ctx.destination);
      } else analyser.connect(ctx.destination);
    }
    return ctx.resume();
  }
  function prepare(long) {
    if (edition !== long) {
      library = null;
      edition = long;
    }
    return library ??= load(long);
  }
  async function play(page, fallback, message = '', long = false, start = 0) {
    stop();
    const id = run;
    paragraph = start;
    try {
      status.textContent = labels.loading;
      await unlock();
      if (id !== run) return;
      const entry = prepare(long);
      await entry.ready;
      const pages = entry.pages;
      if (id !== run) return;
      if (!pages) throw Error('missing voice manifest');
      const rows = pages[page];
      const custom = !!rows[0].source;
      const total = pages.flat().reduce((s,r) => s + r.sec + .55,0);
      const baseRate = custom ? Math.min(1.2, Math.max(.84, total / 229)) : 1;
      let level = 0;
      function next(i) {
        if (id !== run) return;
        const line = pages[page][i];
        if (!line) {
          mouth.setAttribute('ry', '1');
          finish();
          return;
        }
        status.textContent = line.silent ? labels.silent : message;
        paragraph = i;
        caption.textContent = '';
        const cues = line.captions || [[line.onset_s, line.text]];
        const sliced = line.chapter !== undefined;
        const duration = sliced ? line.sec : line.audio.duration;
        const prior = rows.slice(0,i).reduce((sum,row)=>sum+row.sec,0);
        const pageSeconds = rows.reduce((sum,row)=>sum+row.sec,0);


        src = ctx.createBufferSource();
        src.buffer = line.audio;
        let rate = baseRate * speed;
        src.playbackRate.value = rate;
        src.connect(analyser);
        const when = ctx.currentTime + (long && i > start ? 0.55 : 0.055);
        if (sliced) src.start(when,line.begin,duration);
        else src.start(when);
        let anchor = when, offset = 0;
        changeRate = () => {
          if (!src) return;
          const now = Math.max(when, ctx.currentTime);
          offset += (now - anchor) * rate;
          anchor = now;
          rate = baseRate * speed;
          src.playbackRate.value = rate;
        };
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
          return offset + (audible - anchor) * rate;
        }
        // A delayed paint must not also delay caption scheduling.
        const source = src;
        let cue = 0;
        function reveal() {
          if (paused || id !== run || src !== source || cue >= cues.length) return;
          const now = clock();
          if (now >= cues[cue][0]) {
            while (cue+1 < cues.length && cues[cue+1][0] <= now) cue++;
            caption.textContent = cues[cue++][1];
          }
          if (cue < cues.length)
            captionTimer = setTimeout(reveal, Math.max(1, (cues[cue][0]-now)*1000/rate));
        }
        function tick() {
          if (paused || id !== run || src !== source) return;
          const elapsed = clock();
          const fraction = Math.max(0, Math.min(1,
            (elapsed - line.onset_s) / Math.max(.01, duration - line.onset_s)));
          const score = custom ? {
            fraction: line.source === 'scene' ? fraction : 0,
            speaking: line.source, elapsed,
          } : sliced ? {
            fraction: Math.min(1,(prior + Math.max(0,elapsed))/pageSeconds),
            elapsed: prior + elapsed,
            phrase: cue ? elapsed - cues[cue-1][0] : -1,
          } : undefined;
          direct(i + fraction, pages[page].length, score);
          if (cue < cues.length && elapsed >= cues[cue][0]) {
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
          if (elapsed >= duration) {
            clearTimeout(captionTimer);
            resumeLine = null;
            src.disconnect();
            src = null;
            next(i + 1);
          } else frame = requestAnimationFrame(tick);
        }
        // A page can finish decoding while paused. Keep the same source and
        // cue cursor, and restart both schedules from the audio clock.
        resumeLine = () => {
          reveal();
          tick();
        };
        if (!paused) resumeLine();
      }
      next(start);
    } catch {
      if (id !== run) return;
      caption.textContent = fallback;
      status.textContent = labels.silent;
      finish(false);
    }
  }
  return {
    get rate() { return speed; },
    get volume() { return volume; },
    setRate(value) {
      if (![.75, .9, 1, 1.1, 1.25].includes(value)) return;
      speed = value;
      changeRate?.();
    },
    setVolume(value) { volume = Math.max(0, Math.min(1, value)); adjust(); },
    fade(seconds) { fade = seconds > 0 ? Math.min(1, seconds/15) : 1; adjust(); },
    get paragraph() { return paragraph; },
    unlock,
    warm(long) {
      // Decode during the dedication without playing over it.
      const id = run;
      unlock().then(() => { if (id === run && !requests.signal.aborted) prepare(long); }).catch(() => {});
    },
    retry,
    restart() {
      // Explicit replay waits for a fresh copy so the first line is audible.
      if (library?.missing) library = null;
    },
    dispose(transfer = false) {
      requests.abort();
      analyser?.disconnect?.();
      gain?.disconnect();
      if (!transfer) ctx?.close().catch(() => {});
      return {ctx, volume, rate:speed};
    },
    play,
    stop,
    pause() {
      if (paused) return;
      paused = true;
      cancelAnimationFrame(frame);
      clearTimeout(captionTimer);
      ctx?.suspend();
      mouth.setAttribute('ry', '1');
    },
    resume() {
      if (!paused) return;
      paused = false;
      ctx?.resume();
      resumeLine?.();
    },
  };
}
