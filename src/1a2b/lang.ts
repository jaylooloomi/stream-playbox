import { translator } from '../i18n/tr';

// 繁中 | English | 日本語 | 한국어
export const table = String.raw`
聊天室|Chat|チャット|채팅
連線|Connect|接続|연결
中斷|Disconnect|切断|연결 끊기
已連線|Connected|接続中|연결됨
連線中…|Connecting…|接続しています…|연결 중…
斷線，重試中…|Disconnected. Retrying…|切断。再接続中…|끊김. 다시 연결 중…
Twitch 頻道名稱|Twitch channel name|Twitchチャンネル名|Twitch 채널 이름
頻道名稱是 3～25 個英文、數字或底線|Channel names use 3–25 letters, digits or underscores|チャンネル名は英数字と_の3〜25文字|채널 이름은 영문, 숫자, 밑줄 3~25자
● 聊天室挑戰|● Chat plays|● チャット挑戦|● 채팅 도전
聊天室打四個數字！|Chat, type four digits!|チャットで数字を4つ！|채팅에 숫자 네 개!
輸入頻道名稱後按連線|Enter your channel, then Connect|チャンネル名を入れて接続|채널 이름을 넣고 연결하세요
{0} 秒後送出票最多的一組|Sending the top vote in {0}s|{0}秒後に最多票を送信|{0}초 뒤 최다 득표를 제출
在聊天室打四個不重複的數字，例如 1234|Type four different digits in chat, e.g. 1234|チャットに異なる数字4つ（例 1234）|채팅에 서로 다른 숫자 4개 (예: 1234)
{0} 票|Votes: {0}|{0}票|{0}표
1A2B · 喵探解碼室|1A2B Cat Detective|1A2B 猫探偵|1A2B 고양이 탐정
喵探解碼室|Cat Detective|猫探偵|고양이 탐정
回大廳|Lobby|ロビー|로비
自己玩|I'll play|自分で解く|직접 풀기
自動演出|Auto-play|自動プレイ|자동 플레이
換一局|New round|次の問題|새 문제
● 自動演出|● Auto-play|● 自動プレイ|● 자동 플레이
● 換瓶挑戰|● Bottle swap|● ボトル並べ替え|● 병 바꾸기
● 玩家挑戰|● Your turn|● プレイヤー挑戦|● 플레이어 도전
輸入四個不重複的數字|Enter four different digits|異なる数字を4つ入力|서로 다른 숫자 4개 입력
四瓶換位 · 找出正確順序|Swap four bottles · Find the order|4本を並べ替え · 正しい順番は？|병 네 개 · 올바른 순서 찾기
推理紀錄|Clues|推理メモ|추리 기록
位置正確|right place|位置も正解|자리까지 맞음
數字對、位置錯|right digit, wrong place|数字のみ正解|숫자만 맞음
隱藏控制列 [H]|Hide controls [H]|操作欄を隠す [H]|조작 버튼 숨기기 [H]
{0} 次猜測|Guesses: {0}|予想 {0}回|추측 {0}번
喵探|Cat|探偵|탐정
解答|Answer|正解|정답
送出|Enter|決定|확인
還沒有線索，先猜一組吧！|No clues yet. Make a guess!|まだ手がかりなし。まず予想しよう！|아직 단서가 없어요. 먼저 추측해 보세요!
直覺告訴我…|My gut says…|直感によると…|직감이 말하길…
這次三回合搞定！|Three tries, tops!|今回は3回で決める！|이번엔 세 번이면 끝!
讓我試試手氣～|Feeling lucky~|運だめし～|운을 시험해 볼까~
換你來猜，我幫你記！|You guess, I'll take notes!|予想はきみ、メモはまかせて！|맞혀 보세요, 기록은 제가!
這次絕對對！|This is it, for sure!|今度こそ絶対！|이번엔 확실해!
先換這兩瓶？|Swap these two first?|まずこの2本？|이 두 병부터?
等等…再試一下！|Wait… one more try!|待って…もう一回！|잠깐… 다시 한번!
紅瓶放哪裡？|Where does red go?|赤いボトルはどこ？|빨간 병은 어디에?
我想一下順序…|Let me think it over…|順番を考え中…|순서를 생각 중…
從左邊看過去…|Starting from the left…|左から見ていくと…|왼쪽부터 보면…
啊！按歪了！|Oops, wrong key!|あっ、押し間違えた！|앗, 잘못 눌렀다!
等等，手滑啦！|Wait, my paw slipped!|待って、手がすべった！|잠깐, 발이 미끄러졌어!
這隻爪子不聽話…|This paw won't behave…|この前足、言うこと聞かない…|이 발이 말을 안 들어…
當作沒看到喔～|You saw nothing~|見なかったことにして～|못 본 걸로 해 줘~
重來重來！|Do over!|やり直し！|다시, 다시!
最後一個…再想想！|Last one… hmm!|最後の1つ…うーん！|마지막 하나… 음, 다시!
這組穩了啦！|This one's a lock!|これはいける！|이건 확실하다냥!
只剩一種可能！|Only one option left!|残りは1通り！|남은 답은 하나!
把位置換一下…|Shuffle them a bit…|位置を変えて…|자리를 바꿔서…
嗯…會是這組嗎？|Hmm… is it this one?|うーん…これかな？|음… 이걸까?
先試試這幾個！|Let's try these!|まずこれで！|먼저 이걸로!
讓我算一下…|Let me count…|ちょっと計算…|계산 좀 해 보고…
需要四個數字喔！|I need four digits!|数字は4つ必要だよ！|숫자 네 개가 필요해요!
咦？！真的中了！|What?! It's right!|えっ？！当たった！|엇?! 진짜 맞았다!
居然猜對了！|I actually got it!|まさかの正解！|이걸 맞히다니!
猜中了！第 {0} 次破案！|Solved on try {0}!|正解！{0}回目で解決！|정답! {0}번 만에 해결!
4A！今天也很聰明！|4A! Clever as ever!|4A！今日もさえてる！|4A! 오늘도 똑똑해!
就差一個啊！|Just one off!|あと1つ！|딱 하나 차이!
只差兩個互換！|Just swap two!|2つ入れ替えるだけ！|두 개만 바꾸면 돼!
哎呀，兩個反了！|Argh, two are flipped!|あちゃー、2つが逆！|아이고, 두 개가 뒤바뀌었네!
再換一對就好…|One more swap…|あと1組だけ…|한 쌍만 더…
剛剛太有自信了…|Got too cocky…|自信過剰だった…|너무 자신만만했네…
我收回那句話！|I take that back!|さっきのは取り消し！|아까 말은 취소!
全錯？！|All wrong?!|全部はずれ？！|다 틀렸어?!
一個都沒有喵…|Not a single one, meow…|1つもないニャ…|하나도 없다냥…
快了快了！|Getting close!|もうすぐ！|거의 다 왔어!
這局有希望！|There's hope!|いけそう！|이번 판 희망 있다!
有一瓶對了！|One bottle is right!|1本合ってる！|한 병은 맞았다!
四瓶都要挪…|All four must move…|4本とも移動だ…|네 병 다 옮겨야 해…
還有 {0} 種排法|Orders left: {0}|残り{0}通り|남은 순서 {0}가지
全都在！順序錯了！|All there! Wrong order!|数字は全部ある！順番が違う！|숫자는 다 있어! 순서가 틀렸네!
還有 {0} 種可能…|Options left: {0}…|残り{0}通り…|가능성 {0}가지…
{0} 個要換位置…|{0} in the wrong place…|{0}つは位置違い…|{0}개는 자리가 달라…
數字不能重複喔！|No repeats!|同じ数字は使えないよ！|숫자는 겹치면 안 돼요!
按送出看看吧！|Press Enter to check!|「決定」を押してみて！|「확인」을 눌러 보세요!
準備揭曉！|Ready to check!|答え合わせの準備OK！|공개 준비 완료!
還差 {0} 個…|{0} to go…|あと{0}つ…|{0}개 남았어요…
`;

export const { tr, localize } = translator(table);
