import { lang, local } from './locale';
// Short impacts with two inharmonic resonances and a plastic body transient.
export class BeadSound {
  private context = new AudioContext();
  private output = this.context.createDynamicsCompressor();
  private samples = [this.impact(false), this.impact(true)];
  private last = -1;
  private effects = this.context.createGain();
  private music = this.context.createGain();
  private source?: AudioBufferSourceNode;
  private selected = '';
  private revision = 0;
  private buffers = new Map<string, AudioBuffer>();
  constructor() {
    this.output.threshold.value = -16;
    this.effects.connect(this.output);
    this.music.connect(this.output);
    this.output.connect(this.context.destination);
  }
  setVisible(visible: boolean) {
    if (visible) void this.context.resume();
    else void this.context.suspend();
  }
  async mix(level: number, fx: number, id: string, failed: () => void) {
    const ctx = this.context;
    this.effects.gain.setTargetAtTime(fx, ctx.currentTime, 0.015);
    this.music.gain.setTargetAtTime(level, ctx.currentTime, 0.04);
    const target = level ? id : '';
    if (this.selected === target) return;
    this.selected = target;
    const revision = ++this.revision;
    const old = this.source;
    this.source = undefined;
    if (old) {
      const gain = this.fades.get(old)!;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.07);
      old.stop(ctx.currentTime + 0.5);
    }
    if (!target) return;
    try {
      let buffer = this.buffers.get(id);
      if (!buffer) {
        const response = await fetch(
          document.getElementById('audio-' + id)?.textContent ??
            import.meta.env.BASE_URL + 'bead-pen/' + id + '.mp3',
        );
        if (!response.ok) throw Error();
        buffer = await ctx.decodeAudioData(await response.arrayBuffer());
        if (revision !== this.revision) return;
        this.buffers.set(id, buffer);
        if (this.buffers.size > 2)
          this.buffers.delete(this.buffers.keys().next().value!);
      }
      const source = ctx.createBufferSource(),
        fade = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      fade.gain.value = 0;
      fade.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
      source.connect(fade).connect(this.music);
      this.fades.set(source, fade);
      source.start();
      this.source = source;
    } catch {
      if (revision === this.revision) {
        this.selected = '';
        failed();
      }
    }
  }
  private fades = new WeakMap<AudioBufferSourceNode, GainNode>();
  private impact(up: boolean) {
    const rate = this.context.sampleRate;
    const buffer = this.context.createBuffer(1, Math.ceil(rate * 0.085), rate);
    const data = buffer.getChannelData(0);
    const tau = Math.PI * 2;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const body = Math.sin(tau * (up ? 510 : 345) * t) * Math.exp(-t * 165);
      const ping =
        Math.sin(tau * (up ? 3280 : 1780) * t) * Math.exp(-t * (up ? 82 : 140));
      const ring = Math.sin(tau * (up ? 5180 : 2810) * t) * Math.exp(-t * 185);
      const hit = (Math.random() * 2 - 1) * Math.exp(-t * 740);
      data[i] = 0.12 * body + 0.067 * ping + 0.05 * ring + 0.18 * hit;
    }
    return buffer;
  }
  click(up: boolean, x: number) {
    const t = this.context.currentTime;
    if (t - this.last < 0.009) return;
    this.last = t;
    const src = this.context.createBufferSource();
    src.buffer = this.samples[Number(up)];
    src.playbackRate.value = 0.95 + Math.random() * 0.1;
    const pan = this.context.createStereoPanner();
    pan.pan.value = x / 32;
    src.connect(pan).connect(this.effects);
    src.start();
  }
}
const tracks = [
  [
    'rain',
    local('雨窗書房', 'Rainy Study', '雨の書斎', '비 오는 서재'),
    local('電鋼琴 · 輕爵士', 'Soft jazz', 'ジャズ', '재즈'),
  ],
  [
    'tide',
    local('月光潮汐', 'Moon Tide', '月の潮', '달빛 바다'),
    local('鋼琴 · 海岸', 'Piano', 'ピアノ', '피아노'),
  ],
  [
    'forest',
    local('森林樹屋', 'Treehouse', '森の小屋', '나무집'),
    local('木吉他 · 輕拍', 'Guitar', 'ギター', '기타'),
  ],
  [
    'orbit',
    local('星空觀測站', 'Stargazer', '星空観測所', '별빛 관측소'),
    local('合成器 · 漂浮', 'Synth', 'シンセ', '신스'),
  ],
  [
    'toys',
    local('晨光玩具屋', 'Toy Room', 'おもちゃ箱', '장난감 방'),
    local('撥弦 · 木琴', 'Marimba', 'マリンバ', '마림바'),
  ],
];

