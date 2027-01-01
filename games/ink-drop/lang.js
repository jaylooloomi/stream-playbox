import { locale, translator } from '../../src/i18n/tr.ts';
export { languagePicker, locale } from '../../src/i18n/tr.ts';

// Terms: 直落 hard drop, 快落 soft drop, 堆頂 topping out, 來襲 incoming rows.
export const table = String.raw`
◂ 回大廳|◂ Lobby|◂ ロビー|◂ 로비
回大廳|Lobby|ロビー|로비
星際方塊 PK · Orbit Clash|Orbit Clash|星間ブロック対決 · Orbit Clash|우주 블록 대결 · Orbit Clash
星際方塊 PK|Orbit Clash|星間ブロック対決|우주 블록 대결
跳過回放|Skip replay|リプレイを飛ばす|다시 보기 건너뛰기
↻ 慢動作回放 · 點此跳過|↻ Slow-motion replay · Tap to skip|↻ スローリプレイ · タップで飛ばす|↻ 슬로 모션 · 눌러서 건너뛰기
↻ 慢動作回放|↻ Slow-motion replay|↻ スローリプレイ|↻ 슬로 모션 다시 보기
一手解題|Puzzle|一手パズル|한 수 퍼즐
方塊對戰棋盤|Block duel boards|ブロック対戦の盤面|블록 대전판
藍方交換下一塊，每局一次|Blue: swap with the next piece, once per round|青側：次のブロックと交換、1ラウンド1回|파랑: 다음 블록과 교체, 라운드당 한 번
粉方交換下一塊，每局一次|Pink: swap with the next piece, once per round|ピンク側：次のブロックと交換、1ラウンド1回|분홍: 다음 블록과 교체, 라운드당 한 번
正在恢復畫面，對局已暫停|Restoring the view. The match is paused|画面を復元中。対戦は一時停止しています|화면을 복구하고 있어요. 대전은 멈춰 있어요
本局戰況|Round status|ラウンドの戦況|라운드 전황
本局分差|Score gap|点差|점수 차
掃碼或點我挑戰|Scan or tap to try it|QRかタップで挑戦|스캔하거나 눌러서 도전
同題挑戰 QR Code|QR code for this puzzle|このパズルのQRコード|이 퍼즐의 QR 코드
連消送出障礙行 · 堆頂即敗|Chain clears send blocks · Top out and you lose|連続消しで攻撃 · 天井に届くと負け|연속 삭제로 공격 · 천장에 닿으면 패배
挺 NOVA|Back NOVA|NOVAを応援|NOVA 응원
挺 PULSE|Back PULSE|PULSEを応援|PULSE 응원
自動對戰|Watch|自動対戦|자동 대전
單人挑戰|Solo|ソロ|솔로
雙人 PK|2 players|2人対戦|2인 대전
暫停|Pause|一時停止|일시 정지
繼續|Resume|再開|계속
全螢幕|Full screen|全画面|전체 화면
聲音關|Sound off|音 オフ|소리 끔
聲音開|Sound on|音 オン|소리 켬
第一次玩？ 新手練習 →|First time? Start training →|はじめて？ 練習から →|처음인가요? 연습하기 →
單人難度|Solo difficulty|ソロの難易度|솔로 난이도
拼滿一整行|Fill a whole row|横一列を埋めよう|가로줄을 채워 보세요
每點一次，照提示放一塊|Each tap places one piece as shown|タップごとにガイドどおり置きます|누를 때마다 안내대로 하나씩 놓아요
放進金框|Place it|金枠に置く|금색 칸에 놓기
對準金框|Line up|金枠に合わせる|금색 칸에 맞추기
聲音設定|Sound settings|サウンド設定|소리 설정
已靜音|Muted|消音中|음소거됨
選曲|Track|曲|곡
自動 · 隨戰況切換|Auto · Follows the match|自動 · 戦況に合わせる|자동 · 전황에 맞춤
配樂|Music|BGM|음악
環境音|Ambience|環境音|환경음
音效|Effects|効果音|효과음
領先提示|Lead cue|リードの合図|선두 알림
左側兩聲上揚 ↗|Left: two rising tones ↗|左：上がる2音 ↗|왼쪽: 올라가는 두 음 ↗
右側兩聲下降 ↘|Right: two falling tones ↘|右：下がる2音 ↘|오른쪽: 내려가는 두 음 ↘
開啟聲音 · M|Turn sound on · M|音を出す · M|소리 켜기 · M
全部靜音 · M|Mute all · M|すべて消音 · M|모두 음소거 · M
回到遊戲|Back to the game|ゲームに戻る|게임으로 돌아가기
解題棋盤|Puzzle board|パズルの盤面|퍼즐판
← → 移動 ↑ 旋轉 ↓ 下移|← → move, ↑ rotate, ↓ down|← → 移動　↑ 回転　↓ 下へ|← → 이동　↑ 회전　↓ 아래로
空白鍵直落 · 不限時間，原局已暫停|Space to drop · No time limit, your match is paused|スペースで落下 · 時間無制限、対戦は一時停止中|스페이스로 낙하 · 시간 제한 없음, 대전은 멈춰 있어요
挑戰三關|Three-stage run|3問に挑戦|3단계 도전
挑戰電腦 · 60 秒|Play the CPU · 60 s|CPUと対戦 · 60秒|CPU와 대전 · 60초
看落點|Show me|置き場所を見る|놓을 곳 보기
重試|Retry|やり直す|다시
回到對戰|Back to the match|対戦に戻る|대전으로
開聲音|Sound on|音を出す|소리 켜기
靜音|Mute|消音|음소거
複製同題連結|Copy puzzle link|パズルのリンクをコピー|퍼즐 링크 복사
同題連結|Puzzle link|パズルのリンク|퍼즐 링크
已複製|Copied|コピーしました|복사했어요

一塊消 {0} 行|One piece, rows to clear: {0}|1ブロックで{0}列消し|블록 하나로 {0}줄 삭제
暖身題|Warm-up|ウォーミングアップ|몸풀기 문제
平手|Tied|同点|동점
易主 {0} 次|Lead changes: {0}|逆転 {0}回|역전 {0}번
新手練習|Training|はじめての練習|첫 연습
移動或旋轉，對準缺口再直落|Move or rotate to fit the gap, then drop|動かすか回して、すき間に合わせて落とそう|옮기거나 돌려 빈틈에 맞춘 뒤 떨어뜨리세요
再挑戰三關|Run three more|もう3問挑戦|3단계 다시 도전
下一關 · 消 {0} 行|Next · Clear {0}|次へ · {0}列消し|다음 · {0}줄 삭제
成功！消除了 {0} 行|Solved! Rows cleared: {0}|成功！ {0}列消しました|성공! {0}줄을 지웠어요
再試一次，消除了 {0} 行，還差 {1} 行|Try again. Rows cleared: {0}. Still needed: {1}|もう一度。{0}列消し、あと{1}列|다시 해 봐요. {0}줄 삭제, {1}줄 부족
三關完成 · 首試無提示 {0} / 3|All three done · First try, no hints: {0} / 3|3問クリア · ヒントなし一発 {0} / 3|3단계 완료 · 힌트 없이 한 번에 {0} / 3
過關 {0} / 3 · 首試無提示 {1} 關|Stage {0} / 3 · First try, no hints: {1}|クリア {0} / 3 · ヒントなし一発 {1}問|통과 {0} / 3 · 힌트 없이 한 번에 {1}개
成功！三關都一手解開|Perfect! All three on the first move|完璧！ 3問とも一発クリア|완벽해요! 셋 모두 한 번에 풀었어요
成功！三關全通過|Nice! All three stages cleared|成功！ 3問クリア|성공! 3단계 모두 통과했어요
實戰三關 · 第 {0} / 3 關|Three-stage run · {0} / 3|実戦3問 · {0} / 3|실전 3단계 · {0} / 3
金框是原落點，移動任一格繼續|Gold shows where it landed. Move a step to go on|金枠が元の置き場所です。1マス動かして続けよう|금색 칸이 원래 자리예요. 한 칸 움직이면 이어져요
題目連結已失效 · 先試暖身題|That puzzle link is broken · Try a warm-up|リンクが無効です · まずはウォーミングアップ|링크가 잘못됐어요 · 몸풀기 문제부터
觀眾挑戰 · 同一塊，同一局|Viewer challenge · Same piece, same board|視聴者チャレンジ · 同じ盤面、同じブロック|시청자 도전 · 같은 블록, 같은 판
解這一題|Solve it|この一手を解く|이 문제 풀기
第 {0} 局 · {1}|Round {0} · {1}|第{0}ラウンド · {1}|{0}라운드 · {1}
第 {0} 局 · {1} 的關鍵一手|Round {0} · {1}'s key move|第{0}ラウンド · {1}の決め手|{0}라운드 · {1}의 결정적 한 수

輕放|Tap|着地|착지
直落|Drop|落下|낙하
消行|Cleared|列消し|줄 삭제
強消|Big clear|大消し|대량 삭제
抵銷|Block|相殺|방어
頂高|Raised|せり上がり|밀려 올라옴
護盾|Shield|シールド|방패
全清|All clear|全消し|올 클리어
左移|Move left|左へ|왼쪽으로
右移|Move right|右へ|오른쪽으로
順時針旋轉|Rotate clockwise|右回転|시계 방향 회전
下移|Move down|下へ|아래로

軌道交鋒|Orbit Skirmish|軌道の攻防|궤도의 격돌
霓虹起跑|Neon Start|ネオンスタート|네온 스타트
星港漫步|Starport Stroll|星の港さんぽ|별의 항구 산책
最後衝刺|Final Sprint|ラストスパート|마지막 질주
筆墨飛舞|Dancing Ink|舞う筆|춤추는 붓
載入中…|Loading…|読み込み中…|불러오는 중…
配樂未載入，請切換曲目|Music did not load. Try another track|BGMを読み込めません。別の曲を選んでください|음악을 불러오지 못했어요. 다른 곡을 골라 주세요
環境音未載入|Failed|失敗|실패

消 {0} 行|Clear {0}|{0}列消す|{0}줄 삭제
送 {0} 行|Send {0}|{0}列送る|{0}줄 공격
獲勝|Win|勝利|승리
反超 {0}|Comeback {0}|逆転 {0}|역전 {0}
領先 {0}|Lead {0}|リード {0}|선두 {0}
{0} 行|Rows {0}|{0}列|{0}줄
⚠來襲{0}行|⚠ Incoming {0}|⚠来襲{0}列|⚠공격{0}줄
⚠ 即將堆頂|⚠ Near the top|⚠ 天井が近い|⚠ 천장 위험
換 ×1|⇄ ×1|⇄ ×1|⇄ ×1
已換|Used|交換済|교체함
抵銷 {0} 行|Blocked {0}|相殺 {0}列|방어 {0}줄
↑ 頂高 {0} 行|↑ Raised {0}|↑ せり上がり {0}列|↑ 밀림 {0}줄
反超|Comeback|逆転|역전
防守反擊|Counterattack|守って反撃|막고 반격
{0} 連擊|Combo {0}|{0}連鎖|{0}콤보
{0} 行消除|Rows cleared: {0}|{0}列消し|{0}줄 삭제

第 {0} 手|Move {0}|{0}手目|{0}번째 수
堆頂前，再試一次|just before the top, try again|天井に届く前からもう一度|천장에 닿기 전부터 다시
落塊前，再試一次|just before the drop, try again|落とす前からもう一度|놓기 전부터 다시
這一手原本能消 {0} 行|this move could have cleared {0}|この手で{0}列消せた|이 수로 {0}줄을 지울 수 있었어요
這手能省下護盾|this move could have saved your shield|この手ならシールドを残せた|이 수로 방패를 아낄 수 있었어요
這手能避開堆頂|this move could have kept you alive|この手なら天井に届かなかった|이 수로 천장을 피할 수 있었어요
可少堆 {0} 層|your stack could be {0} lower|あと{0}段低くできた|{0}칸 더 낮출 수 있었어요
可少留 {0} 個空洞|holes you could have avoided: {0}|穴を{0}個減らせた|빈틈을 {0}개 줄일 수 있었어요
這手還沒落定|That piece had not landed yet|このブロックはまだ着地していません|이 블록은 아직 내려앉지 않았어요
守住 +{0}|Hold +{0}|耐えろ +{0}|버티기 +{0}
撐過 3 手|Survive 3|3手しのげ|3수 버티기
破灰牆|Break the wall|灰色の壁を崩せ|회색 벽 깨기
補滿一行|Fill a row|一列埋めろ|한 줄 채우기
達成 ✓|Done ✓|達成 ✓|성공 ✓
未達成|Missed|失敗|실패
缺{0}格 · {1}手|Gaps {0} · {1} left|穴{0} · 残{1}手|빈칸{0} · {1}수
下一手|Next move|次の手|다음 수

領先|Lead|リード|선두
受擊|Hit|被弾|피격
連勝|Streak|連勝|연승
再戰|Rematch|再戦|재도전
待命|Ready|待機|대기
專注|Focus|集中|집중
衝刺|Sprint|スパート|질주
進攻|Attack|攻撃|공격
反擊|Counter|反撃|반격
守住|Hold|守った|막았다
警戒|Danger|警戒|위험
勝利|Victory|勝利|승리
落敗|Defeat|敗北|패배
{0}連勝|Streak {0}|{0}連勝|{0}연승
不服！|Not over!|まだまだ！|아직이야!

練習|Training|練習|연습
一般|Normal|ふつう|보통
高手|Expert|達人|고수
雙方同時堆頂|Both topped out together|両者同時に天井へ|둘 다 동시에 천장에 닿았어요
你的方塊堆頂了|Your stack reached the top|あなたのブロックが天井に届いた|내 블록이 천장에 닿았어요
對手堆頂|Your rival topped out|相手が天井に届いた|상대가 천장에 닿았어요
時間到，雙方同分|Time up, scores tied|時間切れ、同点|시간 종료, 동점
時間到，領先 {0} 分|Time up, ahead by {0}|時間切れ、{0}点リード|시간 종료, {0}점 앞섬
時間到，落後 {0} 分|Time up, behind by {0}|時間切れ、{0}点差で負け|시간 종료, {0}점 뒤짐
已達成|Earned|達成済み|달성
最高 {0} 連擊|Best combo {0}|最大 {0}連鎖|최고 {0}콤보
個人新高 {0}|New best {0}|自己ベスト更新 {0}|최고 기록 경신 {0}
最佳 {0}|Best {0}|ベスト {0}|최고 {0}
個人最佳 {0}|Personal best {0}|自己ベスト {0}|내 최고 기록 {0}
你是藍方 · 半速|You are blue · Half speed|あなたは青 · 半分の速さ|나는 파랑 · 절반 속도
你是藍方|You are blue|あなたは青|나는 파랑
前 10 手落得較慢|First 10 pieces fall slower|最初の10手はゆっくり|첫 10수는 천천히
點「放進金框」|Tap “Place it”|「金枠に置く」をタップ|‘금색 칸에 놓기’ 누르기
拼滿一行得分|Fill a row to score|一列埋めると得点|한 줄을 채우면 득점
金框是建議落點|Gold marks a good spot|金枠はおすすめの場所|금색 칸은 추천 자리
疊高時會再出現|It returns if you stack high|高く積むとまた出ます|높이 쌓이면 다시 나와요
操作後開始計時|The clock starts when you move|操作すると開始|움직이면 시간이 시작돼요
點預覽換塊一次|Tap the preview to swap once|プレビューを押すと1回交換|미리보기를 누르면 한 번 교체
護盾 ×1 堆頂救一次|Shield ×1 saves you once|シールド ×1 一度だけ復活|방패 ×1 한 번 살려 줘요
金框提示|Gold guide|金枠ガイド|금색 안내
任一玩家操作後開始計時|The clock starts when either player moves|どちらかが操作すると開始|한 명이 움직이면 시간이 시작돼요
⚠ 來襲 {0} 行 · 這手雙消或連消可抵銷|⚠ Incoming {0} · Clear 2+ or chain now to block|⚠ 来襲{0}列 · 2列消しか連続消しで相殺|⚠ 공격 {0}줄 · 2줄 삭제나 연속 삭제로 방어
雙消或連消自動攻擊|Clear 2+ rows or chain to attack|2列消しか連続消しで自動攻撃|2줄 삭제나 연속 삭제로 자동 공격
正常落速 · 雙消或連消自動攻擊|Normal speed · Clear 2+ or chain to attack|通常の速さ · 2列消しか連続消しで攻撃|보통 속도 · 2줄이나 연속 삭제로 공격
換你放|Your turn|自分で置こう|직접 놓기
消 {0} 行 · 已送 {1} 行|Cleared {0} · Sent {1}|消した列 {0} · 送った列 {1}|삭제 {0}줄 · 공격 {1}줄
跟著金框放，疊高再幫你對準|Follow the gold box. Help returns if you stack high|金枠に合わせよう。高く積むとまた手伝います|금색 칸을 따라 놓으세요. 높아지면 다시 도와줘요
先對準，再按「直落」|Line up, then press “Drop”|合わせてから「落下」|맞춘 다음 ‘낙하’ 누르기
已對準，按「直落」|Lined up. Press “Drop”|ぴったり。「落下」を押そう|맞았어요. ‘낙하’를 누르세요
連點到首消，每次放一塊|Keep tapping until your first clear|最初の列が消えるまでタップ|첫 줄이 지워질 때까지 누르세요
第 {0}/10 手|Move {0}/10|{0}/10手目|{0}/10수
疊高了 · 金框提示|Stack is high · Gold guide|高くなった · 金枠ガイド|높아졌어요 · 금색 안내
可消 {0} 行|clears {0}|{0}列消せる|{0}줄 삭제 가능
回到第 {0} 手|Back to move {0}|{0}手目に戻った|{0}번째 수로
操作後繼續|Move to continue|操作すると再開|움직이면 이어져요

已選 {0}|You picked {0}|{0}を選択|{0} 선택
猜誰贏？ {0} 秒|Who wins? {0} s|勝つのは？ {0}秒|누가 이길까? {0}초
本局已封盤|Picks closed|受付終了|선택 마감
連中 {0}|Streak {0}|連続的中 {0}|연속 적중 {0}
練習 · 有提示|Training · Hints|練習 · ガイド付き|연습 · 힌트
練習 · 提示開|Training · Hints on|練習 · ガイド オン|연습 · 힌트 켬
練習 · 提示關|Training · Hints off|練習 · ガイド オフ|연습 · 힌트 끔
切換提示 · G|Toggle hints · G|ガイド切替 · G|힌트 켜고 끄기 · G
暫停後可換難度重開|Pause to change difficulty and restart|一時停止すると難易度を変えてやり直せます|일시 정지하면 난이도를 바꿔 다시 시작할 수 있어요
切換難度會重開|Changing difficulty restarts the round|難易度を変えるとやり直しになります|난이도를 바꾸면 다시 시작해요
開戰！|Fight!|開戦！|시작!
精彩回放|Replay|リプレイ|다시 보기
即將回放|Replay soon|まもなくリプレイ|곧 다시 보기
發送行數|Rows sent|送った列|보낸 줄
最高連擊|Best combo|最大連鎖|최고 콤보
暫停中 · P 繼續|Paused · P to resume|一時停止中 · P で再開|일시 정지 · P로 계속
輕點旋轉 · 左右拖曳移動 · 下滑直落|Tap to rotate · Drag sideways to move · Swipe down to drop|タップで回転 · 左右ドラッグで移動 · 下スワイプで落下|탭하면 회전 · 좌우로 끌면 이동 · 아래로 밀면 낙하
1P A D 移動 W 旋轉 S 快落 空白鍵直落 Q 換塊|1P: A D move, W rotate, S down, Space drop, Q swap|1P：A D 移動、W 回転、S 早く下へ、スペース 落下、Q 交換|1P: A D 이동, W 회전, S 빠르게, 스페이스 낙하, Q 교체
2P ← → 移動 ↑ 旋轉 ↓ 快落 Enter 直落 / 換塊|2P: ← → move, ↑ rotate, ↓ down, Enter drop, / swap|2P：← → 移動、↑ 回転、↓ 早く下へ、Enter 落下、/ 交換|2P: ← → 이동, ↑ 회전, ↓ 빠르게, Enter 낙하, / 교체
60 秒搶分 · 連消可攻擊或抵銷 · 堆頂即敗 · H 隱藏介面|60-second score race · Chain clears attack or block · Top out and you lose · H hides the UI|60秒の得点勝負 · 連続消しで攻撃か相殺 · 天井に届くと負け · H で表示を隠す|60초 점수 대결 · 연속 삭제로 공격하거나 방어 · 천장에 닿으면 패배 · H로 메뉴 숨기기
← → 移動 ↑ 旋轉 ↓ 快落|← → move, ↑ rotate, ↓ down|← → 移動　↑ 回転　↓ 早く下へ|← → 이동　↑ 회전　↓ 빠르게
空白鍵直落|Space to drop|スペースで落下|스페이스로 낙하
Q 換塊|Q to swap|Q で交換|Q로 교체
60 秒結束時高分勝 · 誰先堆頂誰輸|Highest score after 60 s wins · First to top out loses|60秒後に得点の高い方が勝ち · 先に天井に届くと負け|60초 뒤 점수가 높으면 승리 · 먼저 천장에 닿으면 패배
全清棋盤 +{0} 分、多送 {1} 行|Empty the board: +{0} points, {1} extra rows sent|全消しで +{0}点、さらに{1}列送る|판을 모두 비우면 +{0}점, {1}줄 추가 공격
三星目標 消 {0} 行 · 送 {1} 行 · 獲勝|Three stars: clear {0} · send {1} · win|三つ星の目標：{0}列消す · {1}列送る · 勝つ|별 셋 목표: {0}줄 삭제 · {1}줄 공격 · 승리
抵銷 {0}|Blocked {0}|相殺 {0}|방어 {0}
攻擊 {0}|Sent {0}|攻撃 {0}|공격 {0}
護盾發動！清空下半場|Shield! Bottom half cleared|シールド発動！ 下半分を一掃|방패 발동! 아래 절반을 비웠어요
全清！ +{0}|All clear! +{0}|全消し！ +{0}|올 클리어! +{0}
預測成功！|You called it!|予想的中！|예측 성공!
下局再猜|Guess again next round|次のラウンドでまた予想|다음 라운드에 다시
同時堆頂|Both topped out|同時に天井|동시에 천장
{0} 堆頂|{0} topped out|{0}が天井に到達|{0} 천장 도달
時間到|Time up|時間切れ|시간 종료
平手！|Draw!|引き分け！|무승부!
{0} 勝出！|{0} wins!|{0}の勝ち！|{0} 승리!
你贏了！|You win!|あなたの勝ち！|이겼어요!
電腦勝出|CPU wins|CPUの勝ち|CPU 승리
回到這手|Retry move|この手に戻る|이 수부터
下一局|Next round|次のラウンド|다음 라운드
同牌重試|Same pieces|同じ順で再戦|같은 블록으로
同形，保留換塊|Same shape. Swap kept|同じ形。交換は残ります|같은 모양이에요. 교체는 남아요
空間不足，保留換塊|No room. Swap kept|場所が足りません。交換は残ります|자리가 없어요. 교체는 남아요
已交換 · 原塊排下一手|Swapped · The old piece is next|交換 · 元のブロックは次に出ます|교체했어요 · 원래 블록은 다음에 나와요
消{0}|Cleared {0}|消し{0}|삭제 {0}
守{0}|Blocked {0}|守り{0}|방어 {0}
攻{0}|Sent {0}|攻め{0}|공격 {0}
護盾 ×1|Shield ×1|シールド ×1|방패 ×1
護盾已用|Shield used|シールド使用済|방패 사용함

加油！|Go for it!|がんばれ！|힘내라!
加油|Go go!|がんばれ！|힘내!
加油加油|Go go go!|がんばれがんばれ！|힘내 힘내!
再加油|Keep going!|もうひと息！|조금만 더!
上吧|Let's go!|行くぞ！|가자!
來吧|Come on!|さあ来い！|덤벼!
快上|Get in there!|今だ行け！|어서 가!
快來|Bring it on!|かかってこい！|어서 와!
好好拚|Dig in!|粘れ！|끝까지 해 봐!
來一手|Nice move now!|一手見せろ！|한 수 보여 줘!
全力衝|Full speed!|全力全開！|전력 질주!
全力出手|All out!|全力で行け！|전력을 다해!
全力拚|Give it all!|全力勝負！|온 힘을 다해!
快出手|Strike now!|攻めろ！|지금이야!
大力出手|Hit hard!|強く打て！|세게 가!
加分|Rack 'em up!|点を取れ！|점수 따자!
再來|Once more!|もう一丁！|한 판 더!
再一次|One more time!|もう一回！|한 번 더!
小心|Watch out!|気をつけろ！|조심해!
拚到底|To the end!|最後まで！|끝까지!
我能行|I've got this!|やれるぞ！|할 수 있어!
衝|Go!|行け！|돌진!
最後衝|Final push!|ラストスパート！|마지막 질주!
太漂亮|Beautiful!|お見事！|정말 멋져!
好漂亮|So smooth!|きれい！|멋지다!
漂亮|Nice!|ナイス！|좋아!
爆發|Boom!|大爆発！|폭발!
連擊|Combo!|連鎖！|콤보!
`;
export const keep = [];
export const hanOk = [];
const { tr: look, localize } = translator(table);
export { localize };

// Chinese must keep its line breaks and wide spaces, which the table collapses.
const plain = (text, ...values) =>
  typeof text === 'string'
    ? text.replace(/\{(\d+)\}/g, (all, i) => (i in values ? values[i] : all))
    : text.reduce((all, part, i) => all + values[i - 1] + part);
export const tr = locale === 'zh-TW' ? plain : look;
