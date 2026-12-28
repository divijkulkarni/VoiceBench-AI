# System architecture

[VoiceBench AI](../README.md) · [Technical notes](TECHNICAL_NOTES.md) · [Railway operations](../RAILWAY.md)

React displays the reference, transcript and aligned edits together. FastAPI handles audio conversion, provider requests and scoring for recorded and generated speech. Saved examples load directly into the report.

## V12 boundaries

Each Saaras mode receives the same trimmed PCM and has its own reference. The separate Dictate workflow keeps both outputs. The browser compares completed retests using their pairing fingerprint and declared configuration difference. Advisory labels never feed lexical scores. Each reviewer receives only the approved text pair and its own instructions. Only the bootstrap aggregates enter the browser bundle. See [V12](V12.md) for thresholds and assumptions.

## From a clip to a report

```mermaid
---
config:
  flowchart:
    nodeSpacing: 22
    rankSpacing: 30
    padding: 9
    subGraphTitleMargin:
      bottom: 8
---
flowchart TB
  subgraph Entry["Public Railway deployment"]
    direction LR
    UI["React + TypeScript"] --> Gate["Security gateway<br/>Origin, IP and concurrency"]
    Gate --> API["FastAPI<br/>Validate and route"]
  end

  subgraph Live["Live workflows"]
    direction LR
    Audio["Decode and trim<br/>16 kHz mono"] --> Stress["Stress Lab<br/>Seeded noise injection"]
    Stress --> Budget[("SQLite usage ledger<br/>Reserve every attempt")]
    Script["Voice Quality Lab<br/>Approved script"] --> Budget
  end

  subgraph Speech["Sarvam speech and translation"]
    direction LR
    TTS["Bulbul v4 Flash<br/>Synthesis and playback"] -->|Round trip| STT["Saaras v4<br/>Transcribe or translate"]
    STT -->|Native text| MT["Mayura<br/>Text to English"]
  end

  subgraph Eval["Local evaluation against a reference"]
    direction LR
    Raw["Original text"] --> Strict["Strict WER / CER"]
    Raw --> Norm["Cross-script review<br/>Unicode normalization<br/>IndicXlit ONNX<br/>transliteration"]
    Raw --> Critical["Critical error flags<br/>Numbers, currency<br/>and negation"]
  end

  Audio --> Acoustic["Acoustic warnings and playback"] --> Report
  Audio -->|Approved mode comparison or cleanup| Budget
  Budget --> Dictate["Dictate raw and cleaned pair"] --> Report
  Raw -->|Approved reference and transcript| Budget
  Budget --> Prism["Prism decisions"] --> Advisory["Advisory comparison"]
  Budget --> GLM["Independent GLM-5.3 Flash"] --> Advisory
  Advisory --> Report
  Strict --> Advice["Recommendations and controlled retest"] --> Report
  Study["Paired bootstrap aggregates"] --> Demo

  subgraph Results["Visitor results"]
    direction LR
    History[("Temporary results<br/>In-memory session")] --> Report["Reports, visualizations<br/>and exports"]
    Demo["Findings Lab<br/>Saved evidence"] --> Report
  end

  subgraph Companion["VoiceBench Companion"]
    direction LR
    Question["Approved question<br/>SQLite quota check"] --> Chat["Sarvam 105B<br/>Topic selection"]
    Chat -->|Topic| Advice["Local response<br/>grounded in evidence"]
    Evidence["Selected measurements"] --> Advice
  end

  Entry --> Live
  Entry -.->|Saved demo| Results
  Live -->|Approved requests| Speech
  Speech -->|Transcript or translation| Eval
  Speech -->|Local audio checks| Results
  Eval --> Results
  Results -->|Selected evidence| Companion

  style Entry fill:#eff6ff,stroke:#2563eb,color:#1e3a8a
  style Live fill:#ecfeff,stroke:#0891b2,color:#164e63
  style Speech fill:#f5f3ff,stroke:#7c3aed,color:#4c1d95
  style Eval fill:#f0fdf4,stroke:#16a34a,color:#14532d
  style Results fill:#fff7ed,stroke:#ea580c,color:#7c2d12
  style Companion fill:#fdf2f8,stroke:#db2777,color:#831843
  classDef item fill:#ffffff,stroke:#64748b,color:#0f172a
  class UI,Gate,API,Audio,Stress,Budget,Script,TTS,STT,MT,Raw,Strict,Norm,Critical,History,Report,Demo,Question,Chat,Advice,Evidence item
  linkStyle default stroke:#64748b,stroke-width:2px
```

