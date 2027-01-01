import { books } from './books';
import { translatedBook } from './languages';
import { paperGames } from '../portal/paperCatalog';
import './queue.css';

const copy = {
  'zh-TW':['今晚的播放清單','依點選順序，從每本原作第一頁播放。','清空','開始連播','這本尚未下載，請連線或改選已下載的故事。','停止連播','旁白語速','旁白音量'],
  en:['Tonight’s playlist','Play each original from page one, in the order you select.','Clear','Play list','This story is unavailable offline. Reconnect or choose a downloaded book.','End playlist','Voice speed','Voice volume'],
  ja:['今夜のリスト','選んだ順に、原作を最初のページから読みます。','クリア','連続再生','オフラインでは読めません。接続するか、保存済みの本を選んでください。','連続再生を解除','読み上げ速度','声の音量'],
  ko:['오늘 밤 재생 목록','선택한 순서로 원작 첫 페이지부터 읽어요.','비우기','이어 듣기','오프라인에서 읽을 수 없어요. 연결하거나 저장된 책을 선택하세요.','이어 듣기 해제','읽기 속도','목소리 크기'],
};
export const address = id => import.meta.env.BASE_URL + paperGames[id-1].route;

export function bindQueue({locale, main, queue, open, voice}) {
  const [title,hint,clear,play,missing,exit,speed,volume]=copy[locale];
  const panel=document.createElement('details');
  panel.id='nightQueue';
  panel.innerHTML=`<summary><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 5h18M3 12h9M3 19h9M16 10l6 5-6 5z"/></svg>${title}</summary>
    <div class="mix"><div id="voiceRate" role="group" aria-label="${speed}">
      <span>${speed}</span>
      ${[.75,.9,1,1.1,1.25].map(x=>'<button value="'+x+'">'+x+'×</button>').join('')}
    </div><label>${volume}<input id="voiceVolume" type="range" min="0" max="100"></label></div>
    <p>${hint}</p><div class="volumes"></div>
    <p role="status"></p><footer><button>${clear}</button><button>${play} <span></span></button></footer>`;
  main.querySelector('#notice').after(panel);
  const get = s=>panel.querySelector(s);
  const rates=panel.querySelectorAll('#voiceRate button'), level=get('input');
  level.value=String(voice.volume*100);
  function markSpeed() {
    for (const button of rates) button.setAttribute('aria-pressed',String(+button.value===voice.rate));
  }
  for (const button of rates) button.onclick=()=>{
    voice.setRate(+button.value);
    markSpeed();
  };
  markSpeed();
  level.oninput=()=>voice.setVolume(+level.value/100);
  const badge=get('footer span'), list=get('.volumes'), error=get('[role=status]');
  const [reset,start]=panel.querySelectorAll('footer button');
  const buttons=books.map(([name],i)=>{
    const button=document.createElement('button');
    button.innerHTML='<i></i><span></span>';
    button.querySelector('span').textContent=locale==='zh-TW'?name:translatedBook(locale,i+1).title;
    button.onclick=()=>{
      const index=queue.order.indexOf(i+1);
      if(index===-1)queue.order.push(i+1);
      else queue.order.splice(index,1);
      queue.position=-1;
      error.textContent='';
      sync();
    };
    list.append(button);
    return button;
  });
  function sync(){
    const active=queue.position>=0;
    badge.textContent=(active?'▶ '+(queue.position+1)+' / ':'')+(queue.order.length||'');
    buttons.forEach((b,i)=>{
      const idx=queue.order.indexOf(i+1);
      b.setAttribute('aria-pressed',String(idx!==-1));
      b.firstChild.textContent=idx===-1?'':idx+1;
    });
    reset.textContent=active?exit:clear;
    reset.disabled=start.disabled=!queue.order.length;
  }
  reset.onclick=()=>{
    if(queue.position<0)queue.order=[];
    queue.position=-1;
    error.textContent='';
    sync();
  };
  start.onclick=()=>open(0);
  sync();
  return {sync, unavailable(id){
    queue.position=-1;
    sync();
    panel.open=true;
    error.textContent=buttons[id-1].lastChild.textContent+' · '+missing;
    error.scrollIntoView({block:'nearest'});
  }};
}
