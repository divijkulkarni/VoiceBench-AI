# Technical notes

[VoiceBench AI](../README.md) · [Architecture](ARCHITECTURE.md) · [Validation](VALIDATION.md) · [Railway operations](../RAILWAY.md)

## Privacy and scope

The main evaluation scope is Hindi and Marathi, Romanized writing and English code-mixing. Language choices in the provider interface extend beyond the evaluated examples. The evidence does not establish performance across dialects, microphones, devices or speaker populations.

| Stage | What happens |
| --- | --- |
| Upload and preview | The server receives the clip for decoding and inspection. Temporary files may be used during processing. Use only authorized, non-sensitive clips and neutral run names. |
| Live processing | Approved requests may send audio, hints, scripts, native text, questions or displayed answers to Sarvam. Review the [provider data flow](ARCHITECTURE.md#provider-boundaries). |
| Public history | The Railway overlay disables text retention and keeps results in memory for about ten minutes after completion, or until restart. A signed browser cookie separates visitors. People using the same browser profile may share access. |
| Local history | SQLite can retain metrics, settings, names and pairing hashes. Text and annotations are opt-in. The local history cookie lasts up to a year. Clearing it loses access without deleting existing records. Delete unwanted runs in History first. |
| Exports | JSON, Markdown, CSV and printed reports can include original text even when history retention is off. Keep downloads private. |
| Accounting | The Railway ledger persists timestamps, reserved amounts and keyed visitor identifiers for rate enforcement. Hosting metadata and external provider retention follow their own policies. |

The app does not permanently archive visitor recordings. Closing a tab cannot recall a submitted request. Individual lab calls are separate from saved benchmark runs. The public gateway excludes optional external text review and private research endpoints.

## Local setup

Use the [Windows setup](../README.md#installation-and-setup) for an ordinary checkout. The local developer server and public Railway service have different access and storage policies.

For optional live work, stop the local server. Run the following in PowerShell from the repository root.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `SARVAM_API_KEY` privately in the local `.env` file. Leave unused provider keys empty. Set positive `MAX_REQUESTS` and `MAX_INR` values before paid work. Restart with `.\start.ps1`. Never put keys in frontend variables, exports or Git. For another port use `.\start.ps1 -Port 8766`.

Local limits apply per run and across provider attempts over a rolling 24 hours for processes sharing `VOICE_DB`. The speech runner disables automatic connection retries under either ceiling. The optional Groq path is unavailable under an INR cap. A second database or another application using the key is outside this accounting. Railway uses [different public limits](../RAILWAY.md#limits-and-accounting).

For optional local IndicXlit support, stop the server and run

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install --only-binary=:all: -r backend/requirements-xlit.txt
& $py -m pip check
& $py -m backend.xlit
```

The installer checks pinned artifacts and uses the user’s `.voicebench` cache by default. Restart the server. Missing model files limit suggestions. The base Docker Compose setup serves a restricted local demo. Use the deployment overlay and its separate build instructions for Railway.

## Scoring contract

| Measure | Definition and interpretation |
| --- | --- |
| Strict WER | Minimum unit-cost substitutions, deletions and insertions divided by reference words. Whitespace separates words. Case, spelling and attached punctuation remain significant. |
| Strict CER | The same calculation over Unicode code points, including spaces and combining marks. Grapheme error uses extended clusters separately. |
| Normalized | NFC, case folding and whitespace handling with configurable digit folding, punctuation and filler rules. Numeric punctuation receives special handling. |
| Match rate | Equal aligned reference items divided by reference length. Extra output can raise WER without reducing reference coverage. |
| Aggregation | Micro pools edits and reference lengths. Macro averages scored examples. Report failed or unscored conditions separately. |
| Latency and RTF | Provider elapsed time includes network waits and any connection retry. Divide by submitted audio duration for real-time factor. Queue and processing times are separate. |

A blank reference is unscored. Empty output against a nonempty reference deletes every reference token. Insertions can push an error rate above 100%. A move from 10% to 15% is five percentage points, or 50% relative. Relative change from zero is undefined.

### Cross-script review

Literal alignment, normalized edits, canonical projections and experimental grouped units answer different questions. Grouping can treat a multiword quantity as one unit. Projections can join distinct originals, especially names, homophones, dates and informal spellings. A model suggestion, reviewer agreement or compatible transliteration cannot grant strict recognition credit.

Inspect quantities, signs, leading decimals, currency, negation, commands, dates, identifiers and marked terms separately. Uncertain protected fields can suppress a grouped estimate. A warning calls for review. Its absence does not prove preserved intent. Latin letters alone do not identify English. Language-switch analysis depends on supplied tags.

The optional local Sarvam Transliteration and Groq review experiments can share both proposed texts externally when enabled. Historical results are in the [policy comparison](VALIDATION.md#cross-script-policy-comparison). Their suggestion paths are separate from the four public integrations.

### Audio and stress

Clips are limited to 12 MB and 30 seconds. The decoder produces mono 16 kHz audio. Input inspection treats 20 ms frames below 0.003 RMS as quiet and absolute samples of at least 0.999 as clipping candidates. Voice Quality Lab separately measures full scale at 32767/32768, near scale from 0.98 up to that threshold, and internal quiet spans of at least 200 ms. Boundary silence is reported separately. Waveform bins show peak absolute amplitude. None of these measurements establishes naturalness or intelligibility.

For a target SNR, the added noise RMS is `clip RMS / 10^(SNR / 20)`. White noise is seeded Gaussian noise. Pink noise uses inverse-square-root frequency shaping. Uniform gain keeps the mixture peak within 0.98. Existing noise is part of the input signal. The requested SNR describes the added perturbation, not ambient conditions.

Keep the clip, seed, reference and mode fixed. Inspect clean speech followed by descending SNRs. The default report tracks the first scored point **above** the WER limit, initially 25%. Equality passes. A stress view can additionally track a rise or a critical warning. Check the active metric and rule. Missing points, recoveries and a single observed crossing cannot identify an exact threshold. Speed, telephone filtering, quiet gain and clipping are separate effects.

### Translation and human validation

Prepare a target independently before seeing either translation. The basic translation report without a compatible reference remains unscored. Compare outputs can measure English lexical edits against the same reference for both routes. Examine names, times, amounts, negation and commands with a bilingual reviewer. An exact lexical match on one sentence cannot establish general meaning preservation.

For new studies, freeze rights, prompts, modes and exclusions before collecting results. Keep speakers, sessions and paraphrases together when partitioning. Have one listener transcribe without predictions and a second check the reference. Preserve uncertainty and obtain separate adjudication for disputes. Report abstentions and exclusions. Use the [blank schema](v9-template.json) and [authored example](v9-development.json) privately. The [historical speech protocol](https://github.com/divijkulkarni/VoiceBench-AI/blob/2a2c50aa99413dc8712a1ac905f1ce1e4c982998/VOICEBENCH_FINAL_BENCHMARK_PROTOCOL.md) describes a study design, not completed measurements.

## Datasets and attribution

- **VCRD 1.0** by Divij Kulkarni contains 10,000 synthetic Hindi and Marathi text pairs with author-supplied labels. The baseline used 8,500 and excluded the 1,500-pair reserve.
- **[Dakshina v1.0](https://github.com/google-research-datasets/dakshina)** by Roark et al., CC BY-SA 4.0. Lexicon and sentence pairs supplied attested spellings. These data lack a matched negative class.
- **[COMI-LINGUA](https://huggingface.co/datasets/LingoIITGN/COMI-LINGUA/tree/0214cb358e59e36da60e01d3d59ddd24df897749)** by LingoIITGN, CC BY 4.0. The language-identification pilot used annotator 1 on 30 short mixed English and Hindi rows. This pilot is separate from the 149,207-pair baseline.
- **AI4Bharat IndicXlit** by Madhani et al., trained on Aksharantar. VoiceBench uses the community INT8 ONNX export by wasi-master. Checkpoint parity and pretraining overlap remain unverified. See the [model license](xlit-LICENSE.txt), [Unicode license](UNICODE-LICENSE.txt) and [third-party notices](../THIRD_PARTY_NOTICES.md).

The repository includes small fixtures. Large corpora and model weights are separate. The [original evaluation gate](https://github.com/divijkulkarni/VoiceBench-AI/blob/2a2c50aa99413dc8712a1ac905f1ce1e4c982998/docs/xlit-gate.md) records the sampling seed, reproduction inputs and confidence bounds required before promoting cross-script estimates. The pilot does not meet that standard.
