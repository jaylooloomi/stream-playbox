import { translator } from "../i18n/tr";

// Coming last is the joke: the "winner" of the draw is whoever finishes last.
export const table = String.raw`
聊天室挺 {0}！|Chat backs {0}!|チャットは {0} 推し！|채팅의 선택은 {0}!
接聊天室|Connect chat|チャット接続|채팅 연결
中斷聊天室|Disconnect chat|チャット切断|채팅 끊기
聊天室已連線|Chat connected|チャット接続中|채팅 연결됨
聊天室連線中…|Connecting to chat…|チャットに接続中…|채팅 연결 중…
聊天室斷線，重試中…|Chat lost. Retrying…|チャット切断。再接続中…|채팅 끊김. 다시 연결 중…
請輸入 Twitch 頻道名稱|Enter a Twitch channel name|Twitchチャンネル名を入力|Twitch 채널 이름을 입력하세요
Twitch 頻道名稱|Twitch channel name|Twitchチャンネル名|Twitch 채널 이름
回大廳|Lobby|ロビー|로비
潮風滑車 · Coast Rush|Coast Rush|潮風カート · Coast Rush|해안 루지 · Coast Rush
正在準備賽道…|Preparing the track…|コースを準備中…|코스를 준비하는 중…
重新載入|Reload|再読み込み|새로고침
回遊戲大廳|Back to the lobby|ロビーに戻る|로비로 돌아가기
畫面暫時中斷，已暫停比賽。等待顯示恢復中…|The display was interrupted and the race is paused. Waiting for it to recover…|画面が一時中断したため、レースを停止しました。表示の復帰を待っています…|화면이 잠시 끊겨 경주를 멈췄어요. 화면이 돌아오기를 기다리는 중…
暫停|Pause|一時停止|일시정지
繼續|Resume|再開|계속
換賽道|New track|コース変更|코스 변경
領先車賽道進度|Leader's progress|先頭車の進み具合|선두 차량 진행도
賽事設定|Settings|レース設定|경주 설정
完成設定|Done|設定を閉じる|설정 완료
末位中籤|Last gets picked|ビリが貧乏くじ|꼴찌가 당첨
賽事已暫停|Race paused|レース一時停止中|경주 일시정지
紅隊|Red|赤チーム|레드팀
藍隊|Blue|青チーム|블루팀
黃隊|Yellow|黄チーム|옐로팀
紅隊車手|Red rider|赤チームの選手|레드팀 선수
藍隊車手|Blue rider|青チームの選手|블루팀 선수
黃隊車手|Yellow rider|黄チームの選手|옐로팀 선수
紅|Red|赤|레드
藍|Blue|青|블루
黃|Yellow|黄|옐로
複製賽道連結|Copy track link|コースのリンクをコピー|코스 링크 복사
複製賽道碼|Copy track code|コースコードをコピー|코스 코드 복사
複製 R{0} 賽道|Copy R{0} track|R{0}のコースをコピー|R{0} 코스 복사
已複製賽道|Track copied|コースをコピーしました|코스 복사됨
複製賽道（不含車手名稱與操控紀錄）|Copy this track (without rider names or driving input)|コースをコピー（選手名と操作記録は含みません）|코스 복사 (선수 이름과 조작 기록 제외)
切換流暢模式|Switch to smooth mode|なめらか優先に切替|부드러운 모드로 전환
切換{0}|Switch to {0}|{0}に切替|{0}로 전환
標準畫質|standard quality|標準画質|표준 화질 모드
流暢模式|smooth mode|なめらか優先|부드러운 모드
切換至{0}將重新載入目前賽道，重設車手名稱、音量、連勝和試玩記錄。繼續嗎？|Switching to {0} reloads this track and resets rider names, volume, streaks and playtest counts. Continue?|{0}に切り替えると今のコースを読み込み直し、選手名、音量、連勝、試遊記録がリセットされます。続けますか？|{0}로 바꾸면 현재 코스를 다시 불러오고 선수 이름, 음량, 연승, 시험 플레이 기록이 초기화돼요. 계속할까요?
輸入賽道碼|Enter track code|コースコードを入力|코스 코드 입력
貼上賽道碼，例如 ?v=3&course=13042|Paste a track code, such as ?v=3&course=13042|コースコードを貼り付けてください（例：?v=3&course=13042）|코스 코드를 붙여 넣으세요. 예: ?v=3&course=13042
請貼上完整的賽道碼|Please paste the full track code|コースコードをすべて貼り付けてください|코스 코드를 전부 붙여 넣어 주세요
開始試玩記錄|Start playtest log|試遊の記録を始める|시험 플레이 기록 시작
查看試玩記錄|View playtest log|試遊の記録を見る|시험 플레이 기록 보기
從本賽道重新出發，僅在本頁計數完賽、重播、接手和開局方式。沒有姓名，不上傳。重新整理會清除。開始記錄？|This restarts the track and counts finishes, replays, takeovers and how rounds begin, on this page only. No names, no uploads, and a refresh clears it. Start logging?|このコースを最初から始め、完走・リプレイ・手動運転・開始方法の回数をこのページだけで数えます。名前は含まず、送信もしません。再読み込みで消えます。記録を始めますか？|이 코스를 다시 시작하고 완주, 다시 보기, 직접 운전, 시작 방식의 횟수를 이 페이지에서만 세요. 이름은 없고 전송하지 않으며 새로고침하면 지워져요. 기록을 시작할까요?
完賽 {0} 局|Races finished: {0}|完走：{0}回|완주: {0}판
主動重玩 {0} 次（再戰 {1}、下一局 {2}）|Replayed by choice: {0} (rematch {1}, next race {2})|自分で続けた回数：{0}回（再戦{1}、次のレース{2}）|직접 다시 시작: {0}번 (재대결 {1}, 다음 판 {2})
自動出發 {0} 次、換賽道 {1} 次|Auto-starts: {0}, new tracks: {1}|自動スタート：{0}回、コース変更：{1}回|자동 출발: {0}번, 코스 변경: {1}번
重播 {0} 次、接手駕駛 {1} 次|Finish replays: {0}, takeovers: {1}|リプレイ：{0}回、手動運転：{1}回|다시 보기: {0}번, 직접 운전: {1}번
確定會結束並清除記錄，取消可繼續記錄。|OK ends and clears the log. Cancel keeps it running.|OKで記録を終了して消去します。キャンセルすると記録を続けます。|확인을 누르면 기록을 끝내고 지워요. 취소하면 계속 기록해요.

預測本局冠軍|Predict the winner|優勝を予想|우승자 예측
挺誰奪冠？|Who will win?|優勝は誰？|누가 우승할까요?
墊底就中籤|Last gets picked|ビリは貧乏くじ|꼴찌는 당첨
聊天室喊 紅／藍／黃|Chat, call it: Red / Blue / Yellow|チャットで 赤／青／黄 とコール|채팅으로 레드 / 블루 / 옐로를 외쳐요
{0} 秒|{0} s|{0}秒|{0}초
+{0} 秒|+{0} s|+{0}秒|+{0}초
牛角|Horns|牛角|뿔
鯊鰭|Fin|サメ|상어
貓耳|Ears|猫耳|냥이
天生不服輸|Gutsy|負けず嫌い|승부욕
耍帥第一名|Too cool|カッコつけ|폼생폼사
慢熱愛撒嬌|Cuddly|甘えんぼ|애교쟁이
連 {0} 局安全|Safe run: {0}|{0}回連続セーフ|{0}판 연속 안전
中籤 {0} 次|Picked: {0}|貧乏くじ{0}回|당첨 {0}번
★ 支持 {0}|★ Backing {0}|★ {0}を応援|★ {0} 응원
主播挺 {0}！|Host is on {0}!|配信者は{0}推し！|진행자는 {0} 편!
最後一名＝中籤|Last place = picked|ビリ＝貧乏くじ|꼴찌 = 당첨
「{0}」|“{0}”|「{0}」|“{0}”
才不認輸！|I'm not done yet!|まだ負けてない！|아직 안 졌거든!
方向盤在搞鬼！|The wheel's haunted!|ハンドルのせいだ！|핸들이 이상해!
好啦我抽…|Fine, pick me…|はいはい、引くよ…|알았어, 내가 할게…
這、這是戰術…|Th-this is tactics…|さ、作戦だから…|이, 이건 작전이야…
我在等背光|Waiting for my light|逆光待ちなんだ|역광 기다리는 중
別拍這段|Don't film this|ここは撮らないで|이건 찍지 마
等等我啦～|Wait for me~|待ってよ～|같이 가~
剛剛有魚嘛|But I saw a fish|お魚がいたんだもん|아까 물고기가 있었단 말이야
喵嗚嗚嗚|Meowww…|にゃううう|야오오옹
牛勁大爆發！|Full bull power!|牛パワー全開！|황소 힘 대폭발!
帥就一個字|Cool. That's all.|カッコよさ、それだけ|한마디로 멋짐
今晚吃罐罐！|Fancy cat food tonight!|今夜は猫缶だ！|오늘 밤은 캔 파티!

晴海|Sunny Bay|晴れの海|맑은 바다
夕照|Sunset|夕焼け|노을
雪林|Snow Pines|雪の森|눈꽃 숲
接手駕駛|Drive|自分で運転|직접 운전
交回自駕|Autopilot|自動運転へ|자동 운전
追車視角|Chase cam|追走視点|추격 시점
轉播視角|TV cam|中継視点|중계 시점
第一人稱|Rider cam|選手視点|1인칭
開聲音|Unmute|音を出す|소리 켜기
關聲音|Mute|音を消す|소리 끄기
重試音效|Retry sound|音を再試行|소리 재시도
選曲與音量|Music and volume|選曲と音量|음악과 음량
向左轉|Steer left|左へ|왼쪽으로
向右轉|Steer right|右へ|오른쪽으로
煞車|Brake|ブレーキ|브레이크
潮風電台|Coast Radio|潮風ラジオ|바닷바람 라디오
關閉音量面板|Close volume panel|音量パネルを閉じる|음량 창 닫기
本局配樂|Race music|レースの曲|이번 판 음악
每局自動換曲|New song each race|毎レース曲を変える|판마다 곡 바꾸기
配樂|Music|音楽|음악
海浪與微風|Waves & breeze|波とそよ風|파도와 산들바람
行車音效|Cart sounds|走行音|주행음
夕照巡航|Sunset Cruise|夕焼けクルーズ|노을 크루즈
合成器浪潮|Synthwave|シンセウェーブ|신스웨이브
浪花公路|Surf Highway|波しぶきハイウェイ|물보라 하이웨이
衝浪搖滾|Surf rock|サーフロック|서프 록
逆風超車|Headwind Overtake|向かい風の追い越し|맞바람 추월
鼓打貝斯|Drum and bass|ドラムンベース|드럼 앤 베이스
彎道派對|Hairpin Party|カーブのパーティー|커브 파티
爵士放克|Jazz funk|ジャズファンク|재즈 펑크
雪嶺決戰|Snow Ridge Showdown|雪嶺の決戦|설산 결전
管弦電音|Orchestral electronic|オーケストラEDM|오케스트라 일렉트로닉
海岸環境聲載入失敗|Couldn't load the coast sounds|海辺の環境音を読み込めませんでした|해안 배경음을 불러오지 못했어요
配樂載入失敗，請重新選曲|Couldn't load the music. Pick a song again|曲を読み込めませんでした。もう一度選んでください|음악을 불러오지 못했어요. 곡을 다시 골라 주세요

⚡ 精準加速！|⚡ Perfect boost!|⚡ ジャスト加速！|⚡ 정확한 가속!
⚡ 加速！|⚡ Boost!|⚡ 加速！|⚡ 가속!
穩定加速|Steady boost|安定加速|안정 가속
偏離加速帶|Missed the boost strip|加速帯を外した|가속 구간을 벗어났어요
碰到路錐！|Hit a cone!|コーンに接触！|라바콘에 부딪혔어요!
高速線 · 對準窄條紋|Fast line · Aim for the narrow stripes|高速ルート · 細いしま模様を狙おう|고속 길 · 좁은 줄무늬를 노리세요
穩定線 · 通過寬帶加速|Safe line · Cross the wide strip to boost|安定ルート · 広い帯を通って加速|안정 길 · 넓은 띠를 지나 가속하세요
︽高速|︽Fast|︽高速|︽고속
◇穩定|◇Safe|◇安定|◇안정
{0} 搶下領先！|{0} takes the lead!|{0}がトップに！|{0} 선두 탈환!
尾流衝刺！|Draft boost!|スリップ加速！|슬립스트림 질주!
左右移出加速 {0}s|Pull out to boost {0}s|横に出て加速 {0}s|옆으로 빠져 가속 {0}s
尾流就緒 {0}s|Draft ready {0}s|スリップ準備OK {0}s|슬립스트림 준비 {0}s
尾流 {0}%|Draft {0}%|スリップ {0}%|슬립스트림 {0}%
{0} 危險！|{0} in danger!|{0}がピンチ！|{0} 위험!
中籤換人！{0}墊底|New last place! It's {0}|ビリ交代！{0}が最下位|꼴찌 교체! 이번엔 {0}
{0} 奪冠！|{0} wins!|{0}が優勝！|{0} 우승!
{0} 慌了！|{0} is panicking!|{0}があせりだした！|{0} 당황했다!
{0} 放棄治療|{0} has given up|{0}はもうあきらめ顔|{0} 자포자기
{0}墊底|{0} is last|{0}がビリ|{0} 꼴찌
{0}墊底 · 差 {1} m|{0} is last · {1} m back|{0}がビリ · {1} m差|{0} 꼴찌 · {1} m 차
離安全 {0} m|{0} m to safety|セーフまで{0} m|안전까지 {0} m
剩{0} m|{0} m left|残り{0} m|{0} m 남음
領先|Leading|トップ|선두
冠軍|Winner|優勝|우승
即將衝線|At the line|ゴール目前|골인 직전
並駕齊驅|Level|横並び|나란히
尾車剩 {0} m|Last: {0} m left|ビリ 残り{0} m|꼴찌 {0} m 남음
全員完賽|All finished|全員ゴール|모두 완주
末位追蹤|Following last|最後尾を追跡|꼴찌 추적
中籤倒數 · {0} 還有 {1} m|Nearly picked · {0} has {1} m to go|まもなく決定 · {0}は残り{1} m|당첨 임박 · {0} {1} m 남음
{0} · 相差 {1} m|{0} · {1} m apart|{0} · {1} m差|{0} · {1} m 차이
並肩決勝|Side by side|横並びの決着|나란히 승부
緊咬不放|Neck and neck|食らいつく|바짝 추격
追趕中|Chasing|追い上げ中|추격 중
{0} 獨自墊底|{0} alone in last|{0}がひとり最下位|{0} 홀로 꼴찌
冠軍之爭 {0} m · {1}落單|Fight for first: {0} m · {1} left behind|優勝争い {0} m差 · {1}は置き去り|우승 다툼 {0} m · {1} 뒤처짐
定格|Freeze-frame|静止画|정지 화면
最後一名抽中|Last one gets picked|最下位に決定|꼴찌가 당첨

抽中 {0}|{0} gets picked|貧乏くじは{0}|{0} 당첨
本局中籤|This race's pick|今回の貧乏くじ|이번 판 당첨
同時衝線 · 依賽序判定|Dead heat · Decided by lane order|同時ゴール · 並び順で判定|동시 골인 · 출발 순서로 판정
落後第二名 {0} 秒|{0} s behind second|2位と{0}秒差|2위와 {0}초 차
落後第二名 不足 0.001 秒|Under 0.001 s behind second|2位と0.001秒未満の差|2위와 0.001초 미만 차이
照片判定… 誰中籤？|Photo finish… Who's last?|写真判定… ビリは誰？|사진 판정… 꼴찌는 누구?
照片判定！|Photo finish!|写真判定！|사진 판정!
照片判定！只差 {0} 公分|Photo finish! Just {0} cm|写真判定！わずか{0} cm|사진 판정! 겨우 {0} cm 차
猜中冠軍！|You called the winner!|優勝を的中！|우승자 적중!
連中 {0} 局|Streak: {0}|{0}連続的中|{0}판 연속 적중
獲第 {0} 名|placed #{0}|{0}位|{0}위
· 主播翻車！|· Host wipeout!|· 配信者、大外れ！|· 진행자 망했다!
· 逃過一劫！|· Lucky escape!|· 命拾い！|· 위기 탈출!
逃過一劫|Safe!|命拾い|살았다
衝線重播|Finish replay|ゴールをもう一度|골인 다시 보기
再戰同場|Rematch|同じコースで再戦|재대결
下一局|Next race|次のレース|다음 판
複製賽道|Copy track|コースをコピー|코스 복사
下一局 · {0}|Next · {0}|次は {0}|다음 판 · {0}
換誰墊底？|Who's last next?|次のビリは誰？|다음 꼴찌는?
{0} 連 {1} 抽，能脫身嗎？|{0}: picked {1} in a row. Any escape?|{0}は{1}連続。抜け出せる？|{0} {1}연속 당첨, 벗어날까요?
{0} 會連兩抽嗎？|{0} twice in a row?|{0}、2連続もある？|{0} 두 번 연속일까요?
{0} 能復仇嗎？|Can {0} bounce back?|{0}はリベンジできる？|{0} 설욕할 수 있을까요?
中籤 {0}|Picked {0}|貧乏くじ {0}|당첨 {0}
自動出發已暫停|Auto-start paused|自動スタート停止中|자동 출발 일시정지
{0} 秒後自動出發|Starting in {0} s|{0}秒後に自動スタート|{0}초 뒤 자동 출발
等待取樣|Waiting for samples|計測待ち|측정 대기 중
{0} FPS · P95 {1} ms · 停頓 {2}|{0} FPS · P95 {1} ms · Stalls {2}|{0} FPS · P95 {1} ms · 停止 {2}|{0} FPS · P95 {1} ms · 멈춤 {2}
`;
// 聊天室押隊認的字，是比對用，不顯示在畫面上
export const keep: string[] = ['红', '红队', '蓝', '蓝队', '黄', '黄队', '紅', '藍', '黃', '紅隊', '藍隊', '黃隊', '赤', '青'];
export const hanOk: string[] = [];
export const { tr, localize } = translator(table);