export function setupAudio() {
  const panel = document.querySelector<HTMLDialogElement>('#mixer')!;
  const open = document.getElementById('sound')!;
  const power = document.getElementById('power')!;
  const notice = document.getElementById('mixStatus')!;
  const music = document.querySelector<HTMLInputElement>('#musicLevel')!;
  const effects = document.querySelector<HTMLInputElement>('#beadLevel')!;
  panel.lang = lang;
  document.getElementById('mixTitle')!.textContent = local(
    '情境音樂',
    'Soundscape',
    'BGM',
    '배경 음악',
  );
  document.getElementById('mixDone')!.textContent = local(
    '完成',
    'Done',
    '完了',
    '완료',
  );
  panel
    .querySelector('section')!
    .setAttribute(
      'aria-label',
      local('選曲即播放', 'Select to play', '選択して再生', '선택하여 재생'),
    );
  for (const [slider, caption] of [
    [music, local('配樂', 'Music', '音楽', '음악')],
    [effects, local('磁珠', 'Beads', '磁石玉', '구슬')],
  ] as const) {
    slider.parentElement!.firstChild!.textContent = caption;
    slider.setAttribute('aria-label', caption);
  }
  let enabled = false,
    current = 'rain',
    engine: BeadSound | undefined;
  const key = 'bead-pen:mix';
  let visible = !document.hidden;
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '{}');
    if (tracks.some(([id]) => id === saved.track)) current = saved.track;
    for (const slider of [music, effects]) {
      const value = saved[slider.id];
      if (Number.isInteger(value) && value >= 0 && value <= 100)
        slider.value = String(value);
    }
  } catch {
    // Corrupt or unavailable preferences leave the default mix intact.
  }
  const buttons = tracks.map(([id, title, detail]) => {
    const button = document.createElement('button');
    const subtitle = document.createElement('small');
    subtitle.textContent = detail;
    button.append(title, subtitle);
    button.onclick = () => {
      current = id;
      enabled = true;
      if (!+music.value) music.value = '36';
      update();
    };
    panel.querySelector('section')!.append(button);
    return button;
  });
  function update() {
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          track: current,
          musicLevel: +music.value,
          beadLevel: +effects.value,
        }),
      );
    } catch {
      // Audio also works without persistent storage.
    }
    open.textContent = enabled
      ? local('♫ 已開', '♫ On', '♫ ON', '♫ 켬')
      : local('♫ 聲音', '♫ Sound', '♫ 音', '♫ 소리');
    power.textContent = enabled
      ? local('全部靜音', 'Mute all', 'ミュート', '모두 음소거')
      : local('開啟聲音', 'Enable sound', '音をオン', '소리 켜기');
    open.classList.toggle('active', enabled);
    buttons.forEach((button, i) =>
      button.setAttribute('aria-pressed', String(tracks[i][0] === current)),
    );
    notice.textContent = '';
    if (enabled) {
      engine ??= new BeadSound();
      engine.setVisible(visible);
    }
    engine?.mix(
      enabled ? +music.value / 100 : 0,
      enabled ? +effects.value / 100 : 0,
      current,
      () => {
        notice.textContent = local(
          '配樂載入失敗，請再選一次',
          'Select the track again to retry.',
          '曲を選び直してください',
          '곡을 다시 선택하세요',
        );
      },
    );
  }
  open.onclick = () => panel.showModal();
  power.onclick = () => {
    enabled = !enabled;
    update();
  };
  music.oninput = effects.oninput = update;
  document.getElementById('mixDone')!.onclick = () => panel.close();
  update();
  return {
    click(up: boolean, x: number) {
      if (enabled && visible && +effects.value) engine?.click(up, x);
    },
    setVisible(value: boolean) {
      visible = value;
      engine?.setVisible(value);
    },
  };
}
