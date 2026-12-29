// Two ages of the same traveller. Their matching brooch survives the years.
function traveller(old) {
  const hair=old?'#dad7ca':'#532c24';
  const coat=old?'#435769':'#a83d38';
  const glasses=old?'<path d="M30 47h40" stroke="#784622" stroke-width="3"/><circle cx="36" cy="48" r="8" fill="#faf6dd"/><circle cx="64" cy="48" r="8" fill="#faf6dd"/>':'';
  return `<path fill="#532c24" d="M30 93v-9h16v9zm23 0v-9h17v9z"/>
    <path fill="${coat}" d="M20 87Q25 55 50 56T80 87Q53 95 20 87Z"/>
    <path d="M24 80Q45 85 75 80" fill="none" stroke="#e5b468" stroke-width="4"/>
    <circle cx="50" cy="17" r="14" fill="${hair}"/>
    <ellipse cx="50" cy="42" rx="35" ry="28" fill="${hair}"/>
    <path d="M21 42Q41 40 51 27Q60 39 79 42Q78 67 50 67T21 42Z" fill="#ffdaac"/>
    ${glasses}
    <g fill="#3f251e"><circle cx="36" cy="48" r="2.7"/><circle cx="64" cy="48" r="2.7"/></g>
    <g fill="#ea9476"><ellipse cx="28" cy="55" rx="5" ry="3"/><ellipse cx="72" cy="55" rx="5" ry="3"/></g>
    <path d="M45 56q5 6 10 0" stroke="#78331d" stroke-width="2" fill="none"/>
    <path fill="#ffec97" d="M50 64l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1Z"/>`;
}
// Cut paper accessories. All paths are drawn in a 100 × 100 box.
const paper = {
 dust:'<g fill="#ffe0ad"><circle cx="23" cy="18" r="6"/><circle cx="61" cy="73" r="9"/><circle cx="83" cy="51" r="4"/><circle cx="41" cy="38" r="6"/><circle cx="25" cy="87" r="5"/></g>',
 petal:'<path fill="#ef928e" d="M32 88Q-12 26 38 9L51 20L69 7Q112 47 32 88Z"/><path d="M32 88L62 29" fill="none" stroke="#fff1bc" stroke-width="4"/>',
 chair:'<path fill="#995030" d="M15 42V8Q47 -3 78 8V42H70V18H24V42ZM11 42H92V57H11ZM16 57H25V96H16ZM74 57H83V96H74Z"/><path fill="#efba75" d="M14 44H88V50H14Z"/>',
 van:'<path d="M3 18H61V39H80L98 58V78H3Z" fill="#c45b3a"/><path d="M6 21H58V64H6Z" fill="#f0cc85"/><path fill="#234856" d="M66 44H78L91 58H66Z"/><g fill="#352538" stroke="#f7d59d" stroke-width="3"><circle cx="23" cy="78" r="12"/><circle cx="79" cy="78" r="12"/></g><path d="M16 53L16 38L32 27L47 38V53Z" fill="#8b3e2b"/>',
 emptyBed:'<path fill="#824825" d="M5 30Q50 9 95 30V92H5Z"/><rect x="13" y="31" width="74" height="43" rx="7" fill="#f9dea7"/><path fill="#184464" d="M6 52Q50 41 94 52V85H6Z"/><path d="M6 79H94" stroke="#bb4e2e" stroke-width="6"/>'+[20,50,80].map(x=>`<path transform="translate(${x} 61)" fill="#ffe6a2" d="M0 -7 2 -2 8 -2 3 2 4 7 0 4 -5 7 -3 2 -8 -2 -2 -2Z"/>`).join(''),

 grandma:traveller(true), girl:traveller(false),
 letter:'<path fill="#fff1bc" d="M4 28H96V90H4Z"/><path fill="#d59049" d="M4 28L50 72L96 28"/><path fill="#fff5d4" d="M4 28L50 63L96 28"/><circle cx="50" cy="62" r="9" fill="#aa382a"/>',
 ticket:'<path fill="#ffd385" d="M4 38V23H96V38Q78 50 96 62V77H4V62Q22 50 4 38Z"/><path d="M65 25V75M24 40H55M24 51H55M24 62H44" stroke="#88442a" stroke-width="4" stroke-dasharray="4 2"/>',
 bell:'<circle cx="50" cy="83" r="11" fill="#b96524"/><path fill="#ffbc37" d="M44 16V7H56V16Q80 21 79 53L92 78H8L21 53Q20 21 44 16Z"/><path d="M41 25L35 56L26 68" stroke="#fff5c8" stroke-width="7" fill="none"/>',
 thorn:'<path fill="none" stroke="#714127" stroke-width="10" d="M5 95Q85 97 32 61T94 15"/><path fill="#9b432b" d="M32 75L7 50L16 80M49 62L78 49L52 43M34 28L17 3L48 21M66 22L84 46L82 18"/>',
 note:'<path fill="#ffe168" d="M32 16L90 4V72A15 12 0 1 1 82 61V29L40 38V83A15 12 0 1 1 32 72Z"/>',
 candy:'<path fill="#ffe1a2" d="M0 18L50 50L100 18V82L50 50L0 82Z"/><circle cx="50" cy="50" r="29" fill="#ef7862"/><path stroke="white" stroke-width="7" d="M28 37L53 77M47 23L72 63"/>',
 pillow:'<path fill="#ffeed4" d="M4 17Q50 28 96 17Q88 50 96 83Q50 72 4 83Q12 50 4 17Z"/><path fill="#d4a76f" d="M4 83L10 63Q48 76 94 68L96 83Q50 72 4 83"/>',
 wind:'<path fill="none" stroke="#dffbff" stroke-width="7" stroke-linecap="round" d="M5 45H67A16 16 0 1 0 52 27M22 62H85A11 11 0 1 1 74 75M8 30H29"/>',
 cloud:'<path fill="#ecfaff" d="M20 84A21 21 0 0 1 19 42A29 29 0 0 1 75 39A23 23 0 0 1 80 84Z"/><path fill="#b5d6da" d="M9 75Q46 84 99 61Q94 86 78 85H20Z"/>',
 drop:'<path fill="#5ac7ea" d="M50 4Q117 91 50 98Q-17 91 50 4Z"/><path d="M31 56Q22 70 36 79" fill="none" stroke="white" stroke-width="6"/>',
 seed:'<path fill="#64391e" d="M53 5Q108 93 48 95Q-7 90 53 5Z"/><path d="M50 29Q17 84 47 80" fill="#db8b4c"/>',
 root:'<path fill="none" stroke="#b37b42" stroke-width="6" d="M50 0L51 30L21 79M51 30L69 64L94 77M50 39L48 98M65 58L74 91M30 63L4 70"/>',
 rotor:Array.from({length:4},(_,i)=>'<path transform="rotate('+i*90+' 50 50)" fill="#efbf69" d="M47 50L34 4H55L53 50Z"/>').join('')+'<circle cx="50" cy="50" r="8" fill="#783717"/>',
 yarn:'<circle cx="50" cy="50" r="44" fill="#2673ac"/><path fill="none" stroke="#a6dcec" stroke-width="5" d="M15 58Q31 12 74 17M16 75Q41 18 88 36M29 87Q52 36 90 49M13 37Q36 70 74 85M31 17Q37 44 90 66"/>',
 fish:'<path fill="#ffb757" d="M96 50Q61 0 26 41L5 19V81L26 59Q61 100 96 50Z"/><circle cx="76" cy="45" r="4" fill="#422a29"/>',
 leaf:'<path fill="#ec6530" d="M8 8Q89 4 88 80Q16 100 8 8Z"/><path d="M95 95L22 20M67 65L71 43M46 42L29 45" stroke="#ffdb7c" stroke-width="5"/>',
 swan:'<path fill="#fff9e7" d="M5 48L62 62Q43 6 76 10Q88 9 90 26L80 29Q74 13 70 32C108 106 20 111 5 48Z"/><path fill="#f0d7b5" d="M12 51L62 76L33 45L68 67L65 87Z"/><path fill="#fd9c36" d="M79 26L99 34L87 21Z"/><circle cx="81" cy="19" r="3"/>',
 ladder:'<path stroke="#fff1c4" stroke-width="6" d="M25 0V100M75 0V100M25 12H75M25 34H75M25 56H75M25 78H75M25 94H75"/>',
 fan:'<path fill="#f19569" d="M50 94L3 33Q50-11 97 33Z"/><path stroke="#ffd889" stroke-width="4" d="M50 94L18 24M50 94L41 16M50 94L63 17M50 94L82 22"/>',
 cap:'<path fill="#254269" d="M4 36L50 15L96 36L80 66H20Z"/><path fill="#dca344" d="M19 60H81L98 75H17Z"/><circle cx="50" cy="43" r="9" fill="#ffeab0"/>',
 slice:'<path fill="#fdf2cc" stroke="#dc4227" stroke-width="7" d="M9 32Q50 115 91 32Z"/>',
 ripple:'<ellipse cx="50" cy="78" rx="47" ry="13" fill="none" stroke="#bbf1ff" stroke-width="5"/>',
 snow:'<path stroke="#fff9e9" stroke-width="8" d="M50 4V96M9 27L91 73M9 73L91 27M32 11L50 27L68 11M32 89L50 73L68 89"/>',
 beam:'<path d="M0 45L99 12V88L0 54Z" fill="#ffe090" opacity=".75"/>',
};
export function propURL(name) {
  if(!paper[name])return import.meta.env.BASE_URL+'paper/'+name+'.webp';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="#ac763b" stroke-width="1.5" stroke-linejoin="round">'+paper[name]+'</g></svg>');
}
