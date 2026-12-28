"""Offline contracts. All provider traffic is intercepted or denied."""

import json
from contextlib import contextmanager
from copy import deepcopy

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient

from . import advisory as api
from . import audio, intervals, labs, main, provider
from .regions import cues


@pytest.fixture(autouse=True)
def offline(monkeypatch):
    def deny(*args, **kwargs):
        pytest.fail("unmocked provider request")

    monkeypatch.setattr(httpx, "stream", deny)
    monkeypatch.setattr(httpx, "post", deny)
    monkeypatch.setattr(provider, "reserve", deny)
    monkeypatch.setattr(provider, "key", lambda: "offline-only")
    monkeypatch.setattr(labs, "_starts", [])


def prism():
    return dict(
        model=api.PRISM,
        answers={
            k: dict(
                type="choice",
                choice="changed",
                confidence=0.8,
                probabilities=dict(changed=0.9, preserved=0.05, uncertain=0.05),
            )
            for k in api.ASPECTS
        },
    )


def glm():
    return dict(
        model=api.GLM,
        choices=[
            dict(
                finish_reason="stop",
                message=dict(
                    content=json.dumps(dict.fromkeys(api.ASPECTS, "uncertain")),
                    reasoning_content="private",
                ),
            )
        ],
    )


def test_typed_responses():
    for field, value in [
        ("choice", "bogus"),
        ("confidence", True),
        ("confidence", float("nan")),
        ("probabilities", dict(changed=0.8, uncertain=0.1)),
        ("probabilities", dict(changed=1.5, preserved=-0.5, uncertain=0)),
        ("probabilities", dict(changed=0.1, preserved=0.9, uncertain=0)),
        ("probabilities", dict(changed=0.9, preserved=0.3, uncertain=0.1)),
    ]:
        obj = prism()
        obj["answers"]["negation"][field] = value
        with pytest.raises(ValueError):
            api.parse(obj, False)
    for bad in [
        "{}",
        '{"meaning":"preserved"}',
        json.dumps(dict.fromkeys(api.ASPECTS, "approved")),
    ]:
        obj = glm()
        obj["choices"][0]["message"]["content"] = bad
        with pytest.raises(ValueError):
            api.parse(obj, True)
    obj = glm()
    obj["choices"][0]["finish_reason"] = "length"
    with pytest.raises(ValueError):
        api.parse(obj, True)
    obj = glm()
    obj["model"] = "sarvam-105b"
    with pytest.raises(ValueError):
        api.parse(obj, True)


def test_independent_reviews_and_accounting(monkeypatch):
    calls = []
    monkeypatch.setattr(provider, "reserve", lambda x: calls.append(x))

    def post(self, path, body):
        assert calls and isinstance(calls[-1], float)
        calls.append(body)
        return prism() if path == "v2/systemone" else glm()

    monkeypatch.setattr(labs.Session, "post", post)
    with TestClient(
        main.app, base_url="http://127.0.0.1:8765", client=("127.0.0.1", 1234)
    ) as client:
        for action in ["meaning", "second"]:
            data = dict(
                options=json.dumps(
                    dict(action=action, target="do not stop", hypothesis="stop")
                )
            )
            assert client.post("/api/labs/run", data=data).status_code == 403
            resp = client.post(
                "/api/labs/run", data=data, headers={"x-lab-approval": "paid"}
            )
            assert resp.status_code == 200
            assert "private" not in resp.text and "do not stop" not in resp.text
            assert resp.json()["rows"][0]["labels"]["meaning"] == (
                "changed" if action == "meaning" else "uncertain"
            )
    assert len(calls) == 4 and calls[0] > 0 and calls[2] > 0.023
    assert calls[1]["state"] == calls[3]["messages"][1]["content"]
    assert "answers" not in str(calls[3]) and calls[3]["max_tokens"] == 512
    assert calls[3]["response_format"]["type"] == "json_schema"


def test_cancel_limit_timeout_and_refusal(monkeypatch):
    c = labs.Lab(action="second", target="red", hypothesis="blue")
    s = labs.Session()
    s.stop.set()
    with pytest.raises(labs.Failure):
        s.review(c)
    s = labs.Session()
    s.events = [{"inr": 0}] * 6
    with pytest.raises(labs.Failure):
        s.review(c)

    def denied(price):
        raise provider.UsageLimit("limit")

    monkeypatch.setattr(provider, "reserve", denied)
    with pytest.raises(labs.Failure):
        labs.Session().review(c)
    charged = []
    monkeypatch.setattr(provider, "reserve", charged.append)

    def timeout(*args):
        raise httpx.ReadTimeout("secret")

    monkeypatch.setattr(labs.Session, "post", timeout)
    result = labs.Session().run(c, None, 0)
    assert (
        len(charged) == 1
        and "secret" not in str(result)
        and "error" in result["rows"][0]
    )


