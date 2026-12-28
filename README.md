# VoiceBench AI — Find Where Speech AI Breaks

Speech evaluation for **Hindi, Marathi, Romanized speech and English code-mixing**. Built by Divij Kulkarni for the Sarvam Year-End Hackathon.

![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-007F73?style=flat-square&logo=fastapi&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) ![SQLite](https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white)<br>
![Sarvam AI](https://img.shields.io/badge/Sarvam%20AI-B94712?style=flat-square) ![ONNX](https://img.shields.io/badge/ONNX-005CED?style=flat-square&logo=onnx&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-086DD7?style=flat-square&logo=docker&logoColor=white) ![Railway](https://img.shields.io/badge/Railway-131415?style=flat-square&logo=railway&logoColor=white) [![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-1664CF?style=flat-square&logo=githubactions&logoColor=white)](https://github.com/divijkulkarni/VoiceBench-AI/actions)<br>
![Pytest](https://img.shields.io/badge/Pytest-0A6892?style=flat-square&logo=pytest&logoColor=white) ![Playwright](https://img.shields.io/badge/Playwright-267A2D?style=flat-square) [![CI](https://img.shields.io/github/actions/workflow/status/divijkulkarni/VoiceBench-AI/check.yml?branch=main&style=flat-square&label=CI)](https://github.com/divijkulkarni/VoiceBench-AI/actions/workflows/check.yml) [![MIT License](https://img.shields.io/badge/MIT%20License-475569?style=flat-square)](LICENSE) [![Live Demo](https://img.shields.io/badge/Live%20Demo-087F5B?style=flat-square)](https://voicebench-production-a387dab8.up.railway.app/)

<p align="center">
  <a href="https://voicebench-production-a387dab8.up.railway.app/">
    <img src="docs/screenshots/workspace.png" alt="VoiceBench landing page comparing saved clean and noisy Hindi waveforms" width="100%">
  </a>
</p>

<p align="center">
  <strong><a href="https://voicebench-production-a387dab8.up.railway.app/">🚀 Try VoiceBench AI Live</a></strong><br>
  No installation. No sign-in. Start benchmarking.
</p>

## V12 demo · When Hindi comes back in Roman script

**One recording, two language settings.** Saaras auto-detection returned `en-IN` and Roman script for [this synthetic Hindi clip](docs/verification-hi.wav). Strict WER against the Devanagari target reached 100%. Selecting Hindi returned Devanagari and 27.27% strict WER. The recognizer still made errors. This example shows how script and configuration affect scoring on one clip.

1. In **Evaluate Speech**, upload the WAV. Use the reference **कल सुबह दस बजे की ट्रेन का टिकट कैंसल मत करना।**
2. Choose Auto detect and Transcribe. Run just the clean condition with live approval.
3. In Results choose **Improve & retest**, declare language and change only the language to Hindi. Check the output script before interpreting the word edits. Fresh results may vary.
4. Review acoustic warnings, compare modes with their own targets or approve independent meaning checks. Each cloud action uses credits.

[Recorded responses and limitations](docs/VALIDATION.md#v12-live-verification) · [Seven feature workflows](docs/V12.md) · [Architecture](docs/ARCHITECTURE.md)

| Controlled comparison · same clip | Returned language | Strict WER | CER |
| --- | --- | ---: | ---: |
| Auto detect | en-IN | 100% | 93.48% |
| Hindi selected | hi-IN | 27.27% | 8.70% |

[Archived recognition results](docs/screenshots/live-recognition.png) · The original verification ran Hindi first. The walkthrough above reverses the order to demonstrate the retest.

## Live Demo

**No sign-in required.** Try this one-minute walkthrough in [Findings Lab on Railway](https://voicebench-production-a387dab8.up.railway.app/). Saved examples use no API credits.

1. Choose **Explore Demo** to open **Findings Lab → V1**. Read the three-word Hindi reference and the clean transcript.
2. Select **S1**. At 5 dB, `दीप` (lamp) became `द्वीप` (island) and the verb changed. Inspect both edits.
3. Switch to **V2**. See how a punctuation change produces 33.33% strict word error rate (WER) and 0% normalized WER.

> Live requests are scheduled through **January 1, 2027, 11:59 PM IST**. Saved demos remain available at the cutoff or when limits apply, subject to hosting availability. Use only authorized, non-sensitive material. The server receives uploads and sends approved live inputs to Sarvam. [Privacy and scope](docs/TECHNICAL_NOTES.md#privacy-and-scope)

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

## When the reviewers disagree

On [20 designed multilingual text pairs](docs/V12-EVIDENCE.md), Prism matched 20 overall meaning labels and GLM-5.3 Flash matched 16. Across all five dimensions, Prism matched 64 of 100 labels and GLM matched 91. An AI assistant assigned the expected labels before testing, without independent human review. Prism also flagged **all five dimensions on every changed pair**, including unrelated dimensions. GLM caught a change from 5 millilitres to 5 litres but still labelled overall meaning preserved. The reviewers disagreed on at least one dimension in 12 pairs. Use these flags to decide what to check by ear. Both reviews leave strict WER and CER unchanged.

[Project-author review](docs/HUMAN_SEMANTIC_VALIDATION.md) matched the stored expectations on all five dimensions for **18/20** cases in the blinded first pass and **20/20** after three author-confirmed, AI-assisted corrections. One correction removed a redundant tag without changing the five labels. The revised judgments are not independent ground truth.

Three [synthetic Hindi Dictate tests](docs/V12-EVIDENCE.md#dictate) showed filler or repetition removal. One left a repeated phrase intact. These small, designed tests describe specific behaviours. They cannot predict accuracy on real speakers.

**Failure analyst · available in the live demo.** In Companion, select S1 and ask what changed at 5 dB. After approval, 105B compares the saved measurements and proposes a finding, evidence basis and retest. VoiceBench checks that combination and supplies every number locally. Choose SEM08 to inspect a disagreement between archived Prism and GLM judgments. An optional follow-up shares only the previous analysis codes for the same selection. Retests never run automatically.

**V12.1 · When should Companion decline?** On a [fresh 100-question evaluation](docs/VALIDATION.md#v121-paired-confirmation), Companion declined **38/40 unsupported requests (95%)**, compared with 9/40 (22.5%) using the same 105B responses under the earlier rules. Both versions accepted 58/60 answerable requests. Overall, correct decisions rose from 63 to 92 out of 100. This result applies to these authored questions. The label review was automated. [Inspect the paired answers](docs/analyst-v12.1.csv).

After approval, a saved analysis can send the question and selected evidence to Prism for one additional paid check. The check added a median 175 ms when used and an estimated ₹0.044 across the 100 questions. Saved demonstrations remain free.

In the earlier [100-request evaluation](docs/VALIDATION.md#frozen-reliability-evaluation), 105B interpreted 29/30 archived comparisons correctly. Companion answered 18/20 follow-ups relevantly and explicitly abstained on 13/20 (65%) missing-evidence or adversarial requests.

An earlier [Companion check](docs/V12-EVIDENCE.md#companion-routing-check) confirmed that Sarvam 105B routed a question about high strict WER to the expected error analysis. VoiceBench calculated the answer locally.

The [43-request cost comparison](docs/V12-EVIDENCE.md#accounting) found ₹0.2877 in usage at published rates before GST, ₹1.6032 reserved locally and a ₹0.30 change in shared organization credits. An exact debit for the batch was unavailable.

## Sarvam APIs and models

The event listed [seven separate product choices](docs/V12-EVIDENCE.md#hackathon-product-eligibility) for these workflows. Five appeared on the participant row when checked. Prism and Token Factory were still unconfirmed for leaderboard credit.

| Model | Role |
| --- | --- |
| **Saaras v4** | Transcription, direct English translation and Companion dictation |
| **Bulbul v4 Flash** | Synthetic test speech and spoken answers |
| **Mayura v1** | Translation of the native transcript into English |
| **Sarvam 105B** | Saved evidence analysis and topic routing. VoiceBench validates analysis plans and renders the answer locally. |
| **Prism Decisions** | Advisory semantic review and conditional checks of whether saved evidence can answer a Companion question |
| **Dictate** | Separate raw and cleaned transcript comparison |
| **GLM-5.3 Flash via Token Factory** | Independent second opinion on the same pair |

## Screenshots

These desktop captures come from the [production app](https://voicebench-production-a387dab8.up.railway.app/). Select an image to inspect it at full size.

**Findings Lab** shows two substitutions in the saved S1 Hindi recording with 5 dB noise.

[![S1 reference, transcript, aligned edits and archived waveform](docs/screenshots/findings.png)](docs/screenshots/findings.png)

**Results** suggests what to retest. This fixed Hinglish simulation shows four flags at 5 dB. A controlled retest requires the original live audio.

[![Strict word and character match rates and recommended next test for the simulated 5 dB condition](docs/screenshots/results.png)](docs/screenshots/results.png)

| Stress Lab · simulated noise settings | Voice Quality Lab · Hindi synthesis setup |
| --- | --- |
| [![Quick test with three noise levels plus clean audio](docs/screenshots/stress.png)](docs/screenshots/stress.png) | [![Hindi script and voice settings before approval](docs/screenshots/voice-quality.png)](docs/screenshots/voice-quality.png) |
| **Released Companion · unsent question about S1** | **Findings Lab · authored negation control** |
| [![Companion with the S1 finding selected and a question about noise](docs/screenshots/companion.png)](docs/screenshots/companion.png) | [![C05 highlights a missing Hindi prohibition](docs/screenshots/negation.png)](docs/screenshots/negation.png) |

**Semantic comparison.** In [recorded case 8](docs/V12-EVIDENCE.md#every-case), “5 millilitres” became “5 litres.” Both reviewers flagged the quantity. Prism marked overall meaning changed, while GLM marked it preserved. These advisory labels leave strict WER and CER unchanged. The C05 screenshot above shows a separate local check.

## System Architecture

[![VoiceBench request and response flow across React, the Railway Docker container, FastAPI, two SQLite stores and seven Sarvam APIs](docs/architecture.svg)](docs/architecture.svg)

[Open the full-size diagram](docs/architecture.svg) · [Detailed Mermaid diagram](docs/ARCHITECTURE.md#from-a-clip-to-a-report)

Follow the gray arrows from the browser to FastAPI. Purple arrows trace approved Sarvam requests and replies. Gold marks storage and budget reservations. Teal shows how evidence reaches the report and feeds a controlled retest. GitHub Actions runs offline checks outside the request path.

1. **Choose a path.** React sends requests through Railway’s security gateway to FastAPI. Saved examples and Findings Lab open without provider calls.
2. **Prepare the input.** Stress Lab compares clean audio with seeded noise. Voice Quality Lab sends a script to Bulbul, measures the waveform locally and can send the audio to Saaras for a round trip.
3. **Run approved calls.** The server reserves SQLite budget before each attempt, including retries. Saaras transcribes or translates directly. Mayura translates a native transcript for comparison.
4. **Score and inspect.** Strict WER and CER use the original text. Separate checks review script differences and flag changes to numbers, currency and negation. Visitors can inspect and export temporary results.
5. **Ask Companion.** For selected saved cases, 105B proposes an analysis for local validation. Other questions use topic routing. Saaras can transcribe the question and Bulbul can read the answer aloud.

[Architecture, data handling and provider endpoints](docs/ARCHITECTURE.md)

## Technical Innovation

- **Keep the original score visible.** Compare strict edits with normalization and experimental cross-script suggestions side by side.
- **Show uncertainty.** Withhold ambiguous matches and inspect amounts, identifiers and negation separately.
- **Test one change at a time.** Reuse a noise seed and keep missing or recovered conditions visible.

## Validation Highlights

| Evidence | Recorded result | Interpretation |
| --- | --- | --- |
| [Earlier Hindi pink-noise sweep](docs/VALIDATION.md#four-earlier-live-runs) | **18.18% strict WER** in all seven conditions | Inconclusive. The constant rate remains unexplained. |
| [Separate synthetic Hindi command (V1/S1)](docs/VALIDATION.md#findings-lab) | Strict WER rose from **0% to 66.67%** at 5 dB SNR | Two substitutions in three words on a different clip |
| Historical evaluator checks | **149,207 text pairs** | Text only, without speech recognition |
| [IndicVoices human speech](docs/VALIDATION.md#indicvoices-human-speech-evaluation) | **100 recordings · 5 languages** | 20 each in Hindi, Marathi, Tamil, Telugu and Bengali. Pooled strict WER 33.65%, normalized WER 18.80% |
| **Speech and Companion workflows** | Saaras v4, Bulbul v4 Flash, Mayura and Sarvam 105B | Speech recognition, synthesis, translation and Companion routing |
| **15 interactive findings** | 4 saved Sarvam observations and 11 constructed controls | The observations use two synthetic sources |
| Companion · historical routing | **18 of 20** fresh questions passed, **2 failed** | Answer usefulness on a small set of synthetic contexts |

[See the full results and scoring criteria](docs/VALIDATION.md)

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

Open `http://127.0.0.1:8765` and choose **Explore Demo**. The separate **Simulated example** opens a fixed Hinglish report. Neither option requires a key. For local live calls, follow the [server configuration steps](docs/TECHNICAL_NOTES.md#local-setup). Run `.\test.ps1` after setup for offline regression checks.

## Documentation

[Architecture](docs/ARCHITECTURE.md) · [Development journey](docs/DEVELOPMENT_JOURNEY.md) · [Validation](docs/VALIDATION.md) · [Technical notes](docs/TECHNICAL_NOTES.md) · [Railway deployment](RAILWAY.md)

## Attribution and License

© 2026 Divij Kulkarni · [MIT License](LICENSE). Speech and language services by Sarvam AI. Cross-script experiments use AI4Bharat IndicXlit and the community ONNX export by wasi-master. See [dataset credits](docs/TECHNICAL_NOTES.md#datasets-and-attribution) and [third-party notices](THIRD_PARTY_NOTICES.md).
