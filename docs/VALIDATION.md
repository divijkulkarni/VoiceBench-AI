# Validation and evidence

[VoiceBench AI](../README.md) · [Scoring contract](TECHNICAL_NOTES.md#scoring-contract) · [Development journey](DEVELOPMENT_JOURNEY.md)

**Explore Demo** opens the saved V1 observation in **Findings Lab**. **Simulated example** opens a fixed Hinglish report. Both work without provider calls. **Live runs** send approved inputs to providers for a fresh response.

## Follow-up validation on 28 December 2026

The [20-case table and three Dictate comparisons](V12-EVIDENCE.md) record a separate batch of 43 live calls using the V12 backend. The reviewers agreed on the overall label 16 times but agreed across all five labels only eight times. The table includes every mismatch and a usage reconciliation. The previous single-clip example below is a separate observation.

[Project-author review](HUMAN_SEMANTIC_VALIDATION.md) matched the stored expectations on all five dimensions for **18/20** cases in the blinded first pass and **20/20** after three author-confirmed, AI-assisted corrections. One correction removed a redundant tag without changing the five labels. The revised judgments are not independent ground truth.

## V12 live verification

On 28 December 2026 IST the local V12 backend sent seven requests to Sarvam. All returned HTTP 200. A timing wrapper failed locally before another transmission. Its reservation remained in the ledger. No provider replies were substituted. The input was a [3.971 s synthetic Hindi WAV](verification-hi.wav) generated locally with eSpeak NG. Targets were fixed before requests. The linked archive images show recorded responses and timings. For current production screens, see the [desktop walkthrough](../README.md#screenshots).

| Request | Language returned | Strict WER | CER | Client time |
|---|---|---:|---:|---:|
| Transcribe with Hindi | hi-IN | 27.27% | 8.70% | 733 ms |
| Code-mix | hi-IN | 18.18% | 6.12% | 451 ms |
| Transliterate | hi-IN | 18.18% | 5.56% | 455 ms |
| Transcribe with auto-detection | en-IN | 100% | 93.48% | 419 ms |

[Archived recognition evidence · transcription targets and responses](screenshots/live-recognition.png)

The explicit Hindi request ran first. Auto-detection later produced Roman script against the same Devanagari reference. Both retained the prohibition. Switching the language setting addresses this script mismatch on one sample. It provides no population accuracy estimate. Mode-specific references also prevent a direct ranking. Saaras v4 was requested. The speech response omitted model identity.

Dictate returned the same raw and cleaned text in 1,078 ms without degradation. Prism (148 ms) and GLM-5.3 Flash (1,619 ms) independently labelled all five aspects preserved. These are single-request client times. No disagreement or successful edit was demonstrated on this pair. The probabilities describe choices, not measured correctness.

[Archived Dictate, Prism and GLM responses](screenshots/live-review.png)

Prism used 525 input tokens. GLM used 232 input and 118 output tokens including 78 reasoning tokens. Dictate reported 3.971 seconds. At [published pay-as-you-go rates](https://docs.sarvam.ai/api/getting-started/pricing), the estimated total including four speech requests was about ₹0.17 before taxes and rounding. Local reservations reached ₹0.2709. The exact account debit was unavailable.

The final V12 release passed 806 backend tests, 61 browser tests and 211 packaged tests locally. Suites overlap. Fixtures exercise failures, degraded cleanup, disagreement, spending limits and session isolation. See [study intervals and methodology](V12.md#reproducing-the-intervals).

## Findings Lab

The [saved observations](../backend/lab_examples.json) use two Bulbul sources. Eleven [authored controls](../backend/labs.py) bring the catalogue to 15. The public repository retains waveforms, scores and alignments. It omits the original recordings.

| ID | Independent input or target | Returned text | Strict WER / CER | Normalized WER |
|---|---|---|---|---|
| V1 | नीला दीप जलाओ। | नीला दीप जलाओ। | 0% / 0% | 0% |
| V2 | पिवळे फूल दाखवा. | पिवळे फूल दाखवा। | 33.33% / 6.25% | 0% |
| S1 | V1 with pink noise, seed 42, 5 dB | नीला द्वीप जला। | 66.67% / 21.43% | 66.67% |
| T1 A | Light the blue lamp. | Light the blue lamp. | 0% / 0% | 0% |
| T1 B | Same prewritten English target | Light the blue lamp. | 0% / 0% | 0% |

**V1 and S1.** The [V11 record](https://github.com/divijkulkarni/VoiceBench-AI/blob/5ccbb633715c037e972eac7d60c317f1915df384/V11_BENCHMARK_RESULTS.md) documents the same 0.96-second synthetic Hindi recording and reference for both conditions. Adding pink noise at 5 dB SNR (seed 42) raised strict WER from 0% to 66.67%. Two of three words changed. `दीप` (lamp) became `द्वीप` (island) and `जलाओ।` became `जला।`.

**V2.** A period became a danda. One of three words and one of sixteen code points changed. Removing punctuation explains the zero normalized WER.

**T1.** Both routes used V1 and matched the prewritten English target. This was a lexical check on one command.

<details>
<summary>Signal measurements, timing and the original ten-request check</summary>

Both original voices used mono 16 kHz WAV at 1×. V1 used `shubh_enhi_ads` and V2 used `simran_en_customer`. S1 reused the first clip.

| Case | Duration | Peak | RMS | Synthesis | Recognition | Session | Estimated INR |
|---|---:|---:|---:|---:|---:|---:|---:|
| V1 | 0.96 s | 0.9581 | 0.2525 | 0.9634 s | 0.5572 s | 1.5244 s | 0.035840 |
| V2 | 1.36 s | 0.9506 | 0.1703 | 0.4771 s | 0.5496 s | 1.0316 s | 0.043107 |
| S1 | 0.96 s | 0.9800 | 0.2336 | reused | 0.5196 s | 0.5513 s | 0.007840 |

Neither synthesized clip had full-scale or near-scale samples or an internal quiet interval of 200 ms. S1 peaked just below 0.98 before rounding. The T1 direct request took 0.8101 s. Native recognition took 0.5241 s and Mayura took 0.8914 s. Total session time was 3.9931 s, including local work.

| Service | Successful HTTP attempts | Estimated INR |
|---|---:|---:|
| Bulbul v4 Flash | 2 | 0.060000 |
| Saaras v4, four native and one English | 5 | 0.042467 |
| Mayura v1 | 1 | 0.028000 |
| Sarvam 105B | 2 | 0.003280 |
| Total | 10 | 0.133747 |

These estimates are from the original V11 smoke check. The first Companion question routed to generic next steps. After clarification, the second routed to a metric explanation.

</details>

## Four earlier live runs

The December 26, 2026 records below came from individual Saaras v4 exports with user-supplied references. Names, recordings and original transcripts are excluded. Times are UTC. All rates in this table are WER.

| UTC | Mode and language | Conditions | Strict | Normalized | Enhanced | Experimental grouped |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| 12:14 | Hindi native transcription | Clean | 18.18% | 18.18% | 0% | Unavailable |
| 12:17 | Marathi-English codemix | Clean | 16.67% | 0% | 8.33% | 0% |
| 12:20 | Marathi audio to English | Clean | Unscored | Unscored | Unscored | Unscored |
| 12:23 | Hindi transcription, pink noise sweep | Clean, 30, 20, 15, 10, 5 and 0 dB | 18.18% each | 18.18% each | 0% each | Unavailable |

**The earlier sweep is inconclusive.** The [archived export summary](https://github.com/divijkulkarni/VoiceBench-AI/blob/58dface888bc63707082700b1189d13ffd05dbf1/docs/BENCHMARK_RESULTS.md#L74-L85) reports 18.18% strict WER in all seven conditions, below the 25% limit. All seven conditions shared one speaker and utterance. The cause of the constant rate is unknown. Equal WER can hide different word errors, and the summary omits the transcripts.

The later [V1/S1 comparison](#findings-lab) shows noise sensitivity on a different synthetic clip. It does not explain the earlier result. Neither experiment establishes robustness across speakers, languages or acoustic environments.

## IndicVoices human speech evaluation

On December 27, 2026, VoiceBench evaluated **100 human recordings from 100 distinct speaker IDs** with Saaras v4. Each language contributed 20 clips. All 100 requests returned HTTP 200, the requested language code and a nonempty, scorable transcript. There were no failed Sarvam requests or retries. This study is separate from the 149,207 text pairs in the evaluator baseline.

| Language | Audio (s) | Strict WER | Strict CER | Normalized WER | Median / p95 latency (s) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hindi | 113.97 | 32.27% | 13.69% | 18.21% | 0.576 / 1.623 |
| Marathi | 157.17 | 25.75% | 8.38% | 12.57% | 0.692 / 2.176 |
| Tamil | 96.23 | 48.42% | 13.43% | 32.58% | 0.623 / 1.844 |
| Telugu | 101.22 | 40.12% | 12.16% | 26.54% | 0.624 / 1.580 |
| Bengali | 106.54 | 28.39% | 9.16% | 10.17% | 0.600 / 0.975 |
| **Overall** | **575.13** | **33.65%** | **11.23%** | **18.80%** | **0.616 / 1.721** |

Rates pool edits and reference lengths. The totals were 426 word edits over 1,266 words, 847 character edits over 7,541 Unicode code points and 238 normalized word edits over 1,266 normalized words. A separate dynamic programming check reproduced the edit counts on all 100 pairs. **40 clips matched after normalization. None matched word for word under strict scoring.**

### What changed in the transcripts

These examples are the first three pilot rows in the predetermined order. Each illustrates a different scoring outcome.

- **Hindi, row 2894.** A final danda after `है` changed one of two words under strict scoring. Normalized WER was zero.
- **Marathi, row 870.** Seven strict edits fell to one after normalization. The spoken word `दोन` and the digit `2` represent the same number but still count as different words.
- **Tamil, row 1153.** Seven edits remained across twelve normalized words, including an insertion of `பண்ணுறாங்க` relative to the reference. This is an alignment discrepancy. Attribution would require listening and bilingual review.

Tamil had 11 normalized matches yet the highest pooled normalized WER in this sample. Five of those matches were single-word references. Longer clips contribute more words to the pooled score. With 20 recordings per language, these results describe the sample and cannot establish a general language ranking.

### Sampling and reproduction

Data from [AI4Bharat IndicVoices](https://huggingface.co/datasets/ai4bharat/IndicVoices), [Javed et al., 2024](https://arxiv.org/abs/2403.01926), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Hugging Face requires acceptance of the dataset access conditions. Overlap with Saaras training data is unknown.

1. Use revision `c96f9088f138cf89d419da7e8e643e1f05c00a87`, split `valid`, the supplied `text` field and zero-based split indices. Within each language, sort by ascending SHA-256 digest of the UTF-8 string `20261227:language:row` using the lowercase English language name and decimal index.
2. Take the first 20 eligible distinct speaker IDs per language. Three candidates were deferred by the speaker rule (Hindi 1325, Marathi 383, Telugu 227). No missing references, duplicate audio, invalid decodes or duration exclusions occurred among the selected candidates. Temporary Hugging Face throttling delayed retrieval without changing the ranks.
3. Stream the selected FLAC files, verify the revision and convert with [VoiceBench audio processing](../backend/audio.py) to mono 16 kHz PCM WAV. Clips ranged from 0.303 to 25.409 seconds. Freeze all hashes and references before inference.
4. Send one clip per language as a pilot in table order, then the remaining 95 in round-robin order. Use `saaras:v4`, `transcribe`, explicit codes `hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `bn-IN`, no hints and no retries. The five pilot responses are included once.
5. Apply [VoiceBench scoring](../backend/metrics.py) to the originals and separately to both normalized strings with default digit and punctuation rules. Latency measures elapsed time around each HTTP request including network time, excluding decoding and pauses. The p95 uses nearest rank.

<details>
<summary>Selected validation rows in request order within each language</summary>

- **Hindi** 2894, 3652, 2294, 4653, 2257, 2702, 1346, 3011, 1025, 2921, 2497, 4799, 4211, 4334, 2398, 5275, 5041, 1510, 864, 2111
- **Marathi** 870, 330, 616, 419, 3399, 377, 2576, 3327, 3657, 1740, 352, 171, 2466, 1652, 1059, 932, 1521, 3564, 3579, 1951
- **Tamil** 1153, 5008, 3960, 397, 1086, 3566, 5073, 3321, 3702, 3210, 3448, 2360, 4098, 5222, 281, 583, 2823, 1540, 4891, 1308
- **Telugu** 470, 827, 569, 2098, 1294, 2595, 1944, 2216, 2526, 2958, 1824, 201, 3, 2818, 709, 1975, 1801, 1077, 2056, 1415
- **Bengali** 2689, 949, 2043, 3904, 3683, 683, 2330, 2151, 1578, 3262, 3858, 407, 3245, 1481, 32, 2270, 2111, 3031, 3583, 591

</details>

**Cost and evidence.** At the [pay-as-you-go rate](https://www.sarvam.ai/api-pricing) of ₹0.49/minute, 575.1335625 seconds imply **₹4.70** before tax. [Sarvam bills per second](https://docs.sarvam.ai/api/getting-started/pricing). Rounding each clip up to a whole second gives 628 seconds and an estimated **₹5.13**. The separate local evaluation reserved ₹8.03 against a ₹32 cap including safety margins. The responses contained no charge field and no billing statement was available. Actual billed expenditure remains unverified. Recordings, full references, hypotheses, request IDs, per-clip timings and checksums are retained privately outside Git.

## Evaluator baseline

**149,207 text pairs** tested the evaluator without audio. The VCRD author supplied its labels. The Dakshina data provide attested spellings. Training-split data were evaluation inputs. The separate 1,500-row VCRD reserve was excluded.

| Cohort | Hindi | Marathi | Combined |
| --- | ---: | ---: | ---: |
| VCRD development | — | — | 7,000 |
| VCRD regression | — | — | 1,500 |
| Dakshina lexicon train | 44,204 | 56,303 | 100,507 |
| Dakshina lexicon development | 4,358 | 5,658 | 10,016 |
| Dakshina lexicon test | 4,502 | 5,682 | 10,184 |
| Dakshina sentences development | 5,000 | 5,000 | 10,000 |
| Dakshina sentences test | 5,000 | 5,000 | 10,000 |
| **Total** | | | **149,207** |

The historical denominators include nine flagged development fixture overlaps and 40 Hindi and 29 Marathi sentence overlaps. In VCRD regression the evaluator accepted 381 of 1,138 transliteration positives, rejected four and withheld 753. Of 150 negatives it accepted zero, rejected 78 and withheld 72. [Dataset credits](TECHNICAL_NOTES.md#datasets-and-attribution)

## Cross-script policy comparison

A separate experiment with seed 952041 sampled 1,000 development pairs equally across Hindi and Marathi. Each language contributed 100 Dakshina words, 100 sentences, 200 ordinary VCRD cases and 100 challenging ones. Of the 946 binary targets, 786 were positive and 160 were negative. All negatives came from VCRD. The remaining 54 rows counted toward operations only.

| Policy | Correct accept | False accept | Correct reject | False reject | Abstain | Coverage | Selective accuracy |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Archived V9 | 255 | 0 | 107 | 19 | 565 | 40.3% | 95.0% |
| Sarvam projection | 312 | 0 | 0 | 0 | 634 | 33.0% | 100.0% |
| Groq review | 308 | 11 | 42 | 34 | 551 | 41.8% | 88.6% |
| Hybrid | 85 | 0 | 138 | 9 | 714 | 24.5% | 96.1% |
| Corrected local | 252 | 0 | 150 | 9 | 535 | 43.4% | 97.8% |

Coverage divides decisions by 946. Selective accuracy divides correct decisions by decisions made. Corrected local review got 402 of 411 decisions right and withheld 535. The Sarvam projection policy made only positive decisions. Its 100% applies to 312 decisions. Hybrid recovered seven additional typed changes, increasing measured critical recall from 86.1% to 91.0% at a precision cost. It withheld all 336 eligible isolated-word pairs.

These are archived policies. Later scoring safeguards were not rerun over the full population. The [paired experiment record](https://github.com/divijkulkarni/VoiceBench-AI/blob/2a2c50aa99413dc8712a1ac905f1ce1e4c982998/VOICEBENCH_HYBRID_BENCHMARK.md) includes cohort breakdowns, reliability and costs.

## Companion

The grader checked whether each answer selected the requested operation, cited supporting details and addressed the question. Reporting the wrong measurement could fail even with accurate numbers.

| Live question set | Pass | Partial | Fail | Median time |
| --- | ---: | ---: | ---: | ---: |
| Development, 100 questions | 69 | 9 | 22 | 0.268 s |
| Fresh holdout, 20 questions | 18 | 0 | 2 | 0.411 s |

The holdout reused synthetic contexts. One failure missed a colloquial fractional-currency question. Another treated a pharmacy query as a request for next steps. Four earlier partial answers passed a separate focused retest. A compound S1 question still produced inconsistent responses. These retests are excluded from the table.

The automated cycle recorded 140 successful provider events, including auxiliary probes and a voice interaction. It reserved ₹4.565930 and estimated ₹1.005115 of usage. The router evolved between batches and some final guards were tested offline. The [original validation record](https://github.com/divijkulkarni/VoiceBench-AI/blob/2a2c50aa99413dc8712a1ac905f1ce1e4c982998/VOICEBENCH_COMPANION_FINAL_VALIDATION_REPORT.md) preserves individual responses, grades, versions, failures and prior trials.

Separate voice and routing checks outside the graded sets covered three workflows.

- **Physical English test.** The presenter confirmed one end-to-end run from microphone input through Saaras recognition, S1 explanation and audible Bulbul playback.
- **Synthetic Marathi test.** Browser playback completed at 17.12 seconds. The first answer missed the noise question. A later text reroute succeeded. The revised answer was not synthesized again.
- **Railway follow-up.** Five focused live routing checks covered spoken and abbreviated decibel units, an RMS question and a missing level. The public browser check then used synthetic microphone input. It returned the S1 comparison and completed 29.06 seconds of playback.

## Software checks

A separate [dynamic-programming oracle](../backend/test_oracle.py) checked 930 input pairs for minimum edit cost, alignment reconstruction and code-point CER. The earlier 52-row multilingual replay retained its non-timing results. Those inspected examples are no longer blind validation data.

| Pre-freeze suite | Development workspace | Filtered source |
| --- | ---: | ---: |
| Backend with optional model | 936 passed | 795 passed |
| Base backend | 848 passed, 88 skipped | 775 passed, 20 skipped |
| Edge browser | 55 passed | 55 passed |
| Separate IndicXlit checks | 35 passed | Excluded from the filtered source |

Backend counts overlap across environments. The public deployment additionally passed 199 targeted checks covering routing, labs, quotas and session isolation. Seven provider attempts succeeded during the public voice and translation smoke test, with estimated usage of ₹0.94762. Both Hindi routes preserved the 5 PM arrival time in the tested sentence.

Run [the offline suite](../test.ps1) after local setup. The [deployment workflow](../.github/workflows/railway.yml) checks the separately packaged app. Consult [GitHub Actions](https://github.com/divijkulkarni/VoiceBench-AI/actions) for current CI status.
