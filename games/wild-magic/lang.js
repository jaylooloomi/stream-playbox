import { locale, translator } from "../../src/i18n/tr.ts";
export { languagePicker } from "../../src/i18n/tr.ts";

// The six seals 焰泉日星森夢 are the symbols on the spell buttons, so every
// language keeps the glyph. English and Korean add its meaning after a
// no-break space.
export const table = String.raw`
回大廳|Lobby|ロビー|로비
夢幻谷地 · Wild Magic|Wild Magic|夢幻の谷 · Wild Magic|몽환의 계곡 · Wild Magic
夢幻谷地|Wild Magic|夢幻の谷|몽환의 계곡
焰|焰 Flame|焰|焰 불꽃
泉|泉 Water|泉|泉 샘물
日|日 Sun|日|日 태양
星|星 Star|星|星 별
森|森 Forest|森|森 숲
夢|夢 Dream|夢|夢 꿈
焰↔泉 日↔星 森↔夢|焰↔泉 日↔星 森↔夢|焰↔泉 日↔星 森↔夢|焰↔泉 日↔星 森↔夢
。|.|。|.

鳳凰花田|Phoenix flowers|鳳凰の花畑|봉황꽃밭
冰晶湖|Crystal lake|氷晶の湖|얼음 수정 호수
金蝶花海|Butterfly meadow|金の蝶の花園|금나비 꽃바다
浮星群島|Floating star isles|浮き星の島々|떠다니는 별섬
火楓林|Fire maple grove|火の楓の森|불단풍 숲
月光菇圈|Moonlit mushrooms|月光キノコの輪|달빛 버섯 고리
細雨|Drizzle|小雨|가랑비
飄雪|Snowfall|雪|눈
花吹雪|Petal storm|花吹雪|꽃보라
雨後虹橋|Rainbow bridge|雨上がりの虹|비 갠 뒤 무지개
冰焰花火|Frostfire fireworks|氷炎の花火|얼음불꽃놀이
春風蝶舞|Butterfly breeze|春風に舞う蝶|봄바람 나비춤
鏡湖|Mirror|鏡の湖|거울 호수
回音|Echo|こだま|메아리
雙生|Twin|双子|쌍둥이
時鐘|Clock|時計|시계
藏星|Hidden Star|隠れ星|숨은 별
花開巡禮|Blossom Tour|花ひらく旅|꽃피는 여행
晨露小徑|Morning Dew Path|朝露の小道|아침 이슬 길
星狐足跡|Star Fox Trail|星狐の足あと|별여우 발자국
塔中回聲|Echoes in the Tower|塔のこだま|탑 속의 메아리
群星初醒|First Stars|目覚める星々|깨어나는 별들
霧林微光|Glimmer in the Mist|霧の森の灯り|안개 숲의 빛

正在恢復畫面|Restoring the view|画面を復元しています|화면을 복구하고 있어요
谷地已暫停，畫面恢復後會繼續。|The valley is paused and will continue once the view is back.|谷は一時停止中です。画面が戻ると再開します。|계곡이 잠시 멈췄어요. 화면이 돌아오면 이어져요.
重新載入，從本輪起點出發|Reload and restart this round|再読み込みしてこのラウンドの最初から|새로고침하고 이번 라운드 처음부터
播放設定|Playback settings|再生設定|재생 설정
隱藏介面，點畫面或按 H 恢復|Hide the interface. Tap the view or press H to bring it back|画面表示を隠す。画面をタップするか H で戻ります|화면 메뉴 숨기기. 화면을 누르거나 H를 누르면 다시 나와요
淨畫面|Hide UI|表示を隠す|메뉴 숨기기
音效 關|Sound off|効果音 オフ|효과음 끔
音效 小|Sound low|効果音 小|효과음 작게
音效 開|Sound on|効果音 オン|효과음 켬
啟用音效|Enable sound|効果音を有効化|효과음 켜기
切換音效音量|Change the sound effect volume|効果音の音量を切り替え|효과음 크기 바꾸기
音效不可用|No sound|効果音 不可|효과음 불가
背景音樂設定|Background music settings|BGM設定|배경 음악 설정
♫ 播放|♫ Play|♫ 再生|♫ 재생
♫ 配樂|♫ Music|♫ BGM|♫ 음악
音樂 關|Music off|BGM オフ|음악 끔
配樂重試|Retry music|BGM 再試行|음악 재시도
音樂不可用|No music|BGM 不可|음악 불가
谷地樂匣|Valley music box|谷のオルゴール|계곡 음악 상자
配樂|Track|曲|곡
跟隨場景|Follow the scene|場面に合わせる|장면에 맞추기
音量|Volume|音量|음량
靜音配樂|Mute music|BGMを消音|음악 끄기
恢復配樂|Unmute music|BGMの消音を解除|음악 다시 켜기
按 M 切換配樂靜音，保留原音量。|Press M to mute or unmute. Your volume is kept.|M で消音を切り替えます。音量はそのままです。|M을 누르면 음악을 끄고 켜요. 음량은 그대로예요.
腳步與風聲由音效按鈕控制。|Footsteps and wind follow the sound button.|足音と風の音は効果音ボタンで調整します。|발소리와 바람 소리는 효과음 버튼으로 조절해요.
返回谷地|Back to the valley|谷に戻る|계곡으로 돌아가기
回到谷地|Back to the valley|谷に戻る|계곡으로 돌아가기
音樂已靜音|Music is muted|BGMは消音中|음악이 꺼져 있어요
音樂載入失敗，點此重試|Music failed to load. Tap to retry|BGMを読み込めません。タップで再試行|음악을 불러오지 못했어요. 눌러서 다시 시도
載入中 · {0}|Loading · {0}|読み込み中 · {0}|불러오는 중 · {0}
播放中 · {0}|Playing · {0}|再生中 · {0}|재생 중 · {0}
點此播放 · {0}|Tap to play · {0}|タップで再生 · {0}|눌러서 재생 · {0}

氣候圖鑑|Weather guide|天気図鑑|날씨 도감
在戶外等相應天氣，施放指定法術。|Outdoors, wait for each weather and cast its spell.|屋外で天気を待ち、対応する魔法を使いましょう。|야외에서 날씨를 기다렸다가 맞는 마법을 써 보세요.
觀眾投票 · 一起種出六景|Viewer vote · Grow all six scenes|視聴者投票 · みんなで六景を育てよう|시청자 투표 · 함께 여섯 풍경 만들기
觀眾從三種地景選一種，得票最高的會由魔法師種下。|Viewers pick one of three scenes. The mage grows the winner.|視聴者が三つの風景から一つを選び、最多票を魔法使いが育てます。|시청자가 세 풍경 중 하나를 고르면 마법사가 최다 득표 풍경을 만들어요.
Twitch 頻道（可留空）|Twitch channel (optional)|Twitchチャンネル（空欄可）|Twitch 채널(비워도 돼요)
頻道名稱或網址|Channel name or link|チャンネル名またはURL|채널 이름 또는 주소
開始投票|Start voting|投票を始める|투표 시작
結束投票|End voting|投票を終える|투표 종료
觀眾留言 1、2、3 投票。其他平台請留空頻道，直接點畫面上的選項計票。|Viewers vote by typing 1, 2 or 3 in chat. On other platforms, leave the channel empty and tap the options to count votes.|視聴者はチャットに 1、2、3 と書いて投票します。ほかの配信サイトでは空欄のまま、画面の選択肢をタップして集計してください。|시청자는 채팅에 1, 2, 3을 입력해 투표해요. 다른 플랫폼에서는 채널을 비워 두고 화면의 선택지를 눌러 집계하세요.
填入頻道後會匿名連線到 Twitch 讀取留言，不登入、不發言，也不保存觀眾名稱。|With a channel set, the game reads Twitch chat anonymously. It never logs in, posts, or stores viewer names.|チャンネルを入れると、匿名でTwitchのチャットを読み取ります。ログインや発言はせず、視聴者名も保存しません。|채널을 넣으면 익명으로 Twitch 채팅을 읽어요. 로그인하거나 글을 쓰지 않고 시청자 이름도 저장하지 않아요.
地景存檔|Save files|風景のセーブ|풍경 저장
保存世界碼和地景，不含角色與挑戰進度。|Saves the world code and scenes, not your character or challenge progress.|ワールドコードと風景を保存します。キャラクターや挑戦の進み具合は含みません。|월드 코드와 풍경을 저장해요. 캐릭터와 도전 진행은 포함되지 않아요.
下載地景檔|Download scene file|風景ファイルを保存|풍경 파일 받기
選擇地景檔|Choose scene file|風景ファイルを選ぶ|풍경 파일 고르기
以訪客探訪|Visit as a guest|訪問者として見る|손님으로 둘러보기
載入自己的作品|Load as my own|自分の作品として読み込む|내 작품으로 불러오기
探訪可收集線索。載入自己的作品會更新分頁備份。|Visiting reveals recipe clues. Loading as your own updates this tab's backup.|訪問すると手がかりが集まります。自分の作品として読み込むと、このタブのバックアップが更新されます。|둘러보면 단서를 모을 수 있어요. 내 작품으로 불러오면 이 탭의 백업이 바뀌어요.
第 2、4、6 壇各有一顆星。|Shrines 2, 4 and 6 each hold a star.|2、4、6番目の祭壇に星が一つずつあります。|2, 4, 6번째 제단에 별이 하나씩 있어요.
星星進入金框時，點接星條或按空白鍵。|When the star enters the gold box, tap the bar or press Space.|星が金の枠に入ったら、バーをタップするかスペースキーを押しましょう。|별이 금색 칸에 들어오면 막대를 누르거나 스페이스를 누르세요.
上次接星紀錄|Your last star run|前回の星キャッチ記録|지난 별 잡기 기록
分享這次挑戰|Share this run|この挑戦をシェア|이번 도전 공유
輸入六位世界代碼，與觀眾玩同一張地圖。|Enter a six-digit world code to play the same map as your viewers.|6桁のワールドコードを入れると、視聴者と同じマップで遊べます。|여섯 자리 월드 코드를 넣으면 시청자와 같은 지도에서 놀 수 있어요.
選「接星挑戰」就能比比誰接得多。|Pick “Star challenge” to see who catches more.|「星キャッチ」を選べば、取った数を競えます。|‘별 잡기’를 고르면 누가 더 많이 잡는지 겨룰 수 있어요.
分享給觀眾|Share with viewers|視聴者にシェア|시청자에게 공유
本輪遊戲連結 QR Code|QR code for this round|このラウンドのQRコード|이번 라운드 QR 코드
世界代碼|World code|ワールドコード|월드 코드
請輸入剛好六位數字|Enter exactly six digits|6桁の数字を入力してください|숫자 여섯 자리를 입력하세요
從頭探索|Explore from the start|最初から探索|처음부터 탐험
接星挑戰|Star challenge|星キャッチ|별 잡기
複製連結|Copy link|リンクをコピー|링크 복사
本輪網址|Link to this round|このラウンドのURL|이번 라운드 주소
儲存無介面的 PNG 圖片|Save a PNG without the interface|画面表示なしのPNG画像を保存|메뉴 없는 PNG 이미지 저장
儲存畫面|Save picture|画像を保存|화면 저장
接星挑戰與分享|Star challenge and sharing|星キャッチとシェア|별 잡기와 공유
✦ 接星|✦ Stars|✦ 星キャッチ|✦ 별 잡기
小地圖，點方框地景、圓形祭壇、菱形星塔或橘色星狐前往|Mini map. Tap a square scene, round shrine, diamond star tower or the orange star fox to go there|ミニマップ。四角の風景、丸い祭壇、ひし形の星の塔、オレンジの星狐をタップで移動|미니맵. 네모 풍경, 동그란 제단, 마름모 별탑, 주황 별여우를 누르면 이동해요
方框地景 · 圓形祭壇 · 菱形星塔 · 橘色星狐|Square: scene · Circle: shrine · Diamond: star tower · Orange: star fox|四角：風景 · 丸：祭壇 · ひし形：星の塔 · オレンジ：星狐|네모: 풍경 · 원: 제단 · 마름모: 별탑 · 주황: 별여우
氣候圖鑑、世界代碼與觀眾分享|Weather guide, world code and viewer sharing|天気図鑑、ワールドコード、視聴者へのシェア|날씨 도감, 월드 코드, 시청자 공유
世界|World|ワールド|월드
探索星塔|Star towers|星の塔を探す|별탑 탐험
觀眾投票|Viewer vote|視聴者投票|시청자 투표
兩道魔法，種出一片風景|Two spells grow a new landscape|二つの魔法で、風景を咲かせよう|두 가지 마법으로 풍경을 피워 보세요
開啟魔法圖鑑|Open the spellbook|魔法図鑑を開く|마법 도감 열기
↻ 新一輪|↻ New round|↻ 次のラウンド|↻ 새 라운드
魔法圖鑑|Spellbook|魔法図鑑|마법 도감
另存可掃碼探訪的明信片|Save a postcard with a QR code|QRコード付きの絵はがきも保存|QR 코드 엽서로 저장
找空地 · 探索新組合|Open ground · Try a new pair|空き地へ · 新しい組み合わせ|빈터 찾기 · 새 조합 시험
Ctrl 或 ⌘ + Z|Ctrl or ⌘ + Z|Ctrl または ⌘ + Z|Ctrl 또는 ⌘ + Z
Ctrl 或 ⌘ + Shift + Z|Ctrl or ⌘ + Shift + Z|Ctrl または ⌘ + Shift + Z|Ctrl 또는 ⌘ + Shift + Z
在 4 公尺光圈內，5 秒內接續施法。|Cast a second spell within 5 seconds, inside the 4 m ring.|4 m の光の輪の中で、5秒以内に次の魔法を使いましょう。|4 m 빛의 원 안에서 5초 안에 다음 마법을 쓰세요.
金弧倒數，橘圈提醒你返回。|The gold arc counts down. An orange ring means go back.|金の弧が残り時間、オレンジの輪は「戻って」の合図です。|금색 호는 남은 시간, 주황색 원은 돌아오라는 신호예요.
喚醒第一座祭壇後，點追星狐接近牠。|After waking the first shrine, tap “Chase the star fox” to get close.|最初の祭壇を目覚めさせたら、「星狐を追う」で近づきましょう。|첫 제단을 깨운 뒤 ‘별여우 쫓기’를 눌러 다가가세요.
在三公尺內施放指定法術即可同行。|Cast the spell it asks for within 3 m and it joins you.|3 m 以内で指定の魔法を使うと仲間になります。|3 m 안에서 별여우가 원하는 마법을 쓰면 함께 다녀요.
選擇星塔 · 解開三座召喚星夜|Star towers · Solve 3 to bring the starry night|星の塔 · 三つ解くと星夜に|별탑 고르기 · 셋을 풀면 별밤
選擇星塔 · 點亮十座獲得十星冠|Star towers · Light all 10 for the star crown|星の塔 · 十の塔を灯して十星の冠を|별탑 고르기 · 열 곳을 밝히면 별의 왕관
十塔全亮 · 本輪已獲得十星冠|All 10 towers lit · Star crown earned|十の塔すべて点灯 · 十星の冠を獲得|열 탑 모두 점등 · 별의 왕관 획득
點地或 WASD 移動 · E 前往下一壇|Tap the ground or WASD to move · E for the next shrine|地面をタップか WASD で移動 · E で次の祭壇へ|땅을 누르거나 WASD로 이동 · E로 다음 제단
拖曳或方向鍵轉動 · 雙指或 ± 縮放|Drag or arrow keys to turn · Pinch or ± to zoom|ドラッグか矢印キーで回転 · ピンチか ± でズーム|드래그나 방향키로 회전 · 두 손가락이나 ±로 확대
1–6 施法 · H 切換介面 · P 存圖|1–6 to cast · H hides the UI · P saves a picture|1–6 で魔法 · H で表示切替 · P で画像保存|1–6 마법 · H 메뉴 숨기기 · P 화면 저장

星狐已離開 · 下輪再遇|The star fox left · See you next round|星狐は去った · また次のラウンドで|별여우가 떠났어요 · 다음 라운드에 만나요
星狐同行 · 奔跑加速|Star fox at your side · Faster running|星狐と一緒 · 足が速くなった|별여우와 함께 · 달리기 가속
施放「{0}」結伴|Cast {0} to befriend|「{0}」で仲間にする|‘{0}’ 마법으로 친구 되기
追星狐 · {0} m|Chase the star fox · {0} m|星狐を追う · {0} m|별여우 쫓기 · {0} m
{0} 秒|{0} s|{0} 秒|{0}초
{0}，星狐在{1}|{0}, the star fox is {1}|{0}、星狐は{1}|{0}, 별여우는 {1}
前方|ahead|前方|앞쪽
右前方|ahead to the right|右前方|오른쪽 앞
右方|to the right|右側|오른쪽
右後方|behind to the right|右後方|오른쪽 뒤
後方|behind|後方|뒤쪽
左後方|behind to the left|左後方|왼쪽 뒤
左方|to the left|左側|왼쪽
左前方|ahead to the left|左前方|왼쪽 앞
施法點在{0}|Your casting spot is {0}|魔法の場所は{0}|마법 지점은 {0}
查看解謎說明|open the puzzle guide|謎解きの説明を見る|퍼즐 설명 보기

世界 {0}|World {0}|ワールド {0}|월드 {0}
{0} 片地景|scenes: {0}|風景 {0}か所|풍경 {0}곳
無法讀取，請選擇夢幻谷地下載的地景檔。|Could not read that file. Choose a scene file downloaded from Wild Magic.|読み込めません。夢幻の谷で保存した風景ファイルを選んでください。|읽을 수 없어요. 몽환의 계곡에서 받은 풍경 파일을 골라 주세요.
↶ 找回地景 {0}|↶ Restore world {0}|↶ 風景を取り戻す {0}|↶ 풍경 되찾기 {0}

已復原地景|Scene change undone|風景を元に戻しました|풍경을 되돌렸어요
已重做地景|Scene change redone|風景をやり直しました|풍경을 다시 적용했어요
將取代附近 {0} 片地景|Will replace nearby scenes: {0}|近くの風景 {0}か所と入れ替わります|근처 풍경 {0}곳이 바뀌어요
將取代{0}|Will replace {0}|「{0}」と入れ替わります|바뀌는 풍경: {0}
地景已滿 · 將取代{0}|Valley full · Will replace {0}|風景が満杯 ·「{0}」と入れ替わります|풍경이 가득해요 · 바뀌는 곳: {0}
六景同堂 {0}/{1}|All six scenes {0}/{1}|六景ぞろい {0}/{1}|여섯 풍경 {0}/{1}
六景同堂|All six scenes|六景ぞろい|여섯 풍경 완성
六景同堂 ✦ 全部完成|All six scenes ✦ Complete|六景ぞろい ✦ 完成|여섯 풍경 ✦ 모두 완성
新發現 {0} / {1}|New discovery {0} / {1}|新発見 {0} / {1}|새 발견 {0} / {1}
新發現 ✧|New ✧|新発見 ✧|새 발견 ✧
換你試試 · 先點「{0}」再點「{1}」|Your turn · Tap {0}, then {1}|今度はあなた ·「{0}」のあとに「{1}」|이제 직접 해 봐요 · ‘{0}’ 다음 ‘{1}’
巡遊魔法|Tour magic|めぐりの魔法|여행의 마법
時間到了 · 再施放「{0}」起手|Time's up · Start again with {0}|時間切れ · もう一度「{0}」から|시간 초과 · ‘{0}’부터 다시
回到施法點｜點雷達橘圈 {0}秒|Go back to your casting spot: tap the orange ring on the map · {0} s|魔法の場所へ戻ろう：マップのオレンジの輪をタップ · {0}秒|마법 지점으로 돌아가요: 지도의 주황색 원 누르기 · {0}초
探訪 {0}/{1} · 點圖鑑選下一站|Visited {0}/{1} · Tap for the next stop|訪問 {0}/{1} · 図鑑で次の場所へ|방문 {0}/{1} · 도감에서 다음 장소 고르기
✦ 探訪完成 {0}/{1} · 點開圖鑑|✦ All visited {0}/{1} · Open the spellbook|✦ 訪問完了 {0}/{1} · 図鑑を開こう|✦ 방문 완료 {0}/{1} · 도감 열기
點圖鑑留念|Tap for a postcard|図鑑で記念の一枚を|도감에서 기념 엽서 만들기
試試 {0} 術起手|Try starting with {0}|「{0}」から始めてみよう|‘{0}’부터 시작해 보세요
全圖鑑完成 ✧|Spellbook complete ✧|図鑑コンプリート ✧|도감 완성 ✧
點「{0}」施放第一道魔法|Tap {0} for your first spell|「{0}」で最初の魔法を|‘{0}’ 버튼으로 첫 마법을 써 보세요
圖鑑 {0}/6|Spellbook {0}/6|図鑑 {0}/6|도감 {0}/6
滑行|gliding|すべる|미끄러지기
浮空|floating|浮かぶ|떠오르기
來訪地景|guest scene|訪問先の風景|방문한 풍경
巡遊地景|tour scene|めぐりの風景|여행 풍경
{0} 術起手|starts with {0}|「{0}」から|‘{0}’부터
尚未發現|not found yet|未発見|아직 발견 못 함

反轉順序|Reverse the order|順番を逆に|순서 뒤집기
記住亮光|Remember the lights|光を覚える|빛 기억하기
找出搭檔|Find the partner|相棒を探す|짝 찾기
抓準時機|Get the timing|タイミング|타이밍 맞추기
找出缺字|Find the missing seal|足りない字を探す|빠진 글자 찾기
{0}塔|{0} Tower|{0}の塔|{0} 탑
{0}塔 {1}|{0} Tower {1}|{0}の塔 {1}|{0} 탑 {1}
{0}壇|{0} shrine|「{0}」の祭壇|{0} 제단
前往{0}壇|To the {0} shrine|「{0}」の祭壇へ|{0} 제단으로
{0}之術|{0} spell|「{0}」の魔法|{0} 마법
續解第二道|Continue seal 2|二つ目から続ける|두 번째 봉인 이어서
抵達{0}|Arrived: {0}|到着：{0}|도착: {0}
{0} 站巡禮|Scenes visited: {0}|{0}か所めぐり|풍경 {0}곳 여행

進塔後先按右邊，再按左邊|Inside, press the right seal first, then the left|塔に入ったら右、左の順に押す|탑에서 오른쪽을 먼저, 그다음 왼쪽
先看兩次亮光，再照順序按|Watch two flashes, then repeat them in order|二回の光を見てから、順番どおりに押す|두 번의 빛을 보고 순서대로 누르기
進塔後找出法術的搭檔|Inside, find each spell's partner|塔に入ったら魔法の相棒を探す|탑에서 마법의 짝 찾기
先記住法術，等金光再按|Remember the spell, press on the gold light|魔法を覚え、金の光で押す|마법을 기억했다가 금빛에 누르기
比對六種法術，找出缺字|Compare the six spells and find the missing one|六つの魔法を見比べ、足りない字を探す|여섯 마법을 견주어 빠진 글자 찾기
按箭頭左邊的字|Press the seal left of the arrow|矢印の左の字を押す|화살표 왼쪽 글자 누르기
看完再按第二個字|Watch, then press the second seal|見終わってから二つ目の字を押す|다 보고 두 번째 글자 누르기
找第二個字的搭檔|Find the second seal's partner|二つ目の字の相棒を探す|두 번째 글자의 짝 찾기
等金光亮起再按|Wait for the gold light, then press|金の光がついてから押す|금빛이 켜지면 누르기
找這次缺少的字|Find the seal missing this time|今回足りない字を探す|이번에 빠진 글자 찾기
第二道|Seal 2|二つ目|두 번째 봉인
第 {0} 道|Seal {0}|封印 {0}|봉인 {0}
把箭頭兩端的法術倒過來念。先按右邊的字，再按左邊的字。|Read the two spells around the arrow backwards. Press the right seal first, then the left.|矢印の両側の魔法を逆に読みます。右の字を先に、次に左の字を押しましょう。|화살표 양쪽의 마법을 거꾸로 읽으세요. 오른쪽 글자를 먼저, 그다음 왼쪽 글자를 누르세요.
先看兩次亮起的字，這時不用按。等提示要求施放，再依序按下。漏看了可以等下一輪重播。|Watch the two seals light up without pressing anything. When the hint asks you to cast, press them in the same order. Missed one? It plays again.|まず光る二つの字を見ます。このときは押しません。合図が出たら同じ順番で押しましょう。見逃しても、もう一度流れます。|먼저 빛나는 두 글자를 보기만 하세요. 마법을 쓰라는 안내가 나오면 같은 순서로 누르세요. 놓쳐도 다시 보여 줘요.
找引號裡那個字的搭檔。焰和泉、日和星、森和夢各是一對。|Find the partner of the seal in the hint. The pairs are 焰 Flame and 泉 Water, 日 Sun and 星 Star, 森 Forest and 夢 Dream.|「」の中の字の相棒を探します。焰と泉、日と星、森と夢がそれぞれ一組です。|따옴표 안 글자의 짝을 찾으세요. 焰 불꽃과 泉 샘물, 日 태양과 星 별, 森 숲과 夢 꿈이 각각 한 쌍이에요.
記住「準備」時的字，等金光亮起、出現「現在施放」再按。第二道要等下一次金光。|Remember the seal shown at “Get ready”. Press it when the gold light comes on and the hint says “Now cast”. Seal 2 waits for the next gold light.|「準備」で出た字を覚え、金の光がついて「今だ」と出たら押します。二つ目は次の金の光を待ちましょう。|‘준비’에 나온 글자를 기억했다가 금빛이 켜지고 ‘지금’이 나오면 누르세요. 두 번째 봉인은 다음 금빛을 기다리세요.
把提示裡的五個字和下方六個法術比一比，按下少的那個字。第二道會換一個缺字。|Compare the five seals in the hint with the six spells below and press the missing one. Seal 2 hides a different one.|ヒントの五つの字と下の六つの魔法を見比べ、足りない字を押します。二つ目では別の字が欠けます。|안내에 나온 다섯 글자와 아래 여섯 마법을 견주어 빠진 글자를 누르세요. 두 번째 봉인에서는 다른 글자가 빠져요.
答錯會回到第一道。閱讀時已暫停計時。|A wrong answer returns you to seal 1. Time is paused while you read.|間違えると一つ目に戻ります。読んでいる間、時間は止まっています。|틀리면 첫 번째 봉인으로 돌아가요. 읽는 동안 시간은 멈춰 있어요.
封印解除|Seal broken|封印解除|봉인 해제
順序有誤 · 再聽一次|Wrong order · Watch once more|順番が違う · もう一度見よう|순서가 달라요 · 다시 한번 보세요
法術不符 · 從第一道開始|Wrong spell · Back to seal 1|魔法が違う · 一つ目からやり直し|마법이 달라요 · 첫 봉인부터 다시
等金光再施法|Wait for the gold light|金の光を待とう|금빛을 기다리세요
再試一次 · 從第一道開始|Try again · Back to seal 1|もう一度 · 一つ目から|다시 한번 · 첫 봉인부터
記住順序|Remember the order|順番を覚えて|순서를 기억하세요
等待金光|Wait for the gold light|金の光を待って|금빛을 기다리세요
準備「{0}」|Get ready: {0}|準備「{0}」|준비: {0}
提示|Hint|ヒント|힌트
這次施放「{0}」|Cast {0} this time|今回は「{0}」|이번엔 ‘{0}’
倒著施放|Cast in reverse|逆の順に|거꾸로 쓰기
照剛才順序施放|Now repeat the order|同じ順番で押そう|방금 순서대로
找「{0}」的搭檔|Find the partner of {0}|「{0}」の相棒は？|‘{0}’의 짝은?
✦ 現在施放「{0}」|✦ Now cast {0}|✦ 今だ「{0}」|✦ 지금 ‘{0}’
缺少哪一個？|Which one is missing?|足りないのはどれ？|빠진 것은?
三塔共鳴 · 星夜降臨|Three towers resonate · Starry night|三つの塔が共鳴 · 星夜が訪れた|세 탑 공명 · 별밤이 내려요
十塔全亮 ✧ 獲得十星冠|All 10 towers lit ✧ Star crown earned|十の塔すべて点灯 ✧ 十星の冠を獲得|열 탑 모두 점등 ✧ 별의 왕관 획득
十塔全亮 · 回到谷地|All towers lit · Back to the valley|すべて点灯 · 谷に戻る|모두 점등 · 계곡으로
十塔全亮|All 10 towers lit|十の塔すべて点灯|열 탑 모두 점등
星夜降臨|Starry night|星夜到来|별밤
{0}塔已亮|{0} Tower lit|{0}の塔 点灯|{0} 탑 점등
再亮 {0} 座迎星夜|{0} to go until starry night|あと{0}つで星夜|별밤까지 {0}곳
再亮 {0} 座全亮|{0} to go until all are lit|あと{0}つで全点灯|모두 밝히기까지 {0}곳

不到 0.1|under 0.1|0.1未満の|0.1 미만
太早了 · 再等 {0} 秒|Too early · Wait {0} s longer|早すぎ · あと {0} 秒待とう|너무 빨라요 · {0}초 더 기다리기
慢了一點 · 提早 {0} 秒|A bit late · Press {0} s sooner|少し遅い · {0} 秒早く押そう|조금 늦었어요 · {0}초 더 빨리
錯過了 · 下一顆即將出現|Missed · The next star is coming|逃した · 次の星がもうすぐ|놓쳤어요 · 곧 다음 별이 나와요
錯過了 · 第 {0} 壇再接|Missed · Try again at shrine {0}|逃した · {0}番目の祭壇で再挑戦|놓쳤어요 · {0}번째 제단에서 다시
錯過了 · 星星已飛過金框|Missed · The star flew past the box|逃した · 星が金の枠を通り過ぎた|놓쳤어요 · 별이 금색 칸을 지나갔어요
三星全接 ✦ 完美巡禮|All three stars ✦ Perfect tour|星を全部キャッチ ✦ 完璧なめぐり|별 셋 모두 ✦ 완벽한 여행
接住了 ✦ {0} / 3|Caught ✦ {0} / 3|キャッチ ✦ {0} / 3|잡았어요 ✦ {0} / 3
未出手|No try|未挑戦|시도 안 함
✦ 接住|✦ Caught|✦ キャッチ|✦ 성공
早 {0} 秒|{0} s early|{0}秒早い|{0}초 빠름
晚 {0} 秒|{0} s late|{0}秒遅い|{0}초 늦음
現在接！|Catch it now!|今だ！|지금 잡아요!
已出框 · 下次早點按|Past the box · Press sooner|枠を過ぎた · 次は早めに|칸을 지났어요 · 다음엔 더 빨리
星入金框時點這裡|Tap here when the star is in the box|星が金の枠に入ったらタップ|별이 금색 칸에 오면 여기를 누르세요
星入金框 · 空白鍵或點我|Star in the box · Space or tap here|星が金の枠に · スペースかタップ|별이 금색 칸에 · 스페이스나 터치
上次{0} · 看金框|Last time {0} · Watch the box|前回は{0} · 金の枠を見て|지난번 {0} · 금색 칸을 보세요

未發現|not found yet|未発見|아직 발견 못 함
試試「{0}」|try {0}|「{0}」を試そう|‘{0}’ 써 보기
{0} 秒後 · {1}|In {0} s · {1}|{0}秒後 · {1}|{0}초 뒤 · {1}
{0}中 · 點「{1}」|{0} · Tap {1}|{0} ·「{1}」をタップ|{0} · ‘{1}’ 누르기
氣候圖鑑 · 戶外施法|Weather guide · Cast outdoors|天気図鑑 · 魔法は屋外で|날씨 도감 · 야외에서 사용

同圖再戰|Same map rematch|同じマップで再挑戦|같은 지도 재도전
上次 {0}/3 → 本次 {1}/3|Last {0}/3 → Now {1}/3|前回 {0}/3 → 今回 {1}/3|지난번 {0}/3 → 이번 {1}/3
第 {0} 壇|Shrine {0}|祭壇 {0}|제단 {0}
上次 {0}|Last: {0}|前回 {0}|지난번 {0}
✦ {0}/3 · 重玩 {1}|✦ {0}/3 · Replay {1}|✦ {0}/3 · {1} をもう一度|✦ {0}/3 · {1} 다시 하기
✦ {0}/3 · 再挑戰|✦ {0}/3 · Try again|✦ {0}/3 · 再挑戦|✦ {0}/3 · 재도전
✦ 再試一次接星|✦ Try the stars again|✦ 星キャッチにもう一度|✦ 별 잡기 다시 하기
再存一張掃碼明信片|Save another QR postcard|QR絵はがきをもう一枚|QR 엽서 한 장 더
再存一張明信片|Save another postcard|絵はがきをもう一枚|엽서 한 장 더
再存一張|Save another|もう一枚保存|한 장 더 저장
存圖失敗，重試|Save failed. Retry|保存に失敗。再試行|저장 실패, 다시 시도
請輸入六位數字|Enter six digits|6桁の数字を入力|숫자 여섯 자리 입력
請填完整代碼|Enter the full code|コードをすべて入力|코드를 모두 입력하세요
複製地景連結|Copy scene link|風景リンクをコピー|풍경 링크 복사
掃碼探訪我的地景。六位代碼只載入原始谷地。|Scan to visit my scenes. The six-digit code only loads the original valley.|QRコードで私の風景を訪問できます。6桁のコードでは元の谷だけが開きます。|QR 코드로 내 풍경을 둘러보세요. 여섯 자리 코드로는 원래 계곡만 열려요.
地景已包含在本機連結中。六位代碼只載入原始谷地。|Your scenes are in this local link. The six-digit code only loads the original valley.|風景はこのローカルリンクに含まれています。6桁のコードでは元の谷だけが開きます。|풍경은 이 로컬 링크에 담겨 있어요. 여섯 자리 코드로는 원래 계곡만 열려요.
複製挑戰連結|Copy challenge link|挑戦リンクをコピー|도전 링크 복사
複製本輪連結|Copy round link|このラウンドのリンクをコピー|이번 라운드 링크 복사
複製探索連結|Copy world link|探索リンクをコピー|탐험 링크 복사
我接到 {0}/3 顆星，你能接幾顆？|I caught {0}/3 stars. How many can you catch?|星を {0}/3 個キャッチ！ あなたは何個取れる？|별 {0}/3개를 잡았어요. 몇 개나 잡을 수 있나요?
掃碼加入接星挑戰，從同一張地圖出發。|Scan to join the star challenge on the same map.|QRコードで星キャッチに参加。同じマップから始まります。|QR 코드로 별 잡기에 참여하세요. 같은 지도에서 시작해요.
掃碼一起探索，從同一張地圖出發。|Scan to explore the same map together.|QRコードで一緒に探索。同じマップから始まります。|QR 코드로 함께 탐험해요. 같은 지도에서 시작해요.
在遊戲輸入六位代碼，選「接星挑戰」。|Enter the six-digit code in the game and pick “Star challenge”.|ゲームで6桁のコードを入れ、「星キャッチ」を選んでください。|게임에서 여섯 자리 코드를 넣고 ‘별 잡기’를 고르세요.
這是本機網址，請用六位代碼分享。|This is a local address. Share the six-digit code instead.|これはローカルURLです。6桁のコードを共有してください。|로컬 주소예요. 여섯 자리 코드로 공유하세요.
無法顯示 QR Code，請使用代碼或連結。|The QR code can't be shown. Use the code or link.|QRコードを表示できません。コードかリンクを使ってください。|QR 코드를 표시할 수 없어요. 코드나 링크를 사용하세요.
已複製|Copied|コピーしました|복사했어요
請複製下方網址|Copy the link below|下のURLをコピーしてください|아래 주소를 복사하세요

找空地 · 新建將取代{0}|Open ground · Will replace {0}|空き地へ ·「{0}」と入れ替わります|빈터 찾기 · 바뀌는 곳: {0}
找空地 · 保留原景|Open ground · Keep this scene|空き地へ · 今の風景を残す|빈터 찾기 · 지금 풍경 유지
地景已滿 · 空地新建將取代{0}|Valley full · A new scene will replace {0}|風景が満杯 · 新しい風景は「{0}」と入れ替わります|풍경이 가득해요 · 새로 만들면 바뀌는 곳: {0}
↶ 撤回「{0}」|↶ Undo {0}|↶「{0}」を元に戻す|↶ 되돌리기: {0}
↷ 重做「{0}」|↷ Redo {0}|↷「{0}」をやり直す|↷ 다시 적용: {0}
已全亮|All lit|すべて点灯|모두 점등
目前位置|You are here|現在地|현재 위치
起手|start here|ここから始める|여기서 시작
施放「{0}」|cast {0}|「{0}」を使う|‘{0}’ 쓰기
前往|Go|行く|이동
約 {0} m|about {0} m|約 {0} m|약 {0} m
✦ 六景同堂 · 存下明信片|✦ All six scenes · Save a postcard|✦ 六景ぞろい · 絵はがきを保存|✦ 여섯 풍경 완성 · 엽서 저장
✦ 探訪完成 · 存下 {0} 站明信片|✦ Tour complete · Save the postcard (stops: {0})|✦ 訪問完了 · {0}か所の絵はがきを保存|✦ 방문 완료 · 풍경 {0}곳 엽서 저장
下一站 · {0}|Next stop · {0}|次の場所 · {0}|다음 장소 · {0}
正在連線到聊天室…|Connecting to chat…|チャットに接続中…|채팅에 연결하는 중…
已連上聊天室，觀眾可以留言 1、2、3。|Chat connected. Viewers can type 1, 2 or 3.|チャットに接続しました。視聴者は 1、2、3 と書き込めます。|채팅에 연결됐어요. 시청자는 1, 2, 3을 입력할 수 있어요.
聊天室斷線，正在重試。仍可點選項計票。|Chat disconnected. Retrying. You can still tap options to count votes.|チャットが切断されました。再接続中です。選択肢のタップでも集計できます。|채팅 연결이 끊겨 다시 시도하고 있어요. 선택지를 눌러 집계할 수도 있어요.
投票已結束。|Voting has ended.|投票は終了しました。|투표가 끝났어요.
請確認 Twitch 頻道名稱或網址。|Check the Twitch channel name or link.|Twitchのチャンネル名またはURLを確認してください。|Twitch 채널 이름이나 주소를 확인해 주세요.
請先結束接星挑戰，再開始投票。|Finish the star challenge before starting a vote.|星キャッチを終えてから投票を始めてください。|별 잡기를 끝낸 뒤 투표를 시작하세요.
觀眾選了 {0}|Viewers chose {0}|視聴者の選択：{0}|시청자의 선택: {0}
最後一片！一起施法|Last one! Cast it together|最後のひとつ！ みんなで魔法を|마지막 하나! 함께 마법을
下一片風景？|Which scene is next?|次の風景は？|다음 풍경은?
✦ 觀眾完成六景同堂|✦ Viewers grew all six scenes|✦ 視聴者が六景をそろえた|✦ 시청자가 여섯 풍경을 완성했어요
聊天室留言 {0}|Type {0} in chat|チャットに {0} と書こう|채팅에 {0} 입력
點選項計票|Tap an option to count votes|選択肢をタップして集計|선택지를 눌러 집계
點「新一輪」再種一座谷地|Tap “New round” to grow another valley|「次のラウンド」で新しい谷へ|‘새 라운드’를 눌러 새 계곡으로
星河重生|A new sky awakens|星の川がよみがえる|은하가 다시 태어나요
六壇全亮|All shrines lit|祭壇すべて点灯|제단 모두 점등
虹光共鳴|Rainbow resonance|虹の共鳴|무지개 공명
冰面滑行|Gliding on ice|氷の上をすべる|얼음 위 미끄러지기
浮空飛行|Floating|空中散歩|공중 비행
第 {0} 輪 · 祭壇 {1}/6|Round {0} · Shrines {1}/6|第{0}ラウンド · 祭壇 {1}/6|{0}라운드 · 제단 {1}/6
第 {0} 輪|Round {0}|第{0}ラウンド|{0}라운드
施法空地|Open ground|空き地|마법 빈터
Ⅱ 接手探索|Ⅱ Take over|Ⅱ 自分で探索|Ⅱ 직접 탐험
▷ 巡遊下一輪|▷ Tour next round|▷ 次をめぐる|▷ 다음 라운드 여행
▷ 自動巡遊|▷ Auto tour|▷ 自動めぐり|▷ 자동 여행
接星挑戰 · 第 {0} 顆 · 已接 {1}|Star challenge · Star {0} · Caught {1}|星キャッチ · {0}個目 · 成功 {1}|별 잡기 · {0}번째 별 · 성공 {1}
✦ {0}/3 · 第 {1} 壇接星|✦ {0}/3 · Next star at shrine {1}|✦ {0}/3 · 次は祭壇 {1}|✦ {0}/3 · 다음 별은 제단 {1}
全接！|All caught!|全部成功！|모두 성공!
巡禮結束|Tour over|めぐり終了|여행 끝
接星後開始解謎|Catch the star, then solve the puzzle|星をキャッチしたら謎解き|별을 잡은 뒤 퍼즐 시작
前往空地 · 抵達後再施法|To open ground · Cast when you arrive|空き地へ · 着いたら魔法を|빈터로 이동 · 도착하면 마법 쓰기
點圖鑑找空地|Tap to find open ground|図鑑で空き地を探そう|도감에서 빈터 찾기
接星挑戰 · 星入金框時點一下|Star challenge · Tap when the star is in the box|星キャッチ · 金の枠に入ったらタップ|별 잡기 · 별이 금색 칸에 오면 누르기
再點小地圖同一處切換目的地|Tap the same map spot again to switch destination|マップの同じ所をもう一度タップで行き先を切替|미니맵 같은 곳을 다시 누르면 목적지 변경
先施放「{0}」|start with {0}|まず「{0}」|먼저 ‘{0}’
`;
export const keep = [
  "焰泉日星森夢", // An index of the six seals. Each one is shown through tr().
];
// These teach or show the seal glyphs printed on the spell buttons.
export const hanOk = [
  "焰",
  "泉",
  "日",
  "星",
  "森",
  "夢",
  "焰↔泉 日↔星 森↔夢",
  "找引號裡那個字的搭檔。焰和泉、日和星、森和夢各是一對。",
];
export const { tr, localize } = translator(table);

const wide = locale === "zh-TW" || locale === "ja";
export const comma = locale === "zh-TW" ? "，" : wide ? "、" : ", ";
export const list = (items) => items.join(wide ? "、" : ", ");
// Seals carry their meaning in English and Korean, so separate them clearly.
export const spellGap = wide ? " " : " · ";
