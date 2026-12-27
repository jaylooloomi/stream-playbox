"""Classify observed free motion. Planned paths and camera cues do not count."""
from pathlib import Path
import json,math,sys
root=Path(__file__).resolve().parent.parent/'evidence'/'harvest'
label=sys.argv[1]
data=json.loads((root/(label+'-endings.json')).read_text())
names=['跨碗回收','外緣停筷','上沿撒落','雙碗間落筷']
types=['白米','玉米','紅扁豆','綠豆','紅豆','黑米','豌豆','黃豆']
lines=['|輪|食材|收尾|放手時間|最緊張的瞬間（放手後）|最後對／錯／碗外|連續畫面|','|---|---|---|---|---|---|---|']
total=0
for row in data['rounds']:
    n=row['round']
    tr=row['trace']
    assert tr and tr[-1][0]>=34.7
    end=tr[-1][1:]
    results=[p[-1] for p in end]
    choices=[]
    for j,g in enumerate(end,1):
        samples=[(a[0],a[j]) for a in tr]
        dist=lambda p:math.hypot(p[0]-2.04*row['side'],p[1]+2.14)-1.82
        ground=[(t,p) for t,p in samples if p[2]<=.16]
        assert ground
        t,q=min(ground,key=lambda v:abs(dist(v[1])))
        states=[p[-1] for _,p in ground]
        if g[-1]!=2 and 2 in states:
            event='從碗內滾出';priority=4
            t,q=ground[1+max(i for i,s in enumerate(states) if s==2)]
        elif g[-1]==2 and any(x!=2 for x in states):
            event='越線回碗';priority=4
            t,q=ground[1+max(i for i,s in enumerate(states) if s!=2)]
        elif g[-1]!=2:
            event='錯碗' if g[-1]<0 else '落在碗外';priority=3
            t,q=ground[0]
        elif abs(dist(q))<=.08:
            event='擦邊留碗';priority=2
        elif row['rescue'] and g[-1]==2:
            event='從錯碗救回';priority=2
            t,q=ground[0]
        else:
            event='平穩落下';priority=0
        choices.append((priority,-abs(dist(q)),j,t,event))
    pr,d,j,t,event=max(choices)
    total+=int(pr>0)
    ts=row['wall']
    pics=[p for p in data['pictures'] if p['round']==n]
    assert len(pics)==4
    link=' '.join(f"[{p['elapsed']-ts:+.2f}](./{p['name']})" for p in pics)
    kind='／'.join(types[i] for i in row['pair'])
    style=names[row['style']]
    if row['style']==0 and not row['rescue']:style='繞弧回中'
    lines.append(f"|{n}|{kind}|{style}|{int(ts//60):02}:{ts%60:05.2f}|+{t-row['release']:.2f}s 第{j}粒{event}，距邊 {-d:.3f}|{results.count(2)}／{results.count(-1)}／{results.count(0)}|{link}|")
print(total,'/',len(data['rounds']))
(root/(label+'-review.md')).write_text(f"""# 連續收尾紀錄

有事件 {total} 輪，共 {len(data['rounds'])} 輪。以實際放手為零點，逐粒檢查中心高度不超過 0.16 的採樣。跨線取最後一次跨線後首筆，救回和落在碗外取首次落地，其餘取最靠近碗邊的一筆，位置單位為場景座標。落地後跨線、最後錯碗或碗外、距邊緣不超過 0.08、實際從錯碗救回才列入。每輪只計一次。其餘列最接近的一刻，不算意外。結果取本撮在換盤前 34.9 秒的實際位置，與遊戲積分獨立。連結標示截圖請求相對於放手的秒數，開頭時間為本次量測的實際經過時間。

"""+'\n'.join(lines)+'\n',encoding='utf8')
if label=='final':
    assert len(data['rounds'])==20 and total>=12 and len({r['style'] for r in data['rounds']})>=4
