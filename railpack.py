"""Make a new minimal build context from the approved Git tree and runtime overlay."""

import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

BASE = "344cb8ad9a7253131b061afb00ad3be88d7c6fda"


def bundle(manifest_path=None, *, models=True):
    if subprocess.call(["git", "merge-base", "--is-ancestor", BASE, "HEAD"]):
        raise ValueError("Unexpected main revision")
    files = subprocess.check_output(
        ["git", "ls-tree", "-r", "--name-only", BASE], text=True
    ).splitlines()
    if len(files) != 151:
        raise ValueError("Unexpected inventory")
    manifest = (
        json.loads(Path(manifest_path).read_text(encoding="utf-8-sig"))
        if manifest_path
        else None
    )
    if manifest and set(files) != set(manifest):
        raise ValueError("Manifest differs")
    out = Path(tempfile.mkdtemp(prefix="vb-build-"))
    names = {
        ".dockerignore",
        "LICENSE",
        "THIRD_PARTY_NOTICES.md",
        "docs/v8-fixtures.json",
        "docs/v9-development.json",
        "backend/lab_examples.json",
        "backend/requirements.txt",
        "backend/requirements-xlit.txt",
        "frontend/package.json",
        "frontend/package-lock.json",
        "frontend/index.html",
        "frontend/tsconfig.json",
        "frontend/copy-notices.mjs",
    }
    for name in files:
        data = subprocess.check_output(["git", "show", BASE + ":" + name])
        if manifest and hashlib.sha256(data).hexdigest() != manifest[name]:
            raise ValueError(name)
        if (
            name in names
            or name.startswith(("frontend/src/", "frontend/public/"))
            or (
                name.startswith("backend/")
                and name.endswith(".py")
                and not name.startswith("backend/test_")
            )
        ):
            p = out / name
            p.parent.mkdir(exist_ok=True, parents=True)
            p.write_bytes(data)
    for name in ("railhost.py", "railbudget.py", "Dockerfile.railway"):
        (out / name).write_bytes(Path(name).read_bytes())
    (out / "Dockerfile").write_bytes((out / "Dockerfile.railway").read_bytes())
    # Overlay reviewed V12 sources on the verified V11 release.
    for name in (
        "main.tsx",
        "Labs.tsx",
        "Report.tsx",
        "Retest.tsx",
        "labs.css",
        "indicvoices.json",
    ):
        src = Path("frontend/src") / name
        (out / src).write_bytes(src.read_bytes())
    for name in (
        "audio.py", "companion.py", "analyst.py", "scope.py", "companion_semantic_evidence.json",
        "labs.py", "main.py", "advisory.py", "regions.py",
    ):
        src = Path("backend") / name
        (out / src).write_bytes(src.read_bytes())
    if models:
        from backend import xlit

        if not all((xlit.location() / name).is_file() for name in xlit.FILES):
            xlit.setup()
        (out / "indicxlit").mkdir()
        for name in xlit.FILES:
            (out / "indicxlit" / name).write_bytes(
                xlit.verify(name, (xlit.location() / name).read_bytes())
            )
    # Git for Windows tolerates CRLF context by default, Linux Git does not.
    # Normalize only the temporary patch targets after verifying the raw blobs.
    targets = [
        out / "backend" / name for name in ("companion.py", "labs.py", "main.py")
    ]
    for target in targets:
        target.write_bytes(target.read_bytes().replace(b"\r\n", b"\n"))
    subprocess.run(
        [
            "git",
            "apply",
            "--no-index",
            str(Path("railway-public.patch").resolve()),
        ],
        cwd=out,
        check=True,
    )
    for target in targets:
        target.write_bytes(
            target.read_bytes().replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        )
    return out


if __name__ == "__main__":
    print(bundle(*sys.argv[1:]))
