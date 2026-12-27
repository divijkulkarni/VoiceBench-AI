import json
import sqlite3
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient

from . import hybrid_cloud, labs, main, provider, synthetic
from .audio import wav
from .test_contract import post, wait


def test_limits(monkeypatch):
    c = TestClient(main.app)
    monkeypatch.setattr(main, "key", lambda: "offline")
    monkeypatch.setattr(main, "CAP", 1)
    f = {"file": ("test.wav", wav(np.ones(4000) * 0.1))}
    for opts in [
        dict(approve=False),
        dict(approve=True, levels=["5 dB"]),
        dict(approve=True, mode="invalid"),
    ]:
        assert c.post(
            "/api/runs",
            files=f,
            data={"settings": json.dumps(dict(source="Live", **opts))},
        ).status_code in [400, 422]
    assert (
        c.post(
            "/api/inspect", files=f, headers={"origin": "https://example.org"}
        ).status_code
        == 403
    )
    assert c.get("/api/demo").json()["requests"] == 0


@pytest.fixture
def ledger(tmp_path, monkeypatch):
    path = str(tmp_path / "usage.db")
    monkeypatch.setenv("VOICE_DB", path)
    monkeypatch.setenv("VOICE_DEPLOYMENT", "auto")
    monkeypatch.setenv("SARVAM_API_KEY", "offline")
    monkeypatch.setenv("GROQ_API_KEY", "offline")
    monkeypatch.setattr(main, "db", path)
    monkeypatch.setattr(main, "jobs", {})
    monkeypatch.setattr(provider, "LIMITS_VALID", True)
    monkeypatch.setattr(provider, "CAP", 3)
    monkeypatch.setattr(provider, "BUDGET", None)
    monkeypatch.setattr(hybrid_cloud, "_next", dict(sarvam=0, groq=0))
    monkeypatch.setattr(labs, "_starts", [])
    return path


@pytest.mark.parametrize("cap,budget", [(3, None), (None, 0.006), (8, 0.006)])
def test_atomic_rolling_limits(ledger, monkeypatch, cap, budget):
    monkeypatch.setattr(provider, "CAP", cap)
    monkeypatch.setattr(provider, "BUDGET", budget)

    def request(i):
        try:
            provider.reserve(0.002)
            return 1
        except provider.UsageLimit:
            return 0

    with ThreadPoolExecutor(12) as pool:
        assert sum(pool.map(request, range(32))) == 3
    with sqlite3.connect(ledger) as conn:
        assert conn.execute(
            "SELECT count(*),sum(units) FROM paid_attempts"
        ).fetchone() == (3, 6000000)
        conn.execute("UPDATE paid_attempts SET at=?", (time.time() - 86401,))
    provider.reserve(0.002)


def test_all_transports_share_ledger(ledger, monkeypatch):
    sent = []

    def send(url, **kwargs):
        sent.append(url)
        return httpx.Response(
            200, json={"transcript": "demo", "transliterated_text": "demo"}
        )

    monkeypatch.setattr(httpx, "post", send)
    clip = wav(np.zeros(3200))
    stt = provider.SarvamProvider()
    assert stt.transcribe(clip, provider.Config())[0] == "demo"
    s = labs.Session()
    assert s.stt(clip, 0.2, "hi-IN", "transcribe") == "demo"
    assert hybrid_cloud.post("sarvam", dict(input="abc"), lambda x: x)["status"] == "ok"
    assert hybrid_cloud.post("groq", {}, lambda x: x)["attempts"] == 0
    with pytest.raises(labs.Failure):
        s.stt(clip, 0.2, "hi-IN", "transcribe")
    assert len(s.events) == 1
    for name in ["Mayura", "Sarvam 105B", "Bulbul"]:
        with pytest.raises(labs.Failure):
            labs.Session().call(name, 0.01, lambda: pytest.fail("over budget"))
    with pytest.raises(synthetic.Stop):
        synthetic.Run().call(None, "tts", 0.02)
    assert len(sent) == 3


def test_retries_and_groq_denial(ledger, monkeypatch):
    monkeypatch.setattr(provider, "CAP", 1)
    monkeypatch.setattr(provider, "BUDGET", 1)
    calls = []

    def fail(*args, **kwargs):
        calls.append(1)
        raise httpx.ConnectError("offline")

    monkeypatch.setattr(httpx, "post", fail)
    monkeypatch.setattr(hybrid_cloud.time, "sleep", lambda _: None)
    assert hybrid_cloud.post("groq", {}, lambda x: x)["attempts"] == 0
    assert hybrid_cloud.post("sarvam", dict(input="a"), lambda x: x)["attempts"] == 1
    assert len(calls) == 1


