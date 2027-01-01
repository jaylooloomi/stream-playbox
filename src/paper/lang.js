import { locale, translator } from '../i18n/tr.ts';

// 互動版（?play）的文字。閱讀版的故事與按鈕在 languages.js、tales.txt、prompts.txt。
// 書名須與 src/portal/paperCatalog.ts 相同（coverage.test.ts 會檢查）。
// 韓文插入的名字後面寫成 은(는)、와(과) 等，由 particles() 依尾音選字。
// 繁中 | English | 日本語 | 한국어
export const table = String.raw`
個人化睡前繪本|Moonlit Stories|私だけのおやすみ絵本|나만의 잠자리 그림책
互動冒險故事|Two Trails|ふたつの冒険|두 갈래 모험
兒童情緒繪本|Little Feelings|きもちの絵本|마음 그림책
家庭立體紀念冊|Memory Album|家族の思い出アルバム|가족 추억 앨범
生日立體祝福卡|Birthday Wish|飛び出すバースデーカード|생일 팝업 카드
立體兒童百科|Solar Quiz|太陽系クイズ|태양계 퀴즈
情境英文單字|Farm Words|牧場の英単語|농장 영어 단어
歷史紙雕劇場|Railway Timeline|鉄道の歴史劇場|철도 역사 극장
世界地圖探索|Passport|世界の旅パスポート|세계 여행 여권
數學與邏輯遊戲|Apple Math|りんごの算数|사과 나누기
專注療癒農場|Focus Farm|集中ファーム|집중 농장
夢想小島|Island Builder|夢の島づくり|꿈의 섬 만들기
紙雕尋寶解謎|Library Hunt|図書館の宝探し|도서관 보물찾기
紙雕電子寵物|Kitten Care|子猫のおせわ|아기 고양이 돌보기
療癒桌面|Rainy Desk|雨の日のデスク|비 오는 날의 책상
結婚電子喜帖|Wedding Card|結婚式の招待状|모바일 청첩장
旅遊行程導覽|Kyoto Planner|京都旅行プランナー|교토 여행 플래너
品牌故事網站|Coffee Journey|コーヒーの旅|커피 이야기
紙雕短影音生成器|Paper Shorts|紙芝居ショート|종이 숏폼 만들기
萬物立體書編輯器|Story Studio|絵本スタジオ|이야기 스튜디오

← 遊戲大廳|← Games|← ゲーム一覧|← 게임 목록
← 紙雕劇場|← Paper Tales|← 紙の劇場|← 종이 동화
進度僅儲存在此瀏覽器|Progress is saved only in this browser|進み具合はこのブラウザにだけ保存されます|진행 상황은 이 브라우저에만 저장돼요
清除本機資料|Clear saved data|保存データを消す|저장 데이터 지우기
清除此遊戲的本機資料？|Clear everything saved for this game on this device?|この端末にあるこのゲームの保存データを消しますか？|이 기기에 저장된 이 게임의 데이터를 지울까요?
立體紙雕|Pop-up|立体|팝업
劇場插畫|Picture|さし絵|그림
紙聲 · 關|Sounds: off|紙の音：オフ|소리: 끔
紙聲 · 開|Sounds: on|紙の音：オン|소리: 켬
無聲模式|No sound|音なし|소리 없음
本次變更未保存|This change couldn’t be saved|今回の変更は保存できませんでした|이번 변경 사항을 저장하지 못했어요
下載 JSON|Download JSON|JSONを保存|JSON 내려받기
匯入 JSON|Import JSON|JSONを読み込む|JSON 불러오기
檔案格式錯誤或缺少頁面，已保留原資料|That file is damaged or missing pages. Your work hasn’t changed.|ファイルの形式が違うか、ページが足りません。元のデータはそのままです。|파일 형식이 잘못됐거나 빠진 페이지가 있어요. 원래 데이터는 그대로예요.
無可用本機語音，請閱讀文字|No voice for this language on your device. Please read the text.|この言語の音声が端末にありません。文字で読んでください。|기기에 이 언어의 음성이 없어요. 글로 읽어 주세요.
← 上一頁|← Back|← 前へ|← 이전
下一頁 →|Next →|次へ →|다음 →
移到第一頁|Move to page 1|先頭へ移動|첫 페이지로 옮기기

小米|Mimi|ミミ|미미
月兔|Moon Rabbit|月うさぎ|달토끼
小熊|Bear|こぐま|아기 곰
怕黑|the dark|暗いのがこわい|어두운 게 무서워
{0}躺在床上，想起了「{1}」。|{0} lay in bed, thinking about “{1}”.|{0}はベッドの中で「{1}」と考えていました。|{0}은(는) 침대에 누워 생각했어요. “{1}”
{0}推開窗，送來一顆星。|{0} pushed the window open and brought a star.|{0}が窓を開けて、星をひとつ届けてくれました。|{0}이(가) 창문을 열고 별 하나를 가져왔어요.
{0}，慢慢呼吸。|{0}, breathe in and out, nice and slow.|{0}、ゆっくり息をしてみよう。|{0}, 천천히 숨을 쉬어 봐요.
{0}抱著微光回到床邊，晚安。|{0} carried the soft light back to bed. Good night.|{0}はやさしい光を抱いてベッドに戻りました。おやすみなさい。|{0}은(는) 은은한 빛을 안고 침대로 돌아왔어요. 잘 자요.
月亮在窗外等候。|The moon was waiting outside.|窓の外で月が待っています。|창밖에서 달이 기다리고 있어요.
星光像一盞小燈。|It glowed like a little lamp.|星の光は小さなランプのよう。|별빛이 작은 등불 같아요.
一呼一吸，肩膀放鬆。|With each breath, let your shoulders drop.|吸って、吐いて、肩の力を抜こう。|들이쉬고 내쉬며 어깨에 힘을 빼요.
明天又是新的一天。|Tomorrow is a brand-new day.|明日はまた新しい一日です。|내일은 또 새로운 하루예요.
《{0}與{1}》|{0} and {1}|『{0}と{1}』|《{0}와(과) {1}》
暱稱|Name|名前|이름
年齡|Age|年齢|나이
心情|Worry|気になること|걱정거리
朋友|Friend|友達|친구
製作|Make my story|お話を作る|이야기 만들기
請填寫暱稱|Please enter a name.|名前を入力してください。|이름을 입력해 주세요.
限 3–8 歲|Please enter an age from 3 to 8.|年齢は3〜8歳で入力してください。|나이는 3~8세로 입력해 주세요.
朗讀|Read aloud|読み上げる|소리 내어 읽기
停止|Stop|停止|정지
自訂故事 · 本機模板|Make it yours · Made on this device|お話をカスタマイズ · この端末で作成|나만의 이야기 · 이 기기에서 만들어요

森林入口|The Edge of the Forest|森の入り口|숲 입구
森林裡的求救聲|A Cry for Help in the Forest|森から助けを呼ぶ声|숲에서 들려온 도와 달라는 소리
海上的朋友|A Friend at Sea|海の友達|바다에서 만난 친구
森林 → 狐狸 → 樹屋|Forest → Fox → Tree house|森 → キツネ → ツリーハウス|숲 → 여우 → 나무 집
搭船 → 海豚 → 燈塔|Boat → Dolphin → Lighthouse|船 → イルカ → 灯台|배 → 돌고래 → 등대
走森林|Take the forest path|森を行く|숲길로 가기
搭船|Take the boat|船に乗る|배 타기
幫狐狸|Help the fox|キツネを助ける|여우 도와주기
追海豚|Follow the dolphin|イルカを追う|돌고래 따라가기
抵達結局！|You reached an ending!|エンディングに到着！|결말에 도착했어요!
回起點|Back to the start|はじめに戻る|처음으로
圖鑑|Endings found|見つけた結末|찾은 결말

我有點生氣|I feel a little angry|ちょっと怒ってる|조금 화가 나요
我有點緊張|I feel a little nervous|ちょっとドキドキする|조금 떨려요
上學緊張|Nervous about school|学校でドキドキ|학교 가기 떨려요
生氣|Angry|怒ってる|화가 나요
握拳後慢慢放鬆|Squeeze your fists, then slowly let go|手をぎゅっと握って、ゆっくり開こう|주먹을 꼭 쥐었다가 천천히 풀어요
跟著花朵慢慢呼吸|Breathe slowly along with the flower|花に合わせてゆっくり息をしよう|꽃을 따라 천천히 숨 쉬어요
我可以找誰陪我？|Who could keep me company?|だれにそばにいてもらおうかな？|누구에게 같이 있어 달라고 할까요?
慢慢呼吸|Breathe slowly|ゆっくり呼吸|천천히 숨쉬기
略過練習|Skip|練習をとばす|건너뛰기
離開|Finish|おわる|마치기

旅行相簿|Travel Album|旅のアルバム|여행 앨범
相簿名|Album name|アルバム名|앨범 이름
命名|Rename|名前を変更|이름 바꾸기
加入相片|Choose a photo|写真を選ぶ|사진 고르기
題名|Caption|タイトル|제목
加入|Add|追加|추가
請選擇 5 MB 以內的 JPEG 或 PNG|Please choose a JPEG or PNG up to 5 MB.|5 MB以内のJPEGかPNGを選んでください。|5MB 이하의 JPEG나 PNG를 골라 주세요.
圖片無法讀取|This picture can’t be opened.|画像を読み込めません。|사진을 읽을 수 없어요.
刪除|Delete|削除|삭제
刪除這張照片？|Delete this photo?|この写真を削除しますか？|이 사진을 삭제할까요?
找不到相片，請重新加入|This photo is missing. Please add it again.|写真が見つかりません。もう一度追加してください。|사진을 찾을 수 없어요. 다시 추가해 주세요.
照片|Photo|写真|사진

阿禾|Alex|ハル|하루
生日快樂|Happy birthday|お誕生日おめでとう|생일 축하해요
生日卡|Birthday card|バースデーカード|생일 카드
收件人|To|送る相手|받는 사람
祝詞|Message|メッセージ|축하 메시지
預覽|Preview|プレビュー|미리보기
三根蠟燭|three candles|ろうそく3本|초 3개
開卡 · 三根蠟燭|Open the card · 3 candles|カードを開く · ろうそく3本|카드 열기 · 초 3개
閉上眼睛許個願，再點火光吹熄。|Close your eyes and make a wish. Then tap each flame to blow it out.|目を閉じて願いごとをしたら、火をタップして吹き消そう。|눈을 감고 소원을 빈 다음, 불꽃을 눌러 꺼 주세요.
拆禮物|Open the gift|プレゼントを開ける|선물 열기
重播|Play again|もう一度|다시 보기
左蠟燭|Left candle|左のろうそく|왼쪽 초
中蠟燭|Middle candle|真ん中のろうそく|가운데 초
右蠟燭|Right candle|右のろうそく|오른쪽 초

太陽|Sun|太陽|태양
地球|Earth|地球|지구
火星|Mars|火星|화성
恆星，自己發光|A star that makes its own light|自分で光る恒星|스스로 빛나는 항성
有液態海洋的行星|A planet with liquid oceans|液体の海がある惑星|액체 바다가 있는 행성
紅色星球|The red planet|赤い惑星|붉은 행성
太陽系|The Solar System|太陽系|태양계
來源 · NASA Solar System Exploration|Source · NASA Solar System Exploration|出典 · NASA Solar System Exploration|출처 · NASA Solar System Exploration
{0}的特色？|What’s special about {0}?|{0}の特徴は？|{0}의 특징은?
哪個是恆星？|Which one is a star?|恒星はどれ？|항성은 어느 것일까요?
再試試，行星繞著恆星轉。|Try again. Planets travel around a star.|もう一度。惑星は恒星のまわりを回っているよ。|다시 해 봐요. 행성은 항성 주위를 돌아요.
再試一次|Try again|もう一度やってみよう|다시 해 봐요
完成！|All done!|できた！|완성!

農場配對|Farm Match|牧場でマッチング|농장 짝 맞추기
蘋果|Apple|りんご|사과
鴨子|Duck|アヒル|오리
牛|Cow|牛|소
聽音|Listen|音声を聞く|발음 듣기
目前靜音|Sound is off right now.|今は消音中です。|지금은 음소거 상태예요.
取消靜音|Unmute|消音を解除|음소거 해제
靜音|Mute|消音|음소거
找出 {0}|Find the {0}|「{0}」はどれ？|‘{0}’ 찾기

劉銘傳時期鐵路開工|Railway work begins under Governor Liu Mingchuan|劉銘伝の時代に鉄道工事が始まる|류밍촨 시대, 철도 공사 시작
基隆 → 臺北通車|Trains run from Keelung to Taipei|基隆 → 台北が開通|지룽 → 타이베이 개통
基隆 → 臺北 → 新竹|Keelung → Taipei → Hsinchu|基隆 → 台北 → 新竹|지룽 → 타이베이 → 신주
上一幕|Previous scene|前の場面|이전 장면
首末比較|Compare first and last|最初と最後を比べる|처음과 끝 비교
史料出處 · 國家文化記憶庫，清代臺灣鐵路|Source · Taiwan Cultural Memory Bank, “Railways of Qing-era Taiwan”|出典 · 台湾・国家文化記憶庫「清代の台湾鉄道」|출처 · 타이완 국가문화기억고, 청나라 시대 타이완 철도
年份|Year|年|연도

日本|Japan|日本|일본
法國|France|フランス|프랑스
台灣|Taiwan|台湾|타이완
埃及|Egypt|エジプト|이집트
富士山|Mount Fuji|富士山|후지산
巴黎鐵塔|Eiffel Tower|エッフェル塔|에펠탑
台北 101|Taipei 101|台北101|타이베이 101
金字塔|Pyramids of Giza|ピラミッド|피라미드
富士山是日本最高峰|Mount Fuji is Japan’s highest mountain.|富士山は日本でいちばん高い山です。|후지산은 일본에서 가장 높은 산이에요.
巴黎鐵塔為 1889 年世界博覽會興建|The Eiffel Tower was built for the 1889 World’s Fair.|エッフェル塔は1889年の万国博覧会のために建てられました。|에펠탑은 1889년 만국박람회를 위해 세워졌어요.
台北 101 有大型風阻尼球|Taipei 101 has a giant ball inside that steadies it in the wind.|台北101には、風の揺れを抑える巨大な球があります。|타이베이 101에는 바람에 흔들리는 것을 줄여 주는 거대한 추가 있어요.
吉薩金字塔群位於尼羅河西岸|The Pyramids of Giza stand west of the Nile.|ギザのピラミッド群はナイル川の西側にあります。|기자의 피라미드는 나일강 서쪽에 있어요.
旅行護照 · {0}/4|Travel Passport · {0}/4|旅のパスポート · {0}/4|여행 여권 · {0}/4
{0} 的特色？|{0}: what’s special?|{0}の特徴は？|{0}의 특징은?
探索地標|Explore the landmark|名所を調べる|명소 살펴보기

分水果 · 桌上還有 {0} 顆|Share the apples · {0} left on the table|りんごを分けよう · 残り{0}個|사과 나누기 · 남은 사과 {0}개
六顆分三盤|6 apples, 3 plates|6個を3皿に|6개를 3접시에
八顆分四盤|8 apples, 4 plates|8個を4皿に|8개를 4접시에
先完成第一題|Finish the first puzzle first.|まず1問目を解こう。|첫 번째 문제를 먼저 풀어요.
第{0}盤 ＋|Plate {0} +|{0}皿目 ＋|{0}번 접시 +
取回|Take back|戻す|도로 가져오기
檢查|Check|答え合わせ|확인
尚未平均，再調整一下|Not equal yet. Move some apples around.|まだ同じ数じゃないよ。もう少し調整しよう。|아직 똑같지 않아요. 조금 더 옮겨 봐요.
過關|Solved|クリア|성공

收成 · {0} 棵樹|Trees grown · {0}|育てた木 · {0}本|키운 나무 · {0}그루
雪山木屋|Snowy cabin|雪山の小屋|눈 덮인 산장
雨天咖啡廳|Rainy café|雨の日のカフェ|비 오는 날 카페
開聲音|Turn sound on|音を出す|소리 켜기
音量|Volume|音量|음량
暫停|Pause|一時停止|일시 정지
繼續|Resume|再開|계속
播種 25 分鐘|Plant · 25 minutes|種をまく · 25分|씨앗 심기 · 25분
開始 1 分鐘|Start 1 minute|1分スタート|1분 시작
測試 10 秒|Try 10 seconds|10秒で試す|10초 체험
取消|Cancel|キャンセル|취소
樹長大了！|Your tree has grown!|木が育ちました！|나무가 다 자랐어요!
休息一下吧！|Time for a break!|ひと休みしよう！|잠깐 쉬어요!
無聲模式，仍可計時|Sound isn’t available, but the timer still works.|音は出ませんが、タイマーは使えます。|소리는 나지 않지만 타이머는 쓸 수 있어요.

小屋|House|おうち|집
樹|Tree|木|나무
燈塔|Lighthouse|灯台|등대
移動|Move|動かす|옮기기
撤銷|Undo|元に戻す|되돌리기
清空|Clear all|全部消す|모두 지우기
先點選物件|Tap something to move first.|先に動かすものを選んでください。|먼저 옮길 것을 골라 주세요.
格位已使用|That space is taken.|そのマスは使われています。|이미 쓰고 있는 칸이에요.

羽毛|Feather|羽根|깃털
鑰匙|Key|鍵|열쇠
星星|Star|星|별
書架|Bookshelf|本棚|책장
書背|Look by the book spines.|本の背表紙のあたり|책등 쪽을 보세요.
燈下|Under the lamp|ランプの下|등불 아래
窗邊|By the window|窓のそば|창가
打開寶箱！|Open the treasure chest!|宝箱を開けよう！|보물 상자를 열어요!
通關！你找到了祕密藏書|You did it! You found the secret book.|クリア！秘密の本を見つけました|성공! 비밀의 책을 찾았어요
圖書館 · {0}/3|Library · {0}/3|図書館 · {0}/3|도서관 · {0}/3
提示 {0}|Hint {0}|ヒント {0}|힌트 {0}
開寶箱|Open the chest|宝箱を開ける|보물 상자 열기

飽足 {0} ／ 心情 {1}|Fullness {0} / Mood {1}|満腹 {0} ／ ごきげん {1}|배부름 {0} / 기분 {1}
餵食|Feed|ごはんをあげる|밥 주기
玩球|Play ball|ボールで遊ぶ|공놀이
藤編貓窩|Wicker bed|かごのベッド|바구니 침대
藍色貓窩|Blue bed|青いベッド|파란 침대

安與樂|Anna & Leo|葵と蓮|지우와 하준
相遇|How we met|出会い|첫 만남
求婚|The proposal|プロポーズ|청혼
婚宴|The reception|披露宴|피로연
新人|Couple|新郎新婦|신랑·신부
日期|Date|日付|날짜
場地|Venue|会場|장소
星光廳|Starlight Hall|スターライトホール|별빛홀
製作喜帖|Make the invitation|招待状を作る|청첩장 만들기
請填妥婚宴資訊|Please fill in the couple, date and venue.|新郎新婦・日付・会場をすべて入力してください。|신랑·신부, 날짜, 장소를 모두 입력해 주세요.
姓名|Your name|お名前|이름
回覆|Reply|お返事|참석 여부
出席|Attending|出席|참석
婉拒|Can’t attend|欠席|불참
人數|Guests|人数|인원
預覽回覆|Preview reply|返事をプレビュー|답장 미리보기
下載回覆|Download reply|返事を保存|답장 내려받기
請填姓名|Please enter your name.|お名前を入力してください。|이름을 입력해 주세요.
限 1–6 人|Please enter 1 to 6 guests.|人数は1〜6人で入力してください。|인원은 1~6명으로 입력해 주세요.
{0} 席|Seats: {0}|{0}名|{0}명
{0}，尚未送出，請自行轉交|{0}. This has not been sent; please pass it on yourself.|{0}（まだ送信されていません。ご自身でお渡しください）|{0} (아직 보내지 않았어요. 직접 전해 주세요.)

京都站|Kyoto Station|京都駅|교토역
清水寺|Kiyomizu-dera|清水寺|기요미즈데라
嵐山|Arashiyama|嵐山|아라시야마
京都兩日 · 示意路線，非導航|Two Days in Kyoto · Sketch route, not for navigation|京都2日間 · イメージ図です（ナビではありません）|교토 이틀 여행 · 길 안내가 아닌 예시 경로
第 {0} 天|Day {0}|{0}日目|{0}일 차
移至第 {0} 天|Move to day {0}|{0}日目へ移す|{0}일 차로 옮기기
同日重複|That place is already on that day.|同じ日にすでに入っています。|그날 일정에 이미 있어요.
景點|Place|スポット|장소
空白或同日重複|Enter a place that isn’t already on this day.|空欄か、同じ日にすでにある場所です。|비어 있거나 그날 일정에 이미 있는 곳이에요.
列印行程|Print itinerary|旅程を印刷|일정 인쇄

種植|Plant|育てる|심기
採收|Harvest|収穫|수확
烘焙|Roast|焙煎|로스팅
沖煮|Brew|ドリップ|추출
晨光咖啡 · {0}/4 {1}|Morning Light Coffee · {0}/4 {1}|朝の光コーヒー · {0}/4 {1}|아침 햇살 커피 · {0}/4 {1}
將種子種在樹蔭下。|Seeds are planted in the shade of taller trees.|木陰に種を植えます。|나무 그늘 아래에 씨앗을 심어요.
採下成熟的紅色咖啡果。|Ripe red coffee cherries are picked by hand.|赤く熟したコーヒーの実を摘みます。|빨갛게 익은 커피 열매를 따요.
在烘豆機中慢慢烘出堅果香。|The beans roast slowly until they smell warm and nutty.|焙煎機でじっくり、ナッツのような香りを引き出します。|로스터에서 천천히 볶아 고소한 견과 향을 끌어내요.
注入熱水，等香氣散開。|Pour in hot water and let the aroma rise.|お湯を注いで、香りが広がるのを待ちます。|뜨거운 물을 붓고 향이 퍼지기를 기다려요.
查看商品|See the coffee|商品を見る|상품 보기
晨光豆 200 g · NT$350（示範）|Morning Light beans, 200 g · NT$350 (demo only)|朝の光ブレンド 200 g · NT$350（見本）|아침 햇살 원두 200g · NT$350 (예시)
關閉|Close|閉じる|닫기
滑動舞台或選擇章節|Swipe the stage or pick a step|舞台をスワイプするか、工程を選んでください|무대를 밀거나 단계를 골라 주세요

日出|Sunrise|日の出|해돋이
飛翔|Taking flight|はばたき|날갯짓
晚霞|Evening glow|夕焼け|저녁노을
三行文案|Three lines of text|3行のテキスト|문구 세 줄
製作分鏡|Make the scenes|場面を作る|장면 만들기
請輸入三行，每行 1–16 字|Enter three lines, each 1 to 16 characters long.|3行入力してください（各行1〜16文字）。|세 줄을 입력해 주세요. 한 줄에 1~16자예요.
每幕 3 秒|3 seconds per scene|1場面3秒|장면마다 3초
秒數|Seconds|秒数|초
匯出影片|Export video|動画を書き出す|동영상 내보내기
下載三張 PNG|Download 3 PNGs|PNGを3枚保存|PNG 3장 내려받기
瀏覽器缺少 MediaRecorder，可下載三張 PNG|This browser can’t record video. You can download 3 PNGs instead.|このブラウザでは録画できません。PNGを3枚保存できます。|이 브라우저에서는 녹화할 수 없어요. 대신 PNG 3장을 받을 수 있어요.
{0} / 9 秒 · {1}|{0} / 9 s · {1}|{0} / 9秒 · {1}|{0} / 9초 · {1}
編碼中 {0} / {1}|Encoding {0} / {1}|変換中 {0} / {1}|변환 중 {0} / {1}
匯出完成|Video exported.|書き出しました。|내보내기를 마쳤어요.
無法錄製，可下載三張 PNG|Recording isn’t available. You can download 3 PNGs instead.|録画できません。PNGを3枚保存できます。|녹화할 수 없어요. 대신 PNG 3장을 받을 수 있어요.
這台裝置改用即時錄影，請保持分頁在前景。|Recording in real time on this device. Please keep this tab open in front.|この端末ではリアルタイムで録画します。このタブを開いたままにしてください。|이 기기에서는 실시간으로 녹화해요. 이 탭을 계속 띄워 두세요.
錄製失敗，請改用 PNG|Recording failed. Please use the PNGs instead.|録画できませんでした。PNGをお使いください。|녹화하지 못했어요. PNG를 이용해 주세요.

小米和兔子去森林找星星|Mimi and Rabbit look for stars in the forest|ミミとうさぎ、森へ星をさがしに|미미와 토끼, 숲으로 별을 찾으러 가다
穿過小路，發現閃閃的光。|Down a little path, they spot something twinkling.|小道をぬけると、きらきら光るものを見つけました。|오솔길을 지나자 반짝이는 빛이 보였어요.
找到了！帶著驚喜一起回家。|Found it! They carry the surprise home together.|見つけた！うれしい気持ちでいっしょに帰りました。|찾았다! 놀라운 선물을 안고 함께 집으로 돌아갔어요.
提示|Story idea|お話のアイデア|이야기 아이디어
建立草稿|Create draft|下書きを作る|초안 만들기
本機模板|Made on this device|この端末で作成|이 기기에서 만들어요
頁文|Page text|ページの文章|페이지 글
儲存頁文|Save page text|文章を保存|글 저장

點亮星星|Light the star|星を灯す|별 밝히기
`;
// 只用來判斷玩家打的字，不會顯示。
export const keep = ['兔', '森林', '星'];
export const hanOk = [];

/** Picks the Korean particle that fits the last letter of an inserted name. */
export function particles(text) {
  return text.replace(
    /(.)([”’)]?)(은\(는\)|이\(가\)|와\(과\))/gu,
    (_, last, mark, pair) => {
      const code = last.codePointAt(0) - 0xac00;
      const closed = code >= 0 && code < 11172 && code % 28 > 0;
      const [a, b] = { 은: ['은', '는'], 이: ['이', '가'], 와: ['과', '와'] }[
        pair[0]
      ];
      return last + mark + (closed ? a : b);
    },
  );
}
const base = translator(table);
export const { localize } = base;
export const tr =
  locale === 'ko' ? (...args) => particles(base.tr(...args)) : base.tr;
