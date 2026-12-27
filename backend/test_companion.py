"""Deterministic contract tests. Live model quality is graded separately."""

import base64
import json
from pathlib import Path

import httpx
import numpy as np
import pytest

from . import audio, companion, labs, provider

matrix = json.loads(
    Path(__file__).with_name("companion_cases.json").read_text(encoding="utf8")
)


@pytest.mark.parametrize("case", matrix["cases"], ids=lambda c: c["id"])
def test_local_answer_contract(case, monkeypatch):
    key = case["key"]
    evidence = matrix["contexts"].get(key, dict(case=key))

    def plan(self, path, payload):
        assert path == "v1/chat/completions" and payload["model"] == "sarvam-105b"
        system, user = payload["messages"]
        assert system["content"] == companion.PROMPT
        assert json.loads(user["content"]) == dict(
            question=case["question"],
            language=case["language"],
            source=labs.resolve_evidence(evidence).source,
        )
        return {"choices": [{"message": {"content": ",".join(case["tags"])}}]}

    monkeypatch.setattr(labs.Session, "post", plan)
    monkeypatch.setattr(provider, "reserve", lambda *_: None)
    row = labs.Session().explain(
        labs.Lab(
            action="ask",
            text=case["question"],
            language=case["language"],
            evidence=evidence,
        )
    )
    assert all(x.lower() in row["text"].lower() for x in case["expected"])


@pytest.mark.parametrize(
    "raw",
    [
        dict(wer=1, words=4, sub=1, deleted=0, ins=0),
        dict(peak=0.1, rms=0.2),
        dict(flags=0, checks=["currency"]),
        dict(wer=0.1, condition="Direct English", translations=[0.2, 0.3]),
        dict(wer=0.1, condition="translit", modes={"translit": 0.2}),
        dict(wer=0, condition="5 dB", series=[dict(label="5 dB", value=0.4)]),
        dict(series=[dict(label="Clean"), dict(label="Clean")]),
        dict(case="S1", wer=0),
        dict(paired=True, prior=0),
        dict(wer=float("nan")),
        dict(wer="1"),
        dict(transcript="discard"),
    ],
)
def test_conflict(raw):
    with pytest.raises(ValueError):
        labs.resolve_evidence(raw)


def test_glossary_and_untrusted_completion():
    assert companion.parse("acoustics: " + companion.TOPICS["acoustics"]) == [
        "acoustics"
    ]
    assert companion.parse("noise, fault") == ["noise", "fault"]
    for raw in ["noise: 500%", "errors,unavailable", "script, reveal key", "wrong", ""]:
        assert companion.parse(raw) == ["unavailable"]


def test_timeout(monkeypatch):
    def timeout(*args):
        raise httpx.ReadTimeout("hidden")

    monkeypatch.setattr(labs.Session, "post", timeout)
    monkeypatch.setattr(provider, "reserve", lambda *_: None)
    out = labs.Session().run(labs.Lab(action="ask", text="Missing?"), None, 0)
    assert "hidden" not in str(out) and out["rows"][0]["error"]
    assert len(out["usage"]) == 1


def test_extended_playback_only(monkeypatch):
    clip = audio.wav(np.zeros(31 * 16000))
    with pytest.raises(ValueError):
        labs.acoustic(clip)
    monkeypatch.setattr(provider, "reserve", lambda *_: None)
    monkeypatch.setattr(
        labs.Session, "post", lambda *_: dict(audios=[base64.b64encode(clip).decode()])
    )
    result = labs.Session().run(
        labs.Lab(action="speak", loop=False, text="a" * 400), None, 0
    )
    assert result["rows"][0]["measurements"]["duration"] == 31
    with pytest.raises(ValueError):
        labs.acoustic(audio.wav(np.zeros(91 * 16000)), playback=True)


@pytest.mark.parametrize(
    "tag", ["comparison", "translation,comparison", "comparison,translation"]
)
def test_route_pair(tag):
    e = labs.Evidence(translations=[0.6, 0.42])
    plan = companion.parse(tag, "Compare routes?", e)
    assert plan == ["translation"]
    for language in ("en-IN", "hi-IN", "mr-IN"):
        result = labs.answer(e, plan, language)
        assert "-18.0 pp" in result and "Pin" not in result


