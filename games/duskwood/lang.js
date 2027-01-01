import { translator } from '../../src/i18n/tr.ts';

// 繁中 | English | 日本語 | 한국어
// Chinese stays the internal value (results, room errors); translate only at display.
export const table = String.raw`
森林商店|Forest shop|森の店|숲 상점
金幣不足，可免費休息後繼續。|Not enough coins. Rest for free to continue.|コインが足りません。無料で休憩して先に進みましょう。|동전이 부족합니다. 무료로 쉬고 계속하세요.
選一項後繼續。購買的效果在本次遠征中持續生效。|Choose one to continue. Purchases last for this run.|一つ選んで進みます。購入した効果は今回の遠征中ずっと有効です。|하나를 선택하면 진행합니다. 구매한 효과는 이번 원정 동안 유지됩니다.
免費休息 · 最低生命者回復 2|Rest free · Lowest HP ally heals 2|無料休憩 · HP 最低の味方を 2 回復|무료 휴식 · 체력이 가장 낮은 아군 2 회복
播放進度|Playback position|再生位置|재생 위치
探索玩法|Explore|探索モード|탐험 모드
擲骰落子，森林在腳下移動。|Roll the dice. Watch the forest shift.|ダイスを振り、動く森を進もう。|주사위를 굴리면 발밑의 숲이 움직여요.
邀請朋友|Invite a friend|友達を招待|친구 초대
棋盤會跟著你走|A board that moves with you|歩くたびに動く盤面|함께 움직이는 게임판
讓任一枚棋子向上走進前三排，腳下的地板就會滑動。把握橫移前的最後一步，搶下能讓全隊回血的金晶。|Move either piece up into the first three rows to slide the board. Reach a golden crystal before the next sideways shift to heal your whole party.|どちらかの駒を上の3列に進めると盤面が動きます。横にずれる前に金晶を手に入れて、全員の体力を回復しましょう。|말 하나를 위쪽 세 줄로 전진시키면 게임판이 움직여요. 옆으로 밀리기 전에 황금 수정을 얻어 팀 전체를 회복하세요.
探索八種地景|Explore eight biomes|8つの森を探索|여덟 지형 탐험
選擇兩種職業與一顆符骰，每四排進商店|Pick two classes and a rune die. Shop every four rows.|職業を2つとダイスを選択。4列ごとに店へ。|직업 둘과 룬 주사위를 고르세요. 4줄마다 상점이 열려요.
無限森林有八種地景，每推進八排切換一次。你可以獨自遠征，也可以和朋友連線擲骰對戰。|The endless forest changes every eight rows across eight biomes. Explore solo or roll the dice against a friend online.|無限の森は8列進むごとに8種類の風景が切り替わります。一人で遠征することも、友達とオンラインで対戦することもできます。|끝없는 숲은 8줄마다 여덟 가지 지형이 바뀌어요. 혼자 원정을 떠나거나 친구와 온라인으로 대전하세요.
下一排進商店|Shop next row|次の列で店|다음 줄 상점
全員護盾|Shields for all|全員に盾|모두 방패
全員下擊強化|Next hit boosted for all|全員次の攻撃強化|모두 다음 공격 강화
準備就緒|Ready|準備完了|준비 완료
等待對方準備|Waiting for ready|相手の準備待ち|상대 준비 대기
匯出棋譜|Export moves|棋譜を書き出す|기보 내보내기
沙盒前兩輪可另投 !mist 清除紫格、!guard 全員護盾、!flame 全員下擊強化。第三輪執行最高票，平手無效。|In sandbox rounds 1–2, vote !mist to clear purple, !guard to shield all or !flame to boost all next hits. Most votes wins in round 3. Ties do nothing.|サンドボックスで2ラウンドまで !mist 紫消去、!guard 全員に盾、!flame 全員次の攻撃強化。3ラウンド目に最多票を適用。同票は無効。|샌드박스 1~2라운드에 !mist 보라 제거, !guard 전체 방패, !flame 전체 다음 공격 강화 투표. 3라운드에 최다 득표 적용. 동점은 무효.
OBS 透明背景|Transparent OBS|OBS 透明背景|OBS 투명 배경
聖騎・每三回合護盾|Paladin · shield every 3 turns|聖騎士・3ターン毎に盾|성기사 · 3턴마다 방패
狂戰・生命≤4 傷害+2|Berserker · +2 hit at ≤4 HP|狂戦士・HP4以下で攻撃+2|광전사 · HP4 이하 공격+2
遊俠・射程4 破盾|Ranger · range 4, pierce|狩人・射程4 貫通|궁수 · 사거리4 관통
星術・距離≥3 傷害+1|Star mage · +1 hit at range ≥3|星術師・距離3以上で攻撃+1|별술사 · 거리3 이상 공격+1
刺客・射程2，瞬移兩格|Assassin · range 2, blink 2|暗殺者・射程2、2マス転移|암살자 · 사거리2, 두 칸 순간이동
德魯伊・走到樹旁回血1|Druid · +1 HP by trees|ドルイド・木の隣で回復1|드루이드 · 나무 옆 회복1
死靈・擊殺復活或治療同伴3|Necromancer · kills revive or heal ally 3|死霊術・撃破で蘇生か回復3|강령술사 · 처치 시 부활 또는 회복3
祭司・每回合全隊回血1|Priest · party heals 1 each turn|司祭・毎ターン全員回復1|사제 · 매턴 전체 회복1
時術・每三回合行動+1|Chronomancer · +1 AP every 3 turns|時術師・3ターン毎に行動+1|시간술사 · 3턴마다 행동+1
馴獸・擲骰時狼咬鄰敵至最低1血|Tamer · wolves chip adjacent foes to 1 HP minimum|獣使い・隣の敵に1ダメージ、HP1残す|조련사 · 인접 적 피해1, HP1 남김
煉金・命中後中毒兩輪|Alchemist · poison for 2 rounds|錬金術・毒2ラウンド|연금술사 · 중독 2라운드
命運・1/2 重擲取高|Fate · reroll 1/2, take higher|運命・1/2で振り直し高い方|운명 · 1/2 재굴림 후 큰 값
疾風・1/2 行動+1|Wind · 1/2 +1 AP|風・1/2 行動+1|바람 · 1/2 행동+1
鋼鐵・偶數護盾|Steel · evens shield|鋼・偶数で盾|강철 · 짝수 방패
泉・奇數全隊回血1|Spring · odds heal all 1|泉・奇数で全員回復1|샘 · 홀수 전체 회복1
火・5/6 全隊下擊+1|Fire · 5/6 empower all|火・5/6 全員強化|불 · 5/6 전체 강화
金・6 金幣+3|Gold · 6 +3 coins|金・6 金貨+3|금 · 6 동전+3
月・1–3 全隊防紫格一次|Moon · 1–3 ward all|月・1–3 全員紫マス防御|달 · 1–3 전체 보라 방어
雷・4 行動+2|Storm · 4 +2 AP|雷・4 行動+2|번개 · 4 행동+2
虹・1 六種祝福|Rainbow · 1 all six blessings|虹・1 全祝福|무지개 · 1 모든 축복
回血2|Heal 2|回復2|회복2
護盾|Shield|盾|방패
金幣+1|Coin +1|金貨+1|동전+1
全隊回血1|Party heal 1|全員回復1|전체 회복1
下擊+1|Next hit +1|次の攻撃+1|다음 공격+1
防紫格一次|Block purple once|紫マス防御1回|보라 방어 1회
清除紫格|Clear purple|紫マス消去|보라 제거
敵方護盾|Enemy shields|敵に盾|적 방패
全隊防紫格|Party ward|全員紫マス防御|전체 보라 방어
敵方中毒|Poison enemies|敵に毒|적 중독
骰6|Roll 6|出目6|주사위6
擊殺|Kill|撃破|처치
金晶|Crystal|金晶|수정
營火或泉|Fire or spring|焚火か泉|불 또는 샘
過層|New floor|次の階|다음 층
森林遠征|Forest expedition|森の遠征|숲 원정
每四排進商店，每三層強化敵人。單體祝福優先給生命最低者。|Shop every four rows. Foes grow stronger every third floor. Single blessings target the lowest HP.|4列ごとに店、3階ごとに敵強化。単体の祝福はHP最低の味方へ。|4줄마다 상점, 3층마다 적 강화. 단일 축복은 체력이 가장 낮은 아군에게 적용됩니다.
符骰|Rune die|ルーンダイス|룬 주사위
每日地圖|Daily map|日替わりマップ|일일 지도
出發|Depart|出発|출발
讀取進度|Resume run|続きから|이어하기
畫面品質|Graphics|画質|화질
省電|Eco|省電力|절전
均衡|Balanced|標準|균형
細緻|Fine|高画質|고화질
向上踏入前三排推進森林|Move up into the top three rows to advance|上の3列に進むと森が動きます|위쪽 세 줄로 이동해 숲을 전진시키세요
暮光森林|Twilight|黄昏の森|황혼의 숲
迷霧沼澤|Mistfen|霧の沼|안개 늪
灰燼森林|Ashwood|灰の森|잿빛 숲
凜冬雪境|Frostvale|雪原|설원
月蝕神殿|Eclipse|月蝕神殿|월식 신전
幻夢菌林|Sporewood|幻茸の森|버섯 숲
亡者墓園|Graveyard|墓地|묘지
星界裂縫|Star Rift|星の裂け目|별의 균열
傷害 {0} → 敵方 ♥ {1}|Damage {0} → Enemy ♥ {1}|ダメージ {0} → 敵 ♥ {1}|피해 {0} → 적 ♥ {1}
剩 {0} 行動|{0} AP left|残り {0} AP|남은 행동력 {0}
↑ 森林推進|↑ Forest advances|↑ 森が前進|↑ 숲 전진
紫格 · 輪末 −2|Purple · −2 at round end|紫 · ラウンド終了時 −2|보라 · 라운드 종료 시 −2
敵方射程內|In enemy range|敵の射程内|적 사거리 안
再點確認|Tap again to confirm|再タップで確定|다시 눌러 확정
暗紅為敵方目前射程，橙色為射程內可走格，紫格輪末扣血。預覽依目前棋盤計算，地形移動後可能改變。|Dark red shows current enemy range. Orange tiles are reachable but exposed. Purple tiles deal damage at round end. Terrain shifts may change this forecast.|暗赤は現在の敵の射程、オレンジは射程内の移動先。紫はラウンド終了時にダメージ。地形が動くと予測は変わります。|짙은 빨강은 현재 적 사거리, 주황은 그 안의 이동 가능 칸입니다. 보라 칸은 라운드 종료 시 피해를 줍니다. 지형이 이동하면 예측이 바뀔 수 있어요.
暮森棋譚 · Duskwood|Duskwood|暮れの森の棋譚 · Duskwood|황혼의 숲 · Duskwood
暮森棋譚|Duskwood|暮れの森の棋譚|황혼의 숲
DUSKWOOD ↗|About this game ↗|DUSKWOOD ↗|DUSKWOOD ↗
遊戲設定|Game settings|ゲーム設定|게임 설정
模式|Mode|モード|모드
無盡沙盒|Endless sandbox|無限サンドボックス|무한 샌드박스
單人探索|Solo exploration|ソロ探索|혼자 탐험
雙人對戰|Two-player duel|2人対戦|2인 대전
三境遠征|Three-realm expedition|三境遠征|세 영역 원정
人機對戰|Vs computer|CPU対戦|컴퓨터 대전
擲骰探索八種地景，每八排一變|Roll through eight biomes, changing every eight rows|8列ごとに変わる8つの森を探索|8줄마다 바뀌는 여덟 지형을 탐험하세요
森林對戰（切換重開）|Forest duel (restarts match)|森林対戦（切替で再開）|숲 대전 (변경 시 재시작)
經典對戰|Classic duel|通常対戦|일반 대전
向上推進森林，收集金晶讓全隊回血。|Advance the forest and collect crystals to heal your team.|上に進んで森を動かし、金晶で仲間全員を回復。|위로 전진해 숲을 움직이고 결정으로 아군 모두를 회복하세요.
森林不會向前推進，地形仍可能橫移。|No forward scrolling. Terrain can still shift sideways.|森は前進しませんが、地形は横に動くことがあります。|숲은 전진하지 않지만 지형은 옆으로 움직일 수 있어요.
線上開房後，複製邀請連結給一位朋友。同機雙人共用一台裝置，輪流擲骰。|Online: share the invite link with one friend. Local: take turns on one device.|オンラインは招待リンクを友達1人に送ります。同じ端末では交互にダイスを振ります。|온라인은 친구 한 명에게 초대 링크를 보내세요. 한 기기에서는 번갈아 주사위를 던지세요.
森林對戰|Forest duel|森林対戦|숲 대전
每回合擲骰，獲得 2 至 4 點行動力。森林對戰中雙方都能向上推進，金晶替己方全隊回血 2。消滅敵隊獲勝，沒有增援。|Roll for 2–4 actions. In forest duels both teams can advance upward. Crystals restore 2 HP to each ally. Eliminate the other team to win. No reinforcements.|毎ターン出目で2〜4回行動。森林対戦では両軍とも上に進めます。金晶で味方全員が2回復。増援なしで敵を全滅させると勝利。|주사위로 2~4회 행동합니다. 숲 대전에서는 양 팀 모두 위로 전진합니다. 결정은 아군 전원의 체력을 2 회복합니다. 증원 없이 상대를 전멸시키면 승리합니다.
無限森林|Endless forest|無限の森|끝없는 숲
地形突變|Shifting terrain|地形変動|지형 변동
向上走入前三排推進，金晶全隊回血 2。|Move up into the top three rows to advance. Crystals heal each ally by 2 HP.|上3列へ上に進むと森が動き、金晶で味方全員が2回復します。|위쪽 세 줄로 전진하면 숲이 움직여요. 결정은 아군 모두의 체력을 2 회복해요.
每四排可能增援。|Reinforcements may arrive every four rows.|4列ごとに増援が来ることがあります。|네 줄마다 지원군이 올 수 있어요.
輪末小心橫移。|Watch for sideways shifts at round end.|ラウンド終了時の横ずれに注意。|라운드 종료 시 가로 이동에 주의하세요.
地形突變：第二輪開始時橫移，之後每輪有 45% 機率橫移。棋子留在原位。|The ground slides sideways at round 2, then with a 45% chance each round. Units hold position.|第2ラウンド開始時に地形が横に動き、以降は毎回45%の確率で移動。駒はその場に残ります。|2라운드 시작 시 지형이 옆으로 이동하며 이후 매 라운드 45% 확률로 이동합니다. 말은 제자리에 남습니다.
♫ 音場|♫ Sound|♫ 音|♫ 소리
♪ 靜音|♪ Muted|♪ 消音|♪ 음소거
玩法|Rules|遊び方|방법
大廳|Lobby|ロビー|로비
回大廳|Lobby|ロビー|로비
難度|Difficulty|難易度|난이도
電腦難度|Computer difficulty|コンピューターの難易度|컴퓨터 난이도
簡單|Easy|かんたん|쉬움
普通|Normal|ふつう|보통
困難|Hard|むずかしい|어려움
夢魘|Nightmare|ナイトメア|악몽
鏡頭跟隨|Camera follow|カメラ追従|카메라 따라가기
跟隨|Follow|追従|따라가기
全景|Full view|全景|전체 보기
切換至全景|Switch to the full view|全景に切り替える|전체 보기로 바꾸기
跟隨移動中的棋子|Follow the moving piece|動く駒を追いかける|움직이는 말 따라가기
線上開房|Host online|部屋を作る|온라인 방 만들기
邀請網址|Invite link|招待リンク|초대 링크
複製邀請連結|Copy link|リンクをコピー|링크 복사
已複製|Copied|コピーしました|복사했어요
請手動複製|Copy it by hand|手動でコピーしてください|직접 복사해 주세요
離開|Leave|退出|나가기
返回|Back|戻る|돌아가기
霜月|Frostmoon|霜月|서리달
赤焰|Redflame|赤炎|붉은 불꽃
尚未連線|Not connected|未接続|연결 안 됨
線上雙人|Online duel|オンライン対戦|온라인 대전
● 你是{0} · {1}|● You are {0} · {1}|● あなたは{0} · {1}|● 내 편: {0} · {1}
輪到你|your turn|あなたの番|내 차례
等待骰點|rolling|ロール中|굴리는 중
對方回合|opponent's turn|相手の番|상대 차례
等房主再戰|Waiting for host|ホスト待ち|방장 대기 중
擲骰中…|Rolling…|ロール中…|굴리는 중…
等待對方|Please wait|相手を待つ|상대 대기 중
對方操作中|Your opponent is moving|相手が行動中です|상대가 행동 중이에요
輪到你了，請擲骰|Your turn. Roll the die|あなたの番です。サイコロを振ってください|내 차례예요. 주사위를 굴려 주세요
正在連線…|Connecting…|接続中…|연결 중…
等待朋友加入|Waiting for friend|参加待ち|친구를 기다리는 중
同步棋局…|Syncing the board…|盤面を同期中…|판을 맞추는 중…
無效的棋局|The match data is not valid|対戦データが無効です|대국 정보가 올바르지 않아요
棋局不同步，請重新開房|The boards no longer match. Please host a new room|盤面がずれました。部屋を作り直してください|판이 서로 달라졌어요. 방을 새로 만들어 주세요
無法啟動連線，請檢查邀請網址並使用 HTTPS|Could not connect. Check the invite link and use HTTPS|接続を開始できません。招待リンクを確認し、HTTPSで開いてください|연결할 수 없어요. 초대 링크를 확인하고 HTTPS로 열어 주세요
連線逾時，請重試|The connection timed out. Please try again|接続がタイムアウトしました。もう一度お試しください|연결 시간이 초과됐어요. 다시 시도해 주세요
對方連線逾時|Your opponent's connection timed out|相手の接続がタイムアウトしました|상대의 연결 시간이 초과됐어요
訊息傳送失敗|Could not send the message|メッセージを送信できませんでした|메시지를 보내지 못했어요
房間已滿|This room is full|この部屋は満員です|방이 가득 찼어요
對方已離開房間|Your opponent left the room|相手が部屋を出ました|상대가 방을 나갔어요
同步失敗|Syncing failed|同期に失敗しました|동기화하지 못했어요
無法加入房間|Could not join the room|部屋に入れませんでした|방에 들어갈 수 없어요
房間已關閉或房主未回應|The room is closed or the host did not answer|部屋が閉じられたか、ホストの応答がありません|방이 닫혔거나 방장이 응답하지 않아요
無法連線，請檢查網路後重試|Could not connect. Check your network and try again|接続できません。ネットワークを確認してもう一度お試しください|연결할 수 없어요. 네트워크를 확인하고 다시 시도해 주세요
連線中斷，請重新開房|The connection was lost. Please host a new room|接続が切れました。部屋を作り直してください|연결이 끊어졌어요. 방을 새로 만들어 주세요
已離開房間|You left the room|部屋を出ました|방에서 나왔어요
自由演練|Free practice|自由練習|자유 연습
預測 {0}|Your pick: {0}|予想：{0}|예측: {0}
預測截止|Picks closed|予想は締め切りました|예측 마감
猜誰勝？|Who will win?|どちらが勝つ？|누가 이길까요?
· 連中 {0}|· Streak {0}|· {0}連続的中|· 연속 적중 {0}
平局|Draw|引き分け|무승부
霜月勝利|Frostmoon wins|霜月の勝利|서리달 승리
赤焰勝利|Redflame wins|赤炎の勝利|붉은 불꽃 승리
探索失敗|Exploration failed|探索失敗|탐험 실패
探索成功|Exploration complete|探索成功|탐험 성공
穿越光門|Through the portal|光の門を突破|빛의 문 통과
遠征成功|Expedition complete|遠征成功|원정 성공
第 {0} 輪|Round {0}|ラウンド{0}|{0}라운드
· 猜中！連中 {0}|· Correct! Streak {0}|· 的中！{0}連続|· 적중! 연속 {0}
· 沒猜中|· Wrong pick|· はずれ|· 빗나갔어요
巨像|Colossus|巨像|거상
格擋|Block|ガード|방어
擊倒|Down|撃破|쓰러짐
投票中|Voting|投票受付中|투표 중
已截止|Closed|締切|마감
霜月 {0} · 赤焰 {1}|Frostmoon {0} · Redflame {1}|霜月 {0} · 赤炎 {1}|서리달 {0} · 붉은 불꽃 {1}
連線|Connect|接続|연결
中斷|Disconnect|切断|연결 끊기
請輸入有效頻道|Enter a valid channel|有効なチャンネルを入力してください|올바른 채널을 입력해 주세요
已連線|Connected|接続しました|연결됨
連線中|Connecting|接続中|연결 중
重新連線中|Reconnecting|再接続中|다시 연결하는 중
第 {0} 境|Realm {0}|第{0}の境|{0}번째 영역
· 擊倒巨像|· Defeat the Colossus|· 巨像を倒せ|· 거상을 쓰러뜨리세요
綠環祭壇 +3|Green altar +3|緑の祭壇 +3|초록 제단 +3
霧松林|Misty Pines|霧の松林|안개 솔숲
冰月谷|Ice Moon Vale|氷月の谷|얼음달 골짜기
琥珀丘|Amber Hills|琥珀の丘|호박 언덕
紫夜沼|Violet Marsh|紫夜の沼|보랏빛 밤 늪
{0} ・ 第 {1} 輪|{0} · Round {1}|{0} ・ ラウンド{1}|{0} · {1}라운드
選擇遺物進入下一境|Choose a relic to enter the next realm|遺物を選んで次の境へ|유물을 골라 다음 영역으로 가세요
重演或換境再戰|Replay, or fight on a new map|同じ盤面か新しい盤面で再戦|같은 판이나 새 판에서 다시 겨뤄요
即將進入下一境|Next map coming up|まもなく次の盤面へ|곧 다음 판으로 넘어가요
選工具暫停，點棋格改造|Pick a tool to pause, then tap tiles to edit|道具を選ぶと一時停止。マスをタップして改造|도구를 고르면 멈춰요. 칸을 눌러 바꿔 보세요
金晶 {0}/3|Golden shards {0}/3|金の結晶 {0}/3|황금 수정 {0}/3
守衛行動中|Guards are moving|守衛が行動中|수비대 행동 중
術士|Mage|魔術師|마법사
劍士|Swordsman|剣士|검사
繼續|Resume|再開|계속
暫停|Pause|一時停止|일시정지
選遺物|Choose relic|遺物を選ぶ|유물 선택
再戰|Play again|再戦|다시 하기
結束回合|End turn|ターン終了|차례 끝내기
電腦 · 赤焰|Computer · Redflame|CPU · 赤炎|컴퓨터 · 붉은 불꽃
你 · 霜月|You · Frostmoon|あなた · 霜月|나 · 서리달
電腦思考中|The computer is thinking|CPUが考え中|컴퓨터가 생각 중이에요
電腦準備擲骰|The computer is about to roll|CPUがサイコロを振ります|컴퓨터가 주사위를 굴리려고 해요
電腦回合|CPU's turn|CPUの番|컴퓨터 차례
等待電腦擲骰|Waiting for its roll|CPUのロール待ち|컴퓨터 주사위 대기
請保留通路|Keep a path open|通り道を残してください|지나갈 길을 남겨 주세요
攻擊後敵方 ♥ {0}|Enemy after hit ♥ {0}|攻撃後の敵 ♥ {0}|공격 후 적 ♥ {0}
移動 {0} 格|Distance: {0}|{0}マス移動|{0}칸 이동
· 再點確認|· Tap again to confirm|· もう一度タップで決定|· 한 번 더 누르면 확정
{0}攻擊|{0} attacks|{0}の攻撃|{0} 공격
{0}移動|{0} moves|{0}の移動|{0} 이동
骰子滾動中|The die is rolling|サイコロが転がっています|주사위가 구르는 중
玩家 1 · 霜月|Player 1 · Frostmoon|プレイヤー1 · 霜月|플레이어 1 · 서리달
玩家 2 · 赤焰|Player 2 · Redflame|プレイヤー2 · 赤炎|플레이어 2 · 붉은 불꽃
本局結束|Match over|対局終了|대국 끝
骰出 {0} 點 · 剩 {1} 行動|Rolled {0} · {1} AP left|出目 {0} · 残り行動力 {1}|주사위 {0} · 남은 행동력 {1}
{0} 擲骰|{0} to roll|{0}のロール|{0} 주사위
再戰換新地圖|Play again on a new map|再戦は新しいマップです|다시 하면 새 지도가 나와요
剩餘攻擊 {0} 次|Attacks left: {0}|残り攻撃 {0}回|남은 공격 {0}번
點擊或上滑擲骰|Tap or swipe up to roll|タップか上スワイプで振る|누르거나 위로 밀어 굴리기
隨機先手 · 擲骰後行動|Random first player · Roll, then act|先手はランダム · 振ってから行動|선공은 무작위 · 굴린 뒤 행동
請交給{0}|Pass to {0}|{0}に交代|{0}에게 넘겨 주세요
擲骰子|Roll|サイコロを振る|주사위 굴리기
· 僅可移動|· Move only|· 移動のみ|· 이동만 가능
· 點亮格移動或紅框攻擊|· Tap a lit tile to move or a red frame to attack|· 光るマスで移動、赤枠で攻撃|· 밝은 칸은 이동, 빨간 테두리는 공격
沙盒工具|Sandbox tool|サンドボックスの道具|샌드박스 도구
移動視角|Move view|視点移動|시점 이동
種松樹|Plant pine|松を植える|소나무 심기
砌石牆|Build wall|石壁を築く|돌벽 쌓기
點營火|Light campfire|焚き火を置く|모닥불 피우기
放水晶|Place crystal|水晶を置く|수정 놓기
雷擊|Lightning|落雷|번개
清除|Clear|消去|지우기
重演|Replay|もう一度|같은 판
換境|New map|新マップ|새 지도
載入失敗，請關閉聲音再開啟。|Could not load. Turn the sound off and on again.|読み込めませんでした。音を一度オフにしてからオンにしてください。|불러오지 못했어요. 소리를 껐다가 다시 켜 주세요.
關閉聲音|Turn sound off|音を消す|소리 끄기
開啟聲音|Turn sound on|音を出す|소리 켜기
語言|Language|言語|언어
切換語言|Switch language|言語を変更|언어 변경
取消|Cancel|キャンセル|취소
切換語言會重新載入，目前這局不會保留。要切換嗎？|Changing the language reloads the page and ends the current match. Change it?|言語を変えるとページを再読み込みし、今の対局は失われます。変更しますか？|언어를 바꾸면 페이지를 새로 불러와서 지금 대국이 사라져요. 바꿀까요?
切換語言會離開房間，線上棋局會結束，需要重新邀請。要切換嗎？|Changing the language leaves the room and ends the online match. You will need a new invite. Change it?|言語を変えると部屋を出て、オンライン対戦は終了します。もう一度招待が必要です。変更しますか？|언어를 바꾸면 방에서 나가고 온라인 대국이 끝나요. 다시 초대해야 해요. 바꿀까요?
擲骰對戰|Dice duel|ダイス対戦|주사위 대전
人機對戰中，你指揮藍色霜月，電腦指揮紅色赤焰。雙方使用相同的骰子和行動規則。符文亮起時由電腦行動。可隨時切換難度，下一步生效。|Against the computer, you command the blue Frostmoon and it commands the red Redflame. Both sides use the same dice and action rules. The computer acts while the rune is lit. You can change the difficulty at any time; it applies from the next move.|CPU対戦では、あなたが青の霜月、コンピューターが赤の赤炎を率います。サイコロと行動のルールは同じです。ルーンが光っている間はCPUの番です。難易度はいつでも変更でき、次の一手から反映されます。|컴퓨터 대전에서는 내가 파란 서리달을, 컴퓨터가 붉은 불꽃을 지휘해요. 주사위와 행동 규칙은 양쪽이 같아요. 룬이 빛나면 컴퓨터가 행동하는 중이에요. 난이도는 언제든 바꿀 수 있고 다음 수부터 적용돼요.
簡單偶爾隨機走棋。普通會補血、避險。困難會集火並評估反擊。夢魘最多推演本回合四步，並估算你下一回合不同骰點下的反擊。按「跟隨」可切換全景，關閉移動時的鏡頭平移。|Easy sometimes moves at random. Normal heals and avoids danger. Hard focuses its attacks and weighs your counterattack. Nightmare plans up to four steps ahead within its turn and estimates how you could strike back with each possible roll. Press “Follow” to switch to the full view, which stops the camera from moving with the pieces.|「かんたん」はときどきランダムに動きます。「ふつう」は回復し、危険を避けます。「むずかしい」は攻撃を集中し、反撃も計算します。「ナイトメア」はそのターンを最大4手先まで読み、次のあなたの出目ごとの反撃も見積もります。「追従」を押すと全景に切り替わり、移動中にカメラが動かなくなります。|쉬움은 가끔 아무렇게나 움직여요. 보통은 체력을 회복하고 위험을 피해요. 어려움은 공격을 집중하고 반격도 따져요. 악몽은 그 차례의 수를 최대 네 수까지 내다보고, 다음 차례에 나올 주사위 눈마다 내 반격도 헤아려요. “따라가기”를 누르면 전체 보기로 바뀌어 말이 움직일 때 카메라가 따라가지 않아요.
可共用一台裝置，或按「線上開房」複製邀請網址給一位朋友。房主是霜月，朋友是赤焰。雙方須保持頁面開啟，斷線即結束。連線使用 EMQX 公共服務轉送加密訊息，邀請網址含房間密鑰，請只邀請信任的朋友。玩家 1 控制藍色霜月，玩家 2 控制紅色赤焰。各有一名劍士和一名術士，先擊倒對方兩枚棋子就獲勝。若雙方同時全滅則平手。|Share one device, or press “Host online” and send the invite link to one friend. The host plays Frostmoon and the friend plays Redflame. Both players must keep the page open; the match ends if either one disconnects. Encrypted messages are relayed through the public EMQX service. The invite link contains the room key, so invite only people you trust. Player 1 controls the blue Frostmoon and player 2 the red Redflame. Each side has one swordsman and one mage. Defeat both enemy pieces to win. If both sides fall at the same time, it is a draw.|1台の端末を交代で使うか、「部屋を作る」を押して招待リンクを友達1人に送ります。ホストが霜月、友達が赤炎です。2人ともページを開いたままにしてください。接続が切れると終了します。通信はEMQXの公開サービスを通して暗号化メッセージを中継します。招待リンクには部屋の鍵が含まれるため、信頼できる友達だけを招待してください。プレイヤー1は青の霜月、プレイヤー2は赤の赤炎を動かします。それぞれ剣士と魔術師が1人ずつ。先に相手の駒を2つとも倒せば勝ちです。同時に全滅したら引き分けです。|한 기기를 함께 쓰거나, “온라인 방 만들기”를 눌러 초대 링크를 친구 한 명에게 보내세요. 방장은 서리달, 친구는 붉은 불꽃이에요. 두 사람 모두 페이지를 열어 두어야 하고, 연결이 끊기면 대국이 끝나요. 암호화한 메시지를 EMQX 공개 서비스로 전달해요. 초대 링크에는 방 열쇠가 들어 있으니 믿을 수 있는 친구만 초대하세요. 플레이어 1은 파란 서리달, 플레이어 2는 붉은 불꽃을 움직여요. 양쪽에 검사와 마법사가 한 명씩 있고, 상대 말 두 개를 먼저 쓰러뜨리면 이겨요. 양쪽이 동시에 모두 쓰러지면 무승부예요.
擲骰|Roll|振る|굴리기
隨機決定先手。輪到你時點擊下方骰子、向上滑動或按「擲骰子」，每回合只能擲一次。|The first player is chosen at random. On your turn, tap the die below, swipe up or press “Roll”. You can roll only once per turn.|先手はランダムに決まります。自分の番になったら、下のサイコロをタップするか、上にスワイプするか、「サイコロを振る」を押します。1ターンに振れるのは1回だけです。|선공은 무작위로 정해요. 내 차례가 되면 아래 주사위를 누르거나 위로 밀거나 “주사위 굴리기”를 누르세요. 한 차례에 한 번만 굴릴 수 있어요.
骰點|Die|出目|주사위
行動力|Action points|行動力|행동력
行動|Act|行動|행동
點己方棋子，點亮格移動或點紅框敵人攻擊。上下左右走一格或攻擊一次各花 1 點。兩枚棋子共用行動力，可自由切換，全隊每回合最多攻擊兩次。|Tap one of your pieces, then tap a lit tile to move or a red-framed enemy to attack. One step up, down, left or right costs 1 action point (AP), and so does one attack. Your two pieces share AP and you can switch freely. A team can attack at most twice per turn.|自分の駒をタップし、光るマスをタップして移動、赤枠の敵をタップして攻撃します。上下左右への1マス移動も、1回の攻撃も、行動力を1使います。行動力は2つの駒で共有し、自由に切り替えられます。攻撃はチーム全体で1ターン2回までです。|내 말을 누른 다음, 밝은 칸을 누르면 이동하고 빨간 테두리의 적을 누르면 공격해요. 상하좌우로 한 칸 움직이거나 한 번 공격할 때마다 행동력 1을 써요. 두 말이 행동력을 함께 쓰고 자유롭게 바꿔 움직일 수 있어요. 공격은 팀 전체가 한 차례에 두 번까지예요.
交棒|Hand over|交代|넘기기
用完行動力會自動換人，也可按「結束回合」放棄剩餘點數。下一位玩家擲骰後才能動棋。|The turn passes automatically when you run out of AP. You can also press “End turn” to give up the rest. The next player must roll before moving.|行動力を使い切ると自動で交代します。「ターン終了」を押して残りを放棄することもできます。次のプレイヤーはサイコロを振ってから駒を動かします。|행동력을 다 쓰면 자동으로 차례가 넘어가요. “차례 끝내기”를 눌러 남은 행동력을 포기할 수도 있어요. 다음 플레이어는 주사위를 굴린 뒤에 말을 움직일 수 있어요.
劍士 ♥ 10，攻擊相鄰一格造成 3 傷害。術士 ♥ 7，沿上下左右計算距離，三格內造成 2 傷害，可隔牆。後手每枚棋子的護盾 ◈ 抵消首次攻擊的 2 點傷害。|Swordsman ♥ 10: deals 3 damage to an adjacent enemy. Mage ♥ 7: deals 2 damage within three tiles, counted up, down, left and right, even through walls. Each piece of the second player starts with a shield ◈ that absorbs 2 damage from the first hit.|剣士 ♥ 10：隣のマスの敵に3ダメージ。魔術師 ♥ 7：上下左右に数えて3マス以内の敵に2ダメージ。壁越しでも届きます。後手の駒はそれぞれ盾 ◈ を持ち、最初に受ける攻撃のダメージを2減らします。|검사 ♥ 10: 바로 옆 칸의 적에게 피해 3을 줘요. 마법사 ♥ 7: 상하좌우로 세어 세 칸 안의 적에게 피해 2를 주고, 벽 너머도 공격해요. 후공의 말은 저마다 방패 ◈ 가 있어 처음 받는 공격의 피해를 2 줄여요.
雙方各行動一次為一輪。輪末紫格扣 2 生命。踏入營火回復 4，水晶回復 2，不超過生命上限。啟用祭壇時，每三輪出現一輪，踏入可讓己方生命最低的棋子回復 3。|A round is one turn for each side. At the end of a round, purple tiles cost 2 health. Stepping onto a campfire restores 4 and a crystal restores 2, up to full health. If altars are on, one appears for one round out of every three; step on it to restore 3 to your weakest piece.|両者が1回ずつ行動すると1ラウンドです。ラウンドの終わりに、紫のマスにいる駒は体力を2失います。焚き火に入ると4、水晶に入ると2回復します（上限まで）。祭壇を有効にすると、3ラウンドごとに1ラウンドだけ現れ、入ると味方で体力がいちばん低い駒が3回復します。|양쪽이 한 번씩 행동하면 한 라운드예요. 라운드가 끝날 때 보라색 칸에 있으면 체력 2를 잃어요. 모닥불에 들어가면 4, 수정에 들어가면 2를 회복하고 최대 체력은 넘지 않아요. 제단을 켜면 세 라운드마다 한 라운드 동안 나타나고, 들어가면 체력이 가장 낮은 우리 편 말이 3을 회복해요.
回到棋局|Back to the match|対局に戻る|대국으로 돌아가기
其他模式|Other modes|その他のモード|다른 모드
沙盒會自動循環。前兩輪可猜勝方，改造棋盤或重演不計連中。對戰與沙盒隨機決定先手，後手每枚棋子的護盾 ◈ 可抵消首次攻擊的 2 點傷害。選擇工具後點棋格改造戰場。水晶回復 2 點，營火回復 4 點，雷擊造成 2 點傷害。保留連通的道路才能造牆或種樹。|The sandbox plays on its own, map after map. You can guess the winner during the first two rounds; edited or replayed boards do not count toward your streak. In duels and the sandbox the first side is random, and each piece of the second side has a shield ◈ that absorbs 2 damage from the first hit. Pick a tool, then tap tiles to change the battlefield. A crystal restores 2, a campfire restores 4 and lightning deals 2 damage. You can place walls or trees only if a connected path remains.|サンドボックスは自動で繰り返します。最初の2ラウンドは勝者を予想できます。盤面の改造やもう一度遊ぶ場合は連続的中に数えません。対戦とサンドボックスの先手はランダムで、後手の駒はそれぞれ盾 ◈ が最初の攻撃のダメージを2減らします。道具を選んでマスをタップすると戦場を改造できます。水晶は2回復、焚き火は4回復、落雷は2ダメージ。壁や木は、道がつながったままになる場所にだけ置けます。|샌드박스는 자동으로 계속 이어져요. 처음 두 라운드 동안 이길 편을 맞혀 보세요. 판을 바꾸거나 같은 판을 다시 하면 연속 적중에 넣지 않아요. 대전과 샌드박스의 선공은 무작위이고, 후공의 말은 저마다 방패 ◈ 로 첫 공격의 피해를 2 줄여요. 도구를 고른 뒤 칸을 누르면 전장을 바꿀 수 있어요. 수정은 2 회복, 모닥불은 4 회복, 번개는 피해 2예요. 길이 이어져 있어야 벽이나 나무를 놓을 수 있어요.
沙盒與探索每回合共享 3 點行動，每步或每擊花 1 點。劍士近戰傷害 3，術士射程 3、傷害 2，可隔牆。紫格輪末扣 2 點。消滅對手即獲勝。|In the sandbox and exploration, a team shares 3 AP per turn, and each step or attack costs 1. The swordsman deals 3 damage up close; the mage deals 2 with a range of 3, even through walls. Purple tiles cost 2 health at the end of the round. Defeat the enemy to win.|サンドボックスと探索では、1ターンの行動力3をチームで共有し、1歩または1回の攻撃で1使います。剣士は隣の敵に3ダメージ、魔術師は射程3で2ダメージ、壁越しでも届きます。紫のマスはラウンドの終わりに体力を2奪います。相手を全滅させると勝ちです。|샌드박스와 탐험에서는 한 차례에 행동력 3을 팀이 함께 쓰고, 한 걸음이나 한 번의 공격에 1을 써요. 검사는 가까이에서 피해 3, 마법사는 사거리 3에 피해 2를 주고 벽 너머도 공격해요. 보라색 칸은 라운드가 끝날 때 체력 2를 깎아요. 상대를 모두 쓰러뜨리면 이겨요.
單人操控藍隊，收集三枚金晶後到右上方光門。重演會從相同初始地圖重新開始，換境會產生新地圖。|Alone, you control the blue team. Collect three golden shards, then reach the portal at the top right. “Replay” restarts from the same map and “New map” creates another one.|ソロでは青チームを操作します。金の結晶を3つ集めて、右上の光の門へ向かいましょう。「もう一度」は同じマップを最初から、「新マップ」は別のマップで始めます。|혼자 할 때는 파란 팀을 움직여요. 황금 수정 세 개를 모은 뒤 오른쪽 위 빛의 문으로 가세요. “같은 판”은 같은 지도로 처음부터, “새 지도”는 다른 지도로 시작해요.
拖曳旋轉，滾輪或雙指縮放。按 H 切換介面。|Drag to rotate. Scroll or pinch to zoom. Press H to show or hide the interface.|ドラッグで回転、ホイールか2本指で拡大・縮小。Hキーで画面表示を切り替えます。|끌어서 돌리고, 휠이나 두 손가락으로 확대·축소해요. H 키로 화면 표시를 켜고 꺼요.
三境遠征每關收集三枚金晶再進光門。過關後倒下的隊友以 3 點生命復活，選擇泉心全隊回復 4 點，或月盾全隊獲得護盾。第三境須擊倒守門巨像。每三輪限時一輪的綠色祭壇會治療踏入方生命最低的棋子 3 點。|On the three-realm expedition, collect three golden shards in each realm, then enter the portal. After each realm, fallen allies return with 3 health and you choose a relic: Spring Heart restores 4 to the whole team, or Moon Shield gives everyone a shield. In the third realm you must defeat the Colossus that guards the gate. A green altar appears for one round out of every three and restores 3 to the weakest piece of the side that steps on it.|三境遠征では、各境で金の結晶を3つ集めて光の門に入ります。突破すると、倒れた味方は体力3で復活します。遺物は、全員が4回復する「泉の心」か、全員が盾を得る「月の盾」を選べます。第三の境では門を守る巨像を倒さなければなりません。3ラウンドごとに1ラウンドだけ現れる緑の祭壇は、入った側の体力がいちばん低い駒を3回復します。|세 영역 원정에서는 영역마다 황금 수정 세 개를 모아 빛의 문으로 들어가요. 통과하면 쓰러진 동료가 체력 3으로 살아나고, 유물을 하나 골라요. 샘의 심장은 모두의 체력을 4 회복하고, 달 방패는 모두에게 방패를 줘요. 세 번째 영역에서는 문을 지키는 거상을 쓰러뜨려야 해요. 세 라운드마다 한 라운드 동안 나타나는 초록 제단은 들어간 편에서 체력이 가장 낮은 말을 3 회복해요.
移動與攻擊先預覽，再點一次確認|Preview moves and attacks, then tap again to confirm|移動と攻撃を先に確認し、もう一度タップで決定|이동과 공격을 미리 보고, 한 번 더 눌러 확정
啟用隨機祭壇（下一局生效）|Random altars (from the next match)|ランダムな祭壇を使う（次の対局から）|무작위 제단 사용 (다음 판부터)
沙盒專用 Twitch 投票。唯讀連線，前兩輪輸入 !blue 或 !red，每人最後一票有效。第三輪領先隊生命最低者獲得護盾。投票局不計連中。|Twitch voting, sandbox only. The connection is read-only. Viewers type !blue or !red during the first two rounds, and each person's last vote counts. In round three, the weakest piece of the leading team gets a shield. Matches with voting do not count toward your streak.|サンドボックス専用のTwitch投票です。読み取り専用で接続します。視聴者は最初の2ラウンドに !blue か !red と入力し、1人につき最後の1票が有効です。3ラウンド目に、票の多いチームで体力がいちばん低い駒が盾を得ます。投票した対局は連続的中に数えません。|샌드박스 전용 Twitch 투표예요. 읽기 전용으로 연결해요. 시청자는 처음 두 라운드 동안 !blue 또는 !red를 입력하고, 한 사람의 마지막 표만 세요. 세 번째 라운드에 앞선 팀에서 체력이 가장 낮은 말이 방패를 얻어요. 투표한 판은 연속 적중에 넣지 않아요.
Twitch 頻道|Twitch channel|Twitchチャンネル|Twitch 채널
選擇遺物|Choose a relic|遺物を選ぶ|유물 고르기
倒下的隊友以 3 點生命復活。選擇下一境的祝福。|Fallen allies return with 3 health. Choose a blessing for the next realm.|倒れた味方は体力3で復活します。次の境への祝福を選んでください。|쓰러진 동료가 체력 3으로 살아나요. 다음 영역의 축복을 고르세요.
泉心 · 全隊 +4|Spring Heart · Team +4|泉の心 · 全員 +4|샘의 심장 · 모두 +4
月盾 · 全隊護盾|Moon Shield · Team shield|月の盾 · 全員に盾|달 방패 · 모두 방패
暮森音場|Sounds of Duskwood|暮れの森の音|황혼의 숲 소리
曲目|Track|曲|곡
隨地景切換|Match the landscape|地形に合わせる|지형에 맞추기
霧林低語|Whispers in the Mist|霧の森のささやき|안개 숲의 속삭임
冰月聖殿|Ice Moon Sanctuary|氷月の聖殿|얼음달 성전
餘燼決鬥|Duel of Embers|残り火の決闘|잿불의 결투
暮鐘祕儀|Rite of the Dusk Bell|暮れの鐘の秘儀|황혼 종의 의식
星砂庭園|Garden of Star Sand|星砂の庭園|별모래 정원
情境配樂|Music|BGM|배경 음악
夜林與燭火|Night forest and candles|夜の森とろうそく|밤 숲과 촛불
戰鬥音效|Battle sounds|戦闘の効果音|전투 효과음
攻擊特寫|Attack close-ups|攻撃のクローズアップ|공격 클로즈업
回到棋盤|Back to the board|盤面に戻る|판으로 돌아가기
暮森棋譚 Duskwood ｜ 2am Playbox|Duskwood \| 2am Playbox|暮れの森の棋譚 Duskwood ｜ 2am Playbox|황혼의 숲 Duskwood \| 2am Playbox
關於遊戲|About|ゲーム紹介|소개
遊戲大廳 ↗|Lobby ↗|ロビー ↗|로비 ↗
DUSKWOOD / 3D 戰棋|3D TACTICS|DUSKWOOD / 3D戦術ボード|DUSKWOOD / 3D 전술 보드게임
燭火亮起，霜月與赤焰在林間相遇。獨自上桌時，可從簡單到夢魘四種難度挑戰電腦。你會為劍士點一座營火，還是在術士身前築起一道牆？|The candles are lit, and Frostmoon meets Redflame among the trees. Playing alone? Take on the computer at four levels, from Easy to Nightmare. Will you light a campfire for your swordsman, or raise a wall in front of your mage?|ろうそくに火がともり、霜月と赤炎が森で出会います。1人なら「かんたん」から「ナイトメア」まで4段階のコンピューターに挑戦できます。剣士のために焚き火をともしますか？それとも魔術師の前に壁を築きますか？|촛불이 켜지고 서리달과 붉은 불꽃이 숲에서 마주쳐요. 혼자라면 쉬움부터 악몽까지 네 단계의 컴퓨터에 도전해 보세요. 검사를 위해 모닥불을 피울까요, 아니면 마법사 앞에 벽을 세울까요?
線上開房 · 邀請朋友　→|Host online · Invite a friend →|部屋を作って友達を招待　→|온라인 방 만들고 친구 초대 →
同機雙人　→|Two players, one device →|1台で2人対戦　→|한 기기로 2인 대전 →
直播純畫面 ↗|Clean view for streaming ↗|配信用の画面 ↗|방송용 깔끔한 화면 ↗
選擇試聽曲目|Choose a track to preview|試聴する曲を選ぶ|미리 들을 곡 고르기
▷ 試聽配樂|▷ Listen|▷ 曲を聴く|▷ 음악 듣기
Ⅱ 暫停試聽|Ⅱ Pause|Ⅱ 一時停止|Ⅱ 일시정지
播放失敗，重試|Could not play. Try again|再生できません。もう一度|재생 실패. 다시 시도
彩窗與燭光下，霜月和赤焰的棋子隔著森林對峙|Frostmoon and Redflame pieces face each other across the forest, lit by stained glass and candles|ステンドグラスとろうそくの光の中、森をはさんで向かい合う霜月と赤炎の駒|스테인드글라스와 촛불 아래 숲을 사이에 두고 맞선 서리달과 붉은 불꽃의 말
遊戲實景|In-game view|実際のゲーム画面|실제 게임 화면
今晚，怎麼玩？|What will you play tonight?|今夜はどう遊ぶ？|오늘 밤, 무엇을 할까요?
01 / 觀戰|01 / Watch|01 / 観戦|01 / 관전
猜猜哪支隊伍會贏。種樹、築牆或降下雷擊，下一局再看森林變成什麼樣子。|Guess which team will win. Plant trees, build walls or call down lightning, then see what the forest becomes in the next match.|どちらのチームが勝つか予想しましょう。木を植え、壁を築き、雷を落として、次の対局で森がどう変わるか見てみましょう。|어느 팀이 이길지 맞혀 보세요. 나무를 심고 벽을 쌓고 번개를 내린 다음, 다음 판에서 숲이 어떻게 바뀌는지 보세요.
改造棋盤　→|Reshape the board →|盤面を改造する　→|판 바꾸기 →
02 / 單人 · 一局|02 / Solo · One match|02 / ソロ · 1局|02 / 혼자 · 한 판
指揮霜月小隊避開守衛，集齊三枚金晶。任一隊員抵達右上角光門，就能帶著寶物離開。|Lead the Frostmoon squad past the guards and collect three golden shards. Once anyone reaches the portal at the top right, you escape with the treasure.|霜月の小隊を率いて守衛を避け、金の結晶を3つ集めましょう。誰か1人が右上の光の門に着けば、宝を持って脱出できます。|서리달 부대를 이끌고 수비대를 피해 황금 수정 세 개를 모으세요. 한 명이라도 오른쪽 위 빛의 문에 닿으면 보물을 들고 떠날 수 있어요.
尋找金晶　→|Find the shards →|金の結晶を探す　→|황금 수정 찾기 →
03 / 單人 · 三關|03 / Solo · Three realms|03 / ソロ · 3ステージ|03 / 혼자 · 세 단계
每關收集三枚金晶，走進光門。帶著選中的遺物闖進第三境，挑戰守門巨像。|Collect three golden shards in each realm and step into the portal. Carry your chosen relics into the third realm and face the Colossus at the gate.|各ステージで金の結晶を3つ集めて光の門へ。選んだ遺物を手に第三の境へ進み、門を守る巨像に挑みましょう。|단계마다 황금 수정 세 개를 모아 빛의 문으로 들어가세요. 고른 유물을 들고 세 번째 영역에서 문을 지키는 거상에 도전하세요.
開始遠征　→|Start the expedition →|遠征を始める　→|원정 시작 →
04 / 同機或線上雙人|04 / Two players, local or online|04 / 2人 · 同じ端末かオンライン|04 / 한 기기 또는 온라인 2인
雙人骰戰|Dice duel for two|2人ダイス対戦|2인 주사위 대전
開房後複製邀請連結給一位朋友，或共用裝置輪流玩。每回合點擊骰子或上滑，將骰子拋到桌面，取得 2 到 4 點行動力。兩枚棋子共享點數，最多攻擊兩次。消滅敵方全隊即獲勝。|Host a room and send the invite link to one friend, or take turns on one device. Each turn, tap the die or swipe up to throw it onto the table for 2 to 4 action points. Your two pieces share the points and can attack at most twice. Defeat the whole enemy team to win.|部屋を作って招待リンクを友達1人に送るか、1台の端末で交代しながら遊びます。毎ターン、サイコロをタップするか上にスワイプして卓上に投げ、2〜4の行動力を得ます。2つの駒で行動力を共有し、攻撃は2回まで。敵チームを全滅させると勝ちです。|방을 만들어 친구 한 명에게 초대 링크를 보내거나, 한 기기로 번갈아 하세요. 차례마다 주사위를 누르거나 위로 밀어 탁자에 던지면 행동력 2~4를 얻어요. 두 말이 행동력을 함께 쓰고 공격은 두 번까지예요. 상대 팀을 모두 쓰러뜨리면 이겨요.
邀朋友對弈　→|Challenge a friend →|友達と対戦する　→|친구와 겨루기 →
在燭火下展開一場 3D 桌上戰棋。改造森林、單人尋寶、挑戰三境遠征，挑戰電腦或和朋友連線對戰。|Play a 3D tabletop tactics game by candlelight. Reshape the forest, hunt for treasure solo, explore three realms or battle the computer or a friend online.|ろうそくの灯りで楽しむ3D卓上戦術ゲーム。森の改造、1人での宝探し、三境遠征、CPU戦や友達とのオンライン対戦が楽しめます。|촛불 아래 펼쳐지는 3D 보드 전략 게임. 숲을 바꾸고 혼자 보물을 찾거나 세 지역을 원정하고 컴퓨터 또는 온라인 친구와 대전하세요.
關閉|Close|閉じる|닫기
試聽配樂|Preview music|BGM試聴|음악 미리 듣기
燭火亮起，輪到你了。|The candles are lit. Your move.|ろうそくが灯り、あなたの番です。|촛불이 켜졌어요. 당신 차례예요.
開始遊戲|Start game|ゲーム開始|게임 시작
選擇玩法|Choose a mode|モード選択|모드 선택
探索與沙盒|Explore & sandbox|探索とサンドボックス|탐험과 샌드박스
複製邀請連結給一位朋友|Copy the invite link and send it to a friend|招待リンクをコピーして友達1人に送る|초대 링크를 복사해 친구 한 명에게 보내세요
同機雙人|Local duel|1台で2人対戦|한 기기에서 2인 대전
共用一台裝置，輪流擲骰|Take turns rolling the die on one device|1台の端末で交互にダイスを振る|한 기기에서 번갈아 주사위를 던지세요
收集三枚金晶，抵達光門|Collect three golden shards and reach the portal|金の結晶を3つ集めて光の門へ|황금 수정 세 개를 모아 빛의 문에 도착하세요
帶著遺物挑戰守門巨像|Take your relics and challenge the Colossus|遺物を携えて門を守る巨像に挑む|유물을 들고 문을 지키는 거상에 도전하세요
改造森林，觀看棋子自動交鋒|Reshape the forest and watch the pieces battle on their own|森を改造して駒の自動対戦を観戦|숲을 바꾸고 말들의 자동 전투를 지켜보세요
直播純畫面|Clean stream view|配信用画面|방송용 화면
隱藏控制介面，按 H 切換|Hide controls. Press H to toggle them|操作表示を隠す。Hキーで切り替え|조작 화면을 숨겨요. H 키로 전환하세요
關於暮森棋譚|About Duskwood|「暮れの森の棋譚」について|황혼의 숲 소개
《暮森棋譚》是 2am Playbox 的 Three.js 桌上戰棋。四種地景、五首原創配樂，棋盤上每棵樹的位置都可能改變你前進的路線。|Duskwood is a tabletop tactics game from 2am Playbox, built with Three.js. It has four landscapes and five original tracks, and any tree on the board can change the path you take.|「暮れの森の棋譚」は、2am PlayboxがThree.jsで作った卓上戦術ゲームです。4つの地形と5曲のオリジナルBGM。盤上の木1本の位置で、進む道が変わります。|황혼의 숲은 2am Playbox가 Three.js로 만든 탁상 전술 게임이에요. 네 가지 지형과 오리지널 음악 다섯 곡이 있고, 판 위의 나무 한 그루가 나아갈 길을 바꿀 수 있어요.
第一次玩，從哪裡開始？|First time here? Where to start|初めてなら、何から始める？|처음이라면 무엇부터 할까요?
按「開始遊戲」與電腦對戰，或從「探索與沙盒」選擇單人探索。對戰時，輪到你先點骰子或上滑，取得 2 至 4 點行動力。單人探索不用擲骰。點己方棋子，再點亮格移動或紅框攻擊。開啟「玩法」中的行動預覽，可先看路線或攻擊後血量，再點一次確認。劍士擅長近戰，術士可隔牆施法。紫格會在輪末造成傷害。點「跟隨」切換固定全景。拖曳轉動視角，滾輪或雙指縮放。|Choose “Start game” to play the computer, or “Solo exploration” under “Explore & sandbox”. In a duel, tap the die or swipe up on your turn for 2–4 actions. Solo exploration skips the roll. Tap one of your pieces, then a lit tile to move or a red frame to attack. Turn on the preview in “Rules” to see the route or the enemy's remaining health first, then tap again to confirm. The swordsman fights up close, and the mage can cast through walls. Purple tiles hurt at the end of a round. Tap “Follow” to switch to a fixed overview. Drag to rotate the view, and scroll or pinch to zoom.|「ゲーム開始」でCPUと対戦するか、「探索とサンドボックス」で「ソロ探索」を選びましょう。対戦では自分の番にダイスをタップするか上にスワイプして、2〜4行動分のポイントを得ます。ソロ探索ではダイスは不要です。自分の駒をタップし、光るマスで移動、赤枠で攻撃します。「遊び方」で確認表示をオンにすると、道筋や攻撃後の体力を見てから、もう一度タップで決定できます。剣士は接近戦が得意、魔術師は壁越しに魔法を使えます。紫のマスはラウンドの終わりにダメージを与えます。「追従」をタップすると固定の全体表示に切り替わります。ドラッグで視点を回転、ホイールか2本指で拡大・縮小できます。|“게임 시작”으로 컴퓨터와 대전하거나 “탐험과 샌드박스”에서 “혼자 탐험”을 선택하세요. 대전에서는 내 차례에 주사위를 누르거나 위로 밀어 행동력 2~4점을 얻어요. 혼자 탐험에서는 주사위를 쓰지 않아요. 내 말을 누른 뒤 밝은 칸을 누르면 이동, 빨간 테두리를 누르면 공격이에요. “방법”에서 미리 보기를 켜면 길이나 공격 후 체력을 먼저 보고, 한 번 더 눌러 확정할 수 있어요. 검사는 가까이에서 강하고 마법사는 벽 너머로 마법을 써요. 보라색 칸은 라운드가 끝날 때 피해를 줘요. “따라가기”를 누르면 고정된 전체 화면으로 전환돼요. 끌어서 시점을 돌리고, 휠이나 두 손가락으로 확대·축소해요.
直播時怎麼讓觀眾加入？|How can viewers join in on stream?|配信で視聴者に参加してもらうには？|방송에서 시청자는 어떻게 참여하나요?
在無盡沙盒的「玩法」輸入 Twitch 頻道並連線。前兩輪輸入|In the endless sandbox, open “Rules”, enter your Twitch channel and connect. During the first two rounds, viewers type|無限サンドボックスの「遊び方」でTwitchチャンネルを入力して接続します。最初の2ラウンドに入力できるコマンドは、|무한 샌드박스의 “방법”에서 Twitch 채널을 입력하고 연결하세요. 처음 두 라운드 동안 입력할 수 있는 명령은
支持霜月，或|to back Frostmoon or|（霜月を応援）と|(서리달 응원)와
支持赤焰。每人以最後一票為準。第三輪開始時，票數領先隊伍中生命最低的棋子獲得護盾，平票不生效。遊戲只讀取聊天訊息，不會代你發言。|to back Redflame. Each person's last vote counts. When round three starts, the weakest piece of the leading team gets a shield; a tie does nothing. The game only reads chat and never posts for you.|（赤炎を応援）です。1人につき最後の1票が有効です。3ラウンド目の開始時に、票の多いチームで体力がいちばん低い駒が盾を得ます。同数なら何も起こりません。ゲームはチャットを読むだけで、あなたの代わりに発言することはありません。|(붉은 불꽃 응원)예요. 한 사람의 마지막 표만 세요. 세 번째 라운드가 시작될 때 앞선 팀에서 체력이 가장 낮은 말이 방패를 얻고, 동점이면 아무 일도 없어요. 게임은 채팅을 읽기만 하고 대신 글을 쓰지 않아요.
OBS 待機時可以使用|For an OBS standby scene, use the|OBSの待機画面には|OBS 대기 화면에는
無介面直播畫面|view without the interface|操作表示のない配信画面|조작 표시가 없는 방송 화면
，按 H 切換介面。|. Press H to show or hide the interface.|が使えます。Hキーで表示を切り替えます。|을 쓸 수 있어요. H 키로 화면 표시를 켜고 꺼요.
如何調整聲音和特寫？|How do I adjust the sound and close-ups?|音とクローズアップの設定は？|소리와 클로즈업은 어떻게 조절하나요?
預設播放《暮鐘祕儀》。若瀏覽器限制自動播放，點一下棋盤即可聽見配樂。點「♫ 音場」可分別調整配樂、夜林與戰鬥音效，或關閉攻擊特寫。建議使用支援 WebGL 2 的新版瀏覽器。|“Rite of the Dusk Bell” plays by default. If your browser blocks autoplay, tap the board once to hear it. Press “♫ Sound” to adjust the music, night forest and battle sounds separately, or to turn off attack close-ups. We recommend a recent browser with WebGL 2.|最初は「暮れの鐘の秘儀」が流れます。ブラウザが自動再生を止めている場合は、盤面を1回タップすると聞こえます。「♫ 音」では、BGM、夜の森、戦闘の効果音を別々に調整でき、攻撃のクローズアップも切れます。WebGL 2に対応した新しいブラウザをおすすめします。|기본 음악은 “황혼 종의 의식”이에요. 브라우저가 자동 재생을 막으면 판을 한 번 눌러 주세요. “♫ 소리”에서 음악, 밤 숲, 전투 효과음을 따로 조절하고 공격 클로즈업을 끌 수 있어요. WebGL 2를 지원하는 최신 브라우저를 권해요.
`;

export const keep = [
  '勝利', // Compared with the internal result, never shown on its own.
];
export const hanOk = [];

export const { tr, localize } = translator(table);
/** The language question is asked in the language being chosen. */
export const inLanguage = (locale) => translator(table, locale).tr;
