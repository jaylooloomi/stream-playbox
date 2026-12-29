const editions = import.meta.glob('./leads/*.json', { eager: true, import: 'default' });
const tracks = import.meta.glob('./voyage/*.json', { eager: true, import: 'default' });

const feelings = [
  /怕|恐|緊張|擔心|焦慮|scared|afraid|nervous|worr|anxious|怖|こわ|不安|무섭|무서|걱정|두려/i,
  /難過|傷心|想念|委屈|寂寞|哭|悲|sad|lonely|miss|寂|さびし|슬|외로|보고 싶/i,
  /生氣|憤怒|氣噗噗|火大|angry|mad|upset|怒|ぷんぷん|화가|화나|짜증/i,
  /開心|快樂|高興|興奮|幸福|happy|glad|excited|嬉|うれし|楽|기쁘|기뻐|행복|신나/i,
];

export function voyage(n, locale, profile) {
  const { pal, age, feeling } = profile;
  const lang = locale === 'zh-TW' ? 'zh' : locale;
  const bank = tracks['./voyage/' + lang + '.json'];
  const friend = ['月兔', '小熊', '小狐狸'].indexOf(pal);
  const mood = feelings.findIndex(re => re.test(feeling));
  const branch = 88 + (mood < 0 ? 4 : mood) * 3;

  const story = editions['./leads/' + n + '.json'];
  const voices = editions['./leads/0.json'][lang];
  const clip = i => ({ ...voices[i], source: 'cast' });
  const interlude = i => ({ ...bank[i], source: 'mood' });
  const name = profile.child === '小葵' ? 0 :
    profile.defaults?.includes('child') ? 1 : -1;
  return story[lang].map((line, page) => {
    const [actor, action, prop] = story.cast[page];
    const lines = [];
    const call = [0, 6, 12, 19].includes(page);
    if (name >= 0 && call) lines.push(clip(name));
    if (page === 0) lines.push(clip(8 + friend), interlude(age <= 5 ? 84 : 85));
    if (page === 3) lines.push(interlude(branch));
    if (page === 5 || page === 14) lines.push(clip(5 + friend));
    if (page === 10) lines.push(interlude(branch + 1));
    if (page === 18) lines.push(interlude(branch + 2));
    if (page === 19) lines.push(clip(11 + friend));
    lines.push({ ...line, source: 'scene', actor, action, prop, mood,
      call: call && name < 0 });
    return lines;
  });
}
export function dedication({child, age, feeling}, locale) {
  return {
    'zh-TW': [age+' 歲的'+child+'說：','「我今天'+feeling+'。」'],
    en: [child+', age '+age+', says,','“I feel '+feeling+'.”'],
    ja: [age+'歳の'+child+'の気持ちは、','「'+feeling+'」。'],
    ko: [age+'살 '+child+'의 마음은,','“'+feeling+'”.'],
  }[locale];
}
