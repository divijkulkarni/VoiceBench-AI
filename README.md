# VoiceBench AI — Find Where Speech AI Breaks

**[Open the live demo ↗](https://voicebench-production-a387dab8.up.railway.app/)** · [View the evidence](docs/VALIDATION.md) · [Explore the architecture](docs/ARCHITECTURE.md)

Speech evaluation for **Hindi, Marathi, Romanized speech and English code-mixing**. Built by Divij Kulkarni for the Sarvam Year-End Hackathon.

## Live Demo

**No sign-in required.** In [VoiceBench AI on Railway](https://voicebench-production-a387dab8.up.railway.app/), try this one-minute walkthrough without spending API credits.

1. Open **Findings Lab → V1**. Read the three-word Hindi reference and the clean transcript.
2. Select **S1**. At 5 dB, `दीप` (lamp) became `द्वीप` (island) and the verb changed. Inspect both edits.
3. Switch to **V2**. See how a punctuation change produces 33.33% strict word error rate (WER) and 0% normalized WER.

> Public live requests are scheduled through **December 30, 2026, 11:59 PM IST**. The site switches to saved demos at the cutoff or when limits apply, subject to hosting availability. Only use authorized, non-sensitive material. Uploads reach the demo server and approved live requests send data to Sarvam. [Privacy and scope](docs/TECHNICAL_NOTES.md#privacy-and-scope)

## Problem Statement

Drop *mat* from *cancel mat karna* and “do not cancel” becomes “cancel.” A single deletion can reverse an instruction. Conversely, writing the same words in Devanagari and Latin script can make a transcript look much worse than it sounds.

## Our Solution

VoiceBench aligns a transcript with a checked reference, shows the edits behind the score and flags changes worth listening to. Repeat the same clip under controlled noise to see which words changed and when.

## Key Features

| Workspace | What you can investigate |
| --- | --- |
| **Evaluate Speech** | Record or upload up to 30 seconds. Compare transcription modes against separate references. |
| **Stress Lab** | Vary noise, speed or bandwidth and compare each result with clean speech. |
| **Findings Lab** | Inspect 15 cases with references, aligned edits and evidence labels. |
| **Voice Quality Lab** | Synthesize speech, inspect waveforms and optionally transcribe it back. |
| **Translation Benchmark** | Compare direct speech translation with a two-stage route against a prewritten English target. |
| **Companion** | Ask about the selected evidence by voice or text, then optionally play the explanation. |
| **Results & History** | Review scores, compare runs and export JSON, CSV, Markdown or a printable report. |

## Four Sarvam AI Integrations

| Model | Role |
| --- | --- |
| **Saaras v4** | Transcription, direct English translation and Companion dictation |
| **Bulbul v4 Flash** | Synthetic test speech and spoken answers |
| **Mayura v1** | Translation of the native transcript into English |
| **Sarvam 105B** | Question routing. VoiceBench calculates and renders the answer from selected evidence. |

## Screenshots

![Findings Lab showing the S1 waveform and two Hindi substitutions](docs/screenshots/findings.png)

| Start a benchmark | Compare the illustrative 5 dB result |
| --- | --- |
| [![VoiceBench workspace](docs/screenshots/workspace.png)](docs/screenshots/workspace.png) | [![Stress Lab sample report](docs/screenshots/stress.png)](docs/screenshots/stress.png) |

## System Architecture

```mermaid
flowchart LR
    UI[React interface] --> API[FastAPI]
    API --> Saved[Saved examples]
    API --> Gate[Approval and quota checks]
    Gate --> Cloud[Sarvam APIs]
    Cloud --> Review[Alignment and evidence review]
    Saved --> Review
    Review --> UI
```

The Railway gateway keeps credentials on the server and separates temporary visitor results from persistent usage accounting. [Follow the data flow](docs/ARCHITECTURE.md)

## Technical Innovation

- **Keep the original score visible.** Compare strict edits with normalization and experimental cross-script suggestions side by side.
- **Show uncertainty.** Withhold ambiguous matches and inspect amounts, identifiers and negation separately.
- **Test one change at a time.** Reuse a noise seed and keep missing or recovered conditions visible.

## Validation Highlights

| Evidence | Recorded result | Interpretation |
| --- | --- | --- |
| Hindi synthetic command | Strict WER rose from **0% to 66.67%** at 5 dB | Two edits in three words on one clip |
| Cross-script evaluation | **149,207 text pairs** | Evaluator checks without audio |
| Companion | **18 of 20** fresh questions passed, **2 failed** | Answer usefulness on a small set of synthetic contexts |

The four saved observations use two synthetic sources. Eleven additional cases are authored controls. [Full results, failures and denominators](docs/VALIDATION.md)

## Technology Stack

**Interface** · React 19, TypeScript, Vite<br>
**Server** · Python 3.14, FastAPI, Uvicorn, HTTPX, SQLite<br>
**Evaluation** · FFmpeg, SoundFile, NumPy, RapidFuzz, optional IndicXlit via ONNX Runtime<br>
**Delivery** · Docker, Railway, GitHub Actions, pytest, Playwright

## Installation and Setup

On Windows, install Git, Python 3.14 with the `py` launcher, Node.js 24 and npm. In PowerShell run

```powershell
git clone https://github.com/divijkulkarni/VoiceBench-AI.git
Set-Location VoiceBench-AI
.\setup.ps1
.\start.ps1
```

Open `http://127.0.0.1:8765` and choose **Explore Demo**. No key is needed for saved examples. For local live calls, follow the [server configuration steps](docs/TECHNICAL_NOTES.md#local-setup). Run `.\test.ps1` after setup for offline regression checks.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Development journey](docs/DEVELOPMENT_JOURNEY.md) · [Validation](docs/VALIDATION.md) · [Technical notes](docs/TECHNICAL_NOTES.md) · [Railway deployment](RAILWAY.md)

## Attribution and License

© 2026 Divij Kulkarni · [MIT License](LICENSE). Speech and language services by Sarvam AI. Cross-script experiments use AI4Bharat IndicXlit and the community ONNX export by wasi-master. See [dataset credits](docs/TECHNICAL_NOTES.md#datasets-and-attribution) and [third-party notices](THIRD_PARTY_NOTICES.md).
