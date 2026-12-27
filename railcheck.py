"""Production image smoke checks with synthetic credentials. No paid calls."""

import http.client
import json
import os
import secrets
import subprocess
import time


def docker(*args, env=None):
    return subprocess.check_output(["docker", *args], env=env, text=True).strip()


def check():
    fake = secrets.token_urlsafe(36)
    name = "vb-check-" + secrets.token_hex(6)
    domain = "check.example"
    base = {
        "Host": domain,
        "X-Forwarded-Proto": "https",
        "Origin": "https://" + domain,
        "X-Real-IP": "192.0.2.8",
    }

    def request(path, status=200, **headers):
        conn = http.client.HTTPConnection("127.0.0.1", port, timeout=25)
        method = "POST" if path == "/api/inspect" else "GET"
        conn.request(
            method, path, b"" if method == "POST" else None, {**base, **headers}
        )
        res = conn.getresponse()
        data = res.read()
        conn.close()
        assert res.status == status, (path, res.status, status)
        assert res.getheader("Cache-Control") == "no-store"
        assert fake.encode() not in data
        return data

    def ready():
        nonlocal port
        port = int(docker("port", name, "7351").split(":")[-1])
        for _ in range(80):
            try:
                request("/health")
                return
            except (OSError, http.client.HTTPException):
                time.sleep(0.4)
        raise RuntimeError("Health check failed")

    image = os.getenv("VB_CHECK_IMAGE", "voicebench-rail:public")
    port = None
    docker("volume", "create", name)
    try:
        for expired in (False, True):
            docker(
                "run",
                "-d",
                "--name",
                name,
                "--memory",
                "512m",
                "--cpus",
                "1",
                "--user",
                "0",
                "-v",
                name + ":/data",
                "-p",
                "127.0.0.1::7351",
                "-e",
                "PORT=7351",
                "-e",
                "RAILWAY_PUBLIC_DOMAIN=" + domain,
                "-e",
                "VB_LIVE=1",
                "-e",
                "VB_PUBLIC=1",
                "-e",
                "VB_END="
                + ("2000-01-01" if expired else "2099-01-01")
                + "T00:00:00+05:30",
                "-e",
                "SARVAM_API_KEY",
                image,
                env={**os.environ, "SARVAM_API_KEY": fake},
            )
            ready()
            assert b"/assets/" in request("/")
            cfg = json.loads(request("/api/config"))
            assert cfg["configured"] != expired and cfg["modelInstalled"]
            assert cfg["cap"] == 2000 and cfg["budget"] == 300
            assert json.loads(request("/api/demo"))["requests"] == 0
            assert len(json.loads(request("/api/labs/findings"))) == 15
            request("/live", 303)
            request("/docs", 403)
            request("/api/inspect", 403, Origin="null")
            if not expired:
                for _ in range(60):
                    request("/api/inspect", 422)
                request("/api/inspect", 429)
                docker("restart", name)
                ready()
                request("/api/inspect", 429, **{"X-Forwarded-For": "192.0.2.7"})
                assert not json.loads(request("/api/config"))["configured"]
                docker(
                    "exec",
                    "--user",
                    "10001:10001",
                    name,
                    "python",
                    "-c",
                    "from backend import xlit;assert all(xlit.propose('namaste',lang,False) for lang in ('hi','mr'));assert 'Uid:\\t10001' in open('/proc/1/status').read()",
                )
                request("/api/inspect", 422, **{"X-Real-IP": "192.0.2.21"})
            else:
                request("/api/inspect", 429, **{"X-Real-IP": "192.0.2.23"})
            docker("rm", "-f", name)
        print(
            "Docker health, dynamic port, public access, hourly limit, restart, model and cutoff passed"
        )
    finally:
        if docker("ps", "-aq", "--filter", "name=^/" + name + "$"):
            docker("rm", "-f", name)
        docker("volume", "rm", name)


if __name__ == "__main__":
    check()
