export function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Advance the upper 28 bits independently so choosing a show cannot trap
// the tour in a short cycle. Keep the existing seed & 3 and seed % 3 decoders.
export function nextSeed(seed, previousEnding = seed % 3) {
  const advance = (value) =>
    ((Math.imul(value >>> 4, 1664525) + 1013904223) << 4) >>> 0;
  const base = advance(seed);
  const random = makeRandom(base ^ seed);
  const climate = ((seed & 3) + 1 + Math.floor(random() * 3)) % 4;
  // The low bit of the counter alternates. Pair consecutive transitions
  // around the same even state, so every four autoplay nights show all three.
  const anchor = base & 16 ? advance(base) : base;
  const ending = (previousEnding + 1 + (anchor >>> 31)) % 3;
  const candidate = base + climate;
  // Adding four keeps the weather and advances the ending by one modulo three.
  return candidate + 4 * ((ending + 3 - candidate % 3) % 3);
}