def test_dictate_pair_and_degraded(monkeypatch):
    c = labs.Lab(action="cleanup", target="pay 30", language="en-IN")
    body = dict(model=api.SNAPSHOT, transcript="pay 30", text="pay 300", degraded=None)
    charged = []
    monkeypatch.setattr(provider, "reserve", charged.append)

    @contextmanager
    def stream(method, url, **kwargs):
        assert url.endswith("/v2/dictate") and kwargs["files"]["file"][1] == b"pcm"
        assert set(kwargs["data"]) == {"model", "language_code"}
        yield httpx.Response(200, json=body, request=httpx.Request(method, url))

    monkeypatch.setattr(httpx, "stream", stream)
    r = labs.Session().cleanup(c, b"pcm", 12)
    assert r["raw"] == "pay 30" and r["changes"]["strict"]["errors"] == 1
    assert (
        r["scores"][0]["strict"]["wer"] == 0 and r["scores"][1]["strict"]["wer"] == 0.5
    )
    assert r["changes"]["risks"]
    body["degraded"] = "timeout"
    d = labs.Session().cleanup(c, b"pcm", 12)
    assert (
        d["degraded"]
        and "clean" not in d
        and "changes" not in d
        and charged == [0.1, 0.1]
    )


def test_three_modes(monkeypatch):
    clips = []

    def transcribe(self, clip, c, **kw):
        clips.append((clip, c.mode))
        return c.mode, "hi-IN"

    monkeypatch.setattr(provider.SarvamProvider, "transcribe", transcribe)
    refs = dict(transcribe="transcribe", codemix="other", translit="")
    result = labs.Session().run(labs.Lab(action="compare", refs=refs), b"same", 10)
    a, b, c = result["rows"]
    assert clips == [(b"same", k) for k in refs]
    assert (
        a["row"]["strict"]["wer"] == 0
        and b["row"]["strict"]["wer"] == 1
        and c["row"]["strict"] is None
    )
    assert sum(x["inr"] for x in result["rows"]) == pytest.approx(0.245)


def test_paired_bootstrap_and_validation():
    # Each language has a different fixed error rate. Paired deltas remain constant.
    counts = np.array([[[i + 1, 10, i, 10]] * 20 for i in range(5)])
    result = intervals.resample(counts)
    assert result["rows"][0] == pytest.approx([0.3, 0.3, 0.3])
    counts[:, ::2, 0] += 2
    counts[:, ::2, 2] += 2
    result = intervals.resample(counts)
    assert result == intervals.resample(counts)
    assert result["rows"][2] == pytest.approx([0.1, 0.1, 0.1])
    assert result["rows"][0][1] < 0.4 < result["rows"][0][2]
    unequal = deepcopy(counts)
    unequal[:, ::2, 1] = 20
    assert intervals.resample(unequal)["rows"][0][0] == pytest.approx(4 / 15)
    with pytest.raises(ValueError):
        intervals.resample(counts[:, :1])
    with pytest.raises(ValueError):
        intervals.study([dict(speaker_hash="a", sha256="b")] * 100)


@pytest.mark.parametrize(
    "gain,limit,expected", [(0.9995, 1, False), (1, 1, False), (2, 0.99, True), (2, 1, True)]
)
def test_clipping_consistency(gain, limit, expected):
    sine = np.sin(2 * np.pi * 1000 * np.arange(32000) / 16000)
    signal = gain * sine
    if expected:
        signal[:8000] *= 0.1
        signal[20000:] *= 0.1
    data = audio.wav(np.clip(signal, -limit, limit))
    _, meta = audio.inspect(data)
    measurement = labs.acoustic(data)
    assert meta["possibleClipping"] is expected
    assert any("Possible clipping" in msg for msg in meta["issues"]) is expected
    assert any(r["name"] == "Possible clipping" for r in measurement["regions"]) is expected
    assert len(measurement["waveform"]) == 180
    if gain == 0.9995:
        assert meta["clip"] == 0.125
    if limit == 0.99:
        assert meta["clip"] == measurement["fullScale"] == 0


def test_localized_audio():
    t = np.arange(32000) / 16000
    clean = 0.1 * np.sin(2 * np.pi * 220 * t)
    assert not cues(clean, 16000)
    assert not cues(0.1 * np.sin(2 * np.pi * 50 * t[:12800]), 16000)
    assert not cues(np.random.default_rng(1).normal(0, 0.1, len(t)), 16000)
    damaged = clean.copy()
    damaged[:8000] = 0
    damaged[8000:16000] *= 0.08
    damaged[16000:] = np.clip(damaged[16000:] * 40, -0.99, 0.99)
    a, b, c = labs.acoustic(audio.wav(damaged))["regions"]
    assert a["end"] == 0.5 and b["start"] == 0.5 and "Low" in b["name"]
    assert c["start"] == 1 and "clipping" in c["name"]
    tone = cues(0.1 * np.sin(2 * np.pi * 60 * t), 16000)
    assert "Suspected" in tone[0]["name"] and "60 Hz" in tone[0]["detail"]


def test_poll_snapshot_stays_stable_during_worker_updates(monkeypatch):
    job = {"state": "running", "rows": [{"label": "Clean"}]}
    monkeypatch.setattr(main, "browser_owner", lambda req: "visitor")
    monkeypatch.setattr(main, "owned_job", lambda uid, owner: job)
    snapshot = main.get("run", None)
    job["rows"].append({"label": "10 dB"})
    job.update(state="complete", summary={"skipped": 0})
    assert snapshot == {"state": "running", "rows": [{"label": "Clean"}]}
    assert main.get("run", None) == job
