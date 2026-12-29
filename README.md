# VoiceBench AI — Final Release

**Find Where Speech AI Breaks**

Speech evaluation for **Hindi, Marathi, Romanized speech and English code-mixing**. Built by Divij Kulkarni for the Sarvam Year-End Hackathon.

![Sarvam AI](https://img.shields.io/badge/Sarvam%20AI-B94712?style=flat-square) ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB) [![CI](https://img.shields.io/github/actions/workflow/status/divijkulkarni/VoiceBench-AI/check.yml?branch=main&style=flat-square&label=CI)](https://github.com/divijkulkarni/VoiceBench-AI/actions/workflows/check.yml) [![MIT License](https://img.shields.io/badge/MIT%20License-475569?style=flat-square)](LICENSE) [![Live Demo](https://img.shields.io/badge/Live%20Demo-087F5B?style=flat-square)](https://voicebench-production-a387dab8.up.railway.app/) [![Demo Video](https://img.shields.io/badge/Demo%20Video-CC0000?style=flat-square&logo=youtube&logoColor=white)](https://youtu.be/Z1-MpujGvgg)

<p align="center">
  <a href="https://voicebench-production-a387dab8.up.railway.app/">
    <img src="docs/screenshots/workspace.png" alt="VoiceBench landing page comparing saved clean and noisy Hindi waveforms" width="100%">
  </a>
</p>

<p align="center">
  <strong><a href="https://voicebench-production-a387dab8.up.railway.app/">🚀 Try VoiceBench AI Live</a></strong> &nbsp;·&nbsp;
  <strong><a href="https://youtu.be/Z1-MpujGvgg">▶ Watch the Demo Video</a></strong><br>
  No installation. No sign-in. Explore saved examples for free.
</p>

## When Hindi comes back in Roman script

**One recording, two language settings.** With auto-detection, Saaras returned Roman script for [this synthetic Hindi clip](docs/verification-hi.wav). Selecting Hindi brought back Devanagari. Against the same Devanagari reference, strict word error rate (WER) was 100% with auto-detection and 27.27% with Hindi selected. The recognizer still made errors. Check the script before interpreting WER or character error rate (CER). Both scores below use strict matching.

| Setting | Code | WER | CER |
| --- | --- | ---: | ---: |
| Auto detect | en-IN | 100% | 93.48% |
| Hindi selected | hi-IN | 27.27% | 8.70% |

In **Evaluate Speech**, upload the WAV and run only the clean condition with live approval. In **Results**, choose **Improve & retest** and change only the language. Keep the reference fixed at **कल सुबह दस बजे की ट्रेन का टिकट कैंसल मत करना।** The original run tested Hindi first.

[Archived results](docs/VALIDATION.md#v12-live-verification) · [Reproduce the comparison](docs/V12.md#reproduce-the-hindi-script-comparison). Live requests use credits. Fresh results may vary.

## Live Demo

Try this one-minute walkthrough in [Findings Lab on Railway](https://voicebench-production-a387dab8.up.railway.app/). Saved examples use no API credits.

1. Choose **Explore Saved Demo**. Compare the three-word Hindi reference with the clean **V1** transcript.
2. Select **S1**. At 5 dB, `दीप` (lamp) became `द्वीप` (island) and the verb changed. Inspect both edits.
3. Switch to **V2**. A Marathi punctuation change produces 33.33% strict WER and 0% normalized WER.
4. Under **More → VoiceBench Companion**, open **Saved demonstration** to inspect a recorded answer.

> Live requests are scheduled through **January 1, 2027, 11:59 PM IST**. Saved demos remain available at the cutoff or when limits apply, subject to hosting availability. Use only authorized, non-sensitive material. The server receives uploads and sends approved live inputs to Sarvam. [Privacy and scope](docs/TECHNICAL_NOTES.md#privacy-and-scope)

## Problem Statement

Drop *mat* from *cancel mat karna* and “do not cancel” becomes “cancel.” A single deletion can reverse an instruction. Conversely, writing the same words in Devanagari and Latin script can make a transcript look much worse than it sounds.

## Our Solution

VoiceBench aligns a transcript with a checked reference, shows the edits behind the score and flags changes worth listening to. Repeat the same clip under controlled noise to see which words changed and when.

## Key Features

| Workspace or workflow | What you can investigate |
| --- | --- |
| **Evaluate Speech** | Record or upload up to 30 seconds. Compare transcription modes against separate references. |
| **Stress Lab** | Vary noise, speed or bandwidth and compare each result with clean speech. |
| **Findings Lab** | Inspect 15 cases with references, aligned edits and evidence labels. |
| **Voice Quality Lab** | Synthesize speech, inspect waveforms and optionally transcribe it back. |
| **Translation in Evaluate Speech** | Compare direct speech translation with a two-stage route against a prewritten English target. |
| **VoiceBench Companion** | Ask about the selected evidence by voice or text, then optionally play the explanation. |
| **Results & History** | Review scores, compare runs and export JSON, CSV, Markdown or a printable report. |

## When the reviewers disagree

In [case 8](docs/V12-EVIDENCE.md#every-case), “5 millilitres” became “5 litres.” Both reviewers caught the quantity change. Prism marked the overall meaning changed. GLM-5.3 Flash marked it preserved.

On [20 designed multilingual text pairs](docs/V12-EVIDENCE.md#results), Prism matched 20/20 overall meaning labels and GLM matched 16/20. Across five dimensions, Prism matched 64/100 labels and GLM matched 91/100. Prism flagged **all five dimensions on every changed pair**, including unrelated ones. The reviewers disagreed on 12 pairs. Neither verdict changes WER or CER.

An AI assistant assigned the expected labels before testing. The [project author](docs/HUMAN_SEMANTIC_VALIDATION.md) matched all five labels on 18/20 pairs in a blinded first pass and 20/20 after AI-assisted reconciliation. The revised judgments lack independent human validation.

### When should Companion decline?

Select S1 and ask what changed at 5 dB. With approval, 105B proposes a finding, evidence basis and retest. VoiceBench validates the combination and supplies every number locally. For an additional charge, Prism can check whether the evidence supports an answer. Retests never run automatically.

On [100 fresh, authored questions](docs/VALIDATION.md#v121-paired-confirmation), Companion correctly declined **38/40 unsupported requests (95%)**, up from 9/40 (22.5%). Correct decisions rose from **63/100 to 92/100**. Both paths accepted 58/60 answerable requests and unnecessarily declined the same two Hindi questions.

The [paired comparison](docs/analyst-v12.1.csv) reused the same 105B responses. The revised rules added 42 Prism checks. All 29 gains came from appropriate refusals. No unsupported factual claims were observed. Label review was automated, cases recurred and 81 questions were in English.

When invoked, Prism added a median 175 ms. The 42 checks cost an estimated ₹0.044 in total. The [earlier 100-request study](docs/VALIDATION.md#frozen-reliability-evaluation) used different questions, so its 13/20 abstention result is a separate observation.

## Sarvam APIs and models

VoiceBench AI integrates seven Sarvam products: Saaras, Bulbul, Mayura, Sarvam 105B, Prism, Dictate and Token Factory.

| Model | Role |
| --- | --- |
| **Saaras v4** | Transcription, direct English translation and Companion dictation |
| **Bulbul v4 Flash** | Test speech, round trips through Saaras and spoken answers |
| **Mayura v1** | Translation of the native transcript into English |
| **Sarvam 105B** | Saved evidence analysis and topic routing. VoiceBench validates analysis plans and renders the answer locally. |
| **Prism Decisions** | Advisory semantic review and conditional checks of whether saved evidence can answer a Companion question |
| **Dictate** | Separate raw and cleaned transcript comparison |
| **GLM-5.3 Flash via Token Factory** | Independent second opinion on the same pair |

The [43-request cost comparison](docs/V12-EVIDENCE.md#accounting) recorded ₹0.2877 in estimated usage before GST, ₹1.6032 reserved locally and a ₹0.30 change in shared credits. An exact batch debit was unavailable.

## Screenshots

Select a capture to enlarge it. The [documentation gallery](docs/V12.md#application-gallery) walks through each example.

**Findings Lab** shows two substitutions in the saved S1 Hindi recording with 5 dB noise.

[![S1 reference, transcript, aligned edits and archived waveform](docs/screenshots/findings.png)](docs/screenshots/findings.png)

**Results** suggests what to retest. These four flags come from a fixed Hinglish simulation.

[![Strict word and character match rates and recommended next test for the simulated 5 dB condition](docs/screenshots/results.png)](docs/screenshots/results.png)

| Stress Lab · simulated noise settings | Voice Quality Lab · Hindi synthesis setup |
| --- | --- |
| [![Quick test with three noise levels plus clean audio](docs/screenshots/stress.png)](docs/screenshots/stress.png) | [![Hindi script and voice settings before approval](docs/screenshots/voice-quality.png)](docs/screenshots/voice-quality.png) |
| **VoiceBench Companion · unsent question about S1** | **Findings Lab · authored negation control** |
| [![Companion with the S1 finding selected and a question about noise](docs/screenshots/companion.png)](docs/screenshots/companion.png) | [![C05 highlights a missing Hindi prohibition](docs/screenshots/negation.png)](docs/screenshots/negation.png) |

## System Architecture

```mermaid
---
config:
  flowchart:
    nodeSpacing: 18
    wrappingWidth: 320
    rankSpacing: 38
    padding: 8
    curve: linear
    subGraphTitleMargin:
      bottom: 18
---
flowchart TB
  UI["React · Record, upload or open a demo"] --> API["Railway gateway · FastAPI"]
  API -.->|Per Sarvam attempt| Ledger["SQLite<br/>Usage reservations"]

  subgraph Live["Speech benchmarks"]
    TTS["Bulbul<br/>Test speech"] --> STT
    Audio["Trim · 16 kHz mono<br/>Optional seeded noise"] --> STT["Saaras<br/>Transcribe or translate"]
    Audio --> Clean["Dictate<br/>Raw and cleaned text"]
    STT --> MT["Mayura<br/>Text to English"]
    STT --> Score
    MT --> Score
    Clean --> Score
    Score["Reference alignment<br/>WER / CER<br/>Cross-script review<br/>Critical error flags"]
    Score --> Runs["Temporary session results"]
  end

  subgraph Meaning["Semantic error analysis"]
    Pair["Approved reference<br/>and transcript"] --> Votes["Prism · Token Factory<br/>Independent reviews"]
    Votes --> Compare["Check agreement<br/>on meaning and details"]
  end

  Evidence["Findings Lab · Saved demos<br/>Paired bootstrap intervals"]

  subgraph Analyst["Evidence-Grounded Failure Analyst"]
    Model["Sarvam 105B<br/>Propose a plan"] --> Verify["Validate against evidence"]
    Verify --> Scope["Prism<br/>Optional scope check"]
    Scope --> Answer["Answer or abstain"]
    Verify --> Answer
  end

  API --> TTS
  API --> Audio
  API --> Meaning
  API --> Evidence
  Evidence -->|Approved question| Analyst
  Runs --> Report["Scores · Reports · Exports<br/>Paired retest checks"]
  Compare --> Report
  Evidence --> Report
  Answer --> Insights["Failure insights<br/>Suggested retest"]

  classDef app fill:#30363d,stroke:#858e99,color:#f0f3f6
  classDef sarvam fill:#46341e,stroke:#c09657,color:#ffdfaa
  classDef local fill:#153e33,stroke:#5caa8c,color:#c9f4df
  classDef data fill:#1b334b,stroke:#7097c2,color:#d1e8ff
  classDef output fill:#48242a,stroke:#c97980,color:#ffdadd
  class UI,API app
  class STT,TTS,Clean,MT,Votes,Model,Scope sarvam
  class Audio,Score,Pair,Compare,Verify,Answer local
  class Ledger,Evidence,Runs data
  class Report,Insights output
  style Live fill:#8b949e18,stroke:#808890
  style Meaning fill:#8b949e18,stroke:#808890
  style Analyst fill:#8b949e18,stroke:#808890
```

**Legend** · Amber — Sarvam APIs · Green — VoiceBench checks · Grey — Application layers · Blue — Storage and evidence · Red — Results and insights

Saved demos open without provider calls. Semantic reviews do not change WER or CER. [Detailed request flow](docs/ARCHITECTURE.md#from-a-clip-to-a-report) · [Provider boundaries](docs/ARCHITECTURE.md#provider-boundaries)

## Technical Innovation

- **Keep the original score visible.** Compare strict edits with normalization and experimental cross-script suggestions side by side.
- **Show uncertainty.** Withhold ambiguous matches and inspect amounts, identifiers and negation separately.
- **Test one change at a time.** Reuse a noise seed and keep missing or recovered conditions visible.

## Validation Highlights

| Test | Result | Notes |
| --- | --- | --- |
| [Earlier Hindi pink-noise sweep](docs/VALIDATION.md#four-earlier-live-runs) | **18.18% strict WER** in all seven conditions | Inconclusive. The constant rate remains unexplained. |
| [Hindi command (V1/S1)](docs/VALIDATION.md#findings-lab) | Strict WER rose from **0% to 66.67%** at 5 dB SNR | Two edits in three words on a separate synthetic clip |
| [Text checks](docs/VALIDATION.md#evaluator-baseline) | **149,207 text pairs** | Text only, without speech recognition |
| [IndicVoices human speech](docs/VALIDATION.md#indicvoices-human-speech-evaluation) | **100 recordings · 5 languages** | 20 each in Hindi, Marathi, Tamil, Telugu and Bengali. Pooled strict WER 33.65%, normalized WER 18.80% |
| **15 cases** | 4 saved Sarvam results and 11 authored controls | The four results use two synthetic sources |
| [Dictate](docs/V12-EVIDENCE.md#dictate) | 3 synthetic Hindi clips | Cleanup removed fillers or repeats but left one phrase repeated |

The [local release run](docs/V12.md#release-verification) passed **891 backend tests, 66 browser tests and 297 packaged checks**. The suites overlap. The packaged total includes one release-only gateway test outside the public checkout.

[Full results and scoring criteria](docs/VALIDATION.md) · [Earlier Companion trials and costs](docs/V12.md#reading-companion-evidence) · [GitHub Actions](https://github.com/divijkulkarni/VoiceBench-AI/actions)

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

Open `http://127.0.0.1:8765` and choose **Explore Saved Demo**. The separate **Simulated example** opens a fixed Hinglish report. Neither option requires a key. For local live calls, follow the [server configuration steps](docs/TECHNICAL_NOTES.md#local-setup). Run `.\test.ps1` after setup for offline regression checks.

## Documentation

[Workspace guide](docs/V12.md) · [Reviewer experiments](docs/V12-EVIDENCE.md) · [Architecture](docs/ARCHITECTURE.md) · [Development journey](docs/DEVELOPMENT_JOURNEY.md) · [Validation](docs/VALIDATION.md) · [Technical notes](docs/TECHNICAL_NOTES.md) · [Railway deployment](RAILWAY.md)

## Attribution and License

© 2026 Divij Kulkarni · [MIT License](LICENSE). Speech and language services by Sarvam AI. Cross-script experiments use AI4Bharat IndicXlit and the community ONNX export by wasi-master. See [dataset credits](docs/TECHNICAL_NOTES.md#datasets-and-attribution) and [third-party notices](THIRD_PARTY_NOTICES.md).
