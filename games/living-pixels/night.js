export function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// Mission seeds use bits 4-5 for the pickup and bit 8 for the crossing.
// Swap bits 6 and 8 on both sides of the counter step so these become
// its three lowest bits without changing how saved nights are decoded.
function swapCrossingBit(seed) {
  // Invert both swapped bits on odd pickups to avoid consecutive visits
  // to the same home. Applying this mapping twice restores the input.
  const flip = ((seed >>> 6) ^ (seed >>> 8) ^ (seed >>> 4)) & 1;
  return (seed ^ (flip << 6) ^ (flip << 8)) >>> 0;
}

// Advance the upper 28 bits independently so choosing a show cannot trap
// the tour in a short cycle. Keep the existing seed & 3 and seed % 3 decoders.
export function nextSeed(seed, previousEnding = seed % 3) {
  const advance = (value) =>
    swapCrossingBit((Math.imul(swapCrossingBit(value) >>> 4, 1664525) + 1013904223) << 4);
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
