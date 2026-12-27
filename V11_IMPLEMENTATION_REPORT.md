> **Historical V11 record.** The GitHub source edition retains the text, measurements and waveforms. Generated audio is excluded, so original clip playback and download steps apply only to the private freeze. See the [current README](README.md#v11-privacy-revision) for changes.

# VoiceBench AI V11 · Implementation report

**GO for a local hackathon demo.** The saved examples run without credentials. Public hosting and publication remain outside this verification. The Hindi 5 dB example is a concrete discrepancy for inspection. The evidence does not establish a general model defect.

## Before and after

| Earlier behavior | V11 addition | Interpretation |
|---|---|---|
| Fixed text sample and individual reports | Findings Lab with five filters, waveform, playback, word edits, critical flags, reproduction notes, workarounds and Markdown/JSON exports | Eleven controls and four saved cases have separate provenance. Zero confirmed provider failures. |
| Existing synthetic runner | Voice Quality Lab with script presets, two voices, pace, WAV download, quiet regions, amplitude and optional round trips | Combined synthesis and recognition evidence. No LUFS or phoneme accuracy claim. |
| Single evaluation mode and unscored Translate report | Compare outputs for two to four modes or direct English versus native transcription followed by Mayura | Each mode has its own reference. English paths share an independent target. Missing references remain unscored. |
| Manual report interpretation | Companion with bounded evidence, language selection, microphone, optional speech and reset | The model selects a topic. Local templates explain known measurements without editing scores. |
| Existing noise transformations and WER/CER plot | Configurable rise from Clean, failure limit, optional flag criterion, trend and condition playback | Reports identify tested points, reversals and missing evidence. No inferred continuous threshold. |

## Changes

- Backend registration in backend/main.py. New backend/labs.py, backend/lab_examples.json and backend/test_labs.py. Lab operations use the existing audio conversion, Saaras client, enrichment and alignments. Lab requests do not add history records.
- New frontend/src/Labs.tsx, frontend/src/labs.css and frontend/labs.spec.ts. Navigation and current report wiring in frontend/src/main.tsx, frontend/src/Report.tsx and frontend/src/style.css. The navigation assertion in frontend/product.spec.ts tracks the expanded destinations, including the retained Results view.
- New compose.v11.yaml, six V11 Markdown files, updated README and docs/DEVELOPMENT_JOURNEY.md. The packaged RELEASE_FILES.txt lists the filtered archive. Local QA helpers, logs and raw probe responses under reports/v11 are excluded. Existing dependency manifests and earlier release archives are untouched.

## Regression evidence

| Check | Earlier internal freeze | Final internal result |
|---|---:|---:|
| Model-enabled backend | 754 | 785 passed |
| Separate IndicXlit integration | 35 | 35 passed |
| Microsoft Edge Playwright | 38 | 44 passed |
| Comparable total | 827 | **864 passed** |

The base internal environment separately passed 697 with 88 model-related skips. The filtered base installation passed 624 with 20 skips. These are overlapping environments and are excluded from the total. Three historical test modules and two working reports remain excluded under the prior privacy review. Browser checks covered desktop, 360 px layout, mock failures, separate mode references, offline audio, exports, reset, threshold changes and existing report workflows. Provider calls were disabled during automated suites.

Ruff lint and format checks, Prettier, TypeScript, Vite production build, Python dependency checks, npm dependency inspection and Compose syntax validation passed. Starlette warned about the HTTPX test client and the bundler reported module directive warnings. The build and test processes succeeded. A hidden audio player initially interfered with the existing stress preview. Mounting demonstrations on expansion restored the original behavior. The new comparison test now waits for the actual Live audio player. A case-sensitive test expectation was corrected without changing scoring.

The UI freeze hashes match backend/metrics.py, surface.py, provider.py, hybrid_evaluator.py and hybrid_fields.py. The SHA-256 of metrics.py is `03cac4e8e8b6dbf0bf04ef26acd9171a72c0505131af14c233c78a893486c455`. Existing strict and normalized math, conservative script review and the historical 149,207-pair evidence remain intact. No dataset rerun.

## Release and reproduction

The archive starts from the reviewed 135-file inventory with verified original checksums. Explicit replacements and additions yield 148 files. The ZIP is checked against its inventory and SHA-256 manifest, with CRC verification, forbidden path checks, local key matching and credential pattern scans. Synthetic WAV data is embedded only in the lab fixture. These tests cannot establish redistribution rights or rule out every possible secret.

Run [setup and the local checks](README.md#installation) then `./test.ps1` for the included suite. The internal run additionally used a provisioned IndicXlit environment with `python -m pytest backend -q` and `python -m pytest backend/integration_xlit.py -q`. The latter private test module is deliberately absent from the ZIP.

## Presenter checklist

1. Start keyless and expand saved examples. Play V1, S1 and V2. Listen for the changed word and contrast it with punctuation. Verify the provider-failure filter is empty.
2. Export one case and the complete catalogue. Check provenance, alignments and clean comparison.
3. Inspect C05 and the translation control. Review T1 against its independent target. Explain why wording alone cannot grade meaning.
4. Use Explore Demo and change the stress criteria. Look for the first tested crossing and compare against Clean. Use an authorized current clip for condition playback.
5. Open a report in Companion, inspect the evidence and reset. Test physical microphone permission and speaker output separately before a live presentation. Approving cloud actions incurs charges.
6. Check keyboard navigation and the intended projector or handset. Avoid displaying secrets, personal history or private exports.

See the [request ledger](V11_BENCHMARK_RESULTS.md), [integration reference](V11_SARVAM_INTEGRATIONS.md), [limitations](V11_KNOWN_LIMITATIONS.md), [deployment checklist](V11_DEPLOYMENT_READINESS.md) and [progress log](V11_IMPLEMENTATION_PROGRESS.md).
