import styles from './audience.css?inline';
import { Box2, Vector2 } from 'three';

import { lang, local } from './locale';
export interface QuizView {
  stage: 'drawing' | 'holding' | 'revealing' | 'answer';
  round: string;
  timed: boolean;
  message: string;
  labels: string[];
  correct: number;
  progress: number;
  timing: boolean;
  urgent: boolean;
}
interface Framing {
  width: number;
  height: number;
  centerY: number;
  centerX: number;
  unitsPerPixel: number;
}

// Copy the game canvas only. Never clone the host DOM or capture the desktop.
export class Audience {
  private screen?: Window;
  private surface?: CanvasRenderingContext2D;
  private frame?: number;
  private listeners?: AbortController;
  private previous = new Box2();
  private bounds = new Box2(new Vector2(), new Vector2());
  private fillDirty = true;
  private left = 0;
  private right = 1;
  private framing?: Framing;
  private quizVisible = false;
  private lastMessage = '';
  private lastLabels = '';
  private lastAnswer = -1;
  private projectionRatio = 0;
  get pixelRatio() {
    return this.projectionRatio;
  }
  constructor(
    private button: HTMLElement,
    private refresh: () => void,
    private tick: () => void,
    private visibility: (visible: boolean) => void,
  ) {
    button.textContent = local('觀眾窗', 'Screen', '観客窓', '관객창');
    button.title = local(
      button.title,
      'Open audience window',
      '視聴者画面を開く',
      '시청자 화면 열기',
    );
    button.onclick = () => this.toggle();
    window.addEventListener('pagehide', () => this.close());
    document.addEventListener('visibilitychange', () => this.schedule());
  }
  private toggle() {
    if (this.screen && !this.screen.closed) {
      this.close();
      return;
    }
    const screen = window.open('', '_blank', 'popup,width=1152,height=648');
    if (!screen) {
      this.button.textContent = local(
        '請允許彈窗',
        'Allow popups',
        'ポップアップ許可',
        '팝업 허용',
      );
      window.setTimeout(() => {
        if (!this.screen)
          this.button.textContent = local(
            '觀眾窗',
            'Screen',
            '観客窓',
            '관객창',
          );
      }, 3500);
      return;
    }
    const doc = screen.document;
    doc.title =
      'DOT CLUB · ' +
      local('觀眾畫面', 'Audience', '視聴者画面', '시청자 화면');
    const { signal } = (this.listeners = new AbortController());
    doc.addEventListener('dblclick', () => {
      if (doc.fullscreenElement) void doc.exitFullscreen().catch(() => {});
      else if (doc.fullscreenEnabled)
        void doc.documentElement.requestFullscreen().catch(() => {});
    }, { signal });
    doc.documentElement.lang = lang;
    const style = doc.createElement('style');
    style.textContent = styles;
    doc.head.append(style);
    doc.body.innerHTML =
      '<main><canvas aria-label="磁力排珠筆"></canvas><p id="resuming"></p></main><section hidden><div id="prompt"><span id="round"></span><strong></strong><span id="cue"></span></div><div id="track"><div></div></div><div id="options"><span></span><span></span><span></span></div></section>';
    const canvas = doc.querySelector('canvas')!;
    canvas.setAttribute(
      'aria-label',
      local('磁力排珠筆', 'Magnetic Pen', 'マグネットペン', '자석 펜'),
    );
    doc.getElementById('resuming')!.textContent = local(
      '畫面恢復中…',
      'Picture returning…',
      '画面を復旧中…',
      '화면 복구 중…',
    );
    // An opaque composited surface avoids blending the entire projected
    // board again. Keep normal frame synchronisation on both windows.
    const surface = canvas.getContext('2d', { alpha: false });
    if (!surface) {
      this.listeners.abort();
      this.listeners = undefined;
      screen.close();
      return;
    }
    this.surface = surface;
    this.screen = screen;
    this.lastAnswer = -1;
    this.quizVisible = false;
    this.lastLabels = this.lastMessage = '';
    this.button.textContent = local(
      '關觀眾窗',
      'Close',
      '窓を閉じる',
      '창 닫기',
    );
    this.button.classList.add('active');
    screen.addEventListener(
      'pagehide',
      () => {
        if (this.screen === screen) this.release();
      },
      { once: true, signal },
    );
    // A GPU reset blanks this canvas and drops its fill style. Partial updates
    // alone would leave the untouched board black for the rest of the stream.
    canvas.addEventListener('contextlost', () => this.cover(), { signal });
    canvas.addEventListener(
      'contextrestored',
      () => {
        this.fillDirty = true;
        this.refresh();
      },
      { signal },
    );
    screen.addEventListener('resize', () => this.layout(), { signal });
    doc.addEventListener('visibilitychange', () => {
      this.schedule();
      this.layout();
    }, { signal });
    this.layout();
    this.schedule();
    this.refresh();
  }
  private close() {
    const screen = this.screen;
    this.release();
    screen?.close();
  }
  // Hide a blank canvas until the next complete frame has been painted.
  cover() {
    this.fillDirty = true;
    this.screen?.document.body.classList.add('lost');
  }
  private release() {
    this.listeners?.abort();
    this.listeners = undefined;
    this.previous.makeEmpty();
    this.fillDirty = true;
    if (this.surface) this.surface.canvas.width = this.surface.canvas.height = 0;
    if (this.frame !== undefined) this.screen?.cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.screen = undefined;
    this.projectionRatio = 0;
    this.refresh();
    this.visibility(!document.hidden);
    this.surface = undefined;
    this.button.textContent = local('觀眾窗', 'Screen', '観客窓', '관객창');
    this.button.classList.remove('active');
  }
  // When the host minimises its controls use the visible window's animation clock.
  private schedule() {
    const screen = this.screen;
    this.visibility(
      !document.hidden ||
        !!(screen && !screen.closed && !screen.document.hidden),
    );
    if (!screen || screen.closed) return;
    if (this.frame !== undefined) screen.cancelAnimationFrame(this.frame);
    this.frame = undefined;
    if (document.hidden && !screen.document.hidden) {
      const loop = () => {
        if (
          this.screen !== screen ||
          !document.hidden ||
          screen.document.hidden
        )
          return;
        // Queue first, so one failed frame cannot stop the broadcast.
        this.frame = screen.requestAnimationFrame(loop);
        this.tick();
      };
      this.frame = screen.requestAnimationFrame(loop);
    }
  }
  fit(framing: Framing) {
    this.framing = framing;
    this.layout();
  }
  private layout() {
    const screen = this.screen,
      f = this.framing;
    if (!screen || screen.closed || !this.surface || !f) return;
    const main = screen.document.querySelector('main')!;
    if (!main.clientHeight || !main.clientWidth) return;
    const scale = Math.min(
      main.clientWidth / (this.quizVisible ? 36.5 : 39),
      main.clientHeight / (this.quizVisible ? 23.5 : 25),
    ) * f.unitsPerPixel;
    const ratio = screen.document.hidden ? 0 : scale * screen.devicePixelRatio;
    if (this.projectionRatio !== ratio) {
      this.projectionRatio = ratio;
      this.refresh();
    }
    const style = this.surface.canvas.style;
    const left = f.centerX - main.clientWidth / (2 * scale);
    const right = left + main.clientWidth / scale;
    if (left !== this.left || right !== this.right) {
      this.left = left;
      this.right = right;
      this.fillDirty = true;
      this.refresh();
    }
    style.width = f.width * scale + 'px';
    style.height = f.height * scale + 'px';
    style.left = main.clientWidth / 2 - f.centerX * scale + 'px';
    style.top = main.clientHeight / 2 - f.centerY * scale + 'px';
  }
  get open() {
    return !!this.screen && !this.screen.closed;
  }
  paint(
    source: HTMLCanvasElement,
    background: HTMLCanvasElement,
    damage: Box2,
    repaint: boolean,
    quiz?: QuizView,
  ) {
    const screen = this.screen;
    if (!screen || !this.surface) return;
    if (screen.closed) {
      this.release();
      return;
    }
    const doc = screen.document;
    const output = this.surface.canvas;
    if (output.width !== source.width || output.height !== source.height) {
      output.width = source.width;
      output.height = source.height;
      this.fillDirty = true;
      repaint = true;
    }
    if (this.fillDirty && this.framing) {
      // Match the CSS margins even when the source is wider than the popup.
      const ratio = output.width / this.framing.width;
      const fill = this.surface.createLinearGradient(
        this.left * ratio, 0, this.right * ratio, 0,
      );
      fill.addColorStop(0, '#ffefcd');
      fill.addColorStop(1, '#efad83');
      this.surface.fillStyle = fill;
      this.fillDirty = false;
      repaint = true;
    }
    // Restore the old pen position as well as the new one. Never scale the
    // source bitmap: the viewer and controller share the same pixel grid.
    this.bounds.max.set(output.width, output.height);
    const dirty = this.previous.union(damage).intersect(this.bounds);
    if (repaint) dirty.copy(this.bounds);
    if (!dirty.isEmpty()) {
      const x = Math.floor(dirty.min.x), y = Math.floor(dirty.min.y);
      const w = Math.ceil(dirty.max.x) - x, h = Math.ceil(dirty.max.y) - y;
      this.surface.fillRect(x, y, w, h);
      this.surface.drawImage(background, x, y, w, h, x, y, w, h);
      this.surface.drawImage(source, x, y, w, h, x, y, w, h);
      if (repaint) screen.document.body.classList.remove('lost');
    }
    this.previous.copy(damage);
    let resized = false;
    if (this.quizVisible !== !!quiz) {
      this.quizVisible = !!quiz;
      doc.querySelector('section')!.hidden = !quiz;
      doc.body.classList.toggle('quiz', !!quiz);
      resized = true;
    }
    if (!quiz) {
      if (resized) this.layout();
      return;
    }
    if (this.lastMessage !== quiz.message || doc.body.dataset.stage !== quiz.stage) {
      resized = true;
      this.lastMessage = quiz.message;
      doc.body.dataset.stage = quiz.stage;
      const text = quiz.message.replace(quiz.round + ' · ', '');
      const cut = quiz.timed ? text.lastIndexOf(' · ') : -1;
      doc.getElementById('round')!.textContent = quiz.round;
      doc.querySelector('#prompt strong')!.textContent =
        cut < 0 ? text : text.slice(0, cut);
      doc.getElementById('cue')!.textContent = cut >= 0
        ? text.slice(cut + 3)
        : quiz.stage === 'drawing'
          ? local('畫圖中', 'Drawing', '描画中', '그리는 중')
          : quiz.stage === 'holding'
            ? local('搶答中', 'Guess', '回答中', '맞히기')
            : quiz.stage === 'answer'
              ? local('等下一題', 'Next up', '次の問題へ', '다음 문제')
              : local('揭曉', 'Reveal', '正解', '공개');
    }
    const key = quiz.labels.join('|');
    if (this.lastLabels !== key || this.lastAnswer !== quiz.correct) {
      resized = true;
      this.lastLabels = key;
      this.lastAnswer = quiz.correct;
      doc.querySelectorAll('#options span').forEach((option, i) => {
        option.textContent = quiz.labels[i];
        option.classList.toggle('correct', i === quiz.correct);
      });
    }
    doc.body.classList.toggle('urgent', quiz.urgent);
    doc.body.classList.toggle('timing', quiz.timing);
    if (resized) this.layout();
    doc.querySelector<HTMLElement>('#track div')!.style.transform =
      'scaleX(' + quiz.progress + ')';
  }
}
