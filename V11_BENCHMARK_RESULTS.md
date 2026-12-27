> **Historical V11 record.** The GitHub source edition retains the text, measurements and waveforms. Generated audio is excluded, so original clip playback and download steps apply only to the private freeze. See the [current README](README.md#v11-privacy-revision) for changes.

# V11 · What changed when we added noise?

The same 0.96-second synthetic Hindi command produced **नीला दीप जलाओ।** in clean audio and **नीला द्वीप जला।** after adding seeded pink noise at 5 dB. The noun and verb differ. This is a reproducible input and a saved observation. A fresh response may vary. One noisy point cannot locate a threshold, establish robustness or assign fault to a provider.

## Saved evidence

Open Findings Lab and select the case by ID. Inspect the reference, play the audio, then export JSON for full alignment data. The catalogue includes eleven deliberately authored contrasts C01–C11, two round trips, a noise comparison and a translation pair. No confirmed provider defect is claimed.

| ID | Independent input or target | Returned text | Strict WER / CER | Normalized WER |
|---|---|---|---|---|
| V1 | नीला दीप जलाओ। | नीला दीप जलाओ। | 0% / 0% | 0% |
| V2 | पिवळे फूल दाखवा. | पिवळे फूल दाखवा। | 33.33% / 6.25% | 0% |
| S1 | V1 with pink noise, seed 42, 5 dB | नीला द्वीप जला। | 66.67% / 21.43% | 66.67% |
| T1 A | Light the blue lamp. | Light the blue lamp. | 0% / 0% | 0% |
| T1 B | Same prewritten English target | Light the blue lamp. | 0% / 0% | 0% |

V2 changed a final period to a danda. One word in three and one code point in sixteen changed under strict scoring. Removing punctuation explains the normalized result. The two translations share the same V1 source. Neither lexical agreement nor enhanced scores independently establish semantic quality. The synthesized scripts were written for this check. No private speech, human listening panel, new corpus run or real-speaker validation was involved.

## Audio and timing

Both voices ran at 1× with mono 16 kHz WAV. V1 used shubh_enhi_ads and V2 used simran_en_customer. Peak and RMS use a full-scale amplitude of one.

| Case | Duration | Peak | RMS | Synthesis | Recognition | Session | Estimated INR |
|---|---:|---:|---:|---:|---:|---:|---:|
| V1 | 0.96 s | 0.9581 | 0.2525 | 0.9634 s | 0.5572 s | 1.5244 s | 0.035840 |
| V2 | 1.36 s | 0.9506 | 0.1703 | 0.4771 s | 0.5496 s | 1.0316 s | 0.043107 |
| S1 | 0.96 s | 0.9800 | 0.2336 | reused | 0.5196 s | 0.5513 s | 0.007840 |

Neither synthesized clip had full-scale or near-scale samples or an internal quiet interval of 200 ms. S1 peaked just below 0.98 before rounding. No claim about pronunciation follows. T1 direct translation took 0.8101 s. Native recognition took 0.5241 s and Mayura took 0.8914 s. Total session time including local work was 3.9931 s, estimated ₹0.043680. Timings are single observations.

## Request ledger

| Service | Successful HTTP attempts | Estimated INR |
|---|---:|---:|
| Bulbul v4 Flash | 2 | 0.060000 |
| Saaras v4, four native and one English | 5 | 0.042467 |
| Mayura v1 | 1 | 0.028000 |
| Sarvam 105B | 2 | 0.003280 |
| Total | 10 | 0.133747 |

The first WER/CER question routed to generic next steps (169 input and 2 output tokens, 0.3382 s). After prompt clarification and a local guard for a generic next-step response to an explicit metric question, the second returned the metric explanation (149 and 2 tokens, 0.3847 s). The recorded final topic cannot isolate the model's contribution from the guard. No further live calls were made. See [estimation assumptions](V11_SARVAM_INTEGRATIONS.md). Actual billing was not retrieved.
