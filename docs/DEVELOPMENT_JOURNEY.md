# Development journey

[VoiceBench AI](../README.md) · [Architecture](ARCHITECTURE.md) · [Validation](VALIDATION.md)

A ticket request once scored zero experimental word errors. A different flight request exposed why the result looked so good. The vocabulary rules recognized familiar phrases but missed unfamiliar ones. That failure shaped the rest of VoiceBench. A reviewer should always be able to recover the original words and see why a score changed.

## From word counts to aligned evidence

The December 2026 prototype compared Saaras output with a reference. Switching from Romanized Hindi to Devanagari could push literal WER close to 100%. At the other extreme, a missing negation could hide inside a low error rate.

The first revisions introduced Unicode normalization, currency and digit handling, and separate checks for high-impact changes. Canonicalizing a spoken rupee alias repaired one example. It did little for unfamiliar vocabulary. The team kept the strict result alongside every experimental reading.

| What failed | Engineering decision | What a reviewer can check |
| --- | --- | --- |
| Different token counts shifted highlights | Align canonical units while preserving the original spans | Which original words produced each edit |
| Broad phonetic folding risked merging distinct words | Reject the V5 approach and consolidate alignment in V6 | Ambiguous candidates can remain unresolved |
| An optional model was difficult to install on the target CPU setup | Pin the community IndicXlit INT8 ONNX export and verify its files | Model revision, availability and missing evidence |
| A familiar example improved more than unseen examples | In V7, compare forward and reverse suggestions and investigate new domains | Eight experimental edits in 41 words across three deduplicated probes |

## When to withhold a decision

V8 added contextual checks for negators and final vowels. The largest improvement on the small inspected split involved negation. Follow-up tests exposed leading fractions, signs, units and negator substitutions that simpler counting missed. V9 withheld experimental zeroes that conflicted with protected fields and introduced a bilingual annotation workflow.

The evaluation then separated **coverage** from **correctness among decided pairs**. On 946 eligible development pairs the corrected local policy made 411 decisions, with nine errors. The hybrid policy decided only 232. It recovered some additional critical changes at a cost in precision. That trade-off kept assisted review optional. The [comparison table](VALIDATION.md#cross-script-policy-comparison) preserves the denominators.

Projection also exposed a practical integration problem. Four historical batches lost expected separators, affecting 87 hypothesis sides. The collector quarantined those outputs. Without reliable boundaries, a reviewer cannot map a projected word back to its input. This observation alone cannot identify the underlying provider cause.

## Making failures reproducible

| Finding | Repair or safeguard |
| --- | --- |
| Duplicate stereo channels inflated measured RMS | Bound downmix gain and test multiple sample rates and channel layouts |
| A failing noise point hid missing conditions and later recovery | Track gaps and recoveries and retain the selected threshold |
| Invalid trims and slow variants could fail after work began | Validate the requested interval and expanded duration before submission |
| A late cancel could affect a completed run | Give cancellation and deletion separate operations |
| Polling errors could leave an incomplete report on screen | Clear the incomplete view and support recovery from available history |
| A stale frontend passed some browser checks | Build the production assets before browser verification |
| A tracked-only checkout missed dependencies or data | Test the filtered source independently of the development workspace |

The [original issue register](https://github.com/divijkulkarni/VoiceBench-AI/blob/2a2c50aa99413dc8712a1ac905f1ce1e4c982998/docs/ISSUE_HISTORY.md) preserves the individual cases, earlier decisions and their status at the time.

## V11 and the public demo

**Separate an observation from a diagnosis.** Findings Lab distinguishes authored contrasts from provider observations. The Hindi noise example and the Marathi punctuation example show why transcript content, scoring policy and provider attribution need separate checks. Generated recordings were excluded from the public source edition. Measurements and aligned edits remain inspectable.

**Constrain Companion.** A fluent answer could still describe the wrong measurement. Sarvam 105B now selects operations and VoiceBench renders the evidence. In one voice test, recognition expanded `5 dB` to `5 decibels`. The first answer gave RMS instead of word changes. The Railway overlay recognizes spoken units, checks the selected condition and preserves explicit requests for signal measurements. The [recorded outcomes](VALIDATION.md#companion) include failures from before this fix.

**Make public access bounded.** The public service separates volatile visitor history from permanent usage accounting. A shared ledger reserves retries and concurrent requests. The browser switches to saved results when live requests cannot proceed. The [Railway guide](../RAILWAY.md) describes the operational limits.

## What still needs evidence

The next meaningful test would use consented speakers across devices, accents and environments, references written before inference and independent bilingual review. Keep speakers and related prompts in one partition. Do not relabel a previously inspected set as fresh. The [technical notes](TECHNICAL_NOTES.md) describe the evaluation and privacy requirements.
