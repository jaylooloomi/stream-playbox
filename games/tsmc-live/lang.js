import { locale, localeTag, translator } from '../../src/i18n/tr.ts';

// 繁中 | English | 日本語 | 한국어
export const table = String.raw`
台積電 · 貓咪看盤室|TSMC Cat Cast|猫の株式教室 · TSMC|고양이 주식 교실 · TSMC
▥　喵盤研究所|▥ Cat Cast|▥ 猫の株式教室|▥ 고양이 주식 교실
內建歷史快照|Built-in history|収録済みの過去データ|내장된 과거 데이터
全螢幕|Full screen|全画面|전체 화면
♬ 開啟語音|♬ Play voice|♬ 音声をオン|♬ 음성 켜기
開啟語音|Play voice|音声をオン|음성 켜기
關閉語音|Stop voice|音声をオフ|음성 끄기
點擊啟動語音|Tap to start voice|タップで音声開始|눌러서 음성 시작
語音失敗 • 重試|Voice failed • Retry|音声エラー • 再試行|음성 오류 • 다시 시도
回大廳 ↗|Lobby ↗|ロビー ↗|로비 ↗
台積電|TSMC|TSMC|TSMC
證交所日 K|TWSE daily chart|台湾証取の日足|대만거래소 일봉
歷史猜盤|Guess past days|過去チャート予想|과거 차트 예측
隨機模擬|Random simulation|ランダム相場|무작위 시뮬레이션
╱ 趨勢線|╱ Trend line|╱ トレンド線|╱ 추세선
✎ 畫筆|✎ Pen|✎ ペン|✎ 펜
─ 水平線|─ Level|─ 水平線|─ 수평선
復原|Undo|元に戻す|실행 취소
清除|Clear|消去|지우기
●　阿橘講盤|● Ginger's charts|● 茶トラの解説|● 치즈냥 해설
Ⅱ 暫停|Ⅱ Pause|Ⅱ 一時停止|Ⅱ 일시정지
▶ 繼續|▶ Resume|▶ 再開|▶ 계속
下一段 →|Next →|次へ →|다음 →
猜下期收盤|Guess the next close|次の終値を予想|다음 종가 예측
▲ 上漲|▲ Up|▲ 上がる|▲ 상승
▼ 下跌|▼ Down|▼ 下がる|▼ 하락
教學遊戲 · 日線非即時報價 · 模型僅供娛樂，不構成投資建議|Learning game · Daily data, not live quotes · The model is for fun and is not investment advice|学習用ゲーム · 日足はリアルタイムではありません · 予測は娯楽用で、投資助言ではありません|학습용 게임 · 일봉은 실시간 시세가 아닙니다 · 예측은 재미용이며 투자 조언이 아닙니다
內建歷史|Built-in history|収録済みの過去データ|내장된 과거 데이터
階梯上攻|Steady climb|階段状の上昇|계단식 상승
空方回落|Sellers in control|売り優勢の下落|매도 우위 하락
區間震盪|Sideways range|レンジ相場|박스권 등락
跳空衝刺|Gap and run|窓を開けて急伸|갭 상승 질주
急跌測試|Sharp drop|急落テスト|급락 테스트
深 V 反轉|Deep V reversal|V字反転|깊은 V자 반등
選擇方向，講解結束後揭曉。|Pick a direction. The answer comes after the talk.|方向を選ぼう。解説のあとに答え合わせ。|방향을 고르세요. 해설이 끝나면 공개됩니다.
選擇方向，開始歷史猜盤。|Pick a direction to start guessing past days.|方向を選ぶと、過去チャート予想が始まります。|방향을 고르면 과거 차트 예측이 시작됩니다.
模擬行情 • 非真實價格|Simulation • Not real prices|模擬相場 • 実際の価格ではありません|시뮬레이션 • 실제 가격 아님
歷史回放|History replay|過去チャート再生|과거 차트 재생
日 K • 非即時|Daily • Not live|日足 • リアルタイムではありません|일봉 • 실시간 아님
{0}　/　{1} 期|{0} / {1} bars|{0} / {1}本|{0} / {1}개
模擬 · {0}|Simulation · {0}|シミュレーション · {0}|시뮬레이션 · {0}
{0}　{1}　開 {2}　高 {3}　低 {4}　收 {5}|{0}　{1}　Open {2}　High {3}　Low {4}　Close {5}|{0}　{1}　始 {2}　高 {3}　安 {4}　終 {5}|{0}　{1}　시 {2}　고 {3}　저 {4}　종 {5}
壓力測試|Resistance test|上値抵抗線のテスト|저항선 테스트
前十期高點在 {0} 元。|The high of the previous ten bars is NT${'$'}{0}.|直前10本の高値は{0}台湾ドル。|직전 10개 봉의 고점은 {0}대만달러입니다.
收盤已越過這條線，接著觀察回測能否守住。|The close is above this line. Watch whether it holds on a retest.|終値はこの線を超えました。次は押し戻されても守れるかに注目です。|종가가 이 선을 넘었어요. 되돌림에서 지켜 내는지 지켜보세요.
盤中越線，收盤卻沒站上，這就是突破失敗的例子。|Price crossed the line during the day but closed below it. That is a failed breakout.|日中は線を超えたのに、終値では届きませんでした。これがブレイク失敗の例です。|장중에는 선을 넘었지만 종가는 못 넘었어요. 돌파 실패의 예입니다.
收盤還沒越過這裡，先把它當成上方關卡。|The close has not passed it yet, so treat it as a ceiling for now.|終値はまだここを超えていません。ひとまず上の壁と見ておきましょう。|종가가 아직 이곳을 넘지 못했어요. 우선 위쪽 벽으로 보세요.
支撐觀察|Support watch|下値支持線の観察|지지선 관찰
把前十期低點 {0} 元往右延伸。|Extend the previous ten-bar low, NT${'$'}{0}, to the right.|直前10本の安値{0}台湾ドルを右に延ばします。|직전 10개 봉의 저점 {0}대만달러를 오른쪽으로 늘려 봅니다.
收盤跌破了，反彈時要留意這裡是否轉為壓力。|The close broke below it. On a bounce, see if it turns into resistance.|終値で割り込みました。反発したとき、ここが抵抗に変わるかに注意です。|종가가 이 선을 깼어요. 반등할 때 저항으로 바뀌는지 살펴보세요.
本期測試這一帶，收盤守住了。|This bar tested the area, and the close held.|今回はこの付近を試し、終値で守りました。|이번 봉이 이 부근을 테스트했고, 종가는 지켜 냈어요.
本期最低 {0} 元，仍在支撐之上。|This bar's low was NT${'$'}{0}, still above support.|今回の安値は{0}台湾ドルで、まだ支持線の上です。|이번 저가는 {0}대만달러로 아직 지지선 위에 있어요.
五期均線|Five-bar average|5本移動平均|5봉 이동평균
藍線是最近五期的平均收盤價。|The blue line is the average close of the last five bars.|青い線は直近5本の終値の平均です。|파란 선은 최근 5개 봉의 평균 종가예요.
現在是 {0} 元，收盤剛好落在線上。|It is NT${'$'}{0}, and the close sits right on it.|今は{0}台湾ドルで、終値はちょうど線の上です。|지금은 {0}대만달러이고, 종가가 딱 선 위에 있어요.
現在是 {0} 元，收盤在均線之上，短線偏強。|It is NT${'$'}{0}. The close is above it, so the short term looks firm.|今は{0}台湾ドル。終値は平均線より上で、短期は強めです。|지금은 {0}대만달러. 종가가 평균선 위라 단기 흐름은 강한 편이에요.
現在是 {0} 元，收盤低於均線，短線偏弱。|It is NT${'$'}{0}. The close is below it, so the short term looks soft.|今は{0}台湾ドル。終値は平均線より下で、短期は弱めです。|지금은 {0}대만달러. 종가가 평균선 아래라 단기 흐름은 약한 편이에요.
量價對照|Volume and price|出来高と価格|거래량과 가격
本期成交約 {0} 張，是上期的 {1} 倍。|About {0} thousand shares traded, {1} times the previous bar.|今回の出来高は約{0}千株で、前回の{1}倍です。|이번 거래량은 약 {0}천 주로, 직전의 {1}배입니다.
成交增加，|Volume rose,|出来高は増え、|거래가 늘었고,
交投降溫，|Trading cooled,|売買は落ち着き、|거래는 식었고,
收盤走高。|and the close was higher.|終値は上がりました。|종가는 올랐어요.
收盤走低。|and the close was lower.|終値は下がりました。|종가는 내렸어요.
收盤持平。|and the close was flat.|終値は横ばいでした。|종가는 그대로예요.
影線拆解|Reading the wicks|ヒゲを読む|꼬리 읽기
最高 {0}，最低 {1}，振幅共 {2} 元。|High {0}, low {1}, a range of NT${'$'}{2}.|高値{0}、安値{1}、値幅は{2}台湾ドル。|고가 {0}, 저가 {1}, 변동폭은 {2}대만달러.
上影線較長，高檔有回吐。|The upper wick is longer, so gains were given back near the top.|上ヒゲが長く、高値圏で売られました。|위꼬리가 길어요. 높은 가격에서 매물이 나왔네요.
下影線較長，低檔有承接。|The lower wick is longer, so buyers stepped in near the bottom.|下ヒゲが長く、安値圏で買われました。|아래꼬리가 길어요. 낮은 가격에서 매수가 들어왔네요.
上下影線等長。|Both wicks are the same length.|上下のヒゲは同じ長さです。|위아래 꼬리 길이가 같아요.
上一期驗證|Checking the last call|前回の答え合わせ|지난 예측 확인
台積電 · 第 {0} 輪|TSMC · Round {0}|TSMC · 第{0}ラウンド|TSMC · {0}라운드
這是模擬行情。|This is a simulation.|これは模擬相場です。|시뮬레이션 시세입니다.
歷史回放。|This is a history replay.|過去チャートの再生です。|과거 차트 재생입니다.
台積電日線。|This is TSMC's daily chart.|TSMCの日足です。|TSMC 일봉입니다.
跟著橘色筆尖看最後一根。|Follow the orange tip to the last candle.|オレンジのペン先を追って、最後の1本を見ましょう。|주황색 펜 끝을 따라 마지막 봉을 보세요.
先看台積電這根 K 棒。|Start with this TSMC candle.|まずはTSMCのこのローソク足から。|먼저 TSMC의 이 봉부터 볼까요.
開盤 {0}，收在 {1} 元，較前期變動 {2} 元。|It opened at NT${'$'}{0} and closed at NT${'$'}{1}, a change of {2} from the previous bar.|始値{0}、終値{1}台湾ドル、前回比{2}台湾ドルです。|시가 {0}, 종가 {1}대만달러, 직전 대비 {2}대만달러입니다.
開盤 {0}，收在 {1} 元，較前期持平。|It opened at NT${'$'}{0} and closed at NT${'$'}{1}, level with the previous bar.|始値{0}、終値{1}台湾ドルで、前回と同じです。|시가 {0}, 종가 {1}대만달러로 직전과 같습니다.
多空劇本|Bull and bear scripts|強気と弱気のシナリオ|상승·하락 시나리오
前十期區間 {0} 到 {1} 元。|The previous ten bars ranged from NT${'$'}{0} to NT${'$'}{1}.|直前10本の値動きは{0}〜{1}台湾ドルの範囲。|직전 10개 봉의 범위는 {0}~{1}대만달러입니다.
已突破，回測時留意能否守住前高。|It has broken out. On a pullback, see if the old high holds.|上に抜けました。押したとき、前の高値を守れるかに注目です。|위로 돌파했어요. 되돌릴 때 이전 고점을 지키는지 보세요.
已跌破，反彈時觀察能否收復前低。|It has broken down. On a bounce, see if it regains the old low.|下に抜けました。反発したとき、前の安値を取り戻せるかに注目です。|아래로 깨졌어요. 반등할 때 이전 저점을 회복하는지 보세요.
往上要越過前高，往下若失守前低，就要重新評估。|Upward it must clear the old high. If it loses the old low, think again.|上なら前の高値を超えること、下なら前の安値を割ったら見直しです。|위로는 이전 고점을 넘어야 하고, 이전 저점을 잃으면 다시 판단해야 해요.
AI 方向挑戰|AI direction challenge|AI方向チャレンジ|AI 방향 챌린지
小型模型參考漲跌、均線和量能，下一期偏多。|A small model looked at price moves, the average and volume. It leans up for the next bar.|小さなモデルが値動き・平均線・出来高を見て、次は上と予想。|작은 모델이 등락, 평균선, 거래량을 보고 다음은 상승 쪽으로 봤어요.
小型模型參考漲跌、均線和量能，下一期偏空。|A small model looked at price moves, the average and volume. It leans down for the next bar.|小さなモデルが値動き・平均線・出来高を見て、次は下と予想。|작은 모델이 등락, 평균선, 거래량을 보고 다음은 하락 쪽으로 봤어요.
樣本很少，猜猜看，你也這麼想嗎？|It has very few samples. Do you agree? Take a guess.|サンプルはわずかです。あなたも同じ考え？予想してみて。|표본이 아주 적어요. 여러분 생각도 같나요? 맞혀 보세요.
模擬回顧，|Simulation review.|シミュレーションの振り返り。|시뮬레이션 복기.
歷史回顧，|History review.|過去チャートの振り返り。|과거 차트 복기.
上期模型偏多，|The model leaned up last time.|前回のモデルは上と予想。|지난번 모델은 상승 쪽이었고,
上期模型偏空，|The model leaned down last time.|前回のモデルは下と予想。|지난번 모델은 하락 쪽이었고,
這期收盤上漲{0} 元，|This bar closed NT${'$'}{0} higher.|今回の終値は{0}台湾ドル上昇。|이번 종가는 {0}대만달러 올랐어요.
這期收盤下跌{0} 元，|This bar closed NT${'$'}{0} lower.|今回の終値は{0}台湾ドル下落。|이번 종가는 {0}대만달러 내렸어요.
方向吻合。|The direction matched.|方向は当たりです。|방향이 맞았어요.
方向猜錯了，貓鬚也有失靈的時候。|The direction was wrong. Even whiskers misfire sometimes.|方向ははずれ。猫のヒゲも鈍る日があります。|방향은 틀렸어요. 고양이 수염도 빗나갈 때가 있죠.
這期收平，不計勝負。|This close was flat, so it does not count.|今回は横ばいなので、勝敗なしです。|이번 종가는 그대로라 승패에 넣지 않아요.
{0} / {1} 命中|{0} / {1} correct|{0} / {1} 的中|{0} / {1} 적중
猜對了！|Correct!|当たり！|맞혔어요!
猜錯了！|Wrong!|はずれ！|틀렸어요!
平盤不計分。|Flat, so no score.|横ばいは得点なし。|보합은 점수에 넣지 않아요.
收 {0} 元，再猜一次？|It closed at NT${'$'}{0}. Guess again?|終値は{0}台湾ドル。もう一度予想する？|종가 {0}대만달러. 다시 맞혀 볼까요?
已選上漲，本輪結束後揭曉。|You picked up. The answer comes after this round.|「上がる」を選択。このラウンドの後に答え合わせ。|상승을 골랐어요. 이번 라운드가 끝나면 공개됩니다.
已選下跌，本輪結束後揭曉。|You picked down. The answer comes after this round.|「下がる」を選択。このラウンドの後に答え合わせ。|하락을 골랐어요. 이번 라운드가 끝나면 공개됩니다.
成交量 / 張|Volume / 1,000 shares|出来高 / 千株|거래량 / 천 주
證交所 • 最新取得 {0}|TWSE • Latest {0}|台湾証取 • 最新 {0}|대만거래소 • 최신 {0}
連線異常 • 保留歷史資料|Offline • Keeping past data|接続エラー • 過去データを使用中|연결 오류 • 과거 데이터 유지
第{0}期|#{0}|第{0}期|{0}번째
動能｜RSI 14|Momentum: RSI 14|モメンタム｜RSI 14|모멘텀: RSI 14
十四期相對強弱指標是 {0}。|The 14-bar relative strength index is {0}.|14本の相対力指数は{0}。|14봉 상대강도지수는 {0}입니다.
動能偏熱，別把高讀數當作反轉訊號。|Momentum is hot, but a high reading is not a reversal signal.|過熱気味ですが、数値が高いだけでは反転の合図になりません。|과열된 편이지만, 높은 수치가 반전 신호는 아니에요.
動能偏冷，低讀數也可能持續。|Momentum is cold, and a low reading can last.|冷え気味です。低い数値が続くこともあります。|침체된 편이에요. 낮은 수치가 이어질 수도 있어요.
讀數介於三十和七十之間，看看收盤位置。|The reading is between 30 and 70, so look at where it closed.|数値は30から70の間。終値の位置を見てみましょう。|수치가 30과 70 사이예요. 종가 위치를 살펴보세요.
動能｜KD 9|Momentum: KD 9|モメンタム｜KD 9|모멘텀: KD 9
九期隨機指標，K 值 {0}，D 值 {1}。|The 9-bar stochastic shows K at {0} and D at {1}.|9本のストキャスティクスは、K値{0}、D値{1}。|9봉 스토캐스틱은 K값 {0}, D값 {1}입니다.
短線快線在慢線上方。|The fast line is above the slow line.|速い線が遅い線の上にあります。|빠른 선이 느린 선 위에 있어요.
短線快線在慢線下方。|The fast line is below the slow line.|速い線が遅い線の下にあります。|빠른 선이 느린 선 아래에 있어요.
短線快線與慢線重合。|The fast and slow lines overlap.|速い線と遅い線が重なっています。|빠른 선과 느린 선이 겹쳤어요.
缺口檢查|Gap check|窓のチェック|갭 확인
向上跳空，前高 {0} 到本期低點 {1} 之間沒有重疊。|A gap up. Nothing overlaps between the previous high {0} and this low {1}.|上に窓が開きました。前の高値{0}と今回の安値{1}の間に重なりがありません。|상승 갭입니다. 직전 고가 {0}, 이번 저가 {1}. 그 사이에 겹침이 없어요.
向下跳空，前低 {0} 到本期高點 {1} 之間留下缺口。|A gap down. There is a gap between the previous low {0} and this high {1}.|下に窓が開きました。前の安値{0}と今回の高値{1}の間が空いています。|하락 갭입니다. 직전 저가 {0}, 이번 고가 {1}. 그 사이가 비었어요.
兩根 K 棒的高低區間有交集。開盤和前收不同，也未必留下缺口喔。|The two candles overlap. An open that differs from the last close does not always leave a gap.|2本のローソク足は重なっています。始値が前の終値と違っても、窓が残るとは限りません。|두 봉의 범위가 겹쳐요. 시가가 직전 종가와 달라도 꼭 갭이 남는 건 아니에요.
動能｜MACD|Momentum: MACD|モメンタム｜MACD|모멘텀: MACD
十二、二十六期指數均線差 {0}，九期訊號線 {1}。兩者相差 {2} 元。|The 12-bar and 26-bar exponential averages differ by {0}. The 9-bar signal line is {1}, and the gap between the two is {2}.|12本と26本の指数平滑移動平均の差は{0}、9本のシグナル線は{1}。両者の差は{2}台湾ドルです。|12봉과 26봉 지수이동평균의 차이는 {0}, 9봉 시그널선은 {1}. 둘의 차이는 {2}대만달러입니다.
波動｜布林通道|Volatility: Bollinger Bands|ボラティリティ｜ボリンジャーバンド|변동성: 볼린저 밴드
二十期均價上下各兩個標準差，範圍從 {0} 到 {1} 元。|The bands sit two standard deviations either side of the 20-bar average, from NT${'$'}{0} to NT${'$'}{1}.|20本平均から上下に標準偏差2つ分、{0}〜{1}台湾ドルの範囲です。|20봉 평균에서 위아래로 표준편차 두 개씩, 범위는 {0}~{1}대만달러입니다.
收盤落在帶外。|The close is outside the band.|終値はバンドの外です。|종가가 밴드 밖에 있어요.
收盤還在通道內。|The close is still inside the band.|終値はまだバンドの中です。|종가는 아직 밴드 안에 있어요.
均線｜MA{0}|Moving average: MA{0}|移動平均線｜MA{0}|이동평균선: MA{0}
{0} 期的平均收盤價是 {1} 元。收盤與均線相差 {2} 元。|The {0}-bar average close is NT${'$'}{1}. The latest close differs from it by {2}.|{0}本の終値平均は{1}台湾ドル。終値との差は{2}台湾ドルです。|{0}봉 평균 종가는 {1}대만달러. 종가와의 차이는 {2}대만달러입니다.
趨勢｜平行通道|Trend: parallel channel|トレンド｜平行チャネル|추세: 평행 채널
連接十二期首尾收盤，再平移到最高和最低的偏離點。|Join the first and last closes of twelve bars, then shift the line to the farthest high and low.|12本の最初と最後の終値を結び、最も離れた高値と安値まで平行にずらします。|12개 봉의 처음과 마지막 종가를 잇고, 가장 벗어난 고가와 저가까지 평행으로 옮깁니다.
通道每期上移 {0} 元。|The channel rises NT${'$'}{0} per bar.|チャネルは1本ごとに{0}台湾ドル上がります。|채널은 봉마다 {0}대만달러씩 올라갑니다.
通道每期下移 {0} 元。|The channel falls NT${'$'}{0} per bar.|チャネルは1本ごとに{0}台湾ドル下がります。|채널은 봉마다 {0}대만달러씩 내려갑니다.
通道每期移動 {0} 元。|The channel moves NT${'$'}{0} per bar.|チャネルの動きは1本ごとに{0}台湾ドルです。|채널은 봉마다 {0}대만달러 움직입니다.
型態掃描｜雙頂|Pattern scan: double top|パターン探し｜ダブルトップ|패턴 찾기: 쌍봉
型態掃描｜雙底|Pattern scan: double bottom|パターン探し｜ダブルボトム|패턴 찾기: 쌍바닥
兩個轉折點 {0} 和 {1} 元，相距不到或等於百分之一。|Two turning points, NT${'$'}{0} and NT${'$'}{1}, are within one percent of each other.|2つの転換点{0}と{1}台湾ドルの差は1％以内です。|두 전환점 {0}, {1}대만달러의 차이는 1% 이내입니다.
這只是疑似雙頂，還得檢查頸線。|It may be a double top. The neckline still needs checking.|ダブルトップの疑いですが、ネックラインの確認が必要です。|쌍봉일 수 있지만 목선도 확인해야 해요.
這只是疑似雙底，還得檢查頸線。|It may be a double bottom. The neckline still needs checking.|ダブルボトムの疑いですが、ネックラインの確認が必要です。|쌍바닥일 수 있지만 목선도 확인해야 해요.
型態掃描｜三角收斂|Pattern scan: triangle|パターン探し｜三角もち合い|패턴 찾기: 삼각 수렴
最近兩個波峰降低、波谷墊高，有三角收斂跡象。方向還要等突破確認。|The last two peaks fell and the troughs rose, which hints at a triangle. Wait for a breakout to confirm the direction.|直近2つの山は下がり、谷は上がり、三角もち合いの気配です。方向はブレイクを待って確認しましょう。|최근 두 고점은 낮아지고 저점은 높아져 삼각 수렴이 보여요. 방향은 돌파를 기다려 확인하세요.
`;

export const { tr, localize } = translator(table);
/** Chinese and Japanese sentences touch; English and Korean need a space. */
const gap = locale === 'en' || locale === 'ko' ? ' ' : '';
export const join = (...sentences) => sentences.join(gap);
/** Reading time per character, for captions without voice. */
export const readingPace = { 'zh-TW': 255, en: 85, ja: 180, ko: 170 }[locale];
/** The exchange uses the Taiwanese year (115 = 2026). Only Chinese readers expect it. */
export const showDate = (date) =>
  locale === 'zh-TW'
    ? date
    : date.replace(/^(\d{3})\//, (_, year) => Number(year) + 1911 + '/');
export const findVoice = (voices) => {
  const wanted =
    locale === 'zh-TW' ? /^zh[-_]TW/i : new RegExp('^' + locale + '\\b', 'i');
  return (
    voices.find((v) => v.lang.replace('_', '-') === localeTag) ||
    voices.find((v) => wanted.test(v.lang.replace('_', '-'))) ||
    null
  );
};
export { localeTag };
