import { createProp, recipes } from './props';
import { sample } from './import';
import { families, synth } from './timbre';

// One bounded pass. No game or round RNG is consumed on this thread.
for (const family of new Set(families)) {
  for (let stage = 0; stage < 3; stage++) {
    const wave = synth(family, stage);
    self.postMessage(
      { key: family + stage, wave },
      { transfer: [wave.buffer] },
    );
  }
}
for (let id = 0; id < recipes.length; id++) {
  const geometry = createProp(id);
  const { height, points } = sample(geometry);
  const { position, normal, color } = geometry.attributes;
  const index = geometry.index!.array;
  const arrays = [position.array, normal.array, color.array, index];
  self.postMessage(
    { id, height, points: points.map((p) => p.toArray()), arrays },
    { transfer: arrays.map((a) => a.buffer) },
  );
}
self.close();
