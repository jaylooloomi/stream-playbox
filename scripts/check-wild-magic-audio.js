const { createSoundscape } = await import("../games/wild-magic/sound.js");
async function measure(event, id = 0, pan = 0, repeat = 1) {
  const ctx = new OfflineAudioContext(2, 64000, 48000);
  const sound = createSoundscape(ctx);
  sound.volume(0.72);
  for (let i = 0; i < repeat; i++) sound.effect(event, id, pan);
  const audio = await ctx.startRendering();
  const levels = [0, 1].map((i) => {
    const x = audio.getChannelData(i);
    let peak = 0,
      sum = 0;
    for (const v of x) {
      peak = Math.max(peak, Math.abs(v));
      sum += v * v;
    }
    return [peak, Math.sqrt(sum / x.length)];
  });
  return levels;
}
const result = {};
for (let i = 0; i < 6; i++) result["spell" + i] = await measure("spell", i);
for (const e of ["solved", "early", "bond", "miss", "starReady"])
  result[e] = await measure(e);
result.left = await measure("fox", 0, -1);
result.right = await measure("fox", 0, 1);
result.stress = await measure("solved", 0, 0, 100);

for (const [key, channels] of Object.entries(result)) {
  for (const [i, [peak, rms]] of channels.entries()) {
    const silent = (key === "left" && i === 1) || (key === "right" && i === 0);
    if (!(peak < 1 && (silent ? rms < 1e-6 : rms > 0.0001)))
      throw new Error(key + " channel " + i + " peak " + peak + " RMS " + rms);
  }
}
console.table(
  Object.entries(result).map(([effect, [[left], [right]]]) => ({
    effect,
    left,
    right,
  })),
);

async function renderWind(gust, windSide, inside = false) {
  const ctx = new OfflineAudioContext(2, 96000, 48000);
  // Schedule a live game frame before offline rendering starts.
  const clock = new Proxy(ctx, {
    get(target, key) {
      if (key === "state") return "running";
      const prop = target[key];
      return typeof prop === "function" ? prop.bind(target) : prop;
    },
  });
  const sound = createSoundscape(clock);
  sound.volume(0.72);
  sound.update({
    gust,
    windSide,
    inside,
    night: 0,
    cue: "",
    speed: 0,
    height: 0,
    surface: -1,
  });
  const audio = await ctx.startRendering();
  // Exclude the opening bird call and gain ramp.
  return [0, 1].map((channel) => {
    const data = audio.getChannelData(channel).subarray(48000);
    return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
  });
}
const calm = await renderWind(0.48, 0);
const strong = await renderWind(1.52, 0);
const left = await renderWind(1, -1);
const right = await renderWind(1, 1);
const tower = await renderWind(1.52, 1, true);
if (!(left[0] > 1.25 * left[1] && right[1] > 1.25 * right[0]))
  throw Error("Wind did not follow camera");
if (!(
  strong[0] > calm[0] * 1.7 &&
  tower[0] < strong[0] * 0.2 &&
  Math.abs(tower[0] - tower[1]) < 0.00001
))
  throw Error("Gust or shelter mix failed");
console.log(JSON.stringify({ calm, strong, left, right, tower }));
