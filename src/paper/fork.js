import { closeIcon } from './close-icon';
import './fork.css';

const text = {
  'zh-TW': [
    '月兔的岔路口','互動短篇 · 親子共讀','關閉','再玩一次',
    '小星星迷路了。月兔把牠捧在掌心，問：「你記得回家的路嗎？」',
    ['跟著月光','問問狐狸','點盞小燈'],
    ['月亮把銀線垂到樹梢。幫月兔把星星掛上去。','狐狸用尾巴掃開落葉。摸摸牠的尾巴，找找藏在底下的東西。','星星怕黑，緊緊抓住兔耳朵。幫月兔把小燈點亮。'],
    ['銀線輕輕一盪，星星回到了天上。那晚，月兔的枕頭上多了一小束月光。','葉子底下藏著一窩睡著的小星星。「原來我已經到家了！」狐狸把尾巴蓋在牠們身上。','燈裡有一個小小的空位。星星鑽了進去。從那天起，月兔提燈時，總有個朋友陪牠走夜路。'],
    ['輕點星星','輕點狐狸','點亮小燈'],'自動繼續','暫停倒數','繼續倒數',
  ],
  en: [
    'Moon Rabbit at the crossroads','Read together · Interactive short','Close','Play again',
    'A little star was lost. Moon Rabbit held it gently. “Do you remember the way home?”',
    ['Follow the moon','Ask Fox','Light a lamp'],
    ['The moon lowered a silver thread. Help Rabbit hang the star on it.','Fox swept away the leaves. Brush that fluffy tail to see what’s hiding underneath.','Afraid of the dark, Star clung to Rabbit’s ear. Help them light the lamp.'],
    ['One gentle swing and Star was home in the sky. That night a little moonlight landed on Rabbit’s pillow.','A nest of stars slept under the leaves. “I’m home!” Fox tucked them all in with a big soft tail.','There was room for one in the lamp. Star slipped inside. From then on, Rabbit always had a friend on the walk home.'],
    ['Tap Star','Tap Fox','Light the lamp'],'Continue in','Pause countdown','Resume countdown',
  ],
  ja: [
    '月うさぎの分かれ道','親子で読む短いお話','閉じる','もう一度',
    '迷子の小さな星を、月うさぎが手のひらにのせました。「帰り道、覚えてる？」',
    ['月明かりを追う','キツネに聞く','灯りをともす'],
    ['月が銀の糸を垂らしました。星をそっとかけてあげよう。','キツネがしっぽで落ち葉を掃きます。しっぽに触れて、下に何があるか見てみよう。','暗いのが怖くて、星はうさぎの耳にぎゅっ。ランプをつけてあげよう。'],
    ['銀の糸がゆらり。星は空に帰りました。その晩、うさぎの枕には小さな月明かりが届きました。','葉っぱの下で星のきょうだいがすやすや。「ここがおうちだ！」キツネがしっぽの布団をかけました。','ランプには一つ分の空きがありました。星はその中へ。それからは、夜道もうさぎは友だちと一緒です。'],
    ['星にタッチ','キツネにタッチ','ランプをつける'],'自動で進むまで','一時停止','再開',
  ],
  ko: [
    '달토끼의 갈림길','함께 읽는 짧은 이야기','닫기','다시 하기',
    '길을 잃은 작은 별을 달토끼가 두 손에 받쳤어요. “집으로 가는 길이 기억나니?”',
    ['달빛 따라가기','여우에게 묻기','등불 켜기'],
    ['달님이 은실을 내려 주었어요. 은실에 별을 달아 주세요.','여우가 꼬리로 나뭇잎을 쓸어요. 꼬리를 만져서 뭘 숨겼는지 살펴봐요.','어둠이 무서운 별이 토끼 귀를 꼭 잡았어요. 등불을 켜 주세요.'],
    ['은실이 살랑이자 별은 하늘로 돌아갔어요. 그날 밤 달토끼 베개 위로 한 줄기 달빛이 찾아왔어요.','낙엽 아래 아기별들이 잠들어 있었어요. “우리 집이야!” 여우가 꼬리 이불을 덮어 주었어요.','등 안에 작은 빈자리가 있었어요. 별이 쏙 들어갔지요. 그날부터 달토끼는 밤길을 친구와 함께 걸었답니다.'],
    ['별을 톡','여우를 톡','등불 켜기'],'자동 진행까지','잠시 멈춤','계속하기',
  ],
};

export function bindFork({main,signal,locale,stop}){
  const [title,label,close,again,start,choices,middle,end,taps,count,pause,resume]=text[locale];
  const art=import.meta.env.BASE_URL+'paper/';
  const entry=document.createElement('button');
  entry.id='forkLaunch';
  entry.innerHTML='<strong>'+title+'</strong><small>'+label+'</small>';
  main.append(entry);
  const dialog=document.createElement('dialog');
  dialog.id='forkStory';
  dialog.setAttribute('aria-label',title);
  dialog.innerHTML=`<header><b>${title}</b><button aria-label="${close}">${closeIcon}</button></header>
    <div class="forkScene" aria-hidden="true"></div><p aria-live="polite"></p>
    <div class="forkActions"></div><button class="forkTime"></button>`;
  document.body.append(dialog);
  const scene=dialog.querySelector('.forkScene');
  const actions=dialog.querySelector('.forkActions');
  const clock=dialog.querySelector('.forkTime');
  let timer,remaining,step,choice,paused;
  function render(next,path=0){
    clearInterval(timer);
    step=next;
    choice=path;
    dialog.dataset.path=path;
    dialog.dataset.step=step;
    const icon=['star','fox','lamp'][path];
    const img=(name,part)=>'<img alt="" class="'+part+'" src="'+art+name+'.webp">';
    scene.innerHTML=img('moon','skyMoon')+img('pine2','bough')+img('rabbit','traveller')+
      img(icon,'token')+(path===0?'':img('star','spark'))+img('bush3','hedge')+
      (step===2&&path===1?img('star','twin')+img('star','sister'):'');
    dialog.querySelector('p').textContent=[start,middle[path],end[path]][step];
    actions.replaceChildren();
    const labels=[choices,[taps[path]],[again,close]][step];
    labels.forEach((caption,i)=>{
      const key=document.createElement('button');
      key.textContent=caption;
      key.onclick=()=>{
        if(step===2) return i?dialog.close():render(0);
        render(step+1,step?path:i);
      };
      actions.append(key);
    });
    if (dialog.open) actions.firstElementChild.focus({preventScroll:true});
    clock.hidden=step===2;
    if(clock.hidden)return;
    remaining=12;
    tickLabel();
    timer=setInterval(()=>{
      if(paused||document.hidden)return;
      if(--remaining<=0)render(step+1,path);
      else tickLabel();
    },1000);
  }
  function tickLabel(){
    clock.textContent=paused?resume:count+' '+remaining+' s · '+pause;
  }
  clock.onclick=()=>{paused=!paused;tickLabel();};
  scene.onclick=()=>{if(step===1)render(2,choice);};
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.onclose=()=>clearInterval(timer);
  entry.onclick=()=>{stop();paused=false;render(0);dialog.showModal();};
  signal.addEventListener('abort',()=>{clearInterval(timer);dialog.remove();},{once:true});
}
