"""Draw a blind, shuffled time-frequency comparison. Labels reveal no event names."""

import random
import sys
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from scipy.io import wavfile
from scipy.signal import stft

folder = Path(sys.argv[1])
names = sorted(folder.glob("*.wav"))
random.Random(16178).shuffle(names)
assert len(names) == 6
fig, axes = plt.subplots(3, 2, figsize=(11, 7), layout="constrained")
for label, ax, file in zip("ABCDEF", axes.flat, names):
    rate, stereo = wavfile.read(file)
    sound = stereo[: int(rate * 0.5)].mean(axis=1)
    f, t, z = stft(sound, rate, nperseg=1200, noverlap=1104, nfft=4096)
    ax.pcolormesh(
        t * 1000,
        f[:155],
        20 * np.log10(abs(z[:155]) + 1e-7),
        vmin=-75,
        vmax=-22,
        cmap="magma",
        shading="auto",
    )
    ax.set(xlim=(0, 500), ylim=(0, 1650), title=label, ylabel="Hz", xlabel="ms")
    print(label, file.stem)
fig.savefig(sys.argv[2], dpi=118)
