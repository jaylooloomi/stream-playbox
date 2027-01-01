import { locale, translator } from '../i18n/tr';

export const table = String.raw`
回大廳|Lobby|ロビー|로비
啵啵快手機 3D 遊戲畫面|Pop Rush 3D game view|ぷちぷちラッシュの3Dゲーム画面|뽁뽁 러시 3D 게임 화면
啵啵快手機 — 2am 直播小遊戲 VTuber Playbox|Pop Rush — 2am stream mini-games VTuber Playbox|ぷちぷちラッシュ — 2am 配信ミニゲーム VTuber Playbox|뽁뽁 러시 — 2am 방송 미니게임 VTuber Playbox
啵啵快手機|Pop Rush|ぷちぷちラッシュ|뽁뽁 러시
第 {0} 關|Level {0}|レベル{0}|레벨 {0}
分數|Score|スコア|점수
最高連擊|Best combo|最大コンボ|최고 콤보
同一組關卡，換你來|Same levels. Your turn|同じステージで、次はあなた|같은 레벨, 이제 네 차례
台灣老厝|Taiwan house|台湾の古民家|대만 옛집
京都和室|Kyoto room|京都の和室|교토 다다미방
糖果屋|Candy house|お菓子の家|과자 집
森林木屋|Forest cabin|森の小屋|숲속 오두막
太空艙|Space pod|宇宙船|우주선
海邊小屋|Beach hut|海辺の小屋|바닷가 오두막
公主城堡|Castle|お姫様の城|공주님 성
南瓜鬼屋|Pumpkin manor|かぼちゃ屋敷|호박 유령의 집
亮就按|Lit? Hit it|光ったら押す|켜지면 눌러
把亮的泡泡全部按掉|Pop every lit bubble|光っている泡を全部押そう|빛나는 버블을 모두 누르세요
連環燈|Light waves|連続ライト|연속 라이트
按完一組，馬上再亮一組|Clear one set and the next lights up|1組押すと、すぐ次が光る|한 세트를 누르면 바로 다음 세트가 켜져요
記憶燈|Memory lights|記憶ライト|기억 라이트
先記住位置，熄燈後再按|Memorise them, then press after lights out|場所を覚えて、消えたら押そう|위치를 외우고, 꺼지면 누르세요
小心地雷|Watch the mines|地雷に注意|지뢰 조심
有 ✕ 的不要按|Don't press the ✕|✕は押さないで|✕는 누르지 마세요
追燈|Chase|追いかけライト|라이트 추격
一次只亮一顆，跟上它|One light at a time. Keep up|光るのは1つずつ。追いかけよう|하나씩만 켜져요. 따라가세요
按兩下|Double tap|2回押し|두 번 누르기
有兩個點的要按兩次|Press two-dot bubbles twice|点が2つなら2回押す|점이 두 개면 두 번 누르세요
混合燈|Mixed lights|ミックスライト|믹스 라이트
✕ 不要按，兩個點的按兩次|Skip the ✕, press two dots twice|✕は押さない、点2つは2回|✕는 피하고, 점 두 개는 두 번
閃爍燈|Flicker|ちかちかライト|깜빡 라이트
燈會忽明忽滅，暗了也算亮著|Lights flicker. Dark ones still count|ちらつくライト。暗くても点灯中|불이 깜빡여요. 어두워도 켜진 거예요
魔王關|Boss level|ボス戦|보스전
打滿四回合，過關補一顆心|Win four rounds to regain a heart|4ラウンド勝ち抜くとハート1つ回復|4라운드를 이기면 하트 1개 회복
這不是手，是機關槍|Those aren't hands, they're machine guns|それは手じゃない、マシンガンだ|이건 손이 아니라 기관총
泡泡看到你會自己凹下去|Bubbles pop themselves when they see you|泡のほうから勝手にへこむ|버블이 보자마자 알아서 눌림
夜市老闆請你不要再來|Banned from the night-market stall|夜市の店主に出禁にされた|야시장 사장님이 그만 오래요
手速已超過同桌朋友|Faster than everyone at your table|同じテーブルの誰よりも速い|같은 테이블 친구보다 빠름
拇指暖機完成|Thumbs warmed up|親指のウォームアップ完了|엄지 예열 완료
泡泡：就這？|Bubbles: is that all?|泡「え、それだけ？」|버블: 이게 다야?
全亮著給你按，還是沒按完|All lit up for you, and you still missed some|全部光っていたのに押しきれず|다 켜 줬는데도 못 눌렀네요
被下一波燈淹沒|Drowned by the next wave|次の波にのまれた|다음 물결에 휩쓸렸어요
記憶力只剩三秒|Three-second memory|記憶力は3秒|기억력이 3초
在地雷堆裡迷路|Lost in a minefield|地雷原で迷子|지뢰밭에서 길을 잃었어요
燈跑得比你快|The light outran you|ライトのほうが速かった|불빛이 더 빨랐어요
說好的按兩下呢|What happened to pressing twice?|2回押す約束だったのに|두 번 누르기로 했잖아요
兩條規則，腦袋打結|Two rules, one tangled brain|ルール2つで頭がこんがらがった|규칙 두 개에 머리가 꼬였어요
燈一暗就忘了在哪|Lights dimmed, mind blank|暗くなったら場所を忘れた|어두워지자 어딘지 잊었어요
魔王連眼睛都沒眨|The boss didn't even blink|ボスはまばたきすらしていない|보스는 눈도 깜빡 안 했어요
地雷魔王|Mine boss|地雷ボス|지뢰 보스
每回合都藏著 ✕，過關補一顆心|A ✕ hides in every round. Win to regain a heart|毎ラウンド✕が潜む。勝てばハート1つ回復|라운드마다 ✕가 숨어 있어요. 이기면 하트 1개 회복
連打魔王|Double-tap boss|連打ボス|연타 보스
兩個點的按兩次，過關補一顆心|Press two dots twice. Win to regain a heart|点2つは2回押す。勝てばハート1つ回復|점 두 개는 두 번. 이기면 하트 1개 회복
混沌魔王|Chaos boss|カオスボス|카오스 보스
✕ 別碰，兩個點的按兩次|Avoid the ✕, press two dots twice|✕に触らない、点2つは2回|✕는 건드리지 말고, 점 두 개는 두 번
回遊戲大廳|Back to the game lobby|ゲームロビーへ戻る|게임 로비로 돌아가기
暫停|Pause|一時停止|일시정지
大廳|Lobby|ロビー|로비
關卡|Level|レベル|레벨
千鈞一髮！|Close call!|間一髪！|아슬아슬!
千鈞一髮|Close calls|間一髪|아슬아슬
連擊|combo|コンボ|콤보
亮哪顆，按哪顆。每次進場換一間房子。|Press what lights up. A new house every visit.|光った泡を押すだけ。家は毎回変わるよ。|켜진 버블을 누르세요. 집은 매번 바뀌어요.
開始挑戰|Start challenge|チャレンジ開始|챌린지 시작
三顆心，看你撐到第幾關|Three hearts. How far can you go?|ハート3つでどこまで行ける？|하트 세 개로 어디까지 갈까요?
每日挑戰|Daily|デイリー|데일리
今天大家同一組|Same for all today|今日は全員同じ|모두 같은 문제
紓壓模式|Relax|リラックス|릴랙스
不計時、不會輸|No timer, no losing|制限なし、負けなし|시간도 패배도 없음
自動播放|Autoplay|オート|자동 재생
讓機器自己一直玩|Just watch it play|見ているだけ|기계가 알아서 계속
圖鑑|Collection|図鑑|도감
設定|Settings|設定|설정
手機直接點，鍵盤用這十顆鍵|Tap on a phone, or use these ten keys|スマホはタップ、キーボードはこの10キー|휴대폰은 터치, 키보드는 이 열 개 키
下戰帖|Send a duel|挑戦状を送る|도전장 보내기
回主畫面|Main menu|メイン画面へ|메인 화면
重新開始|Restart|最初から|다시 시작
複製試玩報告|Copy playtest report|テストプレイ報告をコピー|테스트 보고서 복사
打不開 3D 畫面|Can't open the 3D view|3D画面を開けません|3D 화면을 열 수 없어요
這個瀏覽器沒有開啟 WebGL。更新瀏覽器，或在設定裡開啟硬體加速後再試一次。|WebGL is off in this browser. Update the browser, or turn on hardware acceleration in its settings, then try again.|このブラウザではWebGLが無効です。ブラウザを更新するか、設定でハードウェアアクセラレーションをオンにして、もう一度お試しください。|이 브라우저에서 WebGL이 꺼져 있어요. 브라우저를 업데이트하거나 설정에서 하드웨어 가속을 켠 뒤 다시 시도해 주세요.
每日挑戰 {0}|Daily {0}|デイリー {0}|데일리 {0}
戰帖|Duel|挑戦状|도전장
挑戰模式|Challenge|チャレンジ|챌린지
接受戰帖|Accept the duel|挑戦を受ける|도전 받아들이기
對方撐到第 {0} 關，同一組關卡|Your rival reached level {0}. Same levels|相手はレベル{0}まで到達。同じステージで勝負|상대는 레벨 {0}까지 갔어요. 같은 레벨로 승부
今天撐到第 {0} 關|Today: level {0}|今日はレベル{0}|오늘 레벨 {0}
最佳第 {0} 關・{1} 分|Best: level {0} · {1} pts|ベスト：レベル{0}・{1}点|최고 레벨 {0} · {1}점
還沒有紀錄|No record yet|まだ記録なし|아직 기록 없음
近七天每日挑戰，連續 {0} 天|Daily challenge, last seven days. Day streak: {0}|直近7日のデイリー、{0}日連続|최근 7일 데일리, {0}일 연속
連續 {0} 天|Day streak: {0}|{0}日連続|{0}일 연속
圖鑑 {0}/{1}|Collection {0}/{1}|図鑑 {0}/{1}|도감 {0}/{1}
暫停中|Paused|一時停止中|일시정지 중
繼續|Resume|再開|계속하기
關|Off|オフ|끔
完成|Done|完了|완료
返回|Back|戻る|뒤로
音樂|Music|音楽|음악
音效|Sound effects|効果音|효과음
全部靜音|Mute all|すべてミュート|전체 음소거
震動|Vibration|振動|진동
減少晃動與閃爍|Less shaking and flashing|揺れと点滅を減らす|흔들림과 깜빡임 줄이기
重看教學|Replay tutorial|チュートリアルをもう一度|튜토리얼 다시 보기
撐過越多台機器，收集越快|Outlast more machines to collect faster|多くのマシンをクリアするほど早く集まる|더 많은 기계를 깰수록 빨리 모여요
畫面暫時中斷，恢復後就能繼續|Display interrupted. You can resume once it's back|画面が一時的に中断しました。復旧したら再開できます|화면이 잠시 끊겼어요. 복구되면 계속할 수 있어요
今日首次・連續 {0} 天|First today · Day streak: {0}|今日の初挑戦・{0}日連続|오늘 첫 기록 · {0}일 연속
新紀錄|New record|新記録|신기록
首次紀錄|First record|初記録|첫 기록
再試一次|Try again|もう一度|다시 도전
只差 {0} 關就破紀錄|Levels short of a record: {0}|あと{0}レベルで新記録|신기록까지 {0}레벨
最佳：第 {0} 關|Best: level {0}|ベスト：レベル{0}|최고: 레벨 {0}
平手，再一關就贏|Tied. One more level wins it|引き分け。あと1レベルで勝ち|동점, 한 레벨만 더 가면 승리
同關，還差 {0} 分|Same level, {0} pts short|同じレベル、あと{0}点|같은 레벨, {0}점 부족
完全平手|Dead heat|完全に引き分け|완벽한 무승부
戰帖拿下|Duel won|挑戦に勝利|도전 승리
輸對方 {0} 關|Levels behind your rival: {0}|相手に{0}レベル差で負け|상대에게 {0}레벨 차 패배
撐到第 {0} 關|Reached level {0}|レベル{0}まで到達|레벨 {0} 도달
{0} 次|{0}|{0}回|{0}번
再來一局|Play again|もう1回|한 판 더
新發現：{0}{1}|New finds: {0}{1}|新発見：{0}{1}|새 발견: {0}{1}
等 {0} 種|, {0} in all|など{0}種|, 총 {0}종
再 {0} 關，換下一個稱號|Levels to the next title: {0}|あと{0}レベルで次の称号|다음 칭호까지 {0}레벨
已經是最高稱號|You hold the top title|最高の称号です|이미 최고 칭호예요
我在啵啵快手機撐到第 {0} 關，同一組關卡換你來|I reached level {0} in Pop Rush. Same levels, your turn|ぷちぷちラッシュでレベル{0}まで行ったよ。同じステージで勝負！|뽁뽁 러시에서 레벨 {0}까지 갔어. 같은 레벨로 도전해 봐
戰績圖已下載，戰帖連結已複製|Result image downloaded and duel link copied|結果画像を保存し、挑戦リンクをコピーしました|결과 이미지를 저장하고 도전 링크를 복사했어요
{0}的{1}|{1} ({0})|{0}の{1}|{0}의 {1}
超越對方|Rival passed|相手を超えた|상대 추월
金幣可不按：按下就收，越晚越貴|Gold is optional: press to cash in, worth more the longer you wait|金貨は押さなくてもOK。待つほど高くなり、押すと回収|금화는 안 눌러도 돼요. 늦게 누를수록 비싸져요
有「！」的金幣快爆了，存滿補一顆心|A gold coin with "!" is about to burst. Fill the bank to regain a heart|「！」の金貨は破裂寸前。貯金箱が満タンでハート回復|「!」 금화는 곧 터져요. 저금통을 채우면 하트 1개 회복
有「！」的金幣快爆了|A gold coin with "!" is about to burst|「！」の金貨は破裂寸前|「!」 금화는 곧 터져요
第 {0} 關・{1}|Level {0} · {1}|レベル{0}・{1}|레벨 {0} · {1}
存錢筒滿了|Bank full|貯金箱が満タン|저금통이 가득
補回一顆心|+1 heart|ハート1つ回復|하트 1개 회복
太貪了|Too greedy|欲ばりすぎ|욕심이 과했어
啪|Pop|パンッ|펑
不是這顆|Not that one|それじゃない|그거 아니야
−1.2 秒|−1.2s|−1.2秒|−1.2초
−0.4 秒|−0.4s|−0.4秒|−0.4초
連擊加成|Combo bonus|コンボボーナス|콤보 보너스
分數 ×{0}|Score ×{0}|スコア×{0}|점수 ×{0}
零失誤|Flawless|ノーミス|노 미스
過關|Clear|クリア|클리어
時間到|Time's up|時間切れ|시간 끝
剩 {0} 顆心|Hearts left: {0}|残りハート{0}|남은 하트 {0}개
存錢筒補回一顆心|The bank restored a heart|貯金箱でハート1つ回復|저금통으로 하트 1개 회복
同一關，換一組燈|Same level, new lights|同じレベル、別のライト|같은 레벨, 다른 라이트
音樂：{0}|Music: {0}|音楽：{0}|음악: {0}
隨房子搭配|Match the house|家に合わせる|집에 맞추기
設定（靜音中）|Settings (muted)|設定（ミュート中）|설정 (음소거)
靜音|Muted|ミュート|음소거
聲音開啟|Sound on|サウンドオン|소리 켜짐
已複製，貼給主辦人就完成了|Copied. Paste it to the organiser and you're done|コピーしました。主催者に送れば完了です|복사했어요. 주최자에게 붙여 넣으면 끝이에요
長按下面文字複製，貼給主辦人|Press and hold the text below to copy it for the organiser|下の文字を長押しでコピーして、主催者に送ってください|아래 글을 길게 눌러 복사한 뒤 주최자에게 보내 주세요
下一局會重新示範|Shown again next game|次のゲームでもう一度説明します|다음 판에 다시 보여 드려요
紓壓|Relax|リラックス|릴랙스
自動|Auto|オート|자동
夜市電玩|Night-market arcade|夜市ゲーセン|야시장 오락실
午後慵懶|Lazy afternoon|けだるい午後|나른한 오후
玩具遊行|Toy parade|おもちゃのパレード|장난감 퍼레이드
霓虹城市|Neon city|ネオンシティ|네온 시티
祭典太鼓|Festival drums|祭り太鼓|축제 북소리
手把機|Gamepad|ゲームパッド|게임패드
小熊機|Bear|くま|곰
青蛙機|Frog|かえる|개구리
貓咪機|Cat|ねこ|고양이
恐龍機|Dino|恐竜|공룡
兔兔機|Bunny|うさぎ|토끼
機器人機|Robot|ロボット|로봇
霓虹啵啵機台|Neon bubble arcade|ネオンぷちぷちアーケード|네온 뽁뽁 아케이드
糖果屋放克|Candy house funk|お菓子の家ファンク|과자 집 펑크
粉彩紓壓指尖|Pastel fingertips|パステルの指先|파스텔 손끝
極速追燈電音|High-speed chase|超高速ライトチェイス|초고속 라이트 추격
夜市彈珠台快打|Night-market pinball|夜市ピンボール|야시장 핀볼
`;
export const keep: string[] = [
  '春', // 台灣老厝牆上的春聯，是畫面裡的實物
  '啵啵試玩報告 {0}', // 試玩者交給主辦人的報告標頭，主辦人讀中文
  // 自動試玩腳本的玩家名稱，不在遊戲裡出現
  '新手',
  '一般',
  '高手',
  // 曲目的風格說明與環境聲名稱，遊戲沒有顯示
  '明快復古電子玩具流行，清脆彈跳，適合經典亮燈與高連擊衝刺',
  '輕快俏皮的桌面放克切分律動，適合連環燈與輕鬆快手節奏',
  '溫柔療癒的 Lo-Fi 玩具盒風格，適合紓壓模式與專注記憶燈',
  '緊湊高能量合成電音，適合追燈、地雷與魔王關極限連打',
  '活潑熱鬧的木琴與打擊節奏，帶台灣夜市攤位歡快氛圍',
  '午後書桌微風',
  '溫暖室內微風與冷氣低鳴，伴隨窗外偶發鳥鳴與輕敲聲',
  '夜市遊戲攤喧囂',
  '熱鬧夜市人潮底噪與機台電流聲，偶有遠處機台獎勵嗶聲與拍手',
  '糖果屋風鈴',
  '輕柔空調微風與柔和共鳴，搭配清脆玻璃風鈴聲',
  '窗邊細雨紓壓',
  '窗外綿密細雨與低沉雨聲起伏，偶爾傳來屋簷水滴聲',
  '太空艙儀表室',
  '低頻艙體引擎嗡鳴與空氣循環氣流，搭配隨機儀表提示脈衝',
];
export const hanOk: string[] = [];
export const { tr, localize } = translator(table);

/** Joins short parts: 、 ， 。 with the spacing each language uses. */
export const list = (mark: '、' | '，' | '。'): string =>
  locale === 'en' || locale === 'ko' ? { '、': ', ', '，': ', ', '。': '. ' }[mark] : locale === 'ja' && mark === '，' ? '、' : mark;
