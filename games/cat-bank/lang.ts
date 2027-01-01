// 放在 games/ 這邊：src/cat-bank 的每個字都會被檢查有沒有在自帶字型裡（fonts.test.ts），日文韓文用系統字型
import { locale, translator } from '../../src/i18n/tr';

export const table = String.raw`
貓貓存錢屋 3D 遊戲畫面|Kitty Coin Bank 3D game view|にゃんこ貯金ハウスの3Dゲーム画面|냥이 저금통 하우스 3D 게임 화면
貓貓存錢屋 — 2am 直播小遊戲 VTuber Playbox|Kitty Coin Bank — 2am stream mini-games VTuber Playbox|にゃんこ貯金ハウス — 2am 配信ミニゲーム VTuber Playbox|냥이 저금통 하우스 — 2am 방송 미니게임 VTuber Playbox
貓貓開門中…|The cat is opening up…|ねこが開店準備中…|고양이가 문 여는 중…
喵哈哈哈！|Meow-ha-ha-ha!|にゃはははは！|냐하하하!
那是門，不是握手|That's a door, not a handshake|それドアだよ、握手じゃないよ|그건 문이야, 악수가 아니라
手借我當門擋？|Lending me a doorstop?|その手、ドアストッパー？|손을 문 받침대로 빌려주는 거야?
我什麼都沒看到|I saw nothing|なんにも見てないにゃ|난 아무것도 못 봤어
第幾次了？|How many times is that?|これで何回目？|벌써 몇 번째야?
又來？|Again?|また？|또?
學不會耶你|You never learn, do you|学ばないねぇ|넌 참 안 배우는구나
你是不是手滑|Butterfingers?|手がすべった？|손 미끄러졌어?
兩枚？貪心喔|Two coins? Greedy!|2枚？欲ばりだねぇ|두 개? 욕심쟁이네
卡住了啦|It's stuck!|つまったにゃ|걸렸잖아
快推，我拉不動|Push! I can't pull it|押して！引っぱれない|밀어 줘, 난 못 당기겠어
門要壞了喵|You'll break my door, meow|ドアが壊れるにゃ|문 부서지겠다냥
嗯，還行|Hm, not bad|ふーん、まあまあ|음, 나쁘지 않네
手速可以喔|Quick hands|手、速いじゃん|손 좀 빠른데
剛剛是運氣吧|That was luck, right?|今のはまぐれでしょ|방금은 운이지?
好啦，承認你厲害|Fine, you're good|はいはい、うまいよ|그래, 잘한다 잘해
粉紅色！我的！|Pink! Mine!|ピンク！わたしの！|핑크다! 내 거야!
這枚特別好吃|This one's extra tasty|これ特別おいしい|이건 특히 맛있네
再來一枚這個|Another one of these|これもう1枚|이거 하나 더
……在嗎？|…Hello?|……いる？|……거기 있어?
餓了|Hungry|おなかすいた|배고파
硬幣在桌上，看到沒|Coins. On the table. See them?|コインは机の上だよ、見えてる？|동전 책상 위에 있잖아, 안 보여?
我可以等，但會記仇|I can wait, but I hold grudges|待つけど、根に持つよ|기다릴 순 있는데, 기억해 둘 거야
停不下來！|Can't stop!|止まらない！|멈출 수가 없어!
再來！再來！|More! More!|もっと！もっと！|더! 더!
肚子還有位子|Still got room|まだ入るよ|배에 아직 자리 있어
好吃|Yum|おいしい|맛있다
再來一枚|One more|もう1枚|하나 더
存起來存起來|Save it, save it|貯金、貯金|저금, 저금
這是我的房租|That's my rent|これは家賃です|이건 내 월세야
謝謝老闆|Thanks, boss|まいどあり|고마워요, 사장님
通通端上來！|Bring it all out!|ぜんぶ持ってきて！|전부 가져와!
餓了，什麼都行！|Starving, anything goes!|はらぺこ、なんでもいい！|배고파, 아무거나 줘!
全部都要！|I want everything!|ぜんぶちょうだい！|다 줘!
門懶得理你了|The door has given up on you|ドアも相手する気ないって|문도 너 상대하기 귀찮대
趁現在，兩枚兩枚拿|Now's your chance, go for twos|今のうち、2枚ずつ！|지금이야, 두 개씩 가자
戳得準，有小費！|Poke well, get a tip!|うまく押せばチップ！|잘 찌르면 팁 줄게!
給我看完美的！|Show me a perfect one!|パーフェクト見せて！|퍼펙트를 보여 줘!
對，就是這個！|Yes, that's the one!|そう、これこれ！|그래, 바로 이거야!
你懂我|You get me|わかってるね|날 좀 아네
服務生不錯|Good waiter|いい店員さんだ|서빙 잘하네
快快快！|Hurry, hurry!|はやくはやく！|빨리빨리!
最後幾口！|Last few bites!|あと何口か！|마지막 몇 입!
下一口拿 1 枚還是 2 枚？|Next bite: 1 coin or 2?|次は1枚？それとも2枚？|다음 한 입은 1개? 2개?
我會用左掌還是右掌？|Left paw or right paw?|左の手？右の手？|왼발일까, 오른발일까?
下一枚是金、銀還是銅？|Next coin: gold, silver or copper?|次は金？銀？銅？|다음은 금? 은? 동?
會拿左邊還是右邊的錢？|From the left or the right?|左のコイン？右のコイン？|왼쪽 동전? 오른쪽 동전?
下一口會卡住，推第幾下才通？|It will jam. Which push frees it?|次はつまるよ。何回目で通る？|다음엔 걸려. 몇 번째에 뚫릴까?
下一口兩枚，會一樣還是不一樣？|Two coins next: same or different?|次は2枚。同じ？ちがう？|다음은 2개. 같을까, 다를까?
我會先拍幾下才拿？|How many taps before I grab it?|取る前に何回たたく？|몇 번 두드리고 가져갈까?
下一口兩枚，會並排卡住還是疊著卡住？|Two coins next: jammed side by side or stacked?|次は2枚。横並びでつまる？重なってつまる？|다음은 2개. 나란히 걸릴까, 겹쳐서 걸릴까?
下一口兩枚，裡面有沒有金幣？|Two coins next: any gold?|次は2枚。金貨はある？|다음은 2개. 금화가 있을까?
卡住之後，我會拉幾下才放棄？|Once it jams, how many tugs until I give up?|つまったら、何回引っぱってあきらめる？|걸리면 몇 번 당기고 포기할까?
手會直接放錢，還是先猶豫一下？|Will the hand drop it straight away or hesitate?|手はすぐ置く？それとも迷う？|손이 바로 놓을까, 망설일까?
推完之後，我會不會拍你的手？|After the push, will I pat your hand?|押したあと、手をポンする？|밀고 나면 내가 손을 톡 칠까?
金幣|gold|金貨|금화
銀幣|silver|銀貨|은화
銅幣|copper|銅貨|동화
幸運幣|lucky coin|ラッキーコイン|행운 동전
答案是拍 {0} 下！|Answer: taps ×{0}!|答えは{0}回！|정답은 {0}번!
答案是 0 下！直接拿|Answer: 0! Straight for it|答えは0回！そのまま取った|정답은 0번! 바로 가져갔어
答案是第 {0} 下！|Answer: push no. {0}!|答えは{0}回目！|정답은 {0}번째!
答案是一樣！|Answer: the same!|答えは同じ！|정답은 같다!
答案是不一樣！|Answer: different!|答えはちがう！|정답은 다르다!
答案是會！拍下去了|Answer: yes! Pat delivered|答えは、する！ポン|정답은 친다! 톡
答案是不會！今天很乖|Answer: no! Good cat today|答えは、しない！今日はいい子|정답은 안 친다! 오늘은 얌전해
答案是疊著卡住！|Answer: stacked!|答えは重なってつまる！|정답은 겹쳐서 걸린다!
答案是並排卡住！|Answer: side by side!|答えは横並びでつまる！|정답은 나란히 걸린다!
答案是有金幣！|Answer: there's gold!|答えは金貨あり！|정답은 금화 있음!
答案是沒有金幣！|Answer: no gold!|答えは金貨なし！|정답은 금화 없음!
答案是拉 {0} 下！|Answer: tugs ×{0}!|答えは{0}回！|정답은 {0}번!
答案是猶豫了一下！|Answer: it hesitated!|答えは迷った！|정답은 망설였다!
答案是直接放！|Answer: straight away!|答えはすぐ置いた！|정답은 바로 놓았다!
答案是左邊的錢！|Answer: from the left!|答えは左のコイン！|정답은 왼쪽 동전!
答案是右邊的錢！|Answer: from the right!|答えは右のコイン！|정답은 오른쪽 동전!
答案是 2 枚！又貪心了|Answer: 2 coins! Greedy again|答えは2枚！また欲ばった|정답은 2개! 또 욕심냈네
答案是 1 枚！今天很乖|Answer: 1 coin! Well behaved today|答えは1枚！今日はいい子|정답은 1개! 오늘은 얌전해
答案是畫面左邊這隻！|Answer: the paw on the left!|答えは画面の左側の手！|정답은 화면 왼쪽 발!
答案是畫面右邊這隻！|Answer: the paw on the right!|答えは画面の右側の手！|정답은 화면 오른쪽 발!
是粉紅幸運幣！全部猜錯！|A pink lucky coin! Everyone's wrong!|ピンクのラッキーコイン！全員はずれ！|핑크 행운 동전! 전원 오답!
答案是{0}！你猜對了嗎？|Answer: {0}! Did you get it?|答えは{0}！当たった？|정답은 {0}! 맞혔어?
2 枚剛好 {0} 次，沒夾到手|Exact 2-coin orders, no pinch: {0}|2枚ぴったり{0}回、手をはさまずに|2개 딱 맞추기 {0}번, 손 안 끼고
連續 {0} 次完美戳入|Perfect pokes in a row: {0}|{0}回連続パーフェクト|퍼펙트 {0}번 연속
一局 {0} 次正中|Bullseyes in one round: {0}|1ゲームでど真ん中{0}回|한 판에 정중앙 {0}번
連續 {0} 口幣種枚數都對|Exact orders in a row: {0}|種類も枚数もぴったり{0}回連続|종류와 개수 모두 {0}번 연속 정확히
連續餵對 {0} 枚|Right coins in a row: {0}|正しいコインを{0}枚連続|맞는 동전 {0}개 연속
單局 {0} 分|Score {0} in one round|1ゲームで{0}点|한 판에 {0}점
「都想吃」時段拿 {0} 分|Score {0} during "Eat anything"|「なんでも食べる」タイムで{0}点|「다 먹을래」 시간에 {0}점
「門不發火」時段拿 {0} 分|Score {0} during "Calm door"|「ドアごきげん」タイムで{0}点|「문이 얌전해」 시간에 {0}점
「小費」時段連續 {0} 次完美|Perfects in a row during "Tips": {0}|「チップ」タイムで{0}回連続パーフェクト|「팁」 시간에 퍼펙트 {0}번 연속
門夾手練習生|Door-pinch trainee|指はさまれ見習い|손 끼임 연습생
零錢跑腿|Small change runner|小銭のおつかい係|잔돈 심부름꾼
合格鏟屎官|Certified cat servant|一人前のねこの下僕|합격 집사
貓掌操盤手|Paw-market trader|肉球トレーダー|냥발 트레이더
招財貓本人|The lucky cat itself|招き猫ご本人|복고양이 본인
貓界央行總裁|Governor of the Cat Reserve|ねこ中央銀行総裁|고양이 중앙은행 총재
宇宙首富貓|Richest cat in the universe|宇宙一の富豪ねこ|우주 최고 부자 고양이
把門玩壞的人|The one who broke the door|ドアを壊した人|문을 망가뜨린 사람
貓神代言人|Voice of the Cat God|ねこ神の代弁者|고양이 신의 대변인
門都認得你了|The door knows your face|ドアに顔を覚えられた人|문도 알아보는 사람
貓界傳說|Feline legend|ねこ界の伝説|고양이계의 전설
開門之神|God of open doors|開門の神|문 열기의 신
門神退休了|The door guardian retired|ドアの守護神、引退|문지기 신도 은퇴했다
貓叫你老大|The cat calls you boss|ねこに親分と呼ばれる人|고양이가 대장이라 부르는 사람
這門是你開的|You own this door|このドアはあなたのもの|이 문은 이제 당신 것
餵貓 ×{0}|Cat fed ×{0}|ねこにエサ ×{0}|냥이 밥 ×{0}
🎁 {0}！|🎁 {0}!|🎁 {0}！|🎁 {0}!
成就|Achievements|実績|업적
暫停|Pause|一時停止|일시정지
← 大廳|← Lobby|← ロビー|← 로비
← 回大廳|← Lobby|← ロビー|← 로비
吃掉|Eaten|食べた|먹음
卡住|Jams|つまり|걸림
累計|Total|累計|누적
🔊 聲音|🔊 Sound|🔊 サウンド|🔊 소리
顯示中斷了，重新載入|Display lost. Reload|表示が止まりました。再読み込み|화면이 멈췄어요. 새로고침
載入貓貓中…|Loading the cat…|ねこを読み込み中…|고양이 불러오는 중…
穩拿 1 枚|Safe: 1 coin|安全に1枚|안전하게 1개
不會卡|Never jams|つまらない|안 걸려요
貪心 2 枚|Greedy: 2|欲ばって2枚|욕심내서 2개
分數 ×2，但會卡住|Score ×2, but it jams|スコア×2、でもつまる|점수 ×2, 대신 걸려요
等門打開…|Wait for the door…|ドアが開くまで待って…|문이 열릴 때까지…
鍵盤：←→ 挑硬幣，空白鍵 餵／戳，1 穩拿、2 貪心，P 暫停|Keys: ←→ choose coin, Space feed/poke, 1 safe, 2 greedy, P pause|キー：←→ コイン選択、スペース あげる／押す、1 安全、2 欲ばり、P 一時停止|키보드: ←→ 동전 선택, 스페이스 먹이기/찌르기, 1 안전, 2 욕심, P 일시정지
🏆 60 秒貪心挑戰|🏆 60-second greed challenge|🏆 60秒欲ばりチャレンジ|🏆 60초 욕심 챌린지
📅 今日同題|📅 Daily deal|📅 今日のお題|📅 오늘의 문제
投 1 枚|Drop 1 coin|1枚入れる|1개 넣기
不小心投 2 枚|"Accidentally" drop 2|うっかり2枚|실수로 2개
換房子|New house|家を変える|집 바꾸기
👉 伸手推進去|👉 Push it in|👉 手で押し込む|👉 손으로 밀어 넣기
技巧成就|Skill achievements|テクニック実績|기술 업적
獎牌越多，貓的蝴蝶結越高級|More medals, fancier bow tie for the cat|メダルが増えるほど、ねこのリボンが豪華に|메달이 많을수록 고양이 리본이 고급스러워져요
知道了|Got it|OK|알겠어요
暫停中|Paused|一時停止中|일시정지 중
錢堆先蓋起來，回來會倒數 3 秒|The coins are covered. A 3-second countdown starts when you return|コインは隠しておくね。再開すると3秒カウントダウン|동전은 가려 둘게요. 돌아오면 3초 카운트다운해요
錢堆先蓋起來，回來會倒數 3 秒。結束這局就算輸給貓|The coins are covered. A 3-second countdown starts when you return. Ending the round counts as a loss to the cat|コインは隠しておくね。再開すると3秒カウントダウン。ここでやめるとねこの勝ち|동전은 가려 둘게요. 돌아오면 3초 카운트다운해요. 지금 끝내면 고양이에게 진 걸로 쳐요
音樂|Music|音楽|음악
音效|Effects|効果音|효과음
繼續|Resume|再開|계속하기
結束這局|End round|ゲームをやめる|이번 판 끝내기
分|pts|点|점
再玩一次|Play again|もう一度|한 판 더
複製戰績|Copy result|結果をコピー|결과 복사
看貓|Watch the cat|ねこを見る|고양이 보기
∞ 自動循環中|∞ Auto loop on|∞ 自動ループ中|∞ 자동 반복 중
▶ 開啟自動循環|▶ Start auto loop|▶ 自動ループ開始|▶ 자동 반복 켜기
兩枚卡住了！點畫面，伸手把它推進去|Two coins jammed! Tap to push them in|2枚つまった！画面をタップして押し込もう|동전 2개가 걸렸어요! 화면을 눌러 밀어 넣으세요
點一枚硬幣餵給貓|Tap a coin to feed the cat|コインをタップしてねこにあげよう|동전을 눌러 고양이에게 주세요
補充硬幣中…|Refilling coins…|コイン補充中…|동전 채우는 중…
這段沒有點菜賞|No order bonus now|今は注文ボーナスなし|지금은 주문 보너스 없음
約 +{0}{1}|About +{0}{1}|約 +{0}{1}|약 +{0}{1}
，門消氣|, calms door|、ドア鎮静|, 문 진정
，不會卡|, never jams|、つまらない|, 안 걸림
不會卡，門會消氣|No jam, calms the door|つまらず、ドアも落ち着く|안 걸리고 문도 진정
會卡住，戳準就有小費|Jams, but good pokes tip|つまるけど、うまく押せばチップ|걸리지만 잘 찌르면 팁
分數 ×{0}|Score ×{0}|スコア×{0}|점수 ×{0}
門很慢|Slow door|ドアゆっくり|문이 느려요
準 +{0}|Hit +{0}|成功 +{0}|성공 +{0}
幸運 ×{0}，只限下一口|Lucky ×{0}, next bite only|ラッキー×{0}、次の1回だけ|행운 ×{0}, 다음 한 입만
貓膩了，先穩拿|Cat's bored, play safe|ねこが飽きた、まず安全に|고양이가 질렸어요, 안전하게
火氣 {0}|Anger {0}|怒り {0}|화 {0}
不準 +{0}{1}|Miss +{0}{1}|失敗 +{0}{1}|실패 +{0}{1}
・你準 {0}%|· you hit {0}%|・成功率{0}%|· 성공률 {0}%
幸運 ×{0}|Lucky ×{0}|ラッキー×{0}|행운 ×{0}
夾到手了！|Pinched!|はさまれた！|손 끼었다!
完美！戳！|Perfect! Poke!|今だ！押して！|완벽해! 찔러!
可以戳了|Poke now|押せるよ|지금 찔러요
再換！+{0}|Switch again! +{0}|また変えて！+{0}|또 바꿔! +{0}
都想吃！2 枚不同種更賺|Eat anything! 2 different pays more|なんでも食べる！ちがう2枚がお得|다 먹을래! 다른 종류 2개가 이득
剩 {0} 秒|{0}s left|残り{0}秒|{0}초 남음
收到！|Got it!|きた！|받았다!
下一口|Next:|次は：|다음:
想吃|Wants:|注文：|주문:
{0} 枚{1}|{0} {1}|{1}{0}枚|{1} {0}개
{0}，1 或 2 枚|{0}, 1 or 2|{0}、1か2枚|{0}, 1~2개
朋友 {0} 分！點牠想吃的硬幣來超越|Your friend got {0}! Tap the coins the cat wants to beat it|友だちは{0}点！ねこが食べたいコインをタップして抜こう|친구는 {0}점! 고양이가 원하는 동전을 눌러 넘어서세요
朋友拿了 {0} 分，{1}換你超越！|Your friend got {0}. {1} Your turn to beat it!|友だちは{0}点。{1}抜いてみせて！|친구가 {0}점을 냈어요. {1} 이제 넘어설 차례예요!
同一題|Same deal.|同じお題で、|같은 문제예요.
先熱身：點牠想吃的硬幣（朋友 {0} 分）|Warm-up: tap the coins the cat wants (friend: {0})|まずは練習：食べたいコインをタップ（友だち {0}点）|먼저 연습: 고양이가 원하는 동전을 누르세요 (친구 {0}점)
先熱身：點牠想吃的硬幣，枚數剛好加更多|Warm-up: tap the coins the cat wants. The exact number pays more|まずは練習：食べたいコインをタップ。枚数ぴったりでさらに加点|먼저 연습: 고양이가 원하는 동전을 누르세요. 개수까지 맞으면 점수가 더 커요
{0}目標：{1}|{0} goal: {1}|{0}の目標：{1}|{0} 목표: {1}
今日|Today's|今日|오늘
這局|This round's|今回|이번 판
點牠想吃的硬幣，枚數剛好加更多|Tap the coins the cat wants. The exact number pays more|食べたいコインをタップ。枚数ぴったりでさらに加点|고양이가 원하는 동전을 누르세요. 개수까지 맞으면 점수가 더 커요
時間到！等貓吃完最後一口|Time's up! Let the cat finish its last bite|時間切れ！最後のひと口を待とう|시간 끝! 고양이가 마지막 한 입을 다 먹을 때까지 기다려요
門不發火：下一口起貪心 ×{0}！|Calm door: greedy pays ×{0} from the next bite!|ドアごきげん：次から欲ばり×{0}！|문이 얌전해: 다음부터 욕심 ×{0}!
門不發火：貪心 ×{0}！|Calm door: greedy pays ×{0}!|ドアごきげん：欲ばり×{0}！|문이 얌전해: 욕심 ×{0}!
小費：完美 +{0}，連續更多！|Tips: perfect +{0}, more in a row!|チップ：パーフェクト+{0}、連続でさらに！|팁: 퍼펙트 +{0}, 연속이면 더!
連續點對，每一枚加更多|Keep choosing right and every coin pays more|正解を続けるほど、1枚の点が増える|계속 맞히면 동전마다 점수가 더 커져요
吃到粉紅幣：消氣，下次貪心 ×{0}|Pink coin eaten: door calmed, next greedy ×{0}|ピンクのコイン：ドアが落ち着き、次の欲ばり×{0}|핑크 동전: 문이 진정되고 다음 욕심 ×{0}
派對帽|party hat|パーティーハット|파티 모자
廚師帽|chef's hat|コック帽|요리사 모자
紳士帽|top hat|シルクハット|신사 모자
金皇冠|gold crown|金の王冠|금관
貓戴上{0}了|The cat now wears a {0}|ねこが{0}をかぶった|고양이 새 모자: {0}
{0}花色|{0} coat|{0}の毛色|{0} 털색
解鎖{0}，到首頁換花色|Unlocked {0}. Change coats on the home screen|{0}を解放。毛色はホームで変えられる|{0} 해금. 홈에서 털색을 바꿀 수 있어요
貓還在吃，現在就能點下一枚！省下等待|Pick the next coin while the cat is still eating! No waiting|食べている間に次のコインを選べる！待ち時間なし|고양이가 먹는 동안 다음 동전을 미리 고르세요! 시간이 절약돼요
想吃 2 枚：貪心，挑旁邊也是同一種的|Wants 2: go greedy and pick a coin next to one of its kind|2枚の注文：欲ばりで、隣も同じ種類のコインを選ぼう|2개 주문: 욕심을 켜고 옆에 같은 종류가 있는 동전을 고르세요
1 枚穩穩拿；2 枚第一下就完美才有大賞|1 is safe. 2 wins the jackpot only if the first poke is perfect|1枚は確実。2枚は最初の一押しがパーフェクトなら大当たり|1개는 안전해요. 2개는 첫 번에 퍼펙트여야 대박이에요
連續吃不中斷，倍率越來越高|Keep the cat eating and the multiplier climbs|途切れず食べさせると、倍率がどんどん上がる|끊기지 않고 먹이면 배율이 점점 올라가요
再等一下，門全開那一刻是「正中」|Wait a touch longer: fully open is a "bullseye"|もう少し待って。全開の瞬間が「ど真ん中」|조금만 더 기다려요. 문이 활짝 열린 순간이 「정중앙」이에요
粉紅幣壓在下面也抽得出來，下一口貪心 ×{0}|You can pull a pink coin from under the pile. Next greedy ×{0}|下にあるピンクのコインも引き抜ける。次の欲ばり×{0}|아래 깔린 핑크 동전도 뺄 수 있어요. 다음 욕심 ×{0}
「1 或 2 枚」時先吃粉紅幣，再貪心 ×{0} 最賺|On "1 or 2", feed the pink coin first, then go greedy for ×{0}|「1か2枚」のときは先にピンク、次に欲ばり×{0}が一番お得|「1~2개」일 때 핑크 동전을 먼저 먹이고 욕심 ×{0}이 가장 이득이에요
粉紅幣露出來了！吃掉消氣，下一口貪心 ×{0}|A pink coin is showing! It calms the door, and next greedy ×{0}|ピンクのコインが出た！ドアが落ち着き、次の欲ばり×{0}|핑크 동전이 나왔어요! 문이 진정되고 다음 욕심 ×{0}
連續貪心貓會膩，連對會斷。穩拿一枚就消氣|Too much greed bores the cat and breaks your streak. One safe coin calms things down|欲ばり続けるとねこが飽きて連続が切れる。安全に1枚で落ち着く|욕심만 부리면 고양이가 질려서 연속이 끊겨요. 안전하게 1개면 진정돼요
變綠能戳，變金色加分|Green: poke. Gold: bonus|緑で押せる、金色ならボーナス|초록이면 찌르기, 금색이면 보너스
剛好|Exact|ぴったり|딱 맞음
🎀 成就 {0}／{1}|🎀 Achievements {0}/{1}|🎀 実績 {0}/{1}|🎀 업적 {0}/{1}
技巧成就，已達成 {0}，共 {1}|Skill achievements, {0} of {1} earned|テクニック実績、{1}個中{0}個達成|기술 업적, {1}개 중 {0}개 달성
🔒 {0}，再 {1} 枚|🔒 {0}, {1} to go|🔒 {0}、あと{1}枚|🔒 {0}, {1}개 더
最高 {0} 分|Best {0}|最高{0}点|최고 {0}점
再餵 {0} 枚拿{1}|{0} to go: {1}|あと{0}枚で{1}|{0}개 더 먹이면 {1}
連續 {0} 天|Day streak: {0}|{0}日連続|{0}일 연속
今日 {0} 分|today {0}|今日{0}点|오늘 {0}점
{0}，今天還沒玩|{0}, not played today|{0}、今日はまだ|{0}, 오늘은 아직
大家都玩同一堆錢|Same coins for everyone|みんな同じコインの山|모두 같은 동전 더미
這局對手：{0}{1}|This round's rival: {0}{1}|今回の相手：{0}{1}|이번 상대: {0}{1}
，你連勝 {0} 場|, win streak {0}|、{0}連勝中|, {0}연승 중
領先{0}|Ahead of {0}|{0}をリード|{0}보다 앞섬
落後{0}|Behind {0}|{0}を追う|{0}보다 뒤짐
跟{0}平手|Tied with {0}|{0}と同点|{0}와(과) 동점
{0} 分|by {0}|{0}点|{0}점
同一題{0}拿 {1} 分，你贏了！{2}{3}|Same deal, {0} got {1}. You win!{2}{3}|同じお題で{0}は{1}点。あなたの勝ち！{2}{3}|같은 문제에서 {0} {1}점. 이겼어요!{2}{3}
集到 {0}／{1}|Collected {0}/{1}|{0}/{1}匹目|{0}/{1} 수집
連勝 {0} 場|Win streak {0}|{0}連勝|{0}연승
同一題{0}拿 {1} 分，還差 {2} 分贏牠|Same deal, {0} got {1}. You needed {2} more|同じお題で{0}は{1}点。あと{2}点で勝ち|같은 문제에서 {0} {1}점. {2}점만 더하면 이겨요
{0} 的題目，不計入今日紀錄|{0} deal, not counted for today|{0}のお題（今日の記録には入りません）|{0} 문제라서 오늘 기록에는 안 들어가요
熱身完成！{0}|Warm-up done! {0}|練習完了！{0}|연습 끝! {0}
朋友 {0} 分，換你挑戰同一題|Your friend got {0}. Your turn on the same deal|友だちは{0}点。同じお題に挑戦しよう|친구는 {0}점. 같은 문제에 도전하세요
接著就是同題|The daily deal is next|次は今日のお題|다음은 오늘의 문제예요
熱身完成！朋友 {0} 分，換你挑戰|Warm-up done! Your friend got {0}. Your turn|練習完了！友だちは{0}点、次はあなたの番|연습 끝! 친구는 {0}점, 이제 도전하세요
今日最高！|Today's best!|今日のベスト！|오늘 최고!
新紀錄！|New record!|新記録！|신기록!
第一次紀錄，下一局超越它！|First record. Beat it next round!|初記録！次は超えよう|첫 기록이에요. 다음 판에 넘어 보세요!
一枚都沒餵到，貓在瞪你|Not one coin fed. The cat is glaring|1枚もあげていない。ねこがにらんでいる|동전을 하나도 못 줬어요. 고양이가 노려봐요
追平最高紀錄！|Tied your best!|自己ベストタイ！|최고 기록과 동점!
今日最高 {0} 分，還差 {1} 分|Today's best {0}, {1} short|今日のベスト{0}点、あと{1}点|오늘 최고 {0}점, {1}점 부족
最高 {0} 分，還差 {1} 分|Best {0}, {1} short|ベスト{0}点、あと{1}点|최고 {0}점, {1}점 부족
贏過朋友的 {0} 分！|You beat your friend's {0}!|友だちの{0}点を超えた！|친구의 {0}점을 넘었어요!
離朋友的 {0} 分還差 {1} 分。|{1} short of your friend's {0}.|友だちの{0}点まであと{1}点。|친구의 {0}점까지 {1}점 남았어요.
連續 {0} 天。|Day streak: {0}.|{0}日連続。|{0}일 연속이에요.
{0}目標還沒過：{1}。|{0} goal still open: {1}.|{0}の目標は未達成：{1}。|{0} 목표 미달성: {1}.
{0}目標達成{1}！|{0} goal reached{1}!|{0}の目標達成{1}！|{0} 목표 달성{1}!
，多存 {0} 枚|, +{0} bonus coins|、ボーナス{0}枚|, 보너스 {0}개
下一局試試：貓還在吃就先點下一枚|Next round, try choosing the next coin while the cat eats|次は、ねこが食べている間に次のコインを選んでみよう|다음 판엔 고양이가 먹는 동안 다음 동전을 골라 보세요
再 {0} 分升級「{1}」|{0} more for "{1}"|あと{0}点で「{1}」|{0}점 더하면 「{1}」
已經是最高階，貓都聽你的|Top rank. Even the cat obeys you|最高ランク。ねこも言うことを聞く|최고 등급이에요. 고양이도 말을 들어요
挑戰中再餵 {0} 枚，拿到{1}|Coins to feed in challenges: {0}. Reward: {1}|チャレンジであと{0}枚あげると{1}|챌린지에서 {0}개 더 먹이면 {1}
完美|Perfect|パーフェクト|퍼펙트
夾到手|Pinched|はさまれた|손 끼임
另外還拿到 {0} 面，|Other medals: {0}.|ほかに{0}個獲得。|그 밖에 {0}개 획득.
貓戴上蝴蝶結了！|The cat has a bow tie now!|ねこがリボンをつけた！|고양이가 리본을 달았어요!
獎牌 {0}／{1}|Medals {0}/{1}|メダル {0}/{1}|메달 {0}/{1}
下一面獎牌：{0} {1}|Next medal: {0} {1}|次のメダル：{0} {1}|다음 메달: {0} {1}
🎀 成就全部達成|🎀 All achievements earned|🎀 実績コンプリート|🎀 업적 모두 달성
挑戰朋友|Take on your friend|友だちに挑戦|친구에게 도전
開始同題挑戰|Start the daily deal|今日のお題を始める|오늘의 문제 시작
下一級：|Next:|次：|다음:
最佳 {0}|Best {0}|ベスト {0}|최고 {0}
贏過的貓 {0}／{1}：{2}。最長連勝 {3} 場|Cats beaten {0}/{1}: {2}. Longest win streak {3}|勝ったねこ {0}/{1}：{2}。最長{3}連勝|이긴 고양이 {0}/{1}: {2}. 최장 {3}연승
{0} {1} 場|{0} ×{1}|{0} {1}勝|{0} {1}승
贏過的貓 0／{0}：挑戰時同一題贏過牠就算|Cats beaten 0/{0}: outscore one on the same deal|勝ったねこ 0/{0}：チャレンジの同じお題で勝つと記録|이긴 고양이 0/{0}: 챌린지에서 같은 문제로 이기면 기록돼요
音樂與音量|Music and volume|音楽と音量|음악과 음량
好了|Done|完了|완료
我在《貓貓存錢屋》{0}拿到 {1} 分（{2}），夾到手 {3} 次。換你：{4}{5}{6}|I scored {1} in Kitty Coin Bank, {0} ({2}). Pinched fingers: {3}. Your turn: {4}{5}{6}|「にゃんこ貯金ハウス」{0}で{1}点（{2}）！手をはさまれた回数：{3}。次はあなた：{4}{5}{6}|「냥이 저금통 하우스」 {0}에서 {1}점({2})! 손 끼임 {3}번. 이제 네 차례: {4}{5}{6}
{0} 今日同題|{0} daily deal|{0} 今日のお題|{0} 오늘의 문제
60 秒貪心挑戰|60-second greed challenge|60秒欲ばりチャレンジ|60초 욕심 챌린지
已複製|Copied|コピーしました|복사했어요
無法複製|Can't copy|コピーできません|복사할 수 없어요
🔇 靜音|🔇 Muted|🔇 ミュート|🔇 음소거
無音樂|No music|音楽なし|음악 없음
畫面中斷，恢復中…|Restoring display…|画面を復旧中…|화면 복구 중…
下一口選好了！|Next bite ready!|次も準備OK！|다음 한 입 준비 완료!
本場第 {0} 次|Times this stream: {0}|今回{0}回目|이번 방송 {0}번째
開門到現在吃了 {0} 枚！|{0} coins eaten since opening!|開店から{0}枚食べた！|문 열고 지금까지 {0}개 먹었어!
開門到現在卡了 {0} 次！手還好嗎？|{0} jams since opening! How's the hand?|開店から{0}回つまった！手は大丈夫？|문 열고 지금까지 {0}번 걸렸어! 손은 괜찮아?
第 {0} 題，猜猜看！|Question {0}: take a guess!|第{0}問、当ててみて！|{0}번 문제, 맞혀 봐!
目標達成！|Goal reached!|目標達成！|목표 달성!
超越朋友了！|You passed your friend!|友だちを抜いた！|친구를 넘었어요!
點菜|Order|注文|주문
連吃 {0} 枚 +{1}|Streak {0} +{1}|{0}枚連続 +{1}|{0}개 연속 +{1}
晚了一點點|A bit late|ちょっと遅い|조금 늦었어
早了一點點|A bit early|ちょっと早い|조금 빨랐어
，沒大賞|, no jackpot|、大当たりなし|, 대박 실패
大賞到手！|Jackpot!|大当たり！|대박!
正中！|Bullseye!|ど真ん中！|정중앙!
大賞飛了！|Jackpot gone!|大当たり逃した！|대박 날아갔다!
好痛！|Ouch!|いたっ！|아야!
−{0} 秒|−{0}s|−{0}秒|−{0}초
好痛！這次不算|Ouch! Free pass this time|いたっ！今回はノーカン|아야! 이번은 봐줄게
這個瀏覽器不支援 WebGL2，請換新版 Chrome、Safari 或 Firefox。{0}|This browser doesn't support WebGL2. Please use a recent Chrome, Safari or Firefox. {0}|このブラウザはWebGL2に対応していません。最新のChrome、Safari、Firefoxをお使いください。{0}|이 브라우저는 WebGL2를 지원하지 않아요. 최신 Chrome, Safari, Firefox를 사용해 주세요. {0}
用 OBS 的話，請在設定裡打開瀏覽器來源的硬體加速。|In OBS, turn on browser source hardware acceleration in the settings.|OBSの場合は、設定でブラウザソースのハードウェアアクセラレーションをオンにしてください。|OBS에서는 설정에서 브라우저 소스 하드웨어 가속을 켜 주세요.
貓貓載入失敗，可能是網路不穩。|The cat failed to load. Your connection may be unstable.|ねこを読み込めませんでした。通信が不安定かもしれません。|고양이를 불러오지 못했어요. 네트워크가 불안정할 수 있어요.
再試一次|Try again|もう一度試す|다시 시도
偷偷摸摸|Sneaky|こそこそ|살금살금
貓咖啡|Cat café|ねこカフェ|고양이 카페
深夜雨聲|Late-night rain|深夜の雨音|심야의 빗소리
招財貓|Lucky cat|招き猫|복고양이
玩具盒|Toy box|おもちゃ箱|장난감 상자
奶貓|Newborn kitten|赤ちゃんねこ|아기 고양이
小貓|Kitten|子ねこ|새끼 고양이
花貓|Calico|三毛ねこ|얼룩 고양이
大貓|Big Cat|大ねこ|큰 고양이
貓老大|Boss Cat|ボスねこ|대장 고양이
貓神|Cat God|ねこ神|고양이 신
宇宙貓|Cosmic Cat|宇宙ねこ|우주 고양이
虎斑|Tabby|キジトラ|고등어 무늬
橘貓|Ginger|茶トラ|치즈
黑貓|Black|黒ねこ|검정
奶油|Cream|クリーム|크림
藍灰|Blue-grey|ブルーグレー|블루그레이
櫻花|Sakura|さくら|벚꽃
星空|Starry|星空|별하늘
`;
export const keep: string[] = [
  '背景擺設載入失敗', // 只寫進開發者主控台
  '背景音樂載入失敗', // 只寫進開發者主控台
  '模型下載逾時', // 只寫進開發者主控台
  '餵貓 ×0', // 只用來指定要先載入哪些字，不會畫出來
];
export const hanOk: string[] = [];
export const { tr, localize } = translator(table);
/** Between two sentences. */
export const space = locale === 'en' || locale === 'ko' ? ' ' : '';

/** Joins short parts: 、 ， 。 with the spacing each language uses. */
export const list = (mark: '、' | '，' | '。'): string =>
  locale === 'en' || locale === 'ko' ? { '、': ', ', '，': ', ', '。': '. ' }[mark] : locale === 'ja' && mark === '，' ? '、' : mark;
