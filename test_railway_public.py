"""Run inside a railpack build. Provider transports are offline substitutes."""

import json
import sqlite3
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import datetime

import httpx
import numpy as np
import pytest
from fastapi.testclient import TestClient

import railbudget as b
from backend import labs, main, provider
from backend.audio import wav
from railhost import COOKIE, Gateway

HOST = "public.example"
BASE = "https://" + HOST
IP = b.address(["192.0.2.9"])
HEAD = {"x-real-ip": "192.0.2.9", "origin": BASE, "x-forwarded-proto": "https"}
POST = "/api/labs/run"
START = datetime(2026, 12, 28, 23, 59, 59, tzinfo=b.IST).timestamp()


@pytest.fixture
def book(tmp_path):
    tick = [START]
    ledger = b.Ledger(tmp_path / "quota.sqlite", b.deadline(), lambda: tick[0])
    ledger.tick = tick
    return ledger


def entries(book):
    with closing(sqlite3.connect(book.path)) as db:
        return db.execute("select count(*),coalesce(sum(cost),0) from quota").fetchone()


def seed(book, items):
    with closing(sqlite3.connect(book.path)) as db, db:
        db.executemany("insert into quota values(?,?)", items)


def test_atomic_spend_and_midnight(book):
    seed(book, [(START, 29997)])

    def run(i):
        try:
            book.check(IP, "attempt", 3)
            return True
        except b.UsageLimit:
            return False

    with ThreadPoolExecutor(8) as pool:
        assert sum(pool.map(run, range(16))) == 1
    assert entries(book) == (2, 30000)
    with pytest.raises(b.UsageLimit):
        book.check(IP)
    book.tick[0] += 1
    assert run(1)
    assert entries(book) == (3, 30003)


def test_persistent_total(book):
    seed(book, [(START - 2 * 86400, 30000), (START - 86400, 30000), (START, 19998)])
    b.Ledger(book.path, book.end, book.clock).check(IP, "attempt", 2)
    book.tick[0] += 86400
    with pytest.raises(b.UsageLimit):
        b.Ledger(book.path, book.end, book.clock).check(IP, "attempt", 2)
    assert entries(book) == (4, 80000)


def test_migration(tmp_path):
    path = tmp_path / "old.sqlite"
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("create table paid_attempts(at real,units integer)")
        db.execute("insert into paid_attempts values(?,100000000)", (START,))
    for _ in range(2):
        assert entries(b.Ledger(path, b.deadline())) == (1, b.paise(0.1))


def test_daily_request_count(book):
    seed(book, [(START, 2)] * 1999)
    book.check(IP, "attempt", 2)
    with pytest.raises(b.UsageLimit):
        book.check(b"another", "attempt", 2)
    book.tick[0] += 1
    book.check(IP, "attempt", 2)


@pytest.mark.parametrize("kind", ["attempt", "workflow"])
def test_hour_per_address(book, kind):
    for _ in range(60):
        book.check(IP, kind, 2)
    book.tick[0] += 3599
    with pytest.raises(b.UsageLimit):
        b.Ledger(book.path, book.end, book.clock).check(IP, kind, 2)
    book.check(b"another", kind, 2)
    book.tick[0] += 1
    book.check(IP, kind, 2)
    assert b.address(["::ffff:192.0.2.9"]) == IP
    for invalid in [[], ["wrong"], ["::1", "::2"], ["fe80::2%eth0"]]:
        assert b.address(invalid) is None


def test_cutoff_and_storage_loss(book):
    assert book.end == datetime(2026, 12, 30, 18, 30, tzinfo=b.timezone.utc).timestamp()
    book.tick[0] = book.end - 0.1
    book.check(IP, "attempt", 2)
    book.tick[0] = book.end
    with pytest.raises(b.UsageLimit):
        book.check(IP, "attempt", 2)
    book.tick[0] = START
    book.path.unlink()
    with pytest.raises(b.UsageLimit):
        book.check(IP, "attempt", 2)


@pytest.fixture
def app(book, monkeypatch):
    monkeypatch.setenv("VOICE_DEPLOYMENT", "auto")
    monkeypatch.setenv("SARVAM_API_KEY", "synthetic-test-only")
    monkeypatch.setattr(provider, "reserve", book.reserve)
    for module in (main, provider):
        monkeypatch.setattr(module, "CAP", 2000)
        monkeypatch.setattr(module, "BUDGET", 300)
    monkeypatch.setattr(main, "jobs", {})
    monkeypatch.setattr(main, "job_owners", {})
    monkeypatch.setattr(labs, "_starts", [])
    monkeypatch.setattr(main, "db", "file:test_public?mode=memory&cache=shared")
    with b.Pool(2) as pool, closing(sqlite3.connect(main.db, uri=True)):
        monkeypatch.setattr(main, "pool", pool)
        yield Gateway(main.app, HOST, book, set())


def client(app):
    return TestClient(app, base_url=BASE, headers=HEAD, follow_redirects=False)


