> **Historical V11 record.** The GitHub source edition retains the text, measurements and waveforms. Generated audio is excluded, so original clip playback and download steps apply only to the private freeze. See the [current README](README.md#v11-privacy-revision) for changes.

# V11 · Local release checklist

**Ready for a supervised local demonstration.** Public operation with a provider key requires separate authorization and additional controls.

## Start from the filtered archive

1. Compare the ZIP and manifest with SHA256SUMS.txt using Get-FileHash in PowerShell. Extract into an empty directory. Before setup, compare its files with RELEASE_FILES.txt and the external manifest.json path-to-SHA-256 map.
2. Use Python 3.14, npm and Node 24. Run `./setup.ps1` in PowerShell. This creates a virtual environment, installs the pinned requirements, runs npm ci and builds the frontend. Network access is needed for dependency installation.
3. For a keyless demonstration, leave .env absent. In PowerShell set `$env:VOICE_DEPLOYMENT="protected"`, `$env:PYTHON_DOTENV_DISABLED="1"` and remove inherited provider keys from this session. Run `./start.ps1` and visit [loopback](http://127.0.0.1:8765). Confirm Live is unavailable. Use Findings Lab or expand a saved demonstration. Stop with Ctrl+C.
4. Alternatively, use the standalone `docker compose -f compose.v11.yaml config --quiet` and, when separately authorized to run a container, `docker compose -f compose.v11.yaml up --build`. Use the filtered source tree as context. This configuration binds loopback, disables provider credentials and uses temporary database storage. Compose validation passed. The image was neither built nor deployed for this check.
5. For private paid use, start a fresh local shell with default loopback access. Follow the [README](README.md) credential instructions. Set MAX_REQUESTS and MAX_INR explicitly. Do not expose the personal server through a tunnel. The optional model setup is separate.

## Verification boundary

The isolated Windows test installed dependencies from the filtered source, built production assets, launched start.ps1 on a temporary port, fetched the app, static assets, configuration, sample and 15 cases, then confirmed a paid lab request received HTTP 403. Four cases carry audio, including reused Hindi audio for translation. No existing history or .env was copied. The final documentation and inventory were added after the trial. All non-document payloads were compared byte for byte.

New lab calls require personal access, valid configuration and an explicit approval header. The original upload middleware caps the body at 12,100,000 bytes. Audio is limited to 12 MB and 0.1–30 seconds. At most two lab runs execute concurrently with twelve starts per rolling minute per process. Each run allows up to six attempts and ₹5 estimated cost, subject to tighter configured caps. A failed connection can trigger one guarded retry. In-flight calls may complete and incur charges after cancellation. Timeouts apply to network operations. The limits do not coordinate multiple workers or other endpoints.

A custom header and loopback policy do not authenticate public users. Before any public service, require authenticated access, centralized budgets, origin and proxy controls, encrypted transport, retention rules and operational monitoring. Review generated voice redistribution terms before public posting. No public hosting, publishing or credential changes are included here.