def test_shared_limit_evaluate_after_lab(ledger, monkeypatch):
    monkeypatch.setattr(provider, "CAP", 1)
    labs.Session().call("Bulbul", 0.01, lambda: True)
    monkeypatch.setattr(httpx, "post", lambda *a, **k: pytest.fail("over budget"))
    with TestClient(
        main.app, base_url="http://127.0.0.1", client=("127.0.0.1", 1234)
    ) as client:
        j = wait(client, post(client, source="Live", approve=True))
        assert j["attempts"] == j["requests"] == j["estimated"] == 0
        assert "limit" in j["rows"][0]["error"]


@pytest.mark.parametrize("mode", ["protected", "invalid"])
def test_payments_fail_closed(ledger, monkeypatch, mode):
    monkeypatch.setenv("VOICE_DEPLOYMENT", mode)
    with pytest.raises(provider.UsageLimit):
        provider.reserve(0.002)
    assert not Path(ledger).exists()


def test_read_only_demo(ledger, monkeypatch):
    monkeypatch.setenv("VOICE_DEPLOYMENT", "protected")
    with TestClient(
        main.app, base_url="http://127.0.0.1", client=("127.0.0.1", 1234)
    ) as c:
        for endpoint in [
            "runs",
            "inspect",
            "preview",
            "hybrid",
            "validation/text",
            "validation/speech",
            "validation/study",
            "validation/plan",
            "labs/run",
        ]:
            assert c.post("/api/" + endpoint, json={"approve": True}).status_code == 403
        assert not c.get("/api/config").json()["configured"]
        assert c.get("/api/runs").status_code == 403
        assert c.get("/openapi.json").status_code == 404
        assert c.get("/api/demo").headers["x-frame-options"] == "DENY"
        assert len(c.get("/api/labs/findings").json()) == 15


@pytest.mark.parametrize(
    "lang,ref,text",
    [
        ("hi-IN", "दीन परिवार", "din parivar"),
        ("hi-IN", "किला देखो", "kela dekho"),
        ("mr-IN", "माळ विकत घे", "माल विकत घे"),
        ("mr-IN", "बाळ झोपले", "बाल झोपले"),
    ],
)
def test_phonetic_non_equivalence(lang, ref, text):
    r = labs.evaluate(ref, text, lang)
    assert r["strict"]["wer"] > 0
    if lang == "hi-IN":
        assert r["enhanced"] is None
    else:
        assert r["enhanced"]["wer"] > 0
    assert not r["exactMatch"]


@pytest.mark.parametrize(
    "action", ["voice", "ask", "speak", "dictate", "compare", "translate"]
)
def test_private_module_boundaries(ledger, monkeypatch, action):
    import base64

    from .test_study import single

    monkeypatch.setattr(provider, "CAP", None)
    clip = wav(np.full(3200, 0.05))

    def respond(self, path, payload):
        if path == "translate":
            return {"translated_text": "translated_marker"}
        if path == "text-to-speech":
            return {"audios": [base64.b64encode(clip).decode()]}
        return {"choices": [{"message": {"content": "errors"}}]}

    monkeypatch.setattr(labs.Session, "post", respond)
    monkeypatch.setattr(
        provider.SarvamProvider,
        "transcribe",
        lambda *a, **kw: ("synthetic_marker", "hi-IN"),
    )

    def browser(port):
        return TestClient(
            main.app, base_url="http://127.0.0.1", client=("127.0.0.1", port)
        )

    with browser(1011) as a, browser(1012) as b:
        j = wait(a, post(a, reference="synthetic_marker", retain=True, levels=["5 dB"]))
        uid = j["id"]
        r = a.post(
            "/api/labs/run",
            files={"file": ("x.wav", clip)},
            data={
                "options": json.dumps(
                    dict(
                        action=action,
                        text="synthetic_marker",
                        refs={"transcribe": "a", "translit": "b"},
                    )
                )
            },
            headers={"x-lab-approval": "paid"},
        )
        assert r.status_code == 200 and not any("error" in x for x in r.json()["rows"])
        pair = dict(reference="synthetic_marker", hypothesis="test", language="hi-IN")
        assert a.post("/api/hybrid", json=pair).status_code == 200
        assert (
            a.post(
                "/api/validation/study", json=single(notes="synthetic_marker")
            ).status_code
            == 200
        )
        assert [x["id"] for x in a.get("/api/runs").json()] == [uid]
        assert b.get("/api/runs").json() == []
        assert b.get("/api/runs/" + uid).status_code == 404
        for endpoint in ["config", "demo", "labs/findings"]:
            response = b.get("/api/" + endpoint)
            assert (
                response.status_code == 200 and "synthetic_marker" not in response.text
            )
            assert response.headers["cache-control"] == "no-store"
