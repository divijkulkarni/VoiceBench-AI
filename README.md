# VoiceBench AI · V11

**A speech evaluation workbench for Hindi and Marathi, including Romanized transcripts and English code-mixing.** Built by Divij Kulkarni for the Sarvam Year-End Hackathon.

[Run locally](#installation) · [See the evidence](#evidence) · [Four Sarvam integrations](#four-sarvam-integrations) · [Development journey](docs/DEVELOPMENT_JOURNEY.md) · [Limitations](#privacy-and-known-limitations)

**[Open the public Railway demo](https://voicebench-production-a387dab8.up.railway.app/)** · [Railway deployment guide](RAILWAY.md)

No sign-in is required. Live access is scheduled through **December 30, 2026, at 11:59 PM IST**. Approved live requests send data to Sarvam. Use only non-sensitive audio and text. When limits are reached or live access ends, the site switches to saved demonstrations while hosting remains available.

**Local V11 release.** The local setup and [protected Docker demo](V11_DEPLOYMENT_READINESS.md) retain their original access rules. Explore Demo and the 15 Findings Lab cases work without credentials. The Railway deployment adds separate public access controls.

## The problem

In a Hindi-English request, *cancel mat karna* means “do not cancel.” Drop *mat* and the instruction reverses. A single word error can matter more than several spelling changes. Meanwhile, writing the same phrase in Roman and Devanagari scripts can produce a high word error rate.

VoiceBench AI lets you compare **Sarvam Saaras v4** transcripts with a checked reference, trace edits back to individual words and see how the same recording changes under controlled noise. It focuses on Hindi and Marathi, including Romanized text and English code-mixing. Separate review flags draw attention to possible changes in quantities, negation and critical phrases.

![VoiceBench AI home screen with Run a Benchmark and Explore Demo](docs/screenshots/workspace.png)

## Try it in one minute

1. [Start the app](#installation) and choose **Explore Demo**. Leave the audio condition on **Clean**.
2. Select **5 dB**. Compare the budget, the missing departure city and the missing *mat*. The sample still matches 18 of 22 reference words.
3. Switch **Evaluation metric** to strict, inspect the edits and export JSON, CSV, Markdown or a printable report.

![Illustrative 5 dB result with four review flags and the reference beside the generated transcript](docs/screenshots/stress.png)

Both screenshots show the built-in Sample workflow. It uses fixed text. Selecting a personal recording in Sample leaves the fixed example unchanged.

## From audio to evidence

Open **Findings Lab** without a key. Compare the V1 and S1 waveforms and word edits. The public edition omits the generated recordings and retains their measurements. The same Hindi command changed from दीप to द्वीप after adding seeded pink noise at 5 dB. Compare the Marathi V2 punctuation change with that word change. Select T1 for two English translation paths. The catalogue separates four saved observations from eleven authored contrasts. No confirmed provider failure is claimed.

![S1 in Findings Lab with saved measurements and the two Hindi word substitutions](docs/screenshots/findings.png)

For live comparisons, load approved audio in **Evaluate Speech**, choose Hindi or Marathi and expand **Compare outputs**. Give each mode its own reference. For English translations, write a target before viewing either output. In **Voice Quality Lab**, compare the same script across two voices or speeds. Each paid action requires approval. The saved demonstrations run locally.

[Implementation and checks](V11_IMPLEMENTATION_REPORT.md) · [Live observations](V11_BENCHMARK_RESULTS.md) · [API contracts](V11_SARVAM_INTEGRATIONS.md) · [Limitations](V11_KNOWN_LIMITATIONS.md) · [Protected demo](V11_DEPLOYMENT_READINESS.md)

## Benchmark workflow

| Workspace | What to do |
| --- | --- |
| Evaluate Speech | Record or upload a short clip. Check silence and clipping. Supply a reference in the intended output script. |
| Stress Lab | Apply seeded white or pink noise, change speed or simulate telephone bandwidth. Compare each condition with clean audio. |
| Findings Lab | Filter evidence, inspect aligned edits and download individual or consolidated Markdown and JSON. |
| Voice Quality Lab | Synthesize with Bulbul v4 Flash, measure audio locally and optionally transcribe with Saaras. |
| VoiceBench Companion | Ask about selected evidence. Sarvam 105B routes each independent question. VoiceBench validates and explains the measurements locally. Dictation and playback are optional. |
| Results | Inspect aligned edits, response time, match rates, critical discrepancies and WER/CER. Check warnings against the original audio. |
| History | Compare saved runs and change one setting at a time. Historical scores retain their original rules. |
| Settings | Inspect configuration and review local defaults before running a paid comparison. |

For Live, choose Hindi (`hi-IN`), Marathi (`mr-IN`) or automatic detection. Try **Transcribe** for native writing, **Translit** for Romanized output or **Codemix** for mixed writing. **Translate** produces English for human review. Verbatim is available in advanced settings. The app accepts clips of 0.1–30 seconds up to 12 MB. PCM WAV is a useful fallback if a codec fails.

## Installation

From the project root on Windows, use Python 3.14 with the `py` launcher, Node.js with npm (CI uses Node 24), and PowerShell. Setup needs internet access for dependencies. The built-in demo needs no external service.

```powershell
.\setup.ps1
.\start.ps1
```

Setup installs the pinned backend dependencies in `.venv`, runs `npm ci` and builds the frontend. Open [VoiceBench AI](http://127.0.0.1:8765) or the [interactive API](http://127.0.0.1:8765/docs). Use `.\start.ps1 -Port 8766` if needed. Stop with Ctrl+C.

If local script execution is restricted, run the following commands directly from the project root.

```powershell
py -3.14 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8765
```

Open **Explore Demo** for a free walkthrough. For the saved Hindi observation, go to **Findings Lab → S1**. Inspect the paired scores before asking Companion a question. In a configured personal session, approve dictation, review the question, approve the answer request and then approve playback separately.

### Protected demo

The Docker image defaults to read-only demo access. Use compose.v11.yaml with the filtered edition. Only the web assets, configuration, example and findings APIs are available. Paid calls, history, uploads, interactive API documentation and dataset processing require a separate trusted personal session. Keep the service on loopback. Public traffic still requires an independently managed HTTPS boundary and request controls.

### Optional Live configuration

Stop the server. Create a local copy without overwriting an existing configuration.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit only your local `.env`. Replace the placeholders for providers you intend to use. Leave unused keys empty. Restart with `.\start.ps1`.

```dotenv
SARVAM_API_KEY=<your-sarvam-key>
RATE_INR=0.49
TIMEOUT=45
# MAX_REQUESTS=10
# MAX_INR=3
```

- Live recognition and optional Sarvam Transliteration use the Sarvam key. **Local evaluation is the default**.
- A configured installation can open in Live mode. Check the mode and cost estimate before approval. Each condition can incur charges. The rate is a configurable INR/minute estimate. Timeout is in seconds. Set both limits explicitly before a paid run. The provider account determines actual charges.
- Use a single loopback server. Read the [access policy](docs/api.md#usage-policy) before using Docker or changing `VOICE_DEPLOYMENT`.

## Four Sarvam integrations

| Service and model | Server POST path | Role in VoiceBench |
| --- | --- | --- |
| Saaras v4 · `saaras:v4` | `/speech-to-text` | Recognize approved clips, compare output modes and noise conditions, dictate a question or translate speech directly into English. |
| Bulbul v4 Flash · `bulbul:v4-flash` | `/text-to-speech` | Synthesize a script for waveform and round-trip checks or speak a displayed Companion answer. |
| Mayura · `mayura:v1` | `/translate` | Translate a Hindi or Marathi native transcript to English. Compare with direct Saaras translation using the same independent target. |
| Sarvam 105B · `sarvam-105b` | `/v1/chat/completions` | Route each question to bounded operations. Local code validates the selected evidence and renders the answer. |

The backend calls `https://api.sarvam.ai`. Optional Sarvam Transliteration assists text review separately. A transliteration suggestion cannot change strict scoring. See [integration details and verification boundaries](V11_SARVAM_INTEGRATIONS.md).

## Architecture

```mermaid
flowchart TD
  UI["React + TypeScript"] --> API["FastAPI on loopback"]
  API -->|Sample| Demo["Fixed examples"]
  API -->|Live| Audio["Decode and transform audio"]
  Audio -->|Approved audio| STT["Sarvam Saaras v4"]
  STT --> Eval["Local alignment and scoring"]
  Demo --> Eval
  API -->|Approved script| TTS["Bulbul v4 Flash"]
  TTS -->|Optional round trip| STT
  TTS -->|Approved playback| UI
  STT -->|Native transcript| MT["Mayura to English"]
  MT --> Eval
  API -->|Question, answer language and source type| Chat["Sarvam 105B topic selection"]
  Chat -->|Operation labels| Advice["Local explanations"]
  Results -->|Selected measurements| Advice
  Advice --> UI
  Eval --> Results["Results and exports"]
  Eval --> History[("SQLite history")]
  API -->|Optional text review| Assist["Sarvam Transliteration"]
  Assist -->|Review suggestions| Results
```

The [speech client](backend/provider.py) sends mono 16 kHz WAV to Saaras v4 or v3. The v4 client supports keyterm hints. The separate [Sarvam Transliteration client](backend/sarvam_transliteration.py) provides text projections for assisted cross-script review. Provider agreement cannot establish equivalent meaning.

**Stack** · React 19, TypeScript and Vite for the interface. Python 3.14, FastAPI, Uvicorn and HTTPX for the API. SoundFile, FFmpeg and NumPy for audio. RapidFuzz and Unicode processing for alignment. SQLite for history. Pytest and Playwright for regression checks.

## Evaluation methodology

| Measure | Interpretation |
| --- | --- |
| WER | Word substitutions + deletions + insertions, divided by reference words. Multiply by 100 for percent. Insertions can push it above 100%. |
| CER | The same edit calculation on Unicode code points, including spaces, divided by reference code points. |
| Word and character match rates | Equal aligned reference items divided by the corresponding reference length. Extra output items increase error rates without directly reducing reference coverage. |
| Real-time factor | Provider latency divided by submitted audio duration. |

**Strict** preserves original case, spelling and code points. **Normalized** starts from NFC, case folding and whitespace handling with configurable digit, punctuation and filler rules. Compare both against the same checked reference. The original Translate report and comparisons without references are unscored. V11 Compare outputs supports lexical edits against an independent English target. These edits do not establish translation quality.

**Experimental review** separates script differences from literal scoring. Enhanced projections and grouped WER have different units and assumptions. Grouping can treat a recognized quantity as one unit. Protected warnings or numerical uncertainty can withhold that estimate. Transliteration proposals never grant strict recognition credit. Names, homophones, dates and code switches still need human review.

**Stress testing** compares the clean clip with descending signal-to-noise ratios. The first scored condition above the selected WER limit (default 25%) marks an observed failure for that run. Missing conditions and one-off trials limit interpretation. See the [measurement protocol](docs/methodology.md), [assisted review limits](docs/hybrid-evaluation.md) and [speech benchmark protocol](VOICEBENCH_FINAL_BENCHMARK_PROTOCOL.md).

## Engineering journey

A familiar ticket request reached zero enhanced WER. A new flight request then exposed a vocabulary shortcut. That failure led to open-vocabulary transliteration, separate literal scores and a review path that can leave uncertain words unresolved.

A baseline of **149,207 text pairs** tested the evaluator. In a separate five-policy comparison, corrected local review made 411 decisions on 946 eligible pairs and got 402 right against the available labels. It withheld 535. That trade-off explains why cloud suggestions remain optional.

[Development timeline](docs/DEVELOPMENT_JOURNEY.md) · [Issue history](docs/ISSUE_HISTORY.md) · [Engineering decisions and Sarvam feedback](docs/ENGINEERING_DECISIONS.md) · [Benchmark results](docs/BENCHMARK_RESULTS.md) · [Known limitations](docs/KNOWN_LIMITATIONS.md)

## Evidence

### V11 privacy revision

The public package contains four saved synthetic observations and eleven authored controls. Audio is excluded. The local examples retain edits and measured values. Each row below describes one example from the [original lab records](V11_BENCHMARK_RESULTS.md).

| Case | Strict WER | Normalized WER | Interpretation |
| --- | ---: | ---: | --- |
| V1 · clean Hindi | 0% | 0% | Three reference words matched. |
| V2 · Marathi | 33.33% | 0% | A period became a danda. Strict CER was 6.25%. |
| S1 · V1 with seeded pink noise at 5 dB | 66.67% | 66.67% | Two of three words changed. The exact failure threshold and cause remain unknown. |
| T1 · direct and two-stage English translation | 0% each | 0% each | Both matched one prewritten target. A bilingual assessment is still needed for meaning. |

### Companion and software checks

The [full validation report](VOICEBENCH_COMPANION_FINAL_VALIDATION_REPORT.md) records **69 passes, 9 partials and 22 failures** on 100 development questions. On 20 fresh questions, **18 passed and 2 failed**. Four earlier partials passed a separate focused retest. The compound S1 question still produced inconsistent live answers. Final local safeguards were replayed offline. These counts measure answer usefulness on the tested inputs, not recognition accuracy.

The presenter confirmed one physical English microphone → Saaras → S1 explanation → Bulbul playback workflow. Check the evidence panel before relying on an answer. Companion processes each question independently. A fluent spoken response can still select the wrong topic.

| Pre-freeze regression suite | Development workspace | Filtered source |
| --- | ---: | ---: |
| Backend with optional local model | 936 passed | 795 passed |
| Base backend, overlapping | 848 passed, 88 skipped | 775 passed, 20 skipped |
| Edge browser | 55 passed | 55 passed |
| Separate IndicXlit integration | 35 passed | Omitted for privacy |

Counts come from the last tested implementation. This documentation freeze leaves application code and scoring unchanged. The [public inventory](RELEASE_FILES.txt) excludes private fixtures, generated audio, datasets outside the small bundled fixtures and local run state. Earlier reports describe their own checkpoints.

### Four saved Live smoke runs

Existing Saaras v4 reports record four completed runs. These are individual observations against user-supplied references. The first two screenshots show fixed examples. The S1 screenshot shows archived synthetic measurements.

| Run | Conditions | Strict WER | Normalized WER |
| --- | --- | ---: | ---: |
| Hindi transcription | Clean | 18.18% | 18.18% |
| Marathi code-mixed output | Clean | 16.67% | 0.00% |
| Marathi audio, translation | Clean, no reference | Unscored | Unscored |
| Hindi transcription with pink noise | Clean and 30, 20, 15, 10, 5, 0 dB | 18.18% throughout | 18.18% throughout |

The Marathi example shows why the scoring policy matters. The Hindi sweep never crossed 25% WER on that clip. It establishes no general noise threshold. There is no independent validation of semantic equivalence or population-level recognition accuracy.

### Reproduce software checks

Run `.\test.ps1` after setup. It runs pytest, Ruff, Prettier, TypeScript, the production build and Playwright workflows in Edge. Browser tests generate a two-second synthetic WAV in memory on both local and CI runs. No local recordings are required. The suite requires no paid API calls.

<details>
<summary>Optional local IndicXlit installation</summary>

Run after setup, with the server stopped. The model setup command downloads pinned artifacts and verifies their checksums.

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install --only-binary=:all: -r backend/requirements-xlit.txt
& $py -m pip check
& $py -m backend.xlit
```

Restart the app after installation. The model cache defaults to the user's `.voicebench` directory. See [validation notes](docs/xlit-gate.md).

</details>

## Privacy and known limitations

- The primary scope is Hindi and Marathi speech, Romanized references and English code-mixing. Other provider language options have less evaluation coverage. Representative speakers, devices and dialects need independent testing.
- Keep paid functionality on loopback. The protected Docker demo restricts functionality. A shared, unattended deployment needs a separate access and operational review.

- V11 lab requests do not write to History. Live actions can send scripts, native text, audio and questions to Sarvam. Companion chat sends the question, answer language and source type for topic selection. Approving dictation uploads audio to Saaras. Approving playback sends the displayed answer, including any quoted measurements or bundled edits, to Bulbul. Check the [data flow](V11_SARVAM_INTEGRATIONS.md) before approving.

- Use authorized recordings and neutral run names. Uploads may spool temporarily to disk. Live sends converted audio to Sarvam. Each enabled external text reviewer receives both original texts. Review provider terms before sending sensitive material.
- History belongs to the current browser profile on the same host. Its HttpOnly cookie lasts one year. Clearing it or changing profiles loses access to saved runs without deleting them. Earlier unassigned records remain untouched in SQLite and are hidden. Keep the database private. A shared browser profile shares access.
- Set MAX_REQUESTS and MAX_INR to positive values to bound each paid run. Evaluate disables automatic connection retries under either ceiling. Each configured ceiling also applies across attempts in a rolling 24-hour window shared by local processes using the same persistent VOICE_DB. A different database or another application using the key falls outside this boundary. Groq is disabled under an INR ceiling. Do not expose a paid instance to other users.
- The app does not archive recordings. Full results can remain in server memory for about ten minutes. SQLite stores metrics, settings, names and comparison hashes. Text and annotation retention is opt-in.
- **Exports may contain original text even with history retention off.** Keep exports, recordings, databases and keys private. Delete saved runs in History when finished.
- Review flags have partial language coverage. Zero flags cannot guarantee preserved intent. Listen to the recording before relying on critical instructions.

## Attribution and license

- Sarvam AI provides Saaras, Bulbul, Mayura, Sarvam Transliteration and Sarvam 105B.
- Local candidates use AI4Bharat IndicXlit via the community INT8 ONNX export by wasi-master. Original checkpoint parity is unverified. See [third-party notices](THIRD_PARTY_NOTICES.md).
- VCRD 1.0 is Divij Kulkarni’s synthetic text-pair dataset. External diagnostic work references [Dakshina v1.0](https://github.com/google-research-datasets/dakshina) by Roark et al. (CC BY-SA 4.0) and [COMI-LINGUA](docs/xlit-gate.md) by LingoIITGN (CC BY 4.0). The large corpora and model weights are separate from the included small test fixtures.
- VoiceBench AI © 2026 Divij Kulkarni · [MIT](LICENSE).
