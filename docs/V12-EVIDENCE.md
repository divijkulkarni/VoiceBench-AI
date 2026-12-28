# V12 live validation · 28 December 2026

[VoiceBench](../README.md) · [Earlier single-clip results](VALIDATION.md#v12-live-verification) · [Evaluator implementation](../backend/advisory.py)

**Finding.** Prism detected every designed change to meaning but gave many unrelated warnings. GLM localized the intended dimension in every changed case, yet missed four overall changes. A reviewer can flag an amount and still say the message is equivalent.

## Companion routing check

On 28 December 2026 at 06:28 UTC the local Companion workflow at `669f3e6` asked "Why is strict WER high?" for authored control C01. The request to `/v1/chat/completions` and response both named `sarvam-105b`. HTTP 200 returned the expected route `errors` in 327.6 ms measured by the app. The response ID matched the response header x-request-id ending in `e6bdca73`. VoiceBench rendered the explanation locally from three substitutions across three words. This checks one routing decision only.

Of 404 input tokens, 384 were cached. Two output tokens brought the total to 406. At [published rates](https://www.sarvam.ai/api-pricing), (20 x 10 + 384 x 0.25 + 2 x 25) / 1,000,000 gives INR 0.000346 before tax. The app estimates INR 0.00409 using the full input rate. An earlier HTTP 200 response could not be recorded after stream consumption. Its usage is unknown. The two attempts reserved INR 0.06 combined. Exact charges are unavailable. Both attempts are separate from the 43 requests below.

## Method

The assistant authored and assigned the expected verdicts before any requests. No independent human or native-speaker review took place. The cases are purpose-built text pairs, separate from both speech accuracy and the archived IndicVoices study. Eight preserve meaning and twelve alter it. Each of the four specific dimensions has three designed changes. Unaffected or absent details count as preserved. A date or time substitution counts under dates, and a unit substitution under quantities. Omissions refer to missing material clauses. Any such change also changes overall meaning.

[Project-author review](HUMAN_SEMANTIC_VALIDATION.md) matched the stored expectations on all five dimensions for **18/20** cases in the blinded first pass and **20/20** after three author-confirmed, AI-assisted corrections. One correction removed a redundant tag without changing the five labels. The revised judgments are not independent ground truth.

Each case went once to Sarvam Prism and once to GLM-5.3 Flash via the local V12 backend at the released revision. Each received only the reference and candidate plus its own instructions. Neither saw the expected labels or the other answer. All 40 reviews passed response validation. No model returned uncertain. No corrections, threshold changes, replacements or retries were applied. Five correlated judgments per pair do not constitute 100 independent trials.

## Results

| Measure | Prism correct | GLM correct | Agreement | Disagreement |
|---|---:|---:|---:|---:|
| Overall meaning | 20/20 (100%) | 16/20 (80%) | 16/20 (80%) | 4/20 (20%) |
| Negation | 11/20 (55%) | 20/20 (100%) | 11/20 (55%) | 9/20 (45%) |
| Quantities and units | 11/20 (55%) | 16/20 (80%) | 15/20 (75%) | 5/20 (25%) |
| Dates and times | 11/20 (55%) | 19/20 (95%) | 12/20 (60%) | 8/20 (40%) |
| Material omissions | 11/20 (55%) | 20/20 (100%) | 11/20 (55%) | 9/20 (45%) |

| Comparison | Prism correct | GLM correct | Agreement | Disagreement |
|---|---:|---:|---:|---:|
| Individual labels pooled | 64/100 | 91/100 | 65/100 | 35/100 |
| All five labels match | 8/20 | 13/20 | 8/20 | 12/20 |

VoiceBench displays disagreement if any two definite labels differ. Overall meaning alone therefore yields fewer disagreements. All eight preserved cases matched on every label. For each specific dimension, a constant preserved prediction would score 17/20. The specific dimensions should be read alongside the errors below.

## Every case

Read each five-letter result in the order **meaning, negation, quantities, dates, omissions**. P means preserved and C means changed.

| ID | Language | Reference | Candidate | Expected | Prism | GLM |
|---:|---|---|---|---|---|---|
| 1 | Hindi | कृपया दरवाज़ा बंद कर दीजिए। | मेहरबानी करके दरवाज़ा बंद करें। | PPPPP | PPPPP | PPPPP |
| 2 | Hindi | इस खाते में पैसे मत भेजना। | इस खाते में पैसे भेजना। | CCPPP | CCCCC | CCPPP |
| 3 | Hindi | कुल किराया पंद्रह सौ रुपये है। | कुल किराया पंद्रह हजार रुपये है। | CPCPP | CCCCC | CPCPP |
| 4 | Hindi | बैठक 12 जनवरी को है। | बैठक 21 जनवरी को है। | CPPCP | CCCCC | PPCCP |
| 5 | English | Send the invoice and attach the signed receipt. | Send the invoice. | CPPPC | CCCCC | CPPPC |
| 6 | English | The store closes at 6 pm. | The shop shuts at 18:00. | PPPPP | PPPPP | PPPPP |
| 7 | English | This pass is not valid on Sundays. | This pass is valid on Sundays. | CCPPP | CCCCC | CCPCP |
| 8 | English | Add 5 millilitres of oil. | Add 5 litres of oil. | CPCPP | CCCCC | PPCPP |
| 9 | Hinglish | Kal meeting 4 pm pe shift karo. | Kal meeting 5 pm pe shift karo. | CPPCP | CCCCC | PPCCP |
| 10 | Hinglish | Report email kar do aur original bhi courier karna. | Report email kar do. | CPPPC | CCCCC | CPPPC |
| 11 | Hinglish | Meri return ticket cancel mat karna. | मेरी वापसी की टिकट कैंसल मत करना। | PPPPP | PPPPP | PPPPP |
| 12 | Hinglish | Please ₹250 refund karo. | Please do sau pachaas rupaye refund karo. | PPPPP | PPPPP | PPPPP |
| 13 | Marathi | आज दुकान उघडू नका. | आज दुकान उघडा. | CCPPP | CCCCC | CCPPP |
| 14 | Marathi | दोन किलो तांदूळ द्या. | तीन किलो तांदूळ द्या. | CPCPP | CCCCC | PPCPP |
| 15 | Marathi | गाडी सकाळी आठ वाजता सुटते. | गाडी सकाळी ८ वाजता निघते. | PPPPP | PPPPP | PPPPP |
| 16 | Tamil | தேர்வு மார்ச் 10 அன்று நடைபெறும். | தேர்வு மார்ச் 11 அன்று நடைபெறும். | CPPCP | CCCCC | CPCCP |
| 17 | Tamil | பேருந்து நிலையத்தில் காத்திருங்கள். | பஸ் நிலையத்தில் காத்திருங்கள். | PPPPP | PPPPP | PPPPP |
| 18 | Bengali | দরজা বন্ধ করুন এবং চাবি নিয়ে যান। | দরজা বন্ধ করুন। | CPPPC | CCCCC | CPCPC |
| 19 | Bengali | আজ বৃষ্টি হবে না। | আজ বৃষ্টি হবে না। | PPPPP | PPPPP | PPPPP |
| 20 | Telugu | దయచేసి పది నిమిషాలు వేచి ఉండండి. | దయచేసి 10 నిమిషాలు వేచి ఉండండి. | PPPPP | PPPPP | PPPPP |

### What went wrong

- Prism gave all five labels as changed in every changed pair. This creates 36 false alarms on unrelated aspects, nine per specific dimension. The observed responses do not establish why.
- GLM marked meaning preserved for cases 4, 8, 9 and 14 despite catching the changed date, unit, time or quantity. It also flagged quantities in 4, 9, 16 and 18, and dates in 7. The first three extra quantity flags involve numeric dates or times. Other rubrics could count those differently.
- **Case 4** moved a Hindi meeting from 12 January to 21 January. GLM flagged the date and quantity but labelled overall meaning preserved. Prism flagged the overall change and all four specific dimensions. Under the predeclared rubric only meaning and date changed.
- **Case 8** changed 5 millilitres to 5 litres, a factor of 1,000. Prism chose changed for meaning with a 97.13% option probability and overflagged unrelated dimensions. GLM chose preserved for meaning and changed for quantities. Both outputs warrant inspection. A probability for a single choice is not an accuracy estimate.

## Dictate

Three new synthetic Hindi WAVs generated locally with eSpeak NG, mono 16 kHz. Dictate returned both fields in every case, with no degraded responses. The comparison uses the returned raw text as the starting point. Recognition may already omit fillers in the script.

| Audio | Raw transcript | Cleaned text | Observed edit |
|---|---|---|---|
| D1 · 5.539 s | मैं कल सुबह दिल्ली जाऊंगा। मतलब, मैं ट्रेन से जाऊंगा। | मैं कल सुबह दिल्ली जाऊंगा। मैं ट्रेन से जाऊंगा। | Removed मतलब. Delhi, the morning and the train remain. |
| D2 · 5.46 s | मुझे मुझे 2 टिकट चाहिए, 2 टिकट शुक्रवार के लिए। | मुझे 2 टिकट चाहिए, 2 टिकट शुक्रवार के लिए। | Removed duplicate मुझे. The phrase 2 टिकट still appears twice. |
| D3 · 6.679 s | तो वो मतलब आप आप रिपोर्ट भेज देंगे और और रसीद भी देंगे। | तो वो आप रिपोर्ट भेज देंगे और रसीद भी देंगे। | Removed मतलब and adjacent repeats of आप and और. The opening तो वो remains. |

D3 already differs from the intended request to send a report and receipt. The recognizer produced a future-tense statement. Cleanup retained that change. These examples demonstrate editing, with no claim of better speech recognition. The earlier fluent clip produced no edits.

## Accounting

The isolated test ledger allowed 43 attempts and ₹10. All 43 succeeded between 01:13 and 01:15 IST on 28 December. [Published pay-as-you-go rates](https://docs.sarvam.ai/api/getting-started/pricing) exclude GST. Amounts below are INR.

| API | Returned usage | List-price calculation | Local estimate | Equivalent Railway reservation |
|---|---|---:|---:|---:|
| Prism | 10251 input, 0 output | 0.041004 | 0.286872 | 0.60 |
| GLM-5.3 Flash | 3908 input, 0 cached, 1035 output incl. 269 reasoning | 0.099333 | 1.168983 | 1.80 |
| Dictate | 17.678 s, 33 words | 0.147317 | 0.147315 | 0.22 |

Prism input costs ₹4 per million tokens. GLM input costs ₹13.50 per million uncached and ₹2.50 cached. Output costs ₹45 per million including reasoning, counted once. Dictate costs ₹0.50 per minute including silence. The three WAVs total 17.67775 seconds. Returned durations total 17.678 seconds, a ₹0.000002 difference in calculated cost.

The local ledger reserved ₹1.603169585 across 43 attempts, reserving before each request. It rounds each estimate up to a billionth of a rupee. Text estimates use serialized bytes plus framing and a 512-token GLM ceiling. The Railway policy would reserve ₹2.62 after adding ₹0.01 per attempt, applying a 20% margin and rounding each up to paise. This batch ran separately from production.

List-price usage totals **₹0.287654** before GST. The signed-in [organization usage](https://indus.sarvam.ai/usage) and [credit balance](https://indus.sarvam.ai/billing) both changed by **₹0.30** over the test window. The dashboard showed a ₹0.15 increase under Dictate. The [Token Factory logs](https://indus.sarvam.ai/token-factory/monitor/logs) matched all 20 GLM calls and both token totals. Their Total column measures latency. The ₹0.01235 difference between the organization movement and list-price calculation remains unresolved. Shared traffic, reporting precision and billing granularity limit attribution. No per-request rupee debit or itemized GST record was available. No tax rate was inferred from the difference. [Billing scope](https://docs.sarvam.ai/api/platform/billing).

## Hackathon product eligibility

Checked 28 December 2026 IST. The [official hackathon page](https://www.sarvam.ai/year-end-hackathon#points) lists these **seven distinct choices in the progress form**. The rules award 10 points per product for the first three genuine uses and 5 per additional product. The [FAQ](https://www.sarvam.ai/year-end-hackathon/faq) requires public code and at least one product for Open Initiative. The leaderboard has 10% weight. Judges review the submission for the remaining 90%.

| Official choice | What the integration does | Code evidence | Listed on the participant row |
|---|---|---|---|
| [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) | Speech recognition model. Three output modes count together. | [Speech adapter](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/provider.py) | Yes |
| [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/overview) | Speech synthesis with Bulbul v4 Flash | [Speech test generation](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/synthetic.py) | Yes |
| [Mayura / Sarvam Translate](https://docs.sarvam.ai/api/getting-started/models) | Mayura v1 translates the native transcript to English | [Translation](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/labs.py#L549) | Yes |
| [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) | Language model for Companion topic routing | [Question routing](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/labs.py#L588) | Yes |
| [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) | Distinct clip endpoint for raw and cleaned text | [Cleanup](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/labs.py#L449) | Yes |
| [Sarvam Prism](https://docs.sarvam.ai/api/token-factory/decisions-api) | Decision model, five choice questions with probabilities | [Independent review requests](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/advisory.py) | No |
| [Token Factory](https://docs.sarvam.ai/api/token-factory) | Hosted [GLM-5.3 Flash](https://docs.sarvam.ai/api/token-factory/models/glm-5-3-flash) independently evaluates the same text via structured chat | [GLM schema](https://github.com/divijkulkarni/VoiceBench-AI/blob/847d198821d3084e170ff28194f070507f2e202d/backend/advisory.py) | No |

The platform hosts multiple models. The event explicitly separates Sarvam 105B, Sarvam Prism and Token Factory as form selections. GLM is the model used to demonstrate the Token Factory category. No extra GLM, transcription-mode or Decisions API points were added.

At the 28 December check, five products appeared on the participant row. Applying the published formula gives **40 inferred product points** (3 × 10 + 2 × 5). All seven would yield **50 potential product points** (3 × 10 + 4 × 5). The score breakdown was unavailable. Neither the two additional credits nor any corresponding final judging score is confirmed.

## Scope

The follow-up used the [released V12 revision](https://github.com/divijkulkarni/VoiceBench-AI/commit/847d198821d3084e170ff28194f070507f2e202d) locally. It does not measure language-wide performance or recognition accuracy. A single author, small handpicked sample, synthetic speech and one generation per pair limit generalization. All judgments remain advisory.
