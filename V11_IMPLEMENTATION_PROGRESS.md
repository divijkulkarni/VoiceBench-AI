> **Historical V11 record.** The GitHub source edition retains the text, measurements and waveforms. Generated audio is excluded, so original clip playback and download steps apply only to the private freeze. See the [current README](README.md#v11-privacy-revision) for changes.

# VoiceBench V11 progress

Development in the existing local workspace. No Git writes or deployment. Existing uncommitted work is preserved. Historical internal baseline 827 passes, public source edition omits three private test modules and two reports. Keep both archives untouched.

Reviewed README, journey, 103-issue history, benchmark and hybrid records, limitations, dependencies, configuration presence, router and scoring, synthetic runner, UI and release inventories. Reuse provider.Config, SarvamProvider, audio.inspect, preview, enrich, match_rates and Report. Official REST references checked for Saaras v4, Bulbul v4 Flash, Mayura, transliteration and chat. No external benchmark rerun.

Plan in order: findings, voice measurements, comparison, Companion, stress and demo integration, verification and packaging. Live probes limited to new fictional scripts and the specified providers. No private exports in the new lab.

## Phase 1

Added backend/labs.py, router registration in main.py and the Findings Lab in frontend/src/Labs.tsx and labs.css. Eleven authored controls cover the requested categories, with no provider attribution. Navigation, saved measurements and tests follow. Next build the voice pipeline.

## Phase 2

Voice pipeline and acoustic measurements added in labs.py and Labs.tsx. Two documented v4 persona IDs, fixed WAV, pace and replay. Thresholds describe samples, not quality verdicts. Next wire comparison, protected lab endpoint and tests.

## Phase 3

Added same-clip modes and direct versus native + Mayura English comparison. Separate references, per-leg errors, unscored fallback and phrase counts. No historical scoring modifications. Next add Companion and guarded endpoint.

## Phase 4

Companion uses constrained topic routing and numeric evidence only. No free model output is rendered. New lab endpoint has explicit approval, personal-access check, 12 requests/min, two workers, per-session caps, cancellation and sanitized failures. Next integrate navigation, stress findings and saved demo.

## Phase 5

Integrated navigation in main.tsx, Report.tsx and style.css. Added backend/lab_examples.json from freshly synthesized scripts, two translations, noisy output, recorded Companion rerun. Updated product.spec.ts navigation assertion. 10 attempts total, ₹0.133747 estimated. Production build passed. Final suites and isolated release pending.

## Phase 6

Completed backend/test_labs.py and frontend/labs.spec.ts. Corrected strict-case expectations, deferred saved audio until panel expansion, stopped microphone tracks on navigation, bounded translation evidence and shared V1 audio with T1. The comparison test waits for Live playback readiness. The original trial had three audio-bearing entries and failed the four-entry check. The final candidate includes the shared clip and passed.

785 model-enabled backend + 35 IndicXlit + 44 Edge = 864 passes. Base internal 697 passed and 88 skipped. Isolated filtered backend 624 passed and 20 skipped using the extracted environment. Ruff, Prettier, production build, dependency checks, protected startup, paid-request denial and Compose validation passed. Only the ten previously recorded live attempts were used.

Updated README and development journey, added compose.v11.yaml and the V11 reports. Release outputs are VoiceBench-V11-source.zip, manifest.json and SHA256SUMS.txt under reports/v11. See [verification and manual checks](V11_IMPLEMENTATION_REPORT.md). Ready for a supervised local demo. No staging, commit, push or deployment. Physical microphone, human listening review and public deployment remain unverified.
