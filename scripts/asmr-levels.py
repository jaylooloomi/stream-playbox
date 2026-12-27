"""Measure integrated source loudness for ASMR playback. Run at repo root with FFmpeg."""
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from math import isfinite

ROOT = Path('games/asmr')

def measure(path):
    result = subprocess.run(
        ['ffmpeg', '-nostdin', '-hide_banner', '-i', str(path),
         '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
        capture_output=True, check=True,
    )
    log = result.stderr.decode()
    report, _ = json.JSONDecoder().raw_decode(log[log.rindex('{'):])
    level = float(report['input_i'])
    if not isfinite(level):
        raise ValueError(path)
    return path.stem, level

if __name__ == '__main__':
    with ThreadPoolExecutor(4) as pool:
        levels = dict(pool.map(measure, ROOT.glob('*.mp3')))
    if not levels:
        raise RuntimeError('No MP3 sources found')
    (ROOT/'levels.json').write_text(
        json.dumps(levels, indent=2, sort_keys=True)+'\n', encoding='utf8')
