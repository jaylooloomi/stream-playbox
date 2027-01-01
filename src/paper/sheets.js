import { closeIcon } from './close-icon';
import './sheets.css';

const strings = {
  'zh-TW':['工作室','更多','關閉','閱讀','播放清單','離線','手帳','家庭'],
  en:['Studio','More','Close','Read','Queue','Offline','Journal','Family'],
  ja:['工房','その他','閉じる','読書','再生順','保存','手帳','家族'],
  ko:['공방','더 보기','닫기','읽기','재생목록','오프라인','기록','가족'],
};

export function bindSheets({main,locale,language}) {
  const [studio,more,close,...labels] = strings[locale];
  const get = s => main.querySelector(s);
  const tailor=get('#tailor');
  const inStudio=tailor.open;
  tailor.querySelector("summary").tabIndex=-1;
  const nav=get('nav');
  nav.insertAdjacentHTML('beforeend',`<button id="studioOpen" aria-haspopup="dialog" aria-controls="studioSheet">
    <svg viewBox="0 0 32 28" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.6"><path d="M15 24Q9 20 2 22V6Q10 4 15 9V24Q21 20 28 22V13M16 17Q21 9 29 3"/><path fill="currentColor" d="M19 12Q21 2 31 1L28 7 24 8 26 9Q22 13 19 12Z"/></svg>${studio}</button>`);
  get('.reading-tools').insertAdjacentHTML('beforeend',`<button id="moreOpen" aria-haspopup="dialog" aria-controls="moreSheet"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h.1M12 12h.1M20 12h.1" style="stroke-width:4"/></svg><span>${more}</span></button>`);
  function sheet(id,title) {
    const panel=document.createElement('dialog');
    panel.className='readerSheet';
    panel.id=id+'Sheet';
    panel.setAttribute('aria-labelledby',id+'Label');
    panel.innerHTML=`<div class="sheetBar"><strong id="${id}Label">${title}</strong><button class="sheetClose" aria-label="${close}" autofocus>${closeIcon}</button></div>`;
    main.append(panel);
    panel.querySelector('button').onclick=()=>panel.close();
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const r=panel.getBoundingClientRect();
      if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)panel.close();
    };
    return panel;
  }
  const creator=sheet('studio',studio);
  const settings=sheet('more',labels[0]);
  creator.append(tailor);
  const enter=()=>{
    const url=new URL(location.href);
    if(url.searchParams.has("studio")){
      url.searchParams.delete("studio");
      history.replaceState(history.state,"",url);
    }
    tailor.open=true;
    creator.showModal();
    creator.scrollTop=0;
  };
  get('#studioOpen').onclick=enter;
  creator.onclose=()=>{if(!creator.open)tailor.open=false};
  tailor.addEventListener('toggle',()=>{
    if(!tailor.open)creator.close();
  });
  if(inStudio)enter();
  const row=document.createElement('div');
  row.className='sheetLanguage';
  row.textContent=language;
  row.append(get('.locale'));
  const groups=[
    ['read',[row,'.edition-row','#fullText','#forkLaunch'],'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],
    ['queue',['#nightQueue'],'M3 5h18M3 12h9M3 19h9M16 10l6 5-6 5z'],
    ['offline',['#offlineBook','#downloadStatus','#offlineOptions'],'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5'],
    ['journal',['#memories'],'M5 3h14v18l-7-4-7 4zM9 8h6'],
    ['family',['#familyReading'],'M15 21a7 7 0 0 0-14 0M12 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4a4 4 0 0 1 0 8m1 3q5 0 6 6']
  ];
  const bar=document.createElement('div');
  bar.className='sheetTabs';
  bar.setAttribute('role','tablist');
  bar.setAttribute('aria-label',more);
  settings.append(bar);
  const tabs=groups.map(([id,items,path],i)=>{
    const tab=document.createElement('button');
    tab.id='tab-'+id;
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls','panel-'+id);
    tab.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>${labels[i]}`;
    bar.append(tab);
    const panel=document.createElement('section');
    panel.id='panel-'+id;
    panel.setAttribute('role','tabpanel');
    panel.setAttribute('aria-labelledby',tab.id);
    for(const item of items){
      const node=typeof item==='string'?get(item):item;
      if(node)panel.append(node);
    }
    settings.append(panel);
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      const target={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:groups.length-1}[e.key];
      if(target===undefined)return;
      e.preventDefault();
      const next=(target+groups.length)%groups.length;
      tabs[next].tab.focus();
      select(next);
    };
    return {tab,panel};
  });
  function select(index){
    get('#moreLabel').textContent=labels[index];
    tabs.forEach(({tab,panel},i)=>{
      const active=i===index;
      tab.tabIndex=active?0:-1;
      tab.setAttribute('aria-selected',String(active));
      panel.hidden=!active;
      const details=panel.querySelector('details');
      if(details)details.open=active;
    });
    settings.scrollTop=0;
  }
  get('#moreOpen').onclick=()=>{select(0);settings.showModal();settings.scrollTop=0};
  get('#edition').addEventListener('click',()=>settings.close());
  get('#nightQueue footer button:last-child').addEventListener('click',()=>settings.close(),true);
  get('#forkLaunch')?.addEventListener('click',()=>settings.close());
}
