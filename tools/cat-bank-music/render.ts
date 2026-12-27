import { LOOP_PAD, MUSIC_LABEL, MUSIC_STYLES, type MusicStyle } from '../../src/cat-bank/music';
import { renderAmbience, renderMusic } from './compose';

const SEED = 7;

/** 16-bit 立體聲 WAV，頭尾各接上循環的另一端 */
export async function renderWav(style: MusicStyle, kind: 'music' | 'amb'): Promise<Uint8Array> {
  const buf = await (kind === 'music' ? renderMusic : renderAmbience)(style, SEED);
  const pad = Math.round(LOOP_PAD * buf.sampleRate);
  const n = buf.length + pad * 2;
  const out = new DataView(new ArrayBuffer(44 + n * 4));
  const text = (at: number, s: string): void => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  out.setUint32(4, 36 + n * 4, true);
  text(8, 'WAVEfmt ');
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 2, true);
  out.setUint32(24, buf.sampleRate, true);
  out.setUint32(28, buf.sampleRate * 4, true);
  out.setUint16(32, 4, true);
  out.setUint16(34, 16, true);
  text(36, 'data');
  out.setUint32(40, n * 4, true);
  const ch = [buf.getChannelData(0), buf.getChannelData(1)];
  for (let i = 0; i < n; i++) {
    const src = (i - pad + buf.length) % buf.length;
    for (let c = 0; c < 2; c++) out.setInt16(44 + i * 4 + c * 2, Math.round(ch[c][src] * 32767), true);
  }
  return new Uint8Array(out.buffer);
}

for (const style of MUSIC_STYLES) {
  const b = document.createElement('button');
  b.textContent = MUSIC_LABEL[style];
  b.onclick = async () => {
    for (const kind of ['music', 'amb'] as const) {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([(await renderWav(style, kind)) as BlobPart], { type: 'audio/wav' }));
      a.download = kind === 'music' ? `${style}.wav` : `${style}-amb.wav`;
      a.click();
    }
  };
  document.getElementById('list')!.append(b);
}
