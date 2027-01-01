import './sheets.css';

const strings = {
  'zh-TW':['工作室','更多','關閉','播放與閱讀','我的書房'],
  en:['Studio','More','Close','Playback & reading','My library'],
  ja:['工房','その他','閉じる','再生と読書','本棚'],
  ko:['공방','더 보기','닫기','재생 및 읽기','내 서재'],
};

export function bindSheets({main,locale,language}) {
  const [studio,more,close,reading,library] = strings[locale];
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
    panel.innerHTML=`<div class="sheetBar"><strong id="${id}Label">${title}</strong><button class="sheetClose" aria-label="${close}" autofocus>×</button></div>`;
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
  const settings=sheet('more',reading);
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
    else if(!creator.open)enter();
  });
  if(inStudio)enter();
  const row=document.createElement('div');
  row.className='sheetLanguage';
  row.textContent=language;
  row.append(get('.locale'));
  settings.append(row);
  const move=(...selectors)=>{
    for(const selector of selectors){
      const el=get(selector);
      if(el)settings.append(el);
    }
  };
  move('.edition-row','#fullText','#nightQueue','#forkLaunch');
  settings.insertAdjacentHTML('beforeend',`<h3>${library}</h3>`);
  move('#offlineBook','#downloadStatus','#offlineOptions','#memories','#familyReading');
  get('#moreOpen').onclick=()=>{settings.showModal();settings.scrollTop=0};
  get('#edition').addEventListener('click',()=>settings.close());
  get('#nightQueue footer button:last-child').addEventListener('click',()=>settings.close(),true);
  get('#forkLaunch')?.addEventListener('click',()=>settings.close());
}
