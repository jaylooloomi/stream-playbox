import { translator } from './tr.js';

// The game code in games/serpent-apex/src imports this file; its build is ../index.html.
export const table = String.raw`
◂ 回大廳|◂ Lobby|◂ ロビー|◂ 로비
SERPENT // APEX · 極致 3D 雙人貪食蛇|SERPENT // APEX · 3D snake duel|SERPENT // APEX · 3D対戦スネーク|SERPENT // APEX · 2인 3D 스네이크
分數|Score|スコア|점수
最高|Best|ベスト|최고
P1 超頻|P1 boost|P1 ブースト|P1 부스트
⚔ 刀光|⚔ Blade|⚔ ブレード|⚔ 검광
就緒 ×1|Ready ×1|準備OK ×1|준비 ×1
就緒 ×{0}|Ready ×{0}|準備OK ×{0}|준비 ×{0}
發動 {0}s|Active {0}s|発動中 {0}s|발동 {0}s
已使用|Used|使用済み|사용함
連擊|Combo|コンボ|콤보
長度|Length|長さ|길이
速度|Speed|速度|속도
剩餘|Left|残り|남음
剩餘時間|Time left|残り時間|남은 시간
對決|VS|VS|VS
食物|Food|エサ|먹이
P2 分數|P2 score|P2 スコア|P2 점수
P2 超頻|P2 boost|P2 ブースト|P2 부스트
空白鍵|Space|スペース|스페이스
空白|Space|スペース|스페이스
超頻|Boost|ブースト|부스트
視角|View|視点|시점
視角 (C)|View (C)|視点 (C)|시점 (C)
音效 (M)|Sound (M)|サウンド (M)|소리 (M)
暫停|Pause|一時停止|일시정지
暫停 (P / Esc)|Pause (P / Esc)|一時停止 (P / Esc)|일시정지 (P / Esc)
轉向|Steer|移動|방향 전환
🌀 翻桌旋轉 180°！|🌀 Table spin 180°!|🌀 盤面回転 180°！|🌀 판 회전 180°!
方向已反轉 · 準備接管 0.5s|Directions flipped · Get ready 0.5s|向きが変わった · 準備 0.5s|방향이 바뀌었어요 · 준비 0.5s
即時 3D 街機引擎|Real-time 3D arcade|リアルタイム3Dアーケード|실시간 3D 아케이드
支援單人、1P 對戰電腦（三階 AI）與雙人同螢幕 · 90 秒搶分＋「⚔ 刀光」斷尾翻盤！|Play solo, face the AI at three levels, or duel on one screen · Score big in 90 seconds, and slice tails with your ⚔ Blade to turn it around!|1人プレイ、3段階のCPU戦、1画面2人対戦 · 90秒のスコア勝負！「⚔ ブレード」で尻尾を斬って大逆転！|솔로, 3단계 컴퓨터 대전, 한 화면 2인 대결 · 90초 점수 승부! 「⚔ 검광」으로 꼬리를 잘라 역전하세요!
對戰模式|Players|プレイ人数|플레이 방식
單人 / 電腦 / 雙人|Solo / AI / Duel|1人 / CPU / 2人|솔로 / 컴퓨터 / 2인
電腦難度|AI level|CPUの強さ|컴퓨터 난이도
AI 強度|Strength|AIレベル|AI 수준
場域模式|Arena|フィールド|경기장
規則|Rules|ルール|규칙
強度|Pace|ペース|강도
畫質|Quality|画質|화질
渲染|Rendering|描画|렌더링
開始對戰|Start match|対戦スタート|대결 시작
⚔ 刀光破障|⚔ Blade: smash crystals|⚔ ブレードで障害破壊|⚔ 검광으로 장애물 파괴
視角 / 暫停|View / Pause|視点 / 一時停止|시점 / 일시정지
P1 · 青色|P1 · Cyan|P1 · シアン|P1 · 청록
P2 · 洋紅|P2 · Magenta|P2 · マゼンタ|P2 · 자홍
轉向 / 超頻 / ⚔ 刀光|Steer / Boost / ⚔ Blade|移動 / ブースト / ⚔ ブレード|이동 / 부스트 / ⚔ 검광
轉向 / 超頻 / ⚔ 刀光 (或 Enter)|Steer / Boost / ⚔ Blade (or Enter)|移動 / ブースト / ⚔ ブレード (Enterも可)|이동 / 부스트 / ⚔ 검광 (또는 Enter)
模擬已暫停|Simulation paused|シミュレーション停止中|시뮬레이션 정지됨
遊戲暫停|Paused|一時停止|일시정지
能量已封存，隨時重返戰場。|Energy stored. Jump back in any time.|エネルギーは保存済み。いつでも戦場へ戻れます。|에너지를 저장해 두었어요. 언제든 돌아오세요.
繼續遊戲|Resume|ゲームに戻る|계속하기
重新開始|Restart|やり直す|다시 시작
返回主選單|Main menu|メインメニュー|메인 메뉴
90 秒對戰結束 ·|90-second match over ·|90秒の対戦終了 ·|90초 대결 종료 ·
分數決勝|Highest score wins|スコア勝負|점수 승부
對戰結束|Match over|対戦終了|대결 종료
刷新最高紀錄|New high score|ハイスコア更新|최고 기록 경신
最高連擊|Max combo|最大コンボ|최고 콤보
用時|Time|タイム|시간
最高分|Best|ハイスコア|최고 점수
P1 獲勝|P1 wins|P1の勝ち|P1 승리
{0} 獲勝|{0} wins|{0}の勝ち|{0} 승리
平手|Draw|引き分け|무승부
P1 長度|P1 length|P1の長さ|P1 길이
P2 長度|P2 length|P2の長さ|P2 길이
碰撞次數|Crashes|クラッシュ|충돌
再來一局|Play again|もう一度|한 판 더
1P · 單人|1P · Solo|1P · ひとりで|1P · 솔로
單人限時衝分 · 突破自己的極限|Solo score attack · Push past your limits|1人でスコアアタック · 自分の限界を超えろ|혼자 하는 점수 도전 · 한계를 넘어 보세요
1P vs 電腦|1P vs AI|1P vs CPU|1P vs 컴퓨터
單人挑戰 AI 電腦蛇 · 可選簡單／中等／困難，支援 WASD 或方向鍵|Take on an AI snake · Easy, Medium or Hard, with WASD or arrow keys|CPUのヘビに挑戦 · かんたん／ふつう／むずかしい、WASDか矢印キーで操作|컴퓨터 뱀에 도전 · 쉬움/보통/어려움, WASD나 방향키로 조작
2P · 雙人對戰|2P · Duel|2P · 対戦|2P · 대결
同畫面雙人搶吃搶分 · 90 秒後分數高者獲勝，可平手|Two players, one screen · Highest score after 90 seconds wins, draws allowed|1画面で2人がエサを奪い合い · 90秒後にスコアが高いほうの勝ち、引き分けあり|한 화면에서 둘이 먹이 쟁탈전 · 90초 뒤 점수가 높은 쪽이 승리, 무승부 가능
實心邊界 · 純粹反射神經|Solid walls · Pure reflexes|壁あり · 反射神経の勝負|단단한 벽 · 순수한 반사 신경
穿越邊界 · 流動走位|Wrap-around edges · Keep flowing|端から端へワープ · 流れるように進め|벽을 통과해 반대편으로 · 유연한 움직임
無水晶障礙 · 自在奔馳|No crystals · Roam free|クリスタル障害なし · 自由に走ろう|크리스털 장애물 없음 · 자유롭게 질주
簡單|Easy|かんたん|쉬움
中等|Medium|ふつう|보통
困難|Hard|むずかしい|어려움
輕鬆練手 · 偶爾走神，適合新手熟悉節奏|Easy warm-up · Its mind wanders now and then. Great for beginners|気軽に練習 · たまにぼんやりするので初心者向け|가볍게 연습 · 가끔 한눈을 팔아 초보자에게 좋아요
均衡對戰 · 主動搶高分球、懂得閃避與適時開刀光|Even match · Chases big orbs, dodges well and times its Blade|互角の勝負 · 高得点オーブを狙い、よけて、ここぞでブレード|팽팽한 승부 · 고득점 구슬을 노리고, 피하고, 알맞게 검광을 써요
大師級 AI · 空間預判避死路、精準加速搶球與刀光腰斬|Master AI · Reads dead ends, boosts for orbs with precision and cuts you in half|達人AI · 行き止まりを読み、正確な加速でオーブを奪い、ブレードで一刀両断|고수 AI · 막다른 길을 예측하고, 정확히 가속해 구슬을 빼앗고, 검광으로 두 동강 내요
經典|Classic|クラシック|클래식
穿越|Wrap|ワープ|통과
禪境|Zen|禅|젠
悠閒|Chill|のんびり|느긋
標準|Standard|標準|표준
極限|Apex|極限|극한
極致|Ultra|最高|최상
高|High|高|높음
中|Medium|中|중간
流暢|Smooth|軽快|부드럽게
AI·{0}|AI · {0}|CPU·{0}|AI·{0}
電腦（{0}）分數|AI ({0}) score|CPU（{0}）スコア|컴퓨터({0}) 점수
電腦超頻|AI boost|CPU ブースト|컴퓨터 부스트
⚔ 電腦刀光|⚔ AI Blade|⚔ ブレード|⚔ 컴퓨터 검광
電腦 · {0}|AI · {0}|CPU · {0}|컴퓨터 · {0}
電腦長度|AI length|CPUの長さ|컴퓨터 길이
電腦 · {0} AI|AI · {0}|CPU · {0}|컴퓨터 · {0} AI
自動操控洋紅蛇搶分與施放刀光 · P1 亦可用方向鍵與空白鍵|Drives the magenta snake and its Blade · P1 can use arrow keys and Space too|マゼンタのヘビとブレードを自動操作 · P1は矢印キーとスペースも使えます|자홍 뱀과 검광을 자동 조작 · P1은 방향키와 스페이스도 쓸 수 있어요
WASD / ↑↓←→ · SHIFT / 空白 加速 ·|WASD / ↑↓←→ · SHIFT / Space boost ·|WASD / ↑↓←→ · SHIFT / スペース 加速 ·|WASD / ↑↓←→ · SHIFT / 스페이스 가속 ·
WASD · SHIFT 加速 ·|WASD · SHIFT boost ·|WASD · SHIFT 加速 ·|WASD · SHIFT 가속 ·
方向鍵 · 空白 加速 ·|Arrows · Space boost ·|矢印キー · スペース 加速 ·|방향키 · 스페이스 가속 ·
⚔刀光|⚔ Blade|⚔ブレード|⚔검광
電腦 ({0})|AI ({0})|CPU ({0})|컴퓨터 ({0})
AI 對戰中|AI match|CPU戦|컴퓨터 대전 중
開始！|GO!|スタート！|시작!
電腦（{0}）|AI ({0})|CPU（{0}）|컴퓨터({0})
人機對戰結束|Match vs AI over|CPU戦終了|컴퓨터 대전 종료
90 秒分數決勝|Highest score in 90 seconds wins|90秒スコア勝負|90초 점수 승부
時間到|Time's up|タイムアップ|시간 종료
90 秒衝分結算|90-second score attack|90秒スコアアタック結果|90초 점수 도전 결과
效能自動調整 · {0}|Performance adjusted · {0}|画質を自動調整 · {0}|성능 자동 조정 · {0}
視角 · 2.5D 立體|View · 2.5D|視点 · 2.5D|시점 · 2.5D
視角 · 俯視|View · Top|視点 · 真上|시점 · 위에서
視角 · 自由 3D|View · Free 3D|視点 · 自由3D|시점 · 자유 3D
🌀 桌面 {0}°|🌀 Table {0}°|🌀 盤面 {0}°|🌀 판 {0}°
🌀 整桌旋轉 {0}°！|🌀 Table spins {0}°!|🌀 盤面が{0}°回転！|🌀 판이 {0}° 회전!
方向即將反轉，轉完給 0.5 秒反應時間！|Directions are about to change. You get 0.5s to react!|向きが変わるぞ！回転後に0.5秒の猶予あり！|방향이 곧 바뀌어요. 회전 뒤 0.5초의 여유가 있어요!
W / ↑ 回歸「畫面上」|W / ↑ is screen up again|W / ↑ は「画面の上」に戻った|W / ↑ 다시 「화면 위」
W / ↑ 現在往「畫面右」→|W / ↑ now goes screen right →|W / ↑ は「画面の右」へ →|W / ↑ 이제 「화면 오른쪽」 →
W / ↑ 現在往「畫面下」↓|W / ↑ now goes screen down ↓|W / ↑ は「画面の下」へ ↓|W / ↑ 이제 「화면 아래」 ↓
W / ↑ 現在往「畫面左」←|W / ↑ now goes screen left ←|W / ↑ は「画面の左」へ ←|W / ↑ 이제 「화면 왼쪽」 ←
⚡ 準備接管！{0}s|⚡ Get ready! {0}s|⚡ 準備！{0}s|⚡ 준비! {0}s
{0}（可先按方向鍵預轉）|{0} (steer early if you like)|{0}（先に方向キーを押してOK）|{0} (방향키를 미리 눌러도 돼요)
重生 {0}s|Back in {0}s|復活まで {0}s|부활 {0}s
重生|--|--|--
電腦|AI|CPU|컴퓨터
1P vs 電腦（{0}）· 90 秒搶分決勝|1P vs AI ({0}) · 90-second score duel|1P vs CPU（{0}）· 90秒スコア勝負|1P vs 컴퓨터({0}) · 90초 점수 승부
雙人搶分對戰 · 90 秒決勝|2P score duel · 90 seconds|2人スコア対戦 · 90秒勝負|2인 점수 대결 · 90초 승부
最後 10 秒！|Last 10 seconds!|残り10秒！|마지막 10초!
同時搶到 · 分數均分|Grabbed together · Points split|同時ゲット · 得点は山分け|동시에 획득 · 점수 반반
連擊 ×{0}|Combo ×{0}|コンボ ×{0}|콤보 ×{0}
能量湧動 · 能量全滿|Surge · Energy full|サージ · エネルギー満タン|에너지 급증 · 가득 충전
稜鏡核心 · 超頻|Prism core · Overdrive|プリズムコア · オーバードライブ|프리즘 코어 · 오버드라이브
🌀 {0} 吃到反轉道具！整張桌子開始旋轉！|🌀 {0} got the spin item! The whole table is turning!|🌀 {0}が回転アイテムをゲット！盤面が回りだす！|🌀 {0}: 회전 아이템 획득! 판 전체가 돌기 시작해요!
🌀 翻桌 {0}°!|🌀 Spin {0}°!|🌀 回転 {0}°!|🌀 회전 {0}°!
{0} 超頻|{0} boost|{0} ブースト|{0} 부스트
超頻啟動|Boost on|ブースト開始|부스트 시작
⚔ {0} 刀光開啟！衝過去斬斷對手！|⚔ {0} draws the Blade! Charge in and slice your rival!|⚔ {0}がブレード発動！突っ込んで相手を斬れ！|⚔ {0} 검광 발동! 돌진해서 상대를 베세요!
⚔ 刀光開啟！可劈碎水晶障礙|⚔ Blade on! Smash through crystals|⚔ ブレード発動！クリスタルを砕ける|⚔ 검광 발동! 크리스털을 부술 수 있어요
{0} 刀光結束|{0} Blade over|{0} ブレード終了|{0} 검광 종료
刀光結束|Blade over|ブレード終了|검광 종료
⚔ 斬斷×{0} +{1}|⚔ Cut ×{0} +{1}|⚔ 斬×{0} +{1}|⚔ 절단×{0} +{1}
⚔ {0} 一刀斬斷 {1} {2} 節尾巴！斷尾爆成高分能量球！|⚔ {0} sliced {1}! Tail segments cut: {2}. They burst into high-value orbs!|⚔ {0}が{1}の尻尾を{2}節切断！高得点オーブになって飛び散った！|⚔ {0} → {1} 꼬리 {2}마디 절단! 고득점 구슬로 터져 나와요!
⚔ 正面破擊 +{0}|⚔ Head strike +{0}|⚔ 正面撃破 +{0}|⚔ 정면 격파 +{0}
⚔ {0} 刀光正面擊破 {1}！+{2} 分|⚔ {0} took {1} down head-on! +{2}|⚔ {0}のブレードが{1}を正面撃破！+{2}点|⚔ {0} → {1} 검광 정면 격파! +{2}점
⚔ 雙刀互拼！|⚔ Blade clash!|⚔ つばぜり合い！|⚔ 검광 격돌!
⚔ 雙刀光正面交鋒！雙方抵消毫髮無傷！|⚔ Blades meet head-on! Both walk away unharmed!|⚔ ブレード同士が正面衝突！相殺でどちらも無傷！|⚔ 두 검광이 정면충돌! 서로 상쇄되어 둘 다 무사해요!
⚔ 破障 +{0}|⚔ Smash +{0}|⚔ 破壊 +{0}|⚔ 파괴 +{0}
⚡ 擦身 +{0}|⚡ Close! +{0}|⚡ ギリギリ +{0}|⚡ 아슬아슬 +{0}
⚠ 水晶障礙生成|⚠ Crystals incoming|⚠ クリスタル障害が出現|⚠ 크리스털 장애물 등장
撞牆|hit the wall|壁に激突|벽에 충돌
撞到自己|hit its own tail|自分に激突|자기 몸에 충돌
撞到對手|hit its rival|相手に激突|상대와 충돌
撞上水晶|hit a crystal|クリスタルに激突|크리스털에 충돌
正面對撞|crashed head-on|正面衝突|정면충돌
遭刀光正面擊破|was struck by a Blade|ブレードで正面撃破|검광에 정면 격파
碰撞|crashed|クラッシュ|충돌
{0} {1} · −{2} 分 · 2 秒後重生|{0} {1} · −{2} · Back in 2s|{0} {1} · −{2}点 · 2秒後に復活|{0} {1} · −{2}점 · 2초 뒤 부활
{0} 重生 · 短暫無敵|{0} is back · Briefly invincible|{0} 復活 · 少しの間無敵|{0} 부활 · 잠시 무적
2.5D 立體斜角|2.5D angle|2.5D 斜め視点|2.5D 비스듬한 시점
高空戰術俯視|Tactical top-down|戦術俯瞰|전술 부감
自由 3D 環繞（可滑鼠拖曳旋轉）|Free 3D orbit (drag to rotate)|自由3D（ドラッグで回転）|자유 3D 회전 (드래그로 회전)
視角切換 · {0}|View · {0}|視点切り替え · {0}|시점 전환 · {0}
`;
export const keep = [
  // The language menu names each language in that language.
  '繁體中文', '日本語',
];
export const hanOk = [];
export const { tr, localize } = translator(table);
