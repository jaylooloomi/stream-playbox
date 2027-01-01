import { closeIcon } from './close-icon';
// One bedtime session follows this tab across stories, including offline reads.
const key = 'paper.sleep.until.v1';
let memoryDeadline = null;

function readDeadline() {
  if (memoryDeadline !== null) return memoryDeadline;
  try {
    return Number(sessionStorage.getItem(key));
  } catch {
    return 0;
  }
}

function saveDeadline(until) {
  try {
    if (until) sessionStorage.setItem(key, String(until));
    else sessionStorage.removeItem(key);
    memoryDeadline = null;
  } catch {
    // Storage can be blocked. Keep language changes working in this reader.
    memoryDeadline = until;
  }
}

const copy = {
  'zh-TW': ['定時', '睡眠定時器', '選擇多久後自動停止播放', ' 分鐘', '取消定時', '關閉', '時間到了，故事先停在這裡。晚安！'],
  en: ['Timer', 'Sleep timer', 'Stop playback after', ' min', 'Cancel timer', 'Close', 'Time for sleep. Good night!'],
  ja: ['タイマー', 'おやすみタイマー', '再生を停止するまでの時間', '分', 'タイマーを解除', '閉じる', '時間になりました。おやすみなさい。'],
  ko: ['타이머', '취침 타이머', '재생을 멈출 시간을 선택하세요', '분', '타이머 취소', '닫기', '잘 시간이에요. 좋은 꿈 꿔요!'],
};

// Use a wall-clock deadline so background throttling and language changes
// cannot extend the timer. A hidden page only needs the expiry wake-up.
export function sleepClock(render, expire) {
  let until = 0;
  let task;
  const clear = () => clearTimeout(task);
  function tick() {
    clear();
    const ms = until - Date.now();
    if (until && ms <= 0) {
      until = 0;
      saveDeadline(0);
      expire();
    }
    render(until ? Math.ceil(ms / 1000) : 0);
    if (until) task = setTimeout(tick, document.hidden ? ms : ((ms - 1) % 1000) + 1);
  }
  function restore() {
    const stored = readDeadline();
    const remaining = stored - Date.now();
    until = Number.isSafeInteger(stored) && remaining > 0 && remaining <= 1800000 ? stored : 0;
    if (!until && stored) saveDeadline(0);
    tick();
  }
  function set(minutes) {
    until = minutes ? Date.now() + minutes * 60000 : 0;
    saveDeadline(until);
    tick();
  }
  function allowPlayback() {
    if (!until || until > Date.now()) return true;
    tick();
    return false;
  }
  return { clear, tick, restore, set, allowPlayback };
}

export function bindSleep({ button, locale, signal, stop, notice, onTick }) {
  const [label, title, hint, unit, cancel, close, done] = copy[locale];
  const text = button.querySelector('span');
  button.setAttribute('aria-haspopup', 'dialog');
  button.setAttribute('aria-controls', 'sleepDialog');
  const dialog = document.createElement('dialog');
  dialog.id = 'sleepDialog';
  dialog.setAttribute('aria-labelledby', 'sleepTitle');
  dialog.innerHTML = `
    <style>
      #sleepDialog {
        width: min(348px, 92vw); padding: 24px 18px 20px;
        border: 1px solid #d6b375; border-radius: 22px; color: #fff0ce;
        background: radial-gradient(ellipse at top, #2b475c, #0c1e2c 82%);
        box-shadow: inset 0 0 0 4px #102130, inset 0 0 0 5px #efc47b42, 0 20px 60px #030c18aa;
        text-align: center;
      }
      #sleepDialog::backdrop { background: #03101bb8; }
      #sleepDialog h2 { margin: 0; font-size: 21px; letter-spacing: .04em; }
      #sleepDialog p { margin: 4px 0 16px; font: 14px/1.6 system-ui; color: #f2d9ae; }
      #sleepDialog button {
        border: 1px solid #d6b37580; border-radius: 12px; padding: 0 4px; margin: 0;
        font: 600 15px system-ui; min-height: 46px; color: #ffe4ad;
        background: #0a192b88; box-shadow: none;
      }
      #sleepDialog button:is(:hover, :active) { background: #fff2; }
      #sleepDialog button:focus-visible { outline: 2px solid #ffe1a0; outline-offset: 2px; }
      #sleepDialog .sleep-choices { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
      #sleepDialog .sleep-choices button {
        color: #112534; background: linear-gradient(115deg, #ffebbf, #efc579);
      }
      #sleepDialog .sleep-choices button:hover { background: #fff1c9; }
      #sleepDialog .sleep-cancel { margin-top: 12px; width: 100%; }
      #sleepDialog .sleep-close {
        position: absolute; right: 8px; top: 8px; width: 44px;
        border: 0; border-radius: 50%; background: transparent; font-size: 22px;
      }
    </style>
    <button type="button" class="sleep-close" aria-label="${close}">${closeIcon}</button>
    <svg width="64" height="36" viewBox="0 0 64 36" aria-hidden="true">
      <path fill="#ffdf9e" d="M38 3a15 15 0 1 0 9 22A15 15 0 0 1 38 3M46 5l1.6 5.4L53 12l-5.4 1.6L46 19l-1.6-5.4L39 12l5.4-1.6zM12 12l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
    </svg>
    <h2 id="sleepTitle">${title}</h2>
    <p>${hint}</p>
    <div class="sleep-choices">
      ${[10,20,30].map(n => `<button type="button" data-minutes="${n}">${n}${unit}</button>`).join('')}
    </div>
    <button type="button" data-minutes="0" class="sleep-cancel">${cancel}</button>`;
  document.body.append(dialog);
  const cancelButton = dialog.querySelector('.sleep-cancel');
  const pad = n => String(n).padStart(2, '0');
  const clock = sleepClock(seconds => {
    onTick?.(seconds);
    cancelButton.hidden = !seconds;
    button.toggleAttribute('data-active', !!seconds);
    text.textContent = seconds ? `${pad(Math.floor(seconds/60))}:${pad(seconds%60)}` : label;
    button.setAttribute('aria-label', seconds ? title + ' ' + text.textContent : title);
  }, () => {
    dialog.close();
    stop();
    notice.textContent = done;
  });

  button.addEventListener('click', () => dialog.showModal(), { signal });
  dialog.addEventListener('click', e => {
    const minutes = e.target.dataset.minutes;
    if (minutes !== undefined) clock.set(Number(minutes));
    if (minutes !== undefined || e.target.closest('.sleep-close')) dialog.close();
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
        dialog.close();
    }
  });
  document.addEventListener('visibilitychange', clock.tick, { signal });
  window.addEventListener('pagehide', clock.clear, { signal });
  window.addEventListener('pageshow', event => {
    if (event.persisted) clock.restore();
  }, { signal });
  signal.addEventListener('abort', () => {
    clock.clear();
    dialog.remove();
  }, { once: true });
  clock.restore();
  return clock.allowPlayback;
}
