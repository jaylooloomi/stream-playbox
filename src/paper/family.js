import {currentSlot,switchSlot} from './profiles';
import {clearInactive,exportBackup,importBackup} from './backup';
import './family.css';

const info={
  'zh-TW':['家庭閱讀設定','讀者','切換會重新開書。各自保留書籤、作品、手帳和收藏，共用離線下載。','匯出此讀者','從備份新增讀者','備份包含暱稱與留言，請妥善保管。僅還原到空白欄位，音檔請另外下載。','請檢查檔案格式和儲存空間。','無空白讀者，未修改任何資料。','備份已還原，切換到讀者','將童話館加入主畫面','先下載故事，再從瀏覽器選單選擇「安裝應用程式」或「加入主畫面」。'],
  en:['Family reading','Reader','Switching reopens the book. Bookmarks, creations, journals and favorites stay separate. Downloads are shared.','Export reader','Import as new reader','Backups include nicknames and notes. Keep them safe. Only empty slots are used. Download audio separately.','Check the file format and available storage.','No empty slot. Nothing changed.','Restored. Switch to reader','Add Paper Tales to your home screen','Download a story first, then use Install app or Add to Home Screen in your browser.'],
  ja:['家族の読書設定','読者','切り替えると本が開き直ります。しおり、作品、手帳、お気に入りは別々に保存し、ダウンロードは共有します。','書き出す','新しい読者に復元','愛称やメッセージを含むため大切に保管してください。空き枠だけに復元します。音声は別途ダウンロードしてください。','ファイル形式と空き容量を確認してください。','空き枠がないため、変更はありません。','復元しました。切り替えますか？ 読者','ホーム画面に追加','本を保存してから、ブラウザのメニューでアプリのインストールまたはホーム画面に追加を選びます。'],
  ko:['가족 독서 설정','독자','바꾸면 책이 다시 열려요. 책갈피, 작품, 독서 일기와 찜은 따로 저장되고 다운로드는 공유해요.','내보내기','새 독자로 복원','별명과 메시지가 담겨 있으니 안전하게 보관하세요. 빈 자리에만 복원하며 음성은 별도로 내려받으세요.','파일 형식과 저장 공간을 확인하세요.','빈자리가 없어서 변경하지 않았어요.','복원했어요. 독자를 바꿀까요?','홈 화면에 추가','먼저 책을 내려받고 브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가를 선택하세요.'],
};
export function bindFamily({main,locale}) {
  const [title,reader,explain,download,upload,privacy,error,full,switchTo,install,hint]=info[locale];
  const panel=document.createElement('details');
  panel.id='familyReading';
  panel.innerHTML=`<summary>${title} · ${reader} ${currentSlot+1}</summary>
  <p>${explain}</p><div class="profiles"></div><p>${privacy}</p>
  <div><button id="saveFamily">${download}</button><button id="loadFamily">${upload}</button></div>
  <input type="file" accept=".json,application/json" hidden><p role="status"></p>
  <b>${install}</b><p>${hint}</p>`;
  main.append(panel);
  const status=panel.querySelector('[role=status]');
  for(let slot=0;slot<4;slot++){
    const button=document.createElement('button');
    button.textContent=reader+' '+(slot+1);
    button.disabled=slot===currentSlot;
    button.onclick=()=>{
      try { switchSlot(slot); } catch { status.textContent=error; }
    };
    panel.querySelector('.profiles').append(button);
  }
  panel.querySelector('#saveFamily').onclick=()=>{
    try{
      const link=document.createElement('a');
      link.download='paper-reader-'+(currentSlot+1)+'.json';
      link.href=URL.createObjectURL(new Blob([exportBackup()],{type:'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    }catch{status.textContent=error;}
  };
  const input=panel.querySelector('input');
  panel.querySelector('#loadFamily').onclick=()=>input.click();
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    try{
      if(file.size>5000000) throw new Error('File too large');
      const slot=importBackup(JSON.parse(await file.text()));
      if(slot===null){
        status.textContent=full;
        const erase={'zh-TW':'永久清除此讀者的所有故事、手帳與閱讀紀錄','en':'Permanently delete this reader’s stories, journal and history','ja':'この読者の作品、日記、履歴を完全に削除','ko':'이 독자의 작품, 일지와 기록을 영구 삭제'}[locale];
        for(let n=0;n<4;n++){
          if(n===currentSlot) continue;
          const button=document.createElement('button');
          button.textContent=reader+' '+(n+1)+' ×';
          button.onclick=()=>{
            const label=reader+' '+(n+1);
            if(!confirm(label+' — '+erase+'?') || prompt(erase+' — '+label+' → '+(n+1))!==String(n+1))return;
            try{
              clearInactive(n);
              status.textContent=label+' ✓ · '+upload;
            }catch{status.textContent=error;}
          };
          status.append(button);
        }
        return;
      }
      status.textContent=reader+' '+(slot+1)+' ✓';
      if(confirm(switchTo+' '+(slot+1)+'?'))switchSlot(slot);
    }catch{status.textContent=error;}
    finally{input.value='';}
  };
}