def test_access(app, book):
    with client(app) as c:
        cfg = c.get("/api/config")
        assert cfg.json()["configured"] and COOKIE in cfg.cookies
        assert "synthetic-test-only" not in cfg.text
        assert c.get("/live").status_code == 303
        assert c.get("/docs").status_code == 403
        assert c.post("/api/hybrid").status_code == 403
        assert c.post(POST, headers={"origin": "null"}).status_code == 403
        assert c.post(POST, headers={"host": "localhost"}).status_code == 403
        assert c.post(POST, headers={"content-length": "12100001"}).status_code == 413
        assert c.post(POST, data={"options": "{}"}).status_code == 403
        assert (
            c.post(
                POST, headers={"x-real-ip": "bad", "x-forwarded-for": "127.0.0.1"}
            ).status_code
            == 429
        )
        seed(book, [(START, 30000)])
        assert not c.get("/api/config").json()["configured"]
        assert c.post(POST).headers["x-voicebench-demo"] == "1"
        assert c.get("/api/demo").json()["requests"] == 0
        assert c.get("/api/labs/findings").status_code == 200


def ask(c):
    return c.post(
        POST,
        headers={"x-lab-approval": "paid"},
        data={
            "options": json.dumps(
                dict(
                    action="ask",
                    text="Explain noise",
                    language="en-IN",
                    evidence={"case": "S1"},
                )
            )
        },
    )


def test_retry_charged_before_transport(app, book, monkeypatch):
    calls = []

    def transport(self, path, payload):
        calls.append(entries(book)[0])
        if len(calls) == 1:
            raise httpx.ConnectError("offline")
        return {"choices": [{"message": {"content": "noise"}}]}

    monkeypatch.setattr(labs.Session, "post", transport)
    with client(app) as c:
        assert ask(c).json()["rows"][0]["topic"] == "noise"
        assert calls == [1, 2]
        seed(book, [(START, 29998 - entries(book)[1])])
        r = ask(c)
        assert r.headers["x-voicebench-demo"] == "1"
        assert calls == [1, 2]


def test_two_shared_slots_and_isolation(app, book, monkeypatch):
    release = threading.Event()
    run_started = threading.Event()
    lab_started = threading.Event()

    def stt(*args, **kwargs):
        run_started.set()
        assert release.wait(10)
        return httpx.Response(200, json={"transcript": "temporary sample"})

    def lab(*args):
        lab_started.set()
        assert release.wait(10)
        return {"choices": [{"message": {"content": "noise"}}]}

    monkeypatch.setattr(httpx, "post", stt)
    monkeypatch.setattr(labs.Session, "post", lab)
    with client(app) as a, client(app) as other, ThreadPoolExecutor(1) as pool:
        try:
            a.get("/api/config")
            other.get("/api/config")
            r = a.post(
                "/api/runs",
                data={
                    "settings": json.dumps(
                        dict(
                            source="Live",
                            approve=True,
                            retain=True,
                            reference="temporary sample",
                        )
                    )
                },
                files={"file": ("sample.wav", wav(np.ones(16000) * 0.01))},
            )
            assert r.status_code == 200
            path = "/api/runs/" + r.json()["id"]
            assert run_started.wait(5)
            pending = pool.submit(ask, other)
            assert lab_started.wait(5)
            assert ask(a).status_code == 429
            assert entries(book)[0] == 2
            assert other.get(path).status_code == 404
            assert other.delete(path).status_code == 404
        finally:
            release.set()
        assert pending.result().status_code == 200
        for _ in range(100):
            data = a.get(path).json()
            if "finished" in data:
                break
            time.sleep(0.02)
        assert "finished" in data and not data["config"]["retain"]
        assert "temporary sample" not in a.get("/api/runs").text
        assert other.get("/api/runs").json() == []
        main.jobs[data["id"]]["finished"] -= 610
        assert a.get(path).status_code == 404
        assert a.get("/api/runs").json() == []
        assert b"temporary sample" not in book.path.read_bytes()


def test_optional_review_privacy_retry_and_budget(app, book, monkeypatch):
    """Exercise the actual gateway, including context propagation to the lab worker."""
    sent = []
    marker = "private-fixture-only"

    def transport(self, path, payload):
        assert marker in json.dumps(payload)
        sent.append((path, entries(book)[0]))
        if len(sent) == 1:
            raise httpx.ConnectError(marker)
        raise httpx.ReadTimeout(marker)

    monkeypatch.setattr(labs.Session, "post", transport)
    with client(app) as a, client(app) as other:
        a.get("/api/config")
        other.get("/api/config")
        for action in ("meaning", "second"):
            data = {
                "options": json.dumps(
                    dict(action=action, target=marker, hypothesis="test")
                )
            }
            assert a.post(POST, data=data).status_code == 403
            reply = a.post(POST, headers={"x-lab-approval": "paid"}, data=data)
            assert "error" in reply.json()["rows"][0]
            assert marker not in reply.text
            assert reply.headers["cache-control"] == "no-store"
        assert sent == [
            ("v2/systemone", 1),
            ("v2/systemone", 2),
            ("v2/chat/completions", 3),
        ]
        assert entries(book)[1] > 0
        assert a.get("/api/runs").json() == other.get("/api/runs").json() == []
        assert marker.encode() not in book.path.read_bytes()
        seed(book, [(START, 30000)])
        result = a.post(POST, headers={"x-lab-approval": "paid"}, data=data)
        assert result.headers["x-voicebench-demo"] == "1"
        assert len(sent) == 3
