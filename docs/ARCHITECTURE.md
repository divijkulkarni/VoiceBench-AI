# System architecture

[VoiceBench AI](../README.md) · [Technical notes](TECHNICAL_NOTES.md) · [Railway operations](../RAILWAY.md)

The browser presents the reference, transcript and edits together. FastAPI owns audio conversion, provider access and evaluation. A saved example, a fresh recording and a generated voice follow different paths through the same interface.

## From a clip to a report

```mermaid
flowchart TD
  UI["React and TypeScript"] --> Edge["Railway gateway"]
  Edge --> API["FastAPI"]
  API --> Fixtures["Fixed sample and saved findings"]
  API --> Input["Decode, inspect, trim"]
  Input --> Conditions["Clean and selected variations"]
  Conditions --> Quota["Reserve before each approved attempt"]
  Quota --> STT["Saaras v4"]
  STT --> Scores["Word and character alignment"]
  Fixtures --> Report["Results and exports"]
  Scores --> Report
  STT --> Native["Native transcript"]
  Native --> MT["Mayura via quota check"]
  MT --> Scores
  API --> TTS["Bulbul via quota check"]
  TTS --> Signal["Waveform and acoustic checks"]
  Signal --> Report
  TTS -->|Optional round trip| Input
  Report --> UI
```

1. **Input.** [The web app](../frontend/src/main.tsx) collects a recording or upload, a reference, the output mode and the selected conditions. [Audio processing](../backend/audio.py) produces mono 16 kHz samples, rejects invalid clips and computes input diagnostics.
2. **Execution.** [FastAPI](../backend/main.py) validates settings and queues a run. The UI polls its ID. Each condition retains its own outcome. A failed request leaves a gap instead of a fabricated score.
3. **Evaluation.** [Metrics](../backend/metrics.py) calculate literal and normalized alignments. [Multilingual analysis](../backend/multilingual.py) and [surface review](../backend/surface.py) flag possible mismatches. Experimental suggestions cannot overwrite strict scores.
4. **Inspection.** [Reports](../frontend/src/Report.tsx) show aligned edits, coverage, flags and condition comparisons. Exports follow the selected evidence. The fixed Sample path does not transcribe personal audio.

## Provider boundaries

Server requests use HTTPS at `api.sarvam.ai`. The [speech client](../backend/provider.py) and [lab workflows](../backend/labs.py) attach the key on the server.

| Model | POST path | What leaves the server |
| --- | --- | --- |
| `saaras:v4` | `/speech-to-text` | Converted audio, language, mode and optional keyterms |
| `bulbul:v4-flash` | `/text-to-speech` | Script or approved answer, language, voice and pace |
| `mayura:v1` | `/translate` | Native transcript and language pair |
| `sarvam-105b` | `/v1/chat/completions` | Current question, answer language, source type and routing instructions |

**Translation.** The direct path asks Saaras for English. The two-stage path asks Saaras for native writing, then sends that transcript to Mayura. Compare both with the same independently prepared English target. Inspect the intermediate transcript to see whether an error preceded translation.

**Companion.** The [interface](../frontend/src/Labs.tsx) passes a selected finding or structured measurements. The [router](../backend/companion.py) accepts a bounded set of topic labels. VoiceBench resolves catalogue IDs, checks consistency and renders answers from evidence. A user can approve dictation, review the recognized question, then separately approve the question and playback. The chat request does not automatically include prior messages or the whole transcript. Playback sends the displayed answer, which can quote edits.

## Runtime boundaries

| Concern | Public Railway service | Local checkout |
| --- | --- | --- |
| Entry | HTTPS, no sign-in, signed visitor cookie | `start.ps1` launches the developer server |
| Usage | [Gateway](../railhost.py) and [quota ledger](../railbudget.py) enforce shared limits before provider calls | Optional local limits and an operator-supplied server key |
| Results | Short-lived memory isolated by browser session | Browser-scoped SQLite records with optional text retention |
| Durable state | Usage accounting on the mounted volume | Local database under the operator’s control |

[The packager](../railpack.py) reads a pinned Git tree, prepares a temporary build, verifies model artifacts and applies the [routing](../railway-companion.patch) and [public access](../railway-public.patch) changes there. The [multi-stage image](../Dockerfile.railway) builds React and serves its assets alongside FastAPI on the Railway-assigned port. A single worker holds the two workflow slots through background execution. See the [deployment guide](../RAILWAY.md) for the release procedure and cutoff.
