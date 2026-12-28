import { lang } from './locale';
const copy = {
  'zh-TW': [
    '想怎麼玩？',
    '手繪',
    '拖曳接著寫，按「擦除」再拖曳抹掉',
    '點字',
    '輸入最多四字，按「寫字」循環播放',
    '猜圖挑戰',
    '五題三選一，越早猜中分數越高',
    '回到珠板',
  ],
  en: [
    'Pick a mode',
    'Draw',
    'Drag to draw. Select Erase to rub out beads.',
    'Write',
    'Enter up to four characters and press Enter.',
    'Guess the picture',
    'Five rounds. Pick 1, 2 or 3. Guess early for more points.',
    'Back to board',
  ],
  ja: [
    '遊び方を選ぶ',
    'お絵かき',
    'なぞって描く。「消す」を選んでなぞると消せます。',
    '文字を書く',
    '4文字まで入力して「書く」を押します。',
    '絵当て',
    '全5問。3択で早く当てるほど高得点。',
    'ボードに戻る',
  ],
  ko: [
    '어떻게 놀까요?',
    '그리기',
    '드래그해서 그려요. 지우기를 선택하고 문지르면 지워져요.',
    '글쓰기',
    '네 글자까지 입력한 뒤 쓰기를 누르세요.',
    '그림 맞히기',
    '다섯 문제에서 1, 2, 3 중 하나를 골라요. 빨리 맞힐수록 점수가 높아요.',
    '보드로 돌아가기',
  ],
};
export function setupQuickMenu(input: HTMLInputElement) {
  const words = copy[lang];
  const panel = document.createElement('dialog');
  panel.id = 'quickMenu';
  panel.lang = lang;
  panel.setAttribute('aria-labelledby', 'quickTitle');
  const heading = document.createElement('h2');
  heading.id = 'quickTitle';
  heading.textContent = words[0];
  panel.append(heading);
  for (const [index, action] of ['draw', 'write', 'guess', 'back'].entries()) {
    const button = document.createElement('button');
    button.dataset.action = action;
    button.textContent = words[index * 2 + 1];
    if (action !== 'back') {
      const detail = document.createElement('small');
      detail.textContent = words[index * 2 + 2];
      button.append(detail);
    }
    button.onclick = () => {
      panel.close();
      if (action === 'write') {
        input.focus();
        input.select();
      } else if (action !== 'back') document.getElementById(action)!.click();
    };
    panel.append(button);
  }
  document.body.append(panel);
  const open = () => panel.showModal();
  const guide = document.createElement('button');
  guide.id = 'playGuide';
  guide.textContent = words[0];
  guide.setAttribute('aria-haspopup', 'dialog');
  guide.setAttribute('aria-controls', panel.id);
  guide.onclick = open;
  document.getElementById('tools')!.prepend(guide);
  return open;
}
