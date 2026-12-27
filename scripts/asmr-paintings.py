"""Decode the actual landscape catalog and check dimensions and duplicate pixels."""
from collections import Counter
from hashlib import sha256
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1] / "games" / "asmr" / "paintings"
sizes = Counter()
seen = {}
for number in range(1, 142):
    hd = root / f"{number}-hd.webp"
    selected = hd if hd.exists() else root / f"{number}.webp"
    with Image.open(selected) as image:
        pixels = image.convert("RGB")
        width, height = pixels.size
        assert abs(width / height - 16 / 9) < 0.04, (selected, pixels.size)
        if hd.exists() or number in (1, 19):
            assert width >= 1500, (selected, pixels.size)
        digest = sha256(pixels.tobytes()).digest()
        assert digest not in seen, (selected, seen.get(digest))
        seen[digest] = selected
        sizes[pixels.size] += 1

print(len(seen), "distinct decoded landscape images", dict(sizes))
