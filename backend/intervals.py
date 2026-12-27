"""Offline only. Read private V11 records, emit just the public study summary on stdout."""

import json
import sys
from pathlib import Path

import numpy as np

LANGUAGES = ("bengali", "hindi", "marathi", "tamil", "telugu")
SEED = 20261227
ITERATIONS = 10000


def resample(counts):
    # One row per independent speaker. Reuse each draw for BOTH scoring profiles.
    if (
        counts.shape != (5, 20, 4)
        or counts.dtype.kind not in "iu"
        or (counts < 0).any()
        or (counts[:, :, [1, 3]] == 0).any()
    ):
        raise ValueError("Only the complete V11 speech cohort is supported")
    rng = np.random.Generator(np.random.PCG64(SEED))
    totals = np.zeros((ITERATIONS, 4), dtype=np.int64)
    for group in counts:
        totals += group[rng.integers(0, len(group), size=(ITERATIONS, len(group)))].sum(
            axis=1
        )

    def rates(t):
        a = t[..., 0] / t[..., 1]
        b = t[..., 2] / t[..., 3]
        return np.stack([a, b, a - b], axis=-1)

    bounds = np.percentile(rates(totals), [2.5, 97.5], axis=0, method="linear")
    return dict(
        n=100,
        perLanguage=20,
        languages=LANGUAGES,
        seed=SEED,
        iterations=ITERATIONS,
        rows=np.vstack([rates(counts.sum(axis=(0, 1))), bounds]).T.tolist(),
    )


def study(data):
    if len(data) != 100 or any(
        len({r[k] for r in data if r[k]}) != 100 for k in ["speaker_hash", "sha256"]
    ):
        raise ValueError("Incomplete or repeated speech units")
    groups = []
    for lang in LANGUAGES:
        rows = []
        for r in data:
            if r["language"] != lang:
                continue
            p = r["provider"]
            if p["ok"] is not True:
                raise ValueError("Unscored recording")
            rows.append(
                [p[m][k] for m in ("strict", "normalized") for k in ("errors", "words")]
            )
        groups.append(rows)
    counts = np.asarray(groups)
    if counts.sum(axis=(0, 1)).tolist() != [426, 1266, 238, 1266]:
        raise ValueError("Different V11 benchmark totals")
    return resample(counts)


if __name__ == "__main__":
    print(
        json.dumps(
            study(json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))), indent=2
        )
    )
