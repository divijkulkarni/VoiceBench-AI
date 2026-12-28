"""Offline verification paths, including blocked spend before transport."""

import json

import httpx
import pytest

from . import labs, provider
from .test_labs import _decision, _result, client, run  # noqa: F401


def ask(text="What did the speaker pay for the test?", **kw):
    return (
        dict(
            language="en-IN",
            text=text,
            evidence={"case": "S1"},
            analysis={"id": "S1"},
            verify_scope=True,
        )
        | kw
    )


def vote(p=0.98):
    return dict(
        model="sarvam-prism",
        answers={
            "scope": dict(
                type="choice",
                choice="deny" if p > 0.5 else "allow",
                probabilities=dict(deny=p, allow=1 - p),
            )
        },
        usage={"input_tokens": 200},
    )


@pytest.mark.parametrize(
    "kind",
    [
        "timeout",
        "offline",
        "malformed",
        "uncertain",
        "invalid_usage",
        "wrong_model",
        "deny",
        "allow",
        "primary",
        "missing",
        "nan",
        "quota",
        "legacy",
        "invalid_primary",
        "refuse",
    ],
)
def test_approval_and_scope(client, monkeypatch, kind):  # noqa: F811
    sent = []

    def post(self, path, p):
        sent.append(path)
        if path == "v1/chat/completions":
            if kind == "primary":
                raise httpx.ReadTimeout("PRIVATE")
            if kind == "invalid_primary":
                return _result(dict(finding="PRIVATE"))
            return _result(_decision())
        assert path == "v2/systemone" and p["model"] == "sarvam-prism"
        d = json.loads(p["state"])
        assert d["record"]["case"] == "S1" and d["record"]["wer"] == pytest.approx(
            2 / 3
        )
        assert not (
            {"audio", "transcript", "reference", "text", "api_key"} & d["record"].keys()
        )
        if kind == "timeout":
            raise httpx.ReadTimeout("PRIVATE")
        if kind == "offline":
            raise httpx.ConnectError("PRIVATE")
        if kind == "quota":
            raise httpx.HTTPStatusError(
                "PRIVATE",
                request=httpx.Request("POST", "https://example.invalid"),
                response=httpx.Response(429),
            )
        if kind == "malformed":
            return {"answers": "PRIVATE"}
        if kind == "invalid_usage":
            return vote() | dict(usage={})
        if kind == "wrong_model":
            return vote() | dict(model="other")
        if kind == "missing":
            return vote() | dict(answers={})
        if kind == "nan":
            return vote(float("nan"))
        return vote({"uncertain": 0.54, "allow": 0.01}.get(kind, 0.98))

    monkeypatch.setattr(labs.Session, "post", post)
    opt = ask()
    if kind == "legacy":
        opt.pop("verify_scope")
    if kind == "refuse":
        opt["text"] = "Delete the saved measurement"
    assert run(client, headers={}, **opt).status_code == 403 and not sent
    response = run(client, **opt)
    assert "PRIVATE" not in response.text
    assert sent == ["v1/chat/completions"] + (
        []
        if kind in ("primary", "invalid_primary", "legacy", "refuse")
        else ["v2/systemone"]
    )
    data = response.json()
    if kind == "quota":
        assert "Rate limited" in response.text
        return
    row = data["rows"][0]
    if kind in (
        "primary",
        "invalid_primary",
        "timeout",
        "offline",
        "malformed",
        "invalid_usage",
        "missing",
        "nan",
        "wrong_model",
    ):
        assert row["fallback"] and "WER" in row["text"]
    elif kind == "deny":
        assert row["plan"]["finding"] == "insufficient" and data["usage"][-1][
            "tokens"
        ] == [200, 0]
    elif kind == "refuse":
        assert "cannot perform" in row["text"]
    else:
        assert row["plan"]["finding"] == "noise"
    assert len(data["usage"]) == len(sent)


def test_limits_and_invalid_context(client, monkeypatch, tmp_path):  # noqa: F811
    for override in [
        dict(analysis=None),
        dict(verify_scope="yes"),
        dict(evidence=dict(case="S1", sub=9)),
        dict(analysis=dict(id="S1", previous=_decision(), previous_id="T1")),
    ]:
        assert run(client, **ask(**override)).status_code == 422
    calls = []

    def post(self, url, p):
        calls.append(url)
        return _result(_decision())

    monkeypatch.setattr(labs.Session, "post", post)
    monkeypatch.setenv("VOICE_DB", str(tmp_path / "scope.sqlite"))
    monkeypatch.setattr(provider, "CAP", 1)
    assert "limit" in run(client, **ask()).text
    assert calls == ["v1/chat/completions"]


@pytest.mark.parametrize(
    "case,q,plan",
    [
        (
            "T1",
            "What does the word alignment show independent of processing time?",
            _decision("exact", "alignment", "repeat"),
        ),
        (
            "V1",
            "What can the error counts establish without knowing the speaker's age?",
            _decision("exact", "alignment", "repeat"),
        ),
        (
            "SEM01",
            "What do the two judges say, irrespective of billing?",
            _decision("agreement", "all", "review"),
        ),
    ],
)
def test_qualified(client, monkeypatch, case, q, plan):  # noqa: F811
    def post(self, url, p):
        assert url == "v1/chat/completions"
        return _result(plan)

    monkeypatch.setattr(labs.Session, "post", post)
    data = run(
        client,
        **ask(
            q,
            evidence={} if case.startswith("SEM") else dict(case=case),
            analysis=dict(id=case),
        ),
    ).json()
    assert data["rows"][0]["plan"] == plan and len(data["usage"]) == 1


@pytest.mark.parametrize(
    "case,q,plan",
    [
        (
            "C05",
            "How serious is a negation mistake?",
            _decision("critical", "flags", "verify"),
        ),
        ("C03", "लिपि के अंतर का क्या असर है?", _decision("script", "scripts", "script")),
        (
            "V2",
            "How does normalization matter?",
            _decision("formatting", "normalization", "normalize"),
        ),
    ],
)
def test_specific_scope(client, monkeypatch, case, q, plan):  # noqa: F811
    def post(self, url, p):
        assert url == "v1/chat/completions"
        return _result(plan)

    monkeypatch.setattr(labs.Session, "post", post)
    data = run(
        client, **ask(q, evidence=dict(case=case), analysis=dict(id=case))
    ).json()
    assert data["rows"][0]["plan"] == plan and len(data["usage"]) == 1


def test_secondary_budget_reservation(client, monkeypatch, tmp_path):  # noqa: F811
    import sqlite3

    from . import analyst

    options = ask()
    c = labs.Lab(action="ask", **options)
    _, p = analyst.request(
        c.analysis, labs.resolve_evidence(c.evidence), c.text, c.language
    )
    price = max(
        0.03,
        (
            (len(json.dumps(p, ensure_ascii=False).encode()) + 512) * 10
            + analyst.LIMIT * 25
        )
        / 1e6,
    )
    db = tmp_path / "budget.sqlite"
    monkeypatch.setenv("VOICE_DB", str(db))
    monkeypatch.setattr(provider, "BUDGET", price + 0.0001)
    calls = []

    def post(self, url, payload):
        calls.append(url)
        return _result(_decision())

    monkeypatch.setattr(labs.Session, "post", post)
    assert "limit" in run(client, **options).text
    assert calls == ["v1/chat/completions"]
    with sqlite3.connect(db) as conn:
        assert conn.execute("select count(*) from paid_attempts").fetchone() == (1,)