1. **Route the request.** The [React client](../frontend/src/main.tsx) sends HTTPS requests through the [Railway gateway](../railhost.py). It checks the host, origin, route and workflow limits before forwarding to [FastAPI](../backend/main.py). Saved findings remain available when live access is unavailable.
2. **Prepare a comparison.** [Audio processing](../backend/audio.py) validates the clip, converts it to mono 16 kHz and applies the selected trim. Stress Lab keeps a clean condition and adds seeded noise at selected signal-to-noise ratios. Voice Quality Lab starts from a script, measures the returned waveform locally and optionally requests a transcription.
3. **Account for each call.** The [ledger](../railbudget.py) reserves usage in a SQLite transaction before each provider attempt, including retries, translation, Companion routing and playback. Arrows between models represent calls coordinated by FastAPI. The browser polls the run ID and each condition retains its own outcome.
4. **Compare with a reference.** [Metrics](../backend/metrics.py) align the original words and Unicode code points for strict WER and CER. Unicode normalization and local [IndicXlit ONNX](../backend/xlit.py) suggestions support separate comparisons. [Multilingual analysis](../backend/multilingual.py) and [surface review](../backend/surface.py) flag changes to numbers, currency and negation without altering strict scores.
5. **Review the evidence.** [Reports](../frontend/src/Report.tsx) display aligned edits, condition plots and export options. Session results expire from memory about ten minutes after completion or on restart. Persistent accounting excludes recordings and transcripts. Companion uses the selected evidence to explain a result.

## Provider boundaries

Server requests use HTTPS at `api.sarvam.ai`. The [speech client](../backend/provider.py) and [lab workflows](../backend/labs.py) attach the key on the server.

| Model | POST path | What leaves the server |
| --- | --- | --- |
| `saaras:v4` | `/speech-to-text` | Converted audio, language, mode and optional keyterms |
| `bulbul:v4-flash` | `/text-to-speech` | Script or approved answer, language, voice and pace |
| `mayura:v1` | `/translate` | Native transcript and language pair |
| `sarvam-105b` | `/v1/chat/completions` | Current question, answer language, source type and routing instructions |
| Prism (`sarvam-prism`) | `/v2/systemone` | Approved reference and transcript, five questions and allowed verdicts |
| Dictate (`dictate-v1-2026-11-04`) | `/v2/dictate` | Decoded recording and language. The optional reference stays local to the server. |
| Token Factory (`glm5.3-flash`) | `/v2/chat/completions` | Approved reference and transcript, independent instructions and response schema. No Prism verdict. |

**Translation.** Saaras translates speech directly into English or produces a native transcript for Mayura. Compare both routes against one independently prepared English target. The intermediate transcript helps trace errors to recognition or translation.

**Companion.** The [interface](../frontend/src/Labs.tsx) passes a selected finding or structured measurements. The [router](../backend/companion.py) accepts a bounded set of topic labels. VoiceBench resolves catalogue IDs, checks consistency and renders answers from evidence. A user can approve dictation, review the recognized question, then separately approve the question and playback. The chat request does not automatically include prior messages or the whole transcript. Playback sends the displayed answer, which can quote edits.

## Runtime boundaries

| Concern | Public Railway service | Local checkout |
| --- | --- | --- |
| Entry | HTTPS, no sign-in, signed visitor cookie | `start.ps1` launches the developer server |
| Usage | [Gateway](../railhost.py) and [quota ledger](../railbudget.py) enforce shared limits before provider calls | Optional local limits and an operator-supplied server key |
| Results | Short-lived memory isolated by browser session | Browser-scoped SQLite records with optional text retention |
| Durable state | Usage accounting on the mounted volume | Local database under the operator’s control |

[The packager](../railpack.py) reads a pinned Git tree, prepares a temporary build, verifies model artifacts and includes the shared [Companion routing](../backend/companion.py) and applies the [public access patch](../railway-public.patch) there. The [multi-stage image](../Dockerfile.railway) builds React and serves its assets alongside FastAPI on the Railway-assigned port. A single worker holds the two workflow slots through background execution. See the [deployment guide](../RAILWAY.md) for the release procedure and cutoff.
