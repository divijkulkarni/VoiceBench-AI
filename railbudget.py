"""Railway-only admission and provider accounting. One replica, one worker."""

import hashlib
import hmac
import ipaddress
import math
import os
import secrets
import sqlite3
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from contextvars import ContextVar, copy_context
from datetime import datetime, timedelta, timezone
from functools import wraps

from backend.provider import UsageLimit

IST = timezone(timedelta(hours=5, minutes=30))
DEFAULT_END = "2026-12-31T00:00:00+05:30"
DAILY = 30000  # paise
TOTAL = 80000
REQUESTS = 2000
HOURLY = 60
FALLBACK = "Live limit reached. Opening saved demo."
current = ContextVar("workflow", default=None)


def deadline():
    end = datetime.fromisoformat(os.getenv("VB_END", DEFAULT_END))
    if end.tzinfo is None:
        raise ValueError("VB_END requires an explicit UTC offset")
    return end.timestamp()


def address(values):
    if len(values) != 1 or "%" in values[0]:
        return None
    try:
        ip = ipaddress.ip_address(values[0])
        return (getattr(ip, "ipv4_mapped", None) or ip).packed
    except ValueError:
        return None


def paise(price):
    if price is None or not math.isfinite(price) or price < 0:
        raise UsageLimit(FALLBACK)
    # Reserve above list price for per-second rounding and billing variation.
    return math.ceil((price + 0.01) * 120)


class Ledger:
    def __init__(self, path, end, clock=time.time):
        self.path = path
        self.end = end
        self.clock = clock
        with closing(sqlite3.connect(path)) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute(
                "CREATE TABLE IF NOT EXISTS quota(at REAL NOT NULL, cost INTEGER NOT NULL CHECK(cost>0))"
            )
            db.execute(
                "CREATE TABLE IF NOT EXISTS hourly(at REAL NOT NULL, visitor BLOB NOT NULL, kind TEXT NOT NULL)"
            )
            db.execute("CREATE INDEX IF NOT EXISTS recent ON hourly(visitor,kind,at)")
            db.execute("CREATE INDEX IF NOT EXISTS expiry ON hourly(at)")
            db.execute(
                "CREATE TABLE IF NOT EXISTS meta(id INTEGER PRIMARY KEY, salt BLOB NOT NULL)"
            )
            if not db.execute("SELECT 1 FROM meta WHERE id=1").fetchone():
                # Count every surviving presenter debit once; never roll off total usage.
                if db.execute(
                    "SELECT 1 FROM sqlite_master WHERE type='table' AND name='paid_attempts'"
                ).fetchone():
                    entries = db.execute(
                        "SELECT at,units FROM paid_attempts"
                    ).fetchall()
                    db.executemany(
                        "INSERT INTO quota VALUES(?,?)",
                        [(at, paise(units / 1e9)) for at, units in entries],
                    )
                db.execute("INSERT INTO meta VALUES(1,?)", (secrets.token_bytes(32),))
            self.salt = db.execute("SELECT salt FROM meta WHERE id=1").fetchone()[0]

    def check(self, ip, kind="status", cost=0):
        if not ip or self.clock() >= self.end:
            raise UsageLimit(FALLBACK)
        visitor = hmac.digest(self.salt, ip, hashlib.sha256)
        try:
            with (
                closing(
                    sqlite3.connect(
                        self.path.as_uri() + "?mode=rw", uri=True, timeout=2
                    )
                ) as db,
                db,
            ):
                db.execute("BEGIN IMMEDIATE")
                now = self.clock()
                start = (
                    datetime.fromtimestamp(now, IST)
                    .replace(hour=0, minute=0, second=0, microsecond=0)
                    .timestamp()
                )
                db.execute("DELETE FROM hourly WHERE at<=?", (now - 3600,))
                count, day, total = db.execute(
                    "SELECT count(CASE WHEN at>=? THEN 1 END),coalesce(sum(CASE WHEN at>=? THEN cost END),0),coalesce(sum(cost),0) FROM quota",
                    (start, start),
                ).fetchone()
                usage = dict(
                    db.execute(
                        "SELECT kind,count(*) FROM hourly WHERE visitor=? GROUP BY kind",
                        (visitor,),
                    )
                )
                if (
                    now >= self.end
                    or count >= REQUESTS
                    or day + max(2, cost) > DAILY
                    or total + max(2, cost) > TOTAL
                    or usage.get("attempt", 0) >= HOURLY
                    or (kind != "attempt" and usage.get("workflow", 0) >= HOURLY)
                ):
                    raise UsageLimit(FALLBACK)
                if kind == "attempt":
                    db.execute("INSERT INTO quota VALUES(?,?)", (now, cost))
                if kind != "status":
                    db.execute("INSERT INTO hourly VALUES(?,?,?)", (now, visitor, kind))
                return HOURLY - usage.get("workflow", 0) - int(kind == "workflow")
        except (sqlite3.Error, OverflowError, OSError) as exc:
            raise UsageLimit(FALLBACK) from exc

    def reserve(self, price):
        job = current.get()
        if job is None or job.closed:
            raise UsageLimit(FALLBACK)
        try:
            self.check(job.ip, "attempt", paise(price))
        except UsageLimit:
            job.blocked = True
            raise


class Workflow:
    """Retain a slot until both the HTTP request and detached work have finished."""

    def __init__(self, slots, ip):
        self.slots = slots
        self.ip = ip
        self.lock = threading.Lock()
        self.refs = 1
        self.blocked = False

    @property
    def closed(self):
        return self.refs == 0

    def release(self):
        with self.lock:
            self.refs -= 1
            if not self.refs:
                self.slots.release()

    def hold(self, fn):
        ctx = copy_context()
        with self.lock:
            self.refs += 1

        @wraps(fn)
        def wrap(*args, **kwargs):
            try:
                return ctx.run(fn, *args, **kwargs)
            finally:
                self.release()

        return wrap


class Pool(ThreadPoolExecutor):
    def submit(self, fn, *args, **kwargs):
        job = current.get()
        if not job:
            return super().submit(fn, *args, **kwargs)
        wrapped = job.hold(fn)
        try:
            return super().submit(wrapped, *args, **kwargs)
        except BaseException:
            job.release()
            raise


def hold_lab(fn):
    job = current.get()
    return job.hold(fn) if job else fn
