const codes = ['zh-TW', 'en', 'ja', 'ko'];
function language() {
  const q = new URLSearchParams(location.search).get('lang');
  try {
    return (
      [
        q,
        localStorage.getItem('pawty_portal_locale'),
        localStorage.getItem('pawty_locale'),
      ].find((x) => x && codes.includes(x)) ?? 'zh-TW'
    );
  } catch {
    return q && codes.includes(q) ? q : 'zh-TW';
  }
}
export const locale = language();
const col = codes.indexOf(locale);
const strings = `回大廳|Lobby|ロビー|로비
西瓜|Watermelon|スイカ|수박
紅蘋果|Red apple|赤りんご|빨간 사과
柳橙|Orange|オレンジ|오렌지
番茄|Tomato|トマト|토마토
南瓜|Pumpkin|カボチャ|호박
葡萄串|Grapes|ブドウ|포도
草莓|Strawberry|イチゴ|딸기
檸檬|Lemon|レモン|레몬
水梨|Asian pear|梨|배
椰子|Coconut|ココナッツ|코코넛
彩虹千層蛋糕|Rainbow cake|虹色ケーキ|무지개 케이크
甜甜圈|Doughnut|ドーナツ|도넛
漢堡|Burger|ハンバーガー|햄버거
巧克力磚|Chocolate bar|板チョコ|초콜릿
雞蛋|Egg|卵|달걀
布丁|Pudding|プリン|푸딩
棉花糖|Marshmallow|マシュマロ|마시멜로
馬卡龍|Macaron|マカロン|마카롱
鬆餅塔|Pancakes|パンケーキの山|팬케이크 더미
冰塊|Ice cube|氷|얼음
籃球|Basketball|バスケットボール|농구공
網球|Tennis ball|テニスボール|테니스공
撞球八號球|Eight ball|エイトボール|당구 8번 공
浮水圈|Swim ring|浮き輪|튜브
積木|Wood block|積み木|나무 블록
大骰子|Giant die|巨大サイコロ|대형 주사위
魔術方塊|Puzzle cube|立体パズル|퍼즐 큐브
小黃鴨|Rubber duck|アヒルのおもちゃ|고무 오리
玩具車|Toy car|ミニカー|장난감 차
彈力球|Bouncy ball|スーパーボール|탱탱볼
影印紙堆|Printer paper|コピー用紙の束|복사용지 더미
洗碗海綿|Dish sponge|スポンジ|수세미
汽水罐|Soda can|炭酸飲料の缶|탄산음료 캔
玻璃瓶|Glass bottle|ガラス瓶|유리병
馬克杯|Mug|マグカップ|머그컵
衛生紙捲|Toilet roll|トイレットペーパー|두루마리 휴지
精裝書疊|Hardbacks|ハードカバーの山|양장본 더미
肥皂|Soap|石けん|비누
花盆|Flowerpot|植木鉢|화분
手機|Phone|スマホ|스마트폰
輪胎|Tire|タイヤ|타이어
紅磚|Brick|レンガ|벽돌
六角螺帽|Hex nut|六角ナット|육각 너트
木箱|Crate|木箱|나무 상자
彈簧|Spring|ばね|스프링
油桶|Oil drum|ドラム缶|드럼통
陶瓷磚疊|Ceramic tiles|タイルの山|타일 더미
交通錐|Traffic cone|カラーコーン|라바콘
金屬水管|Metal pipe|金属パイプ|금속관
螺栓|Bolt|ボルト|볼트
蔬果|Produce|青果|과일과 채소
點心|Snacks|おやつ|간식
運動與玩具|Sports & toys|スポーツ・玩具|스포츠와 장난감
居家用品|Home|日用品|생활용품
工坊|Workshop|作業場|작업실
會碎成多塊嗎？|Will it break apart?|バラバラになる？|산산조각 날까?
壓完還是完整一件嗎？|Will it stay in one piece?|形は残る？|한 덩어리로 남을까?
卸壓後會彈回一半高度嗎？|Will it spring back to half height?|半分の高さまで戻る？|높이가 절반까지 돌아올까?
卸壓後仍不到原高一半嗎？|Will it stay below half height?|戻っても半分未満？|놓아도 원래 높이의 절반 미만일까?
右側飛出的碎片較多嗎？|More pieces on the right?|右に多く飛ぶ？|오른쪽으로 더 많이 튈까?
左側飛出的碎片較多嗎？|More pieces on the left?|左に多く飛ぶ？|왼쪽으로 더 많이 튈까?
賽博壓縮機|Cyber Press|サイバープレス|사이버 프레스
液壓機|Press|プレス|압축기
雙軸絞碎機|Shredder|粉砕機|분쇄기
特寫|Zoom|拡大|확대
聲音 開|Sound on|音あり|소리 켬
聲音 關|Muted|消音|음소거
液壓實驗室|Press lab|プレス実験室|압축 실험실
初始化中…|Loading…|準備中…|불러오는 중…
模擬負載|Load|負荷|하중
拖曳旋轉 · 滾輪縮放 · 拖入|Drag to orbit · Scroll to zoom · Drop|ドラッグで回転 · ホイールで拡大 · ドロップ|드래그로 회전 · 휠로 확대 · 파일 넣기
換我壓 · 同一件|My turn · Same item|同じもので挑戦|같은 물건으로 도전
偏左|Left|左|왼쪽
正中|Center|中央|가운데
偏右|Right|右|오른쪽
再試一次|Retry|再挑戦|재도전
繼續猜|Keep guessing|次の予想|계속 맞히기
繼續壓碎|Finish crush|最後まで押す|끝까지 누르기
極限停壓|Stop challenge|寸止め挑戦|멈추기 도전
退出挑戰|Exit challenge|挑戦を終了|도전 종료
混音台|Mixer|ミキサー|믹서
情境配樂|Music|BGM|배경 음악
液壓脈衝 · 極簡工業|Hydraulic pulse|油圧ビート|유압 비트
午後工坊|Afternoon workshop|午後の工房|오후의 작업실
夜班機台 · 合成波|Night shift|夜勤シンセ|야간 근무
惡作劇 · 撥弦|Prank strings|いたずら弦楽器|장난스러운 현악
深空慢鏡 · 氛圍電子|Deep space|深宇宙|깊은 우주
關閉配樂|No music|BGMなし|배경 음악 끄기
配樂音量|Music volume|BGM音量|음악 볼륨
機房環境音|Room ambience|機械室の環境音|기계실 환경음
測試物件|Item|対象物|물건
隨機|Random|おまかせ|무작위
匯入 CAD|CAD|CAD読込|CAD 열기
循環模式|Loop mode|再生モード|반복 모드
單次|Once|単発|한 번
連壓同款|Repeat|同じもの|같은 물건
三秒競猜|Guess|3秒予想|3초 퀴즈
隨機連壓|Shuffle|ランダム|무작위 반복
速度|Speed|速度|속도
精彩慢動作|Slow-mo|スロー|슬로 모션
重置|Reset|リセット|초기화
下一件|Next|次へ|다음
啟動|Start|開始|시작`;
const extra = `今日五件|Today’s five|今日の5個|오늘의 다섯 개
壓碎前|BEFORE|前|전
壓碎後|AFTER|後|후
有人壓出|Someone scored|誰かの記録|누군가의 기록
分，換你|. Your turn.|点。次はあなた|점, 이제 당신 차례
贏過對手|You beat them!|勝ち！|이겼어요!
輸給對手|They win this one|惜敗|아쉽게 졌어요
再多|Next grade in|次のランクまで|다음 등급까지
分升級|pts|点|점
超越|Beat|超えろ|도전
進階|Advanced|詳細|고급
敢比嗎|Beat this?|超えられる？|도전할래?
連結已複製，圖片已存|Link copied, image saved|リンクをコピーし、画像を保存しました|링크 복사, 이미지 저장됨
爆掉之前，放手|Let go before it blows|壊れる前に、離せ|터지기 전에 손 떼!
壓得越緊，分數越高。聽聲音、看裂痕，賭你敢撐到哪。|More pressure, more points. Listen, watch the cracks, and hold your nerve.|攻めるほど高得点。音とヒビを頼りに、限界ギリギリまで。|세게 누를수록 고득점. 소리와 금을 보고 끝까지 버텨 보세요.
開始五連壓|Crush five|5連プレス開始|5연속 누르기
五連壓|Crush five|5連プレス|5연속
準備中…|Loading…|準備中…|준비 중…
自由壓|Free play|自由に遊ぶ|자유 플레이
離開|Quit|やめる|나가기
道具圖鑑|Collection|コレクション|도감
更多|More|その他|더 보기
關閉|Close|閉じる|닫기
再壓五件|Crush five more|もう一回|다섯 개 더
分享結果|Share|シェア|공유하기
圖片已存|Image saved|画像を保存しました|이미지 저장됨
最佳紀錄|Best|ベスト|최고 기록
刷新最佳紀錄|New personal best!|自己ベスト更新！|최고 기록 경신!
距離最佳還差|Points short of your best:|ベストまであと|최고 기록까지
最接近極限|Closest call|最高圧|최대 압력
按住加壓|Hold to press|長押しでプレス|길게 눌러 압축
放手就收分|Release to bank it|離して得点|놓으면 점수 획득
爆掉之前放手|Let go before it blows|壊れる前に離そう|터지기 전에 놓으세요
今日五件 · 爆掉之前放手|Today’s five · Let go in time|今日の5個 · 壊れる前に離そう|오늘의 다섯 개 · 터지기 전에 놓으세요
按住往下壓，爆掉之前放手|Hold to press. Let go before it blows.|長押しでプレス、壊れる前に離そう|길게 누르고 터지기 전에 놓으세요
壓爆了|Too far!|やりすぎ！|터졌다!
神級停壓|Unreal!|神業！|신의 손!
好險|So close!|ギリギリ！|아슬아슬!
穩穩的|Solid|ナイス|안정적
太保守|Playing it safe|まだいける|너무 안전해요
下壓中|Pressing|加圧中|압축 중
極限進度|Stop gauge|停止ゲージ|멈춤 게이지
再來一次|Again|もう一度|다시
開始挑戰|Start|挑戦開始|도전 시작
開始下壓|Press|押す|누르기
開始絞碎|Shred|粉砕開始|분쇄 시작
待機中|Ready|待機中|준비
超過極限|Too far|限界超え|한계 초과
完美停壓|Perfect|ぴったり|완벽
命中|Hit|成功|성공
太早|Too early|早い|너무 빨라요
太晚|Too late|遅い|너무 늦어요
回程中|Retracting|上昇中|복귀 중
下降中|Descending|下降中|하강 중
接觸|Contact|接触|접촉
抗力上升|Resistance rising|負荷上昇|저항 증가
臨界|At the limit|限界間近|한계 직전
釋放|Release|圧力解放|압력 해제
進料中|Feeding|投入中|투입 중
進料|Feeding|投入|투입
咬入|Caught|食い込み|물림
卡頓|Snagged|引っ掛かり|걸림
拉扯|Pulling|引き込み|당김
吞入|Shredding|粉砕中|분쇄 중
卡料 · 請重置|Jammed · Reset|詰まり · リセットしてください|걸림 · 초기화하세요
完成|Done|完了|완료
回彈|Rebounded|復元|복원
彎折|Bent|折れ曲がり|휘어짐
壓扁|Flattened|ぺしゃんこ|납작해짐
同一局 · 選好落點再下壓|Choose a position and press|位置を選んで押そう|위치를 고르고 눌러 보세요
由我下壓|Press now|自分で押す|직접 누르기
這次|You|今回|이번
剛才|Original|前回|이전
會|Yes|はい|예
不會|No|いいえ|아니요
峰值|Peak|最大|최고
換個落點|Reposition|位置を変更|위치 변경
換落點|Move|移動|이동
相同亂數 · 落點對照|Same seed · Compare|同じ条件で比較|같은 조건 비교
結果|Result|結果|결과
猜中了|Correct|正解|정답
差一點|Not quite|残念|아쉬워요
本輪結束|Round over|終了|종료
等待預測|Make a guess|予想しよう|맞혀 보세요
你猜|Your pick|予想|내 선택
停壓|Stop|止める|멈추기
暫停|Pause|一時停止|일시 정지
正在預熱材質與物理引擎…|Preparing simulation…|シミュレーション準備中…|시뮬레이션 준비 중…
自訂模型|Custom model|持ち込みモデル|내 모델
讀取中 · 重置可取消|Loading · Reset to cancel|読込中 · リセットで中止|불러오는 중 · 초기화로 취소
檔案超過 25 MB|File exceeds 25 MB|25 MB を超えています|25 MB 초과
無法讀取，請檢查格式或簡化模型|Check format or simplify the model|形式を確認するかモデルを簡略化してください|파일 형식을 확인하거나 모델을 단순화하세요
繼續|Resume|再開|계속
運轉中|Running|稼働中|작동 중
已暫停|Paused|一時停止中|일시 정지됨
準備音效中…|Loading sound…|音声を準備中…|소리 준비 중…
初始化失敗，請重新整理|Failed to load · Refresh|読込失敗 · 再読み込みしてください|로드 실패 · 새로고침하세요
目標|Target|目標|목표
停在|Stopped at|停止位置|멈춘 위치
連中|Streak|連続成功|연속 성공
差|Off by|差|차이
塊碎片|pieces|片|조각
塊 · 飛出台面 左|pcs · Left|片 · 左|조각 · 왼쪽
右|Right|右|오른쪽
一整件 · 最低|Intact · Min|一体 · 最低|한 덩어리 · 최소
卸壓|Final|除圧後|해제 후`;
const words = new Map(
  [...strings.split('\n'), ...extra.split('\n')].map((line) => {
    const parts = line.split('|');
    return [parts[0], parts[col]] as const;
  }),
);
const pattern = new RegExp(
  [...words.keys()].sort((a, b) => b.length - a.length).join('|'),
  'g',
);
export function t(text: string) {
  if (!col) return text;
  return text
    .replace(/第 (\d+) 輪/g, ['', 'Round $1', '$1回目', '$1회'][col])
    .replace(
      /在 (\d+)% ±5% 按停壓/g,
      ['', 'Stop at $1% ±5%', '$1% ±5%で止めよう', '$1% ±5%에서 멈추세요'][col],
    )
    .replace(pattern, (key) => words.get(key)!);
}
export function localize() {
  document.documentElement.lang = locale;
  document.title = t(document.title);
  const walker = document.createTreeWalker(
    document.querySelector('main')!,
    NodeFilter.SHOW_TEXT,
  );
  while (walker.nextNode())
    walker.currentNode.nodeValue = t(walker.currentNode.nodeValue!);
  for (const el of document.querySelectorAll('[aria-label]'))
    el.setAttribute('aria-label', t(el.getAttribute('aria-label')!));
}
