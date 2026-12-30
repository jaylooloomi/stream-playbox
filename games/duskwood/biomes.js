// Each new strip carries its own climate. Old tiles leave one row at a time.
export const biomes = [
  // ground, sky, motes, size, fall speed, score, tree / wall / fire / spring / crystal thresholds
  [0x40865b,0xd3ffec,0xffed65,.049,-.15,0,[.23,.28,.32,.40,.53]],
  [0x396b69,0x86c4bf,0xbdeedd,.065,-.06,3,[.11,.18,.20,.37,.49]],
  [0x8d432f,0xffb779,0xff7627,.057,-.58,2,[.08,.21,.39,.42,.52]],
  [0x7095bb,0xc4eaff,0xfaffff,.072,.52,1,[.14,.24,.27,.37,.5]],
  [0x514477,0xc5acff,0xe0aaff,.052,-.21,3,[.05,.32,.37,.41,.59]],
  [0x49652e,0xccffa2,0x78ffb1,.079,-.26,4,[.19,.22,.25,.39,.58]],
  [0x595762,0xa2acda,0xcad0fa,.041,.19,3,[.04,.36,.41,.44,.55]],
  [0x303974,0xc195ff,0xff8efa,.062,-.46,4,[.09,.19,.28,.39,.65]],
];
export const zone = (seed, depth) => (seed % 8 + Math.floor(Math.max(0,depth) / 8)) % 8;
export function edgeItem(index, roll) {
  const k = biomes[index][6].findIndex(limit => roll < limit);
  return [1,2,3,4,7][k] ?? 0;
}
