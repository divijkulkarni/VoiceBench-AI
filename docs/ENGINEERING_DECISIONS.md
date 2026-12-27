# Engineering decisions and Sarvam integration

[Home](../README.md) · [Timeline](DEVELOPMENT_JOURNEY.md) · [Evidence](BENCHMARK_RESULTS.md) · [Issue history](ISSUE_HISTORY.md) · [Limits](KNOWN_LIMITATIONS.md)

## V11 decision record

| Decision | Reason and consequence |
| --- | --- |
| Keep strict WER and CER immutable | A punctuation edit and a changed command both count as literal edits. Separate normalized scores and flags explain the difference without changing the original. |
| Retain uncertainty across scripts | Hindi and Marathi can appear in Devanagari, Roman writing or mixed English. Similar spellings and sounds can have different meanings. Withhold uncertain projections and show the original pair. |
| Compare on controlled inputs | Hold the recording and reference constant during noise sweeps. Preserve missing points. A first observed crossing gives no exact threshold between tested levels. |
| Use a prewritten English target | Direct Saaras and Saaras followed by Mayura use the same target. A difference includes possible transcription effects. WER alone cannot identify a translation error. |
| Give the model a limited role | Sarvam 105B routes the question. The server checks the evidence and computes values. Invalid labels cannot introduce model-written numbers. Missed or irrelevant topics remain possible. |
| Separate voice approvals | Dictation sends audio, routing sends the reviewed question and playback sends answer text. Each has a separate consent and cost boundary. Audible output does not establish factual correctness. |
| Keep the public edition reproducible within its consent limits | Retain consent-cleared examples, test fixtures, measurements and scripts. Remove private material and generated recordings. Exact playback of the archived waveforms is unavailable. |

[Four integration contracts](../V11_SARVAM_INTEGRATIONS.md) · [Validation and counterexamples](../VOICEBENCH_COMPANION_FINAL_VALIDATION_REPORT.md)

## Where Sarvam is used

| Scope | Implementation and data boundary |
| --- | --- |
| Core Live workflow | [Speech client](../backend/provider.py) submits converted mono 16 kHz audio to speech-to-text with Saaras v4 by default. Users choose transcription, mixed writing, Romanized output, translation or advanced verbatim mode. These are modes of the same endpoint. The app compares repeated conditions, records latency and aligns the returned text to the reference. |
| Optional assisted review | [Sarvam Transliteration](../backend/sarvam_transliteration.py) projects authorized text for comparison. Both original texts are shared on opt-in. A projection is a spelling hypothesis. [Groq](../backend/groq_reviewer.py) is a separate optional provider using GPT-OSS-20B by default. |
| Development only | [Controlled comparison](../backend/controlled.py) and related scripts explored five decision policies on text. These experiments did not create a second production recognition service. |
| Synthetic tooling | [Synthetic runner](../backend/synthetic.py) plans a dry run by default. Explicitly approved runs use Bulbul v4-flash synthesis followed by Saaras recognition. The recorded V8 pilot was a pipeline test. |
| Sample | Built-in example transcripts allow local exploration without sending audio. The plotted conditions are illustrative. |

## Why local review remained the default

**A spelling match cannot settle meaning.** The first dictionary made a familiar example look perfect but failed on new vocabulary. Retaining strict WER and CER makes it possible to audit every insertion, deletion and substitution. Numeric grammars and bounded command variants have explicit scope and negative controls. A general benchmark-specific synonym list would conceal the very errors the product is meant to expose.

**Model deployment must fit the machine.** Heavy local generative models were impractical on the available CPU and 8 GB RAM. The original Fairseq dependency path failed the Python 3.14 wheel-only feasibility check. Optional checksummed INT8 ONNX inference runs locally with a smaller footprint. Quantized checkpoint parity and full language coverage remain unverified. Base startup requires no weights.

**Agreement is evidence, not a verdict.** Greedy round trips miss plausible alternative spellings. Among six unresolved loanword probes, four had both target strings in their beams, one had one direction and one had neither. Accepting any top-K occurrence could merge distinct words. A longer vowel contrast also survived the first length restriction. The release keeps competing readings available, restricts spelling and suffix proposals by context, and preserves unresolved cases. See [cross-script alignment](../backend/crossscript.py) and [surface review](../backend/surface.py).

**A higher score can hide a weaker policy.** In the archived comparison Sarvam projection accepted 312 pairs and rejected none. Corrected local decided 411 with nine errors against the available labels. Hybrid improved one critical-recall measure but decided only 232 pairs. Unrestricted LLM judgments produced false accepts and inconsistent availability. Never choose a threshold only because it flatters this development sample.

**Latency and cost matter.** The historical 1,000-pair local pass used 237.2 summed worker seconds. Sarvam projection used 95 attempts and 71,436 characters in 169.8 wall seconds. Groq used 81 attempts in 843.4 wall seconds. Worker time and wall time have different meanings. Batch sizes, retries and missing results prevent direct per-user latency or price comparisons. Local defaults avoid additional cloud text disclosure and provider charges. Live speech still requires approval and may incur charges.

**Language coverage follows evaluation evidence.** Provider availability does not validate the local rules for every language. Hindi and Marathi have the most targeted controls. Other codes, experimental probes and Romanized mixtures require caution. Synthetic audio can isolate a pipeline problem, while independent human references remain necessary to estimate recognition quality.

**Keep the main task visible.** The UI freeze prioritized recording, choosing output, inspecting a clean result and then varying conditions. Advanced research tools moved away from the primary path. Saved reports use their stored policies. Print and summary views identify the selected condition and avoid reconstructing missing private text.

## Product feedback from actual observations

| Observation | What can be attributed | Suggested improvement |
| --- | --- | --- |
| Four historical Sarvam transliteration jobs lost expected batch separators, affecting 87 hypothesis sides. | The batch protocol could not safely recover boundaries. The underlying service mechanism is unknown. VoiceBench quarantined those outputs. | Offer structured item IDs, explicit per-item status and preserved boundaries for batched projection. |
| Projection supplied useful loanword evidence on 63/80 comparison examples. Some unrelated originals still shared a rendering. | A many-to-one projection is ambiguous. The decision to accept or withhold belongs to the evaluator. | Return ranked alternatives, script identification and uncertainty indicators where available. |
| Earlier medical and weekday examples differed from their references. | A transcript discrepancy is observable. Without verified audio and references, speaker variation, reference error and recognition error cannot be separated. | Optional word timing and alternate hypotheses would help reviewers locate a possible substitution in audio. |
| One Marathi example had three different strict, normalized and enhanced rates. | The scoring policy accounts for the changing figures on the same output. This is not evidence of three different recognizer results. | Preserve requested and returned script metadata and document formatting behavior for each mode. |

These suggestions are proposals. No new provider capabilities are claimed.
