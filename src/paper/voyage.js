// The child and guide travel through the book together. The original cast
// stays intact, even when the chosen companion is the same species.
const tracks = import.meta.glob('./voyage/*.json', { eager: true, import: 'default' });

const feelings = [
  /怕|恐|緊張|擔心|焦慮|scared|afraid|nervous|worr|anxious|怖|こわ|不安|무섭|무서|걱정|두려/i,
  /難過|傷心|想念|委屈|寂寞|哭|悲|sad|lonely|miss|寂|さびし|슬|외로|보고 싶/i,
  /生氣|憤怒|氣噗噗|火大|angry|mad|upset|怒|ぷんぷん|화가|화나|짜증/i,
  /開心|快樂|高興|興奮|幸福|happy|glad|excited|嬉|うれし|楽|기쁘|기뻐|행복|신나/i,
];

export function voyage(n, pages, locale, profile) {
  const { pal, age, feeling } = profile;
  const lang = locale === 'zh-TW' ? 'zh' : locale;
  const bank = tracks['./voyage/' + lang + '.json'];
  const friend = ['月兔', '小熊', '小狐狸'].indexOf(pal);
  const mood = feelings.findIndex(re => re.test(feeling));
  const branch = 88 + (mood < 0 ? 4 : mood) * 3;
  const firstTask = (n - 1) * 4 + Number(n > 9);
  const scene = (index, action) => ({ ...bank[index], action, mood });
  return pages.map((pair, p) => {
    const lines = [];
    if (!p) lines.push(scene(81 + friend,'hand'), scene(age <= 5 ? 84 : 85,'fold'),
      scene(branch,'feeling'), scene(86,'sail'));
    if (p === Math.floor(pages.length / 2)) lines.push(scene(branch + 1,'feeling'));
    lines.push(scene(firstTask + p,'quest'), ...pair);
    if (p === pages.length - 1) lines.push(scene(branch + 2,'home'), scene(87,'sleep'));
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
