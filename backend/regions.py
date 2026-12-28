"""Measured cues only, on mono PCM. No audio, transcripts or timestamps leave the app."""

import numpy as np


def clipping_frames(frames):
    peak = np.abs(frames)
    # Three adjacent samples with identical high magnitude and polarity.
    flat = (
        (peak[:, 1:-1] >= 0.98)
        & (frames[:, :-2] == frames[:, 1:-1])
        & (frames[:, 2:] == frames[:, 1:-1])
    )
    peaks = flat.sum(axis=1)
    # Isolated full-scale samples can be ordinary sine crests.
    full = peak >= 32767 / 32768
    rail = full.sum(axis=1)
    adjacent = (
        full[:, :-1]
        & full[:, 1:]
        & (np.signbit(frames[:, :-1]) == np.signbit(frames[:, 1:]))
    ).any(axis=1)
    return (peaks > 0) | ((rail >= 3) & adjacent), rail, peaks


def cues(x, sr):
    items = []
    size = sr // 50
    frames = x[: len(x) // size * size].reshape(-1, size)
    rms = np.sqrt(np.mean(frames**2, axis=1))
    suspect, rail, peaks = clipping_frames(frames)

    def spans(mask, minimum, name, metric, step=0.02):
        transitions = np.flatnonzero(np.diff(np.r_[False, mask, False].astype(int)))
        for i, j in transitions.reshape(-1, 2):
            if j - i >= minimum:
                items.append(
                    dict(
                        start=round(float(i * step), 3),
                        end=round(float(j * step), 3),
                        name=name,
                        detail=metric(i, j),
                    )
                )

    spans(
        suspect,
        1,
        "Possible clipping",
        lambda i, j: (
            f"{int(rail[i:j].sum())} full-scale samples · {int(peaks[i:j].sum())} flat peak centers"
        ),
    )
    spans(
        rms < 0.003,
        25,
        "Prolonged quiet",
        lambda i, j: f"Maximum frame RMS {rms[i:j].max():.4f}",
    )
    spans(
        (rms >= 0.003) & (rms < 0.01),
        15,
        "Low level",
        lambda i, j: f"Maximum frame RMS {rms[i:j].max():.4f}",
    )
    # 200 ms Hann windows, 5 Hz resolution. Look only for persistent
    # narrow-band tones near mains frequencies and their first harmonics.
    size = sr // 5
    window = np.hanning(size)
    frequencies = []
    shares = []
    for start in range(0, len(x) - size + 1, size):
        sample = x[start : start + size]
        power = np.abs(np.fft.rfft((sample - sample.mean()) * window)) ** 2
        k = int(power.argmax())
        share = power[max(0, k - 1) : k + 2].sum() / max(float(power.sum()), 1e-20)
        shares.append(share)
        frequencies.append(k * 5 if share >= 0.85 and sample.std() >= 0.01 else 0)
    for hz in (50, 60, 100, 120):
        spans(
            np.asarray(frequencies) == hz,
            5,
            "Suspected tonal interference",
            lambda i, j: (
                f"{hz} Hz · ≥{min(shares[i:j]):.0%} narrow-band energy · may be intentional"
            ),
            0.2,
        )
    return sorted(items, key=lambda r: r["start"])
