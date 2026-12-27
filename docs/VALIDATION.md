# Validation and evidence

[VoiceBench AI](../README.md) · [Scoring contract](TECHNICAL_NOTES.md#scoring-contract) · [Development journey](DEVELOPMENT_JOURNEY.md)

**Explore Demo** opens the saved V1 observation in **Findings Lab**. **Simulated example** opens a fixed Hinglish report. Both work without provider calls. **Live runs** send approved inputs to providers for a fresh response.

## Findings Lab

The [saved observations](../backend/lab_examples.json) use two Bulbul sources. Eleven [authored controls](../backend/labs.py) bring the catalogue to 15. The public repository retains waveforms, scores and alignments. It omits the original recordings.

| ID | Independent input or target | Returned text | Strict WER / CER | Normalized WER |
|---|---|---|---|---|
| V1 | नीला दीप जलाओ। | नीला दीप जलाओ। | 0% / 0% | 0% |
| V2 | पिवळे फूल दाखवा. | पिवळे फूल दाखवा। | 33.33% / 6.25% | 0% |
| S1 | V1 with pink noise, seed 42, 5 dB | नीला द्वीप जला। | 66.67% / 21.43% | 66.67% |
| T1 A | Light the blue lamp. | Light the blue lamp. | 0% / 0% | 0% |
| T1 B | Same prewritten English target | Light the blue lamp. | 0% / 0% | 0% |

**V1 and S1.** At 5 dB, pink noise with seed 42 changed two words in one 0.96-second command. `दीप` (lamp) became `द्वीप` (island) and the verb changed. This observation is specific to that clip and noise setting.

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

The earlier Hindi sweep never exceeded its 25% limit. It used a different clip from S1. Multiple conditions on one clip share the utterance and speaker. Equal rates can mask different edits.

## IndicVoices human speech protocol

**Planned study, no measured results yet.** [AI4Bharat IndicVoices](https://huggingface.co/datasets/ai4bharat/IndicVoices) (Javed et al., 2024, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) lists audio, duration, speaker IDs and transcript fields for all five languages. Hugging Face requires users to accept access conditions before downloading the files. The 149,207-pair evaluator baseline below contains no audio.

1. Pin dataset revision `c96f9088f138cf89d419da7e8e643e1f05c00a87`. Use the `valid` split in filename and row order. Target 20 clips each for Hindi, Marathi, Tamil, Telugu and Bengali. Use the supplied `text` reference and record missing references, duplicates, decode failures and clips outside 0.1–30 seconds.
2. Within each language, rank rows by the SHA-256 digest of `20261227:language:row` in UTF-8, using the lowercase configuration name and zero-based split row. Take one eligible clip per known speaker before filling any gaps in rank order. Freeze the selection before inference.
3. Run the first clip per language as a five-clip pilot included in the 100. Use Saaras v4 in `transcribe` mode with explicit language codes (`hi-IN`, `mr-IN`, `ta-IN`, `te-IN`, `bn-IN`), mono 16 kHz WAV and no hints or retries. Keep failed attempts in the log without replacing them.
4. Apply VoiceBench strict WER, code-point CER and normalized WER. Pool edit counts and reference lengths per language and overall. Record unscored rows, latency and spending separately. Keep transcripts and recordings private. Report the first exact match and first discrepancy in sample order where available.

The split identifies the source of the recordings. Saaras training overlap is unknown.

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
