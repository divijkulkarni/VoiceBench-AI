"""Single-worker Railway edge. The frozen V11 ASGI app has no separate listener."""

import asyncio
import hashlib
import hmac
import os
import re
import secrets
import sqlite3
import threading
import time
from collections import deque
from pathlib import Path

from starlette.requests import Request
from starlette.responses import JSONResponse, RedirectResponse, Response

from railbudget import (
    FALLBACK,
    Ledger,
    Pool,
    UsageLimit,
    Workflow,
    address,
    current,
    deadline,
)

COOKIE = "__Host-vb11"
PUBLIC = {"/api/demo", "/api/labs/findings", "/api/config"}
POST = {"/api/runs", "/api/labs/run", "/api/inspect", "/api/preview"}
POLICY = (
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
    "media-src 'self' blob: data:; object-src 'none'; frame-ancestors 'none'; "
    "base-uri 'none'; form-action 'self'"
)
DATA = Path("/data")
LEDGER = DATA / "voicebench" / "usage.sqlite"


class Window:
    def __init__(self, limit):
        self.limit = limit
        self.starts = deque()

    def admit(self, now):
        while self.starts and self.starts[0] <= now - 60:
            self.starts.popleft()
        if len(self.starts) >= self.limit:
            return False
        self.starts.append(now)
        return True


class Gateway:
    def __init__(self, app, domain, ledger, assets):
        self.app = app
        self.domain = domain
        self.ledger = ledger
        self.assets = assets
        self.signing_key = secrets.token_bytes(32)
        self.slots = threading.BoundedSemaphore(2)
        self.reads = Window(1800)

    def identity(self, req):
        raw = req.cookies.get(COOKIE, "")
        token, _, signature = raw.partition(".")
        if re.fullmatch("[a-f0-9]{64}", token) and re.fullmatch(
            "[a-f0-9]{64}", signature
        ):
            if hmac.compare_digest(
                signature,
                hmac.digest(self.signing_key, token.encode(), hashlib.sha256).hex(),
            ):
                return token, None
        token = secrets.token_hex(32)
        signature = hmac.digest(self.signing_key, token.encode(), hashlib.sha256).hex()
        return token, (
            COOKIE
            + "="
            + token
            + "."
            + signature
            + "; Secure; HttpOnly; SameSite=Strict; Path=/"
        ).encode()

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            return await self.app(scope, receive, send)
        if scope["type"] != "http":
            return
        req = Request(scope, receive)
        path, method = scope["path"], req.method
        now = time.monotonic()
        enabled = False
        cookie = None
        job = None
        remaining = None

        async def secure(message):
            if message["type"] == "http.response.start":
                headers = {
                    b"content-security-policy": POLICY.encode(),
                    b"permissions-policy": b"camera=(),geolocation=(),microphone="
                    + (b"(self)" if enabled else b"()"),
                    b"strict-transport-security": b"max-age=31536000",
                    b"x-frame-options": b"DENY",
                    b"x-content-type-options": b"nosniff",
                    b"referrer-policy": b"no-referrer",
                    b"cache-control": b"no-store",
                }
                if cookie:
                    headers[b"set-cookie"] = cookie
                if job and job.blocked:
                    headers[b"x-voicebench-demo"] = b"1"
                if remaining is not None:
                    headers[b"x-workflows-remaining"] = str(remaining).encode()
                message["headers"] = [
                    (k, v) for k, v in message["headers"] if k.lower() not in headers
                ] + list(headers.items())
            await send(message)

        async def reply(status):
            return await Response(
                status_code=status,
                headers={"Retry-After": "60"} if status == 429 else None,
            )(scope, receive, secure)

        if path == "/health" and method in ("HEAD", "GET"):
            return await reply(200)
        if (
            not self.domain
            or req.headers.getlist("host") != [self.domain]
            or req.headers.getlist("x-forwarded-proto") != ["https"]
        ):
            return await reply(403)
        if method not in {"GET", "HEAD", "POST", "DELETE"}:
            return await reply(405)
        origins = req.headers.getlist("origin")
        if (origins or method in {"POST", "DELETE"}) and origins != [
            "https://" + self.domain
        ]:
            return await reply(403)
        read = method in {"GET", "HEAD"}
        if read and not self.reads.admit(now):
            return await reply(429)
        if read and path == "/live":
            return await RedirectResponse("/", 303)(scope, receive, secure)
        if path == "/logout" and method == "POST":
            out = RedirectResponse(
                "/", 303, headers={"Clear-Site-Data": '"cache", "storage"'}
            )
            out.delete_cookie(
                COOKIE, secure=True, httponly=True, samesite="strict", path="/"
            )
            return await out(scope, receive, secure)
        single = bool(re.fullmatch(r"/api/runs/[0-9a-f]{32}", path))
        allowed = (
            (
                read
                and (
                    path in PUBLIC
                    or path in self.assets
                    or path == "/api/runs"
                    or single
                )
            )
            or (method == "DELETE" and single)
            or (
                method == "POST"
                and (
                    path in POST or re.fullmatch(r"/api/runs/[0-9a-f]{32}/cancel", path)
                )
            )
        )
        if not allowed:
            return await reply(403)
        if method == "POST":
            lengths = req.headers.getlist("content-length")
            if (
                "transfer-encoding" in req.headers
                or len(lengths) != 1
                or not re.fullmatch("[0-9]{1,8}", lengths[0])
                or int(lengths[0]) > 12100000
            ):
                return await reply(413)

        # Railway supplies the client IP. Never accept a forwarding chain or
        # use per-cookie quotas. Missing or ambiguous identity disables live use.
        ip = address(req.headers.getlist("x-real-ip"))
        enabled = bool(self.ledger and ip and time.time() < self.ledger.end)
        token = None
        if path.startswith("/api/") and path not in ("/api/demo", "/api/labs/findings"):
            token, cookie = self.identity(req)

        async def fallback():
            return await JSONResponse(
                {"detail": FALLBACK}, 429, headers={"X-VoiceBench-Demo": "1"}
            )(scope, receive, secure)

        if path == "/api/config" and enabled:
            try:
                await asyncio.to_thread(self.ledger.check, ip)
            except UsageLimit:
                enabled = False
        if method == "POST" and path in POST:
            if not enabled or not self.slots.acquire(blocking=False):
                return await fallback()
            job = Workflow(self.slots, ip)
            try:
                remaining = await asyncio.to_thread(self.ledger.check, ip, "workflow")
            except UsageLimit:
                job.release()
                return await fallback()
            except BaseException:
                job.release()
                raise

        # No external headers cross this private hop apart from the form metadata
        # and V11's explicit lab approval. History always uses a server-issued ID.
        keep = {b"content-type", b"content-length", b"x-lab-approval"}
        headers = [(k, v) for k, v in scope["headers"] if k.lower() in keep]
        headers.append((b"host", b"localhost"))
        if token:
            headers.append((b"cookie", b"voicebench_history=" + token.encode()))
        personal = enabled or (path.startswith("/api/runs") and path not in POST)
        inner = dict(
            scope,
            scheme="https",
            headers=headers,
            server=("127.0.0.1", 443),
            client=("127.0.0.1" if personal else "192.0.2.1", 0),
        )
        marker = current.set(job)
        try:
            await self.app(inner, receive, secure)
        finally:
            current.reset(marker)
            if job:
                job.release()


