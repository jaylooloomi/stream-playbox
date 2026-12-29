// The four recordings use different phrase lengths. Each endpoint is an
// inclusive caption count and (inside an MP3) a quiet cut in source seconds.
const scores = import.meta.glob('./spreads/*.json', { eager:true, import:'default' });

export function original(book, chapters, language) {
  const shots = scores[`./spreads/${book}.json`];
  const perChapter = shots.length / chapters.length;
  return shots.map(([actor, partner, action, prop, ends], index) => {
    const chapter = Math.floor(index / perChapter);
    const [from, cutIn] = index % perChapter ? shots[index-1][4][language] : [0,null];
    const [to, cutOut] = ends[language];
    const lines = [];
    let offset = 0;
    for (const clip of chapters[chapter]) {
      const first = Math.max(0, from-offset);
      const last = Math.min(clip.captions.length, to-offset);
      offset += clip.captions.length;
      if (first >= last) continue;
      const begin = first ? cutIn : 0;
      const end = last < clip.captions.length ? cutOut : clip.sec;
      const captions = clip.captions.slice(first,last).map(([t,s]) => [t-begin,s]);
      // Preserve punctuation and word spacing from the published manuscript.
      let cursor = 0;
      const positions = clip.captions.map(([,text]) => {
        const pos = clip.script.indexOf(text,cursor);
        cursor = pos + text.length;
        return pos;
      });
      const script = clip.script.slice(positions[first],positions[last]).trim();
      lines.push({offset:clip.offset, size:clip.size, begin, sec:end-begin,
        captions, onset_s:captions[0][0], script, actor,partner,action,prop,chapter});
    }
    return lines;
  });
}

// The illustration atlas is divided into quadrants. Keep the crop inside the
// chosen illustration even while the camera moves to the next focal point.
export function framePrint(img,id,page) {
  const [scale,x,y] = [[1.03,.5,.52],[1.32,.16,.32],[1.18,.83,.58],
    [1.46,.68,.18],[1.12,.27,.77]][page%5];
  const w=203*scale;
  img.style.width=img.style.height=w+'%';
  img.style.left=(-(id-1)%2*w/2-(w/2-100)*x)+'%';
  img.style.top=(-Math.floor((id-1)%4/2)*w/2-(w/2-100)*y)+'%';
}
