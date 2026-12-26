import { parse, sample } from './import';
self.onmessage = async ({ data: file }: MessageEvent<File>) => {
  try {
    const g = await parse(file);
    const { points, height } = sample(g);
    const positions = g.attributes.position.array as Float32Array;
    const normals = g.attributes.normal.array as Float32Array;
    const indices = g.index?.array;
    postMessage(
      {
        positions,
        normals,
        indices,
        height,
        points: points.map((p) => p.toArray()),
      },
      {
        transfer: [
          positions.buffer,
          normals.buffer,
          ...(indices ? [indices.buffer] : []),
        ],
      },
    );
  } catch {
    postMessage(null);
  }
};
