# VoiceBench AI V12 on Railway

[Open the demo](https://voicebench-production-a387dab8.up.railway.app/). No sign-in is required. Use Explore Demo or Findings Lab to browse saved examples without making provider requests.

Public live access runs through **January 1, 2027, 11:59 PM IST**. At 18:30 UTC that day, the server blocks new provider attempts. In-flight calls may finish. Saved examples stay available while the service is hosted.

## Limits and accounting

| Control | Enforcement |
|---|---|
| ₹300 per IST calendar day | SQLite reservation before each outbound attempt |
| ₹800 for the event | Cumulative reservations without a daily reset |
| 2,000 provider attempts per IST day | Shared across all visitors and providers |
| 60 per IP per rolling hour | Separate ceilings for submitted workflows and provider attempts. Upload inspection and preview count as submissions. Reads, results polling, cancellation and static assets do not consume this quota. |
| Two simultaneous workflows | One process and replica. A detached worker holds its slot until completion. |

Saaras v4, Bulbul v4 Flash, Mayura, Sarvam 105B, Dictate, Prism and GLM-5.3 Flash share the ledger on the mounted /data volume. Each retry reserves independently in a BEGIN IMMEDIATE transaction. The application rounds up to paise after adding ₹0.01 for rounding and a 20% margin to each estimated attempt. LLM reservations use a conservative input size and output ceiling. Failed and uncertain attempts remain charged against the limits. Existing entries from the previous rolling ledger are included once. The previous ledger discarded entries older than 24 hours. Charges no longer in that ledger and use of the key outside this deployment cannot be reconstructed or capped here.

The ledger caps reservations. Sarvam’s billing units, taxes and prices determine the final invoice. Railway bills hosting separately. The trial service uses idle sleep, one CPU and 512 MiB and may pause before the cutoff.

If a limit blocks a workflow, the UI opens saved results and displays a notice. Choose Check live access to try again after capacity returns. If the volume, service key, trusted IP header or ledger becomes unavailable, paid calls are blocked. The gateway trusts only Railway's X-Real-IP on the Railway HTTP ingress. Do not expose the application port through other untrusted ingress, TCP proxies or other tenants sharing the private network.

## Privacy and security

Use only audio and text you have permission to share. The demo server receives clips for inspection and preview. Approved requests send required inputs to Sarvam. This service cannot control Sarvam's independent processing or the platform's network logs. Never include sensitive data in URLs. Results and working transcripts expire from application memory about ten minutes after completion, or earlier on restart. Temporary uploads are closed after processing. History uses a private, in-memory database. A signed Secure, HttpOnly, SameSite=Strict visitor cookie isolates browser sessions. Local downloads and open tabs remain under visitor control.

The persistent ledger stores timestamps, amounts, a random HMAC key and keyed IP digests for hourly enforcement. Expired hourly rows are pruned on subsequent activity. It stores no recordings, transcripts, user questions, session tokens or raw IPs. Access logging is disabled at Uvicorn. The gateway blocks cross-origin writes, unapproved provider routes, research tools and open API docs. The private ASGI hop permits only approved routes. Sarvam credentials are Railway server variables and are removed from the environment inherited by audio decoders.

## Reproduce the deployment

The overlay adds the current demo UI (including `Retest.tsx`, `labs.css`, aggregate `indicvoices.json` and the main, labs and report views) and backend modules for advisory review, acoustic warnings and lab routing to the pinned 151-file release at `344cb8ad9a7253131b061afb00ad3be88d7c6fda`. Use a full Git checkout, Python 3.14 with backend requirements, Node 24 and Linux Docker. The regular V11 Dockerfile and local setup retain their original behavior. Use the generated bundle for Railway.

```powershell
npm.cmd ci --prefix .railway --ignore-scripts
railway.cmd status
railway.cmd config plan
$bundle = python -B railpack.py | Select-Object -Last 1
if ($LASTEXITCODE -ne 0) { throw "Bundle failed" }
docker build -t voicebench-rail:public "$bundle"
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
python railcheck.py
```

An optional JSON manifest argument to railpack.py verifies every release blob against its approved SHA-256. The packer selects runtime sources from Git, adds seven checksum-verified IndicXlit artifacts including the license, and includes the shared Companion and lab sources. A patch inside the temporary build directory connects deployment controls, temporary history and UI fallback. Neither changes evaluation formulas or benchmark evidence. CI exercises the isolated deployment without credentials or paid calls. The Docker smoke test uses disposable storage, synthetic credentials and simulated dates.

## Operator notes

Use the existing production service and its original /data volume. The Railway infrastructure file leaves variables unmanaged. Keep a single replica and never apply a plan that deletes or detaches the ledger. Configure SARVAM_API_KEY privately. Set RAILWAY_RUN_UID=0 for volume ownership. The process drops privileges to UID 10001 before accepting requests. Railway supplies PORT and RAILWAY_PUBLIC_DOMAIN. Both VB_LIVE and VB_PUBLIC must equal 1.

On the existing service, keep VB_REQUIRE_LEDGER=1 to refuse a missing or empty database. A genuinely new installation needs its ledger initialized on an empty mounted volume before enabling this check. Do not replace a missing ledger with a fresh budget. Production sets `VB_END=2027-01-02T00:00:00+05:30` as the exclusive cutoff. Without this override, the image defaults to `2026-12-31T00:00:00+05:30`. Extension requires an explicit operator change and redeployment. Recheck provider prices before extending. The event total does not reset when extending.

Upload only the verified bundle with `railway up "$bundle" --path-as-root --service voicebench --environment production` from the linked project. Check /health, /api/config, browser fallback and usage after each change. For an emergency stop set VB_PUBLIC=0 and redeploy the same image. Never expose a key in Git, a frontend build variable, a log, a URL or a shell argument.

## Rollback

Restore the last successful V11 image in Railway deployment history or build a fresh isolated bundle from commit `847ce3ca84cf4265e0301b6956adb544df9473db` using its own railpack.py. Target the same production service. Keep the mounted ledger, variables and cutoff intact. Verify health, saved examples, public restrictions and the live gate before resuming tests.

[Back to VoiceBench AI](README.md)
