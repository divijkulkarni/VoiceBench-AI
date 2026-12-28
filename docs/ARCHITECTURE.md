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
    Evidence["Saved finding or archived verdicts"] -->|Server lookup| Question["Approved analysis<br/>SQLite reservation"]
    Question -->|One attempt| Chat["Sarvam 105B"]
    Chat -->|Proposed finding, basis, test and focus| Guard["Local evidence checks"]
    Guard -->|Supported plan or abstention| Advice["Local response"]
    Guard -->|Optional paid scope check| CheckScope["Prism · separate reservation"]
    CheckScope -->|Allow or decline| Advice
    Guard -->|Invalid plan| Local["Deterministic fallback"]
    Local --> Advice
    Evidence -->|Facts and numbers| Advice
    Routing["Approved topic-only request"] -->|Question, language and source| Chat
    Chat -->|Topic only| Advice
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
3. **Account for each call.** The [ledger](../railbudget.py) reserves usage in a SQLite transaction before each provider attempt, including retries, translation, Companion analysis, routing and playback. Arrows between models represent calls coordinated by FastAPI. The browser polls the run ID and each condition retains its own outcome.
4. **Compare with a reference.** [Metrics](../backend/metrics.py) align the original words and Unicode code points for strict WER and CER. Unicode normalization and local [IndicXlit ONNX](../backend/xlit.py) suggestions support separate comparisons. [Multilingual analysis](../backend/multilingual.py) and [surface review](../backend/surface.py) flag changes to numbers, currency and negation without altering strict scores.
5. **Review the evidence.** [Reports](../frontend/src/Report.tsx) display aligned edits, condition plots and export options. Session results expire from memory about ten minutes after completion or on restart. Persistent accounting excludes recordings and transcripts. Companion uses the selected evidence to explain a result.

## Provider boundaries

Server requests use HTTPS at `api.sarvam.ai`. The [speech client](../backend/provider.py) and [lab workflows](../backend/labs.py) attach the key on the server.

| Model | POST path | What leaves the server |
| --- | --- | --- |
| `saaras:v4` | `/speech-to-text` | Converted audio, language, mode and optional keyterms |
| `bulbul:v4-flash` | `/text-to-speech` | Script or approved answer, language, voice and pace |
| `mayura:v1` | `/translate` | Native transcript and language pair |
| `sarvam-105b` | `/v1/chat/completions` | Question, language, instructions and source type. Approved analysis also sends a saved case ID and limited metrics or archived reviewer labels and differences. Optional same-case follow-up sends the last validated plan. |
| Prism (`sarvam-prism`) | `/v2/systemone` | For semantic review, the approved reference, transcript and five questions. For a conditional Companion check, the question, server-resolved public record, capabilities and optional previous finding. No raw audio or conversation history. |
| Dictate (`dictate-v1-2026-11-04`) | `/v2/dictate` | Decoded recording and language. The optional reference stays local to the server. |
| Token Factory (`glm5.3-flash`) | `/v2/chat/completions` | Approved reference and transcript, independent instructions and response schema. No Prism verdict. |

**Translation.** Saaras translates speech directly into English or produces a native transcript for Mayura. Compare both routes against one independently prepared English target. The intermediate transcript helps trace errors to recognition or translation.

**Companion.** The [interface](../frontend/src/Labs.tsx) keeps the existing lab endpoint. The [analyst](../backend/analyst.py) resolves saved IDs against server data. It projects scores, counts, condition and risk flags or [archived verdicts](../backend/companion_semantic_evidence.json) for SEM01–SEM20. It excludes audio, transcripts, expected labels, author judgments and chat history. The typed question itself is sent. A saved analysis reserves one 105B attempt. When the approval includes `verify_scope`, [local checks](../backend/scope.py) can refuse an action or request a separate Prism decision. Each provider attempt requires its own reservation. Neither call retries automatically. Clients without this flag retain the single-call workflow.

A Prism denial probability of at least 0.80 triggers abstention. Prism cannot turn a rejected finding into an answer. A timeout or invalid response leaves the locally validated answer in place with a fallback notice. Authorization and quota denials still stop the workflow. [See the paired evaluation](VALIDATION.md#v121-paired-confirmation).

The server sends reviewer votes separately for overall meaning and individual details, including whether the overall votes match and which details differ. Two “changed” votes count as agreement. A question about a particular dimension is checked against both recorded votes, even when the question presumes disagreement.

The model chooses a finding, supporting basis, controlled check and answer focus. The server checks the tuple against the selection, rejects unsupported claims and renders trusted values. A failed analysis can fall back locally. Access and budget denials still block requests. One optional prior plan is rechecked against the same ID and evidence. An explicit follow-up intent in the latest question can override the model’s focus after validation. The renderer selects the relevant explanation, evidence, limitation or proposed check. The previous plan adds no measurements or messages. Reset, selection changes and leaving Companion clear the context.

**Topic-only path.** Unverified browser measurements stay on the existing route. Saved findings also offer this privacy option. The [router](../backend/companion.py) accepts a bounded set of topic labels. VoiceBench resolves catalogue IDs, checks consistency and renders answers from evidence. A user can approve dictation, review the recognized question, then separately approve the question and playback. The chat request does not automatically include prior messages or the whole transcript. Playback sends the displayed answer, which can quote edits.

## Runtime boundaries

| Concern | Public Railway service | Local checkout |
| --- | --- | --- |
| Entry | HTTPS, no sign-in, signed visitor cookie | `start.ps1` launches the developer server |
| Usage | [Gateway](../railhost.py) and [quota ledger](../railbudget.py) enforce shared limits before provider calls | Optional local limits and an operator-supplied server key |
| Results | Short-lived memory isolated by browser session | Browser-scoped SQLite records with optional text retention |
| Durable state | Usage accounting on the mounted volume | Local database under the operator’s control |

[The packager](../railpack.py) reads a pinned Git tree, prepares a temporary build, verifies model artifacts and includes [Companion routing](../backend/companion.py), the analyst and archived reviewer labels, then applies the [public access patch](../railway-public.patch) there. The [multi-stage image](../Dockerfile.railway) builds React and serves its assets alongside FastAPI on the Railway-assigned port. A single worker holds the two workflow slots through background execution. See the [deployment guide](../RAILWAY.md) for the release procedure and cutoff.
