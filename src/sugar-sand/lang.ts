import { locale, translator } from '../i18n/tr';

// 繁中 | English | 日本語 | 한국어
export const table = String.raw`
回大廳|Lobby|ロビー|로비
‹ 回大廳|‹ Lobby|‹ ロビー|‹ 로비
糖砂書房 · Sugar Sand|Sugar Sand|砂糖の書道 · Sugar Sand|설탕 서예 · Sugar Sand
糖砂書房|Sugar Sand|砂糖の書道|설탕 서예
聲音選單|Sound menu|サウンドメニュー|소리 메뉴
書房聲景|Study soundscape|書斎のサウンド|서재의 소리
情境音樂|Music|BGM|배경 음악
雨窗琴聲 · 鋼琴|Rainy window · Piano|雨の窓辺 · ピアノ|비 오는 창가 · 피아노
猜一口糖 · 撥弦|Sweet guess · Plucked strings|あまいひと当て · 撥弦|달콤한 한 입 · 현악
月下薄霧 · 氛圍|Moonlit mist · Ambient|月下の薄霧 · アンビエント|달빛 안개 · 앰비언트
墨池風 · 簫與箏|Ink pond breeze · Xiao and zheng|墨池の風 · 簫と箏|먹빛 연못 바람 · 퉁소와 쟁
午茶時光 · 電鋼琴|Afternoon tea · Electric piano|午後のお茶 · エレピ|오후의 차 · 전자 피아노
關閉音樂|Music off|BGMなし|음악 끄기
竹庭細雨|Bamboo garden rain|竹庭の小雨|대나무 뜰의 가랑비
完成|Done|完了|완료
關閉印譜|Close the seal album|印譜を閉じる|도장첩 닫기
糖砂印譜|Sugar seal album|糖砂印譜|설탕모래 도장첩
存印譜|Save album|印譜を保存|도장첩 저장
回遊戲盒|Back to all games|ゲーム一覧へ戻る|게임 목록으로 돌아가기
‹ 遊戲盒|‹ Games|‹ ゲーム|‹ 게임
聲音開關|Sound on or off|音のオン・オフ|소리 켜기/끄기
情境音樂與環境音|Music and ambience|BGMと環境音|배경 음악과 환경음
靜音|Muted|消音|음소거
有聲|Sound|音あり|소리 켬
無音效|No sound|音声なし|소리 없음
音軌異常|Audio error|音声エラー|음원 오류
全景|Hide UI|全景|전체
自動展演|Watch|おまかせ|감상
跟寫挑戰|Trace|なぞり書き|따라 쓰기
猜字搶答|Quiz|漢字クイズ|한자 퀴즈
自由創作|Draw|お絵かき|그리기
新題組 ↵|New set ↵|次のセット ↵|새 문제 ↵
新題組|New set|次のセット|새 문제
選擇糖砂顏色|Pick a sugar color|糖砂の色を選ぶ|설탕모래 색 고르기
切換字帖|More characters|ほかの漢字|다른 글자
拖曳撥砂 · 點兩下切換全景|Drag to push the sugar · Double-tap for full view|ドラッグで砂を動かす · ダブルタップで全景|드래그해 모래 밀기 · 두 번 탭하면 전체 보기
作品檔與甜點範本|Artwork files and dessert samples|作品ファイルとスイーツ見本|작품 파일과 디저트 예시
作品選單|Artwork|作品|작품 메뉴
儲存作品檔|Save artwork file|作品を保存|작품 파일 저장
開啟作品檔|Open artwork file|作品を開く|작품 파일 열기
筆畫粗細|Brush size|線の太さ|붓 굵기
細筆|Fine|細|가는 붓
中筆|Medium|中|중간 붓
粗筆|Bold|太|굵은 붓
復原|Undo|戻す|실행 취소
重做|Redo|やり直す|다시 실행
口味|Flavor|フレーバー|맛
速度|Speed|速度|속도
慢寫|Slow|ゆっくり|느리게
原速|Normal|標準|보통
快寫|Fast|はやい|빠르게
複製同題連結|Copy quiz link|問題リンクをコピー|문제 링크 복사
存圖|Save image|画像保存|이미지 저장
重寫|Again|書き直す|다시
暫停|Pause|停止|정지
繼續|Resume|再開|계속
口味輪播|Mixed|ミックス|여러 맛
焦糖脆糖|Caramel brittle|キャラメルクランチ|캐러멜 크런치
草莓奶霜|Strawberry cream|いちごクリーム|딸기 크림
抹茶拿鐵|Matcha latte|抹茶ラテ|말차 라테
黑糖可可|Brown sugar cocoa|黒糖ココア|흑당 코코아
芋泥牛奶|Taro milk|タロイモミルク|타로 밀크
海鹽蘇打|Sea salt soda|塩ソーダ|바다소금 소다
草莓蛋糕|Strawberry cake|いちごケーキ|딸기 케이크
焦糖布丁|Caramel pudding|プリン|캐러멜 푸딩
三色糰子|Three-color dumplings|三色だんご|삼색 경단
薄荷甜筒|Mint cone|ミントコーン|민트 아이스크림콘
甜點輪播|Dessert parade|スイーツめぐり|디저트 순회
+{0} 分|+{0} pts|+{0}点|+{0}점
0 分|0 pts|0点|0점
{0} 分|{0} pts|{0}点|{0}점
分|pts|点|점
分破紀錄|pts for a record|点で新記録|점이면 신기록
差|Need|あと|앞으로
新紀錄|New record|新記録|신기록
最佳|Best|ベスト|최고
最佳 {0}|Best {0}|ベスト {0}|최고 {0}
已複製 ✓|Copied ✓|コピー済み ✓|복사 완료 ✓
複製六題挑戰連結|Copy the link to this six-question quiz|6問チャレンジのリンクをコピー|여섯 문제 퀴즈 링크 복사
輪播|Auto|順番|자동
印譜|Album|印譜|도장첩
差一點 · 再猜一次|So close · Guess again|おしい · もう一度|아까워요 · 한 번 더
答對了|Correct|正解|정답
答錯了|Wrong|不正解|오답
時間到|Time's up|時間切れ|시간 끝
★ +25 已計入|★ +25 included|★ +25 込み|★ +25 포함
{0} 連中|{0} in a row|{0}連続正解|{0}연속 정답
猜中「{0}」 +{1} 分 · {2}|Got it: {0} +{1} pts · {2}|「{0}」正解 +{1}点 · {2}|정답: {0} +{1}점 · {2}
再試一次|Try again|もう一度|다시 도전
{0} · 答案是「{1}」|{0} · The answer is {1}|{0} · 答えは「{1}」|{0} · 정답: {1}
連勝最佳 {0} 分 · 寫完換題|Best streak {0} pts · Next one follows the last stroke|連勝ベスト {0}点 · 書き終わると次の問題|연승 최고 {0}점 · 다 쓰면 다음 문제
在盤上寫字或畫圖，點一下就能落砂|Write or draw on the tray. One tap drops sugar|お盆に字や絵をかこう。タップで砂が落ちます|쟁반에 쓰거나 그려요. 한 번 누르면 설탕이 떨어져요
砂盤已滿 · 可復原或循環展演|The tray is full · Undo or play it on loop|お盆がいっぱい · 戻すかループ再生|쟁반이 가득 찼어요 · 취소하거나 반복 재생해요
{0} · {1} 筆 · 本頁暫存|{0} · Strokes: {1} · Kept until you leave|{0} · {1}画 · このページ内だけ保存|{0} · {1}획 · 이 페이지에만 임시 저장
已開啟 · 可按復原回到上一幅|Opened · Undo brings back the last drawing|開きました · 「戻す」で前の絵に戻ります|열었어요 · 실행 취소로 이전 그림에 돌아가요
無法開啟，請選擇有效的作品檔|Could not open. Please choose a valid artwork file|開けません。正しい作品ファイルを選んでください|열 수 없어요. 올바른 작품 파일을 골라 주세요
先畫一筆或選擇甜點範本|Draw a stroke or pick a dessert sample first|まず1画かくか、スイーツ見本を選んでください|먼저 한 획 그리거나 디저트 예시를 골라 주세요
清盤|Clear|全消し|비우기
回畫盤|Back to tray|お盆へ戻る|쟁반으로
循環展演|Play on loop|ループ再生|반복 재생
{0} 筆|Strokes: {0}|{0}画|{0}획
手作|Handmade|手作り|수제
我的作品|My artwork|わたしの作品|내 작품
{0} · 第 {1} 回 · {2} 筆|{0} · Round {1} · Strokes: {2}|{0} · {1}回目 · {2}画|{0} · {1}회 · {2}획
第 {0} / {1} 題|Q{0} / {1}|{0} / {1}問|{0} / {1}번
{0} 秒|{0} s|{0}秒|{0}초
第 {0} 回|Round {0}|{0}回目|{0}회
按住紅點，沿虛線推向空心圈|Hold the red dot and follow the dashes to the open circle|赤い点を押したまま、点線に沿って白い丸へ|빨간 점을 누른 채 점선을 따라 빈 원까지 밀어요
重練第 {0} 筆 · 原本 {1} 分|Redo stroke {0} · Was {1} pts|{0}画目を練習 · 前は{1}点|{0}획 다시 연습 · 이전 {1}점
{0} · 第 {1} / {2} 筆|{0} · Stroke {1} / {2}|{0} · {1} / {2}画目|{0} · {1} / {2}획
· 均分 {0}|· Average {0}|· 平均 {0}|· 평균 {0}
糖砂印譜，已集 {0} 字|Sugar seal album, {0} collected|糖砂印譜、{0}字収集済み|설탕모래 도장첩, {0}자 수집
{0}，最佳 {1} 分|{0}, best {1} points|{0}、ベスト{1}点|{0}, 최고 {1}점
「{0}」{1} 分 · 最佳 {2} 分|{0}: {1} pts · Best {2}|「{0}」{1}点 · ベスト {2}点|{0} {1}점 · 최고 {2}점
重練第 {0} 筆 · {1} 分|Redo stroke {0} · {1} pts|{0}画目を練習 · {1}点|{0}획 다시 연습 · {1}점
第 {0} 筆進步 {1} 分|Stroke {0} improved by {1} pts|{0}画目が{1}点アップ|{0}획이 {1}점 올랐어요
保留原本較好的筆跡|Kept your better stroke|前のよい線を残しました|더 좋았던 획을 남겼어요
已收入印譜 · {0} / {1}|Added to the album · {0} / {1}|印譜に収録 · {0} / {1}|도장첩에 담았어요 · {0} / {1}
新紀錄 · 進步 {0} 分|New record · Up {0} pts|新記録 · {0}点アップ|신기록 · {0}점 상승
點印譜查看收藏|Open the album to see your collection|「印譜」でコレクションを見る|도장첩을 눌러 수집한 글자를 봐요
下一字|Next|次の字|다음
已暫停|Paused|停止中|일시정지됨
本輪結算|Results|結果|결과
已揭曉|Revealed|答え発表|정답 공개
從紅點開始，按住再拖曳|Start at the red dot, then hold and drag|赤い点から、押したままドラッグ|빨간 점에서 시작해 누른 채 끌어요
偏離筆畫了，從紅點接著寫|Off the stroke. Continue from the red dot|線から外れました。赤い点から続けよう|획에서 벗어났어요. 빨간 점부터 이어 써요
沿虛線推向空心圈|Follow the dashes to the open circle|点線に沿って白い丸へ|점선을 따라 빈 원까지 밀어요
答案「{0}」|Answer: {0}|答え「{0}」|정답: {0}
答對 {0} / {1} · {2}|{0} / {1} correct · {2}|正解 {0} / {1} · {2}|정답 {0} / {1} · {2}
上品|Superb|極上|최상
佳作|Great|秀作|우수
已集 {0} / {1} 字|Collected {0} / {1}|{0} / {1}字 収集|{0} / {1}자 수집
上品 {0} 枚|Superb: {0}|極上 {0}枚|최상 {0}개
上品 {0} / {1}|Superb {0} / {1}|極上 {0} / {1}|최상 {0} / {1}
未集|Not yet|未収集|미수집
{0}字|{0} characters|{0}字|{0}자
挑戰「{0}」|Try {0}|「{0}」に挑戦|{0} 도전
無法儲存，僅本次有效。|This browser cannot save, so the album lasts for this visit only.|保存できないため、今回限りの記録です。|저장할 수 없어 이번에만 유지돼요.
十二字全滿分！存下這一套印譜吧。|Every character at 100! Save the whole album.|全部の字が満点！この印譜を保存しましょう。|모든 글자가 만점이에요! 도장첩을 저장해 보세요.
十二字全上品！挑一字再拚滿分。|Every character is Superb! Pick one and go for 100.|全部の字が極上！好きな字で満点を狙おう。|모든 글자가 최상이에요! 하나 골라 만점에 도전해요.
完成一字即可收藏，95 分獲得上品印。|Finish a character to collect it. Score 95 for a Superb seal.|1字書き終えると収録。95点で極上の印がもらえます。|한 글자를 완성하면 수집돼요. 95점이면 최상 도장을 받아요.
「{0}」|{0}|「{0}」|{0}
手繪作品|Hand-drawn|手描き作品|손그림 작품
收筆|Last lift|書き終わり|마무리
第{0}筆|Stroke {0}|{0}画目|{0}획째
福|fú, fortune|ふく|복 복
祝|zhù, bless|いわう|빌 축
花|huā, flower|はな|꽃 화
茶|chá, tea|ちゃ|차 다
吉|jí, lucky|きち|길할 길
志|zhì, will|こころざし|뜻 지
木|mù, tree|き|나무 목
本|běn, root|ほん|근본 본
米|mǐ, rice|こめ|쌀 미
半|bàn, half|はん|반 반
春|chūn, spring|はる|봄 춘
奏|zòu, play|かなでる|아뢸 주
果|guǒ, fruit|か|열매 과
星|xīng, star|ほし|별 성
林|lín, woods|はやし|수풀 림
村|cūn, village|むら|마을 촌
江|jiāng, river|え|강 강
河|hé, stream|かわ|물 하
明|míng, bright|あかるい|밝을 명
時|shí, time|とき|때 시
和|hé, harmony|わ|화할 화
秋|qiū, autumn|あき|가을 추
打|dǎ, hit|うつ|칠 타
拍|pāi, clap|はく|칠 박
休|xiū, rest|やすむ|쉴 휴
住|zhù, live|すむ|살 주
兄|xiōng, brother|あに|형 형
只|zhǐ, only|ただ|다만 지
字|zì, letter|じ|글자 자
安|ān, peace|やすい|편안 안
王|wáng, king|おう|임금 왕
玉|yù, jade|たま|구슬 옥
心|xīn, heart|こころ|마음 심
`;
// Pairs of similar glyphs that the quiz compares. Never shown.
export const keep: string[] = ['米木', '米本', '春果', '果木'];
export const hanOk: string[] = [];
export const { tr, localize } = translator(table);

/** Reading and meaning of a written character, empty in Chinese. */
export const gloss = (name: string) => (locale === 'zh-TW' ? '' : tr(name));
/** The character stays as it is, followed by its gloss: 福 (fú, fortune). */
export const named = (name: string) =>
  name.length === 1 && gloss(name) ? `${name} (${gloss(name)})` : tr(name);
/** Shows the gloss below a character. The caller compares names, not this text. */
export function addGloss(to: Element, name: string) {
  if (!gloss(name)) return;
  const note = document.createElement('small');
  note.className = 'gloss';
  note.textContent = gloss(name);
  to.append(note);
}