def start():
    import uvicorn

    os.umask(0o077)
    os.environ.update(
        PYTHON_DOTENV_DISABLED="1",
        VOICE_DEPLOYMENT="protected",
        VOICE_DB=":memory:",
        MAX_INR="300",
        MAX_REQUESTS="2000",
        GROQ_API_KEY="",
        RATE_INR="0.49",
        TIMEOUT="35",
    )
    enabled = os.environ.get("VB_PUBLIC") == "1" and os.environ.get("VB_LIVE") == "1"
    os.environ.pop("VB_PRESENTER_PASSWORD", "")
    domain = os.getenv("RAILWAY_PUBLIC_DOMAIN", "").lower()
    if domain and not re.fullmatch(r"[a-z0-9][a-z0-9.-]{0,251}[a-z0-9]", domain):
        raise RuntimeError("Invalid public domain")
    ledger = None
    if enabled and os.path.ismount(DATA) and os.getenv("SARVAM_API_KEY", "").strip():
        try:
            LEDGER.parent.mkdir(mode=0o700, exist_ok=True)
            if os.getuid() == 0:
                os.chown(LEDGER.parent, 10001, 10001)
        except OSError:
            enabled = False
    else:
        enabled = False
    if os.getuid() == 0:
        os.setgroups([])
        os.setgid(10001)
        os.setuid(10001)
    if enabled:
        try:
            if os.getenv("VB_REQUIRE_LEDGER") == "1" and (
                not LEDGER.is_file() or not LEDGER.stat().st_size
            ):
                raise OSError("Existing usage ledger required")
            ledger = Ledger(LEDGER, deadline())
        except (ValueError, sqlite3.Error, OSError):
            print(
                "Public quota storage unavailable. Saved demonstrations only.",
                flush=True,
            )
    os.environ["VB_UNTIL"] = str(ledger.end if ledger else 0)
    if ledger is None:
        os.environ.pop("SARVAM_API_KEY", None)
    else:
        os.environ["VOICE_DEPLOYMENT"] = "auto"
    import onnxruntime

    onnxruntime.disable_telemetry_events()
    from backend import main, provider, xlit

    # The backend provider module may already have been imported by railbudget.
    (
        provider.RATE,
        provider.CAP,
        provider.BUDGET,
        provider.TIMEOUT,
        provider.LIMITS_VALID,
    ) = provider.limits()
    main.CAP, main.BUDGET, main.RATE, main.LIMITS_VALID = (
        provider.CAP,
        provider.BUDGET,
        provider.RATE,
        provider.LIMITS_VALID,
    )

    def deny(price):
        raise UsageLimit(FALLBACK)

    # Do not pass service secrets to the audio decoder subprocess.
    server_key = os.environ.pop("SARVAM_API_KEY", "").strip()

    def credential():
        return server_key

    main.key = provider.key = credential
    provider.reserve = ledger.reserve if ledger else deny
    main.pool.shutdown()
    main.pool = Pool(2)
    main.db = "file:visitor_history?mode=memory&cache=shared"
    with sqlite3.connect(main.db, uri=True) as keepalive:
        keepalive.execute("PRAGMA temp_store=MEMORY")
        if not xlit.ready() or not (main.dist / "index.html").is_file():
            raise RuntimeError("Missing build artifacts")
        assets = {"/"} | {
            "/" + p.relative_to(main.dist).as_posix()
            for p in main.dist.rglob("*")
            if p.is_file()
        }
        gateway = Gateway(main.app, domain, ledger, assets)
        uvicorn.run(
            gateway,
            host="0.0.0.0",
            port=int(os.environ.get("PORT", "8080")),
            workers=1,
            proxy_headers=False,
            access_log=False,
            server_header=False,
            limit_concurrency=16,
            timeout_keep_alive=5,
            ws="none",
        )


if __name__ == "__main__":
    start()