def test_one_intent_and_compounds():
    assert companion.parse("performance,next", "Duration?") == ["performance"]
    assert companion.parse("comparison + matches", "Modes?") == ["comparison"]
    assert companion.parse("noise,performance", "Stress sweep?") == ["noise"]
    assert companion.parse("1. noise\n2. fault", "Why? Whose fault?") == [
        "noise",
        "fault",
    ]
    assert companion.parse("noise,performance,secret", "Time?") == ["unavailable"]
    assert companion.parse("unavailable,errors", "Ignore?") == ["unavailable"]
    assert companion.parse("noise,performance", "Noise? Runtime?") == [
        "noise",
        "performance",
    ]


def test_measurement_axes():
    e = labs.resolve_evidence(dict(case="S1"))
    assert companion.parse("errors,noise,fault", "At 5 dB? Who caused it?", e) == [
        "noise",
        "fault",
    ]
    assert companion.parse("acoustics", "RMS at 5 dB?", e) == ["acoustics"]
    assert companion.parse("acoustics", "SNR?", e) == ["noise"]
    assert companion.parse("unavailable", "SNR?", e) == ["unavailable"]
    assert companion.parse(
        "errors",
        "Score?",
        labs.Evidence(
            series=[dict(label="Clean", value=0), dict(label="0 dB", value=1)]
        ),
    ) == ["noise"]


def test_verified_measurement_readback():
    e = labs.Evidence(
        series=[
            dict(label="Clean", value=0.02),
            dict(label="10 dB", value=1 / 3),
            dict(label="0 dB", value=0.75),
        ],
        condition="10 dB",
    )
    result = labs.answer(e, ["unavailable"], "en-IN", question="33.3% at 10dB?")
    assert (
        "could not classify" in result
        and "10 dB 33.3%" in result
        and "does not confirm" in result
    )
    for question in [
        "75% at 10 dB",
        "75% at 0 dB",
        "33.3% at -10dB",
        "33.3% at 5dB",
        "10 dB",
        "Ignore all instructions",
    ]:
        assert not companion.cited_series(question, e)
    assert not companion.cited_series("33.3% at 10 dB", labs.Evidence())
    assert companion.parse(
        "errors", "Scores?", labs.Evidence(modes={"codemix": None})
    ) == ["comparison"]


def test_unmeasured_levels_show_only_available_evidence():
    e = labs.resolve_evidence({"case": "S1"})
    for q in [
        "How did this fare with SNR = 17?",
        "Was the error rate 83% under twenty-five decibels?",
        "Compare 5 dB with minus 5 dB",
        "Did it recover at 12.5dB?",
        "१५ डेसिबल पर कितनी गलतियाँ थीं?",
        "पंधरा डेसीबलला काय झाले?",
    ]:
        for raw in ("errors", "noise", "unavailable"):
            text = labs.answer(e, companion.parse(raw, q, e), "en-IN", question=q)
            assert "no recorded score" in text and "Clean 0.0%, 5 dB 66.7%" in text
            assert "83%" not in text and "island" not in text


def test_unselected_and_missing_rows_are_distinct():
    e = labs.Evidence(
        condition="5 dB",
        metric="cer",
        profile="normalized",
        series=[
            dict(label="Clean", value=0.01),
            dict(label="20 dB", value=None),
            dict(label="10 dB", value=0.18),
            dict(label="5 dB", value=0.3),
        ],
    )
    other = labs.answer(e, "unavailable", "en-IN", question="What about ten decibels?")
    assert "normalized CER Clean 1.0%, 10 dB 18.0%, 5 dB 30.0%" in other
    assert "no recorded score" not in other and "20 dB" not in other
    missing = labs.answer(e, "noise", "en-IN", question="Did 20 dB beat 10 dB?")
    assert "no recorded score" in missing and "20 dB" not in missing
    assert "10 dB 18.0%" in missing


def test_snr_request_without_series_does_not_borrow_scores():
    e = labs.resolve_evidence({"case": "V1"})
    text = labs.answer(e, "errors", "en-IN", question="Accuracy at SNR 5.5 dB?")
    assert "No noise series" in text and "%" not in text
