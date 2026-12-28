import { expect, it } from 'vitest';
import { smoothLoop } from './mixer';

it.each([44100, 48000, 96000])(
  'smooths only the seam at %i Hz',
  (sampleRate) => {
    const channels = [0.25, -0.12].map((offset) =>
      Float32Array.from({ length: 2048 }, (_, i) => (offset * i) / 2048),
    );
    const originals = channels.map((channel) => channel.slice());
    smoothLoop({
      sampleRate,
      numberOfChannels: channels.length,
      getChannelData: (i) => channels[i],
    });
    const width = Math.round(sampleRate / 1000);
    for (const [i, channel] of channels.entries()) {
      expect(channel.slice(width, -width)).toEqual(
        originals[i].slice(width, -width),
      );
      expect(channel[0] - channel[channel.length - 1]).toBeCloseTo(
        originals[i][1],
        6,
      );
    }
  },
);
