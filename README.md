# VoiceBench AI — Final Release

**Find Where Speech AI Breaks**

[![Live demo](https://img.shields.io/badge/Live%20Demo-087F5B?style=flat-square)](https://voicebench-production-a387dab8.up.railway.app/)
[![Sarvam AI](https://img.shields.io/badge/Sarvam%20AI-5546B8?style=flat-square)](#sarvam-ai-integrations)
[![CI](https://img.shields.io/github/actions/workflow/status/divijkulkarni/VoiceBench-AI/check.yml?branch=main&style=flat-square&label=CI)](https://github.com/divijkulkarni/VoiceBench-AI/actions/workflows/check.yml)
[![MIT License](https://img.shields.io/badge/MIT%20License-475569?style=flat-square)](LICENSE)

VoiceBench AI helps developers test multilingual speech recognition. Replay the same sentence under noise, see which words changed and check whether the transcript still means what the speaker intended.

Built by **Divij Kulkarni** for the **Sarvam Year-End Hackathon**.

**[Open the live demo](https://voicebench-production-a387dab8.up.railway.app/)** · [60-second tour](#try-it-in-60-seconds) · [Results](#validation-and-results)

[![VoiceBench AI workspace comparing a clean Hindi recording with the same clip under noise](docs/screenshots/workspace.png)](https://voicebench-production-a387dab8.up.railway.app/)

## Why VoiceBench AI?

Drop *mat* from *cancel mat karna* and “do not cancel” becomes “cancel.” A single deletion reverses the instruction. Conversely, a recognizer can return the right words in a different script and lose every word match.

VoiceBench aligns the transcript with a reference, shows how spelling and punctuation affect the score, flags possible changes in meaning, and lets you retest one setting at a time. Its seven Sarvam integrations support speech, translation and evidence review. In a [paired evaluation](#when-should-companion-decline), Companion correctly declined **38 of 40 unsupported requests (95%)**.

## Try it in 60 seconds

[Launch VoiceBench](https://voicebench-production-a387dab8.up.railway.app/) and select **Explore Saved Demo**. No sign-in, credentials or API credits are required.

1. **Find the two changes.** In Findings Lab, compare the clean Hindi reference (V1) with **S1** at 5 dB signal-to-noise ratio. With pink noise, Saaras transcribed दीप (lamp) as द्वीप (island). The verb also changed.
2. **Check the score.** Open **V2**, the Marathi punctuation example. A period became a danda (।). Strict word error rate (WER) was 33.33%. Removing punctuation brought it to 0%.
3. **Inspect an explanation.** Open **More → VoiceBench Companion → Saved demonstration** to read a recorded answer without sending a question.

[![Findings Lab highlights both word substitutions in the noisy Hindi transcript](docs/screenshots/findings.png)](docs/screenshots/findings.png)

**Saved examples** include four recorded observations from two synthetic sources and eleven authored controls. The separate simulated Hinglish report uses fixed text.

**Live requests** require approval and consume credits. A conditional Prism check can incur an additional charge.

Live access is scheduled through **January 1, 2027, 11:59 PM IST**, subject to limits and hosting availability. Saved examples remain accessible while hosted. Upload only authorized, non-sensitive material. The server receives uploads and sends approved inputs to Sarvam. [Privacy and limits](docs/TECHNICAL_NOTES.md#privacy-and-scope)

## How the evaluation works

- **Measure the edits.** In Evaluate Speech, record or upload up to 30 seconds. Compare strict word and character error rates (WER and CER) with normalized scores. Experimental cross-script matching withholds ambiguous suggestions. Inspect numbers, currency and negation separately.
- **Isolate a failure.** Stress Lab varies noise, speed or bandwidth. Keep the recording, reference and noise seed fixed to investigate one change. Missing conditions remain visible.
- **Check the evidence.** Companion validates each proposed finding, supporting evidence and retest against the selected case. Local code supplies the measurements. Reviewers can disagree without changing the scores. You choose whether to retest.
- **Review and export.** Compare runs in Results and History. Export JSON, CSV, Markdown or a printable report.

## Sarvam AI integrations

| Product | Role in VoiceBench |
| --- | --- |
| Saaras v4 | Transcribes speech, translates audio directly into English and takes spoken Companion questions. |
| Bulbul v4 Flash | Synthesizes clips in Voice Quality Lab for round trips through Saaras and reads answers aloud. |
| Mayura v1 | Translates the native transcript. Evaluate Speech compares both routes against one English reference. |
| Sarvam 105B | Proposes findings from saved evidence and routes questions by topic. |
| Prism Decisions | Reviews meaning and conditionally checks whether the evidence supports an answer. |
| Dictate | Returns raw and cleaned transcripts for comparison. |
| Token Factory · GLM-5.3 Flash | Reviews the same text independently, without seeing Prism’s verdict. |

All seven product choices are implemented. The [December 28 leaderboard check](docs/V12-EVIDENCE.md#hackathon-product-eligibility) confirmed five on the participant row. Credit for Prism and Token Factory remained unconfirmed.

[![VoiceBench Companion with an unsent question about the selected S1 noise test](docs/screenshots/companion.png)](docs/screenshots/companion.png)

## Validation and results

### When should Companion decline?

The [paired evaluation](docs/VALIDATION.md#v121-paired-confirmation) compared two sets of validation rules on the same 100 fresh, authored questions and the same 105B responses. The revised path invoked Prism 42 times.

| Decision | Earlier rules | Final rules |
| --- | ---: | ---: |
| Correctly declined unsupported requests | 9/40 (22.5%) | **38/40 (95%)** |
| Correct decisions overall | 63/100 (63%) | **92/100 (92%)** |
| Answerable requests accepted | 58/60 | 58/60 |

All 29 gains came from appropriate refusals. There were no additional false refusals. Both versions declined the same two answerable Hindi questions. Review found no unsupported factual claims in this sample. Label review was automated, 81 questions were in English and cases recurred. [Inspect the paired answers](docs/analyst-v12.1.csv)

### Speech and meaning

- **Human speech.** [IndicVoices](docs/VALIDATION.md#indicvoices-human-speech-evaluation) contributed 100 recordings, 20 each in Bengali, Hindi, Marathi, Tamil and Telugu. Pooled WER was 33.65% strict and 18.80% normalized on the same transcripts.
- **Noise.** In [S1](docs/VALIDATION.md#findings-lab), strict WER rose from 0% to 66.67% on one three-word synthetic Hindi command. An [earlier sweep](docs/VALIDATION.md#four-earlier-live-runs) stayed at 18.18% across seven conditions. Neither establishes a general threshold.
- **Script.** On [one synthetic Hindi recording](docs/V12.md#reproduce-the-hindi-script-comparison), auto-detection returned Roman script (100% WER, 93.48% CER). Selecting Hindi returned Devanagari (27.27% WER, 8.70% CER). These archived strict scores may vary on reruns.
- **Meaning.** On [20 designed text pairs](docs/V12-EVIDENCE.md#results), Prism matched 20/20 overall meaning labels and GLM matched 16/20. Across five dimensions they matched 64/100 and 91/100 respectively. Prism flagged every dimension on every changed pair. The [author review](docs/HUMAN_SEMANTIC_VALIDATION.md) matched the AI-assigned expectations on 18/20 pairs initially and 20/20 after AI-assisted reconciliation. These labels lack independent human validation.
- **Evaluator coverage.** [149,207 historical text pairs](docs/VALIDATION.md#evaluator-baseline) tested scoring without speech recognition.

### Engineering checks

The local release run passed 891 backend tests, 66 browser tests and [297 packaged checks](docs/V12.md#release-verification). Suites overlap. Docker checks covered health, restart persistence, limits and cutoff behavior. [Offline CI](https://github.com/divijkulkarni/VoiceBench-AI/actions/runs/52366909377) and [Railway safeguards](https://github.com/divijkulkarni/VoiceBench-AI/actions/runs/52366909169) passed separately.

## System architecture

[![Browser, FastAPI, approved Sarvam requests, local scoring, storage and retest flow](docs/architecture.svg)](docs/architecture.svg)

The React and TypeScript interface calls a Python service built with FastAPI and deployed in Docker on Railway. SQLite separates temporary session results from persistent budget reservations. The backend reserves funds before each provider attempt, validates evidence and computes scores locally. [Explore the architecture](docs/ARCHITECTURE.md#from-a-clip-to-a-report)

## Installation and Setup

On Windows, install Git, Python 3.14 with the `py` launcher, Node.js 24 and npm. Run in PowerShell.

```powershell
git clone https://github.com/divijkulkarni/VoiceBench-AI.git
Set-Location VoiceBench-AI
.\setup.ps1
.\start.ps1
```

Open `http://127.0.0.1:8765` and select **Explore Saved Demo** without a key. For paid calls, follow the [server configuration guide](docs/TECHNICAL_NOTES.md#local-setup). Run `.\test.ps1` after setup for offline regression tests.

## Documentation

- [Workspace guide](docs/V12.md) · [Validation methodology](docs/VALIDATION.md) · [Reviewer experiments](docs/V12-EVIDENCE.md)
- [Technical notes and privacy](docs/TECHNICAL_NOTES.md) · [Railway deployment](RAILWAY.md) · [Development journey](docs/DEVELOPMENT_JOURNEY.md)

### Screenshots

[Browse the application gallery](docs/V12.md#application-gallery) or inspect the [archived recognition and review results](docs/VALIDATION.md#v12-live-verification).

## Attribution and license

© 2026 Divij Kulkarni · [MIT License](LICENSE). Speech and language services by Sarvam AI. Cross-script experiments use AI4Bharat IndicXlit and the community ONNX export by wasi-master. [Dataset credits](docs/TECHNICAL_NOTES.md#datasets-and-attribution) · [Third-party notices](THIRD_PARTY_NOTICES.md)
