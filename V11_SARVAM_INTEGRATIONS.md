# Sarvam integration contracts for the V11 release

The backend sends approved POST requests to `https://api.sarvam.ai` with the server-side `api-subscription-key` header. Configure `SARVAM_API_KEY` locally. The four core products serve separate stages.

| Service | Model and endpoint | Data sent and returned | Evidence boundary |
| --- | --- | --- | --- |
| [Saaras v4](backend/provider.py) | `saaras:v4` · `/speech-to-text` | Multipart mono 16 kHz WAV, language and output mode. Returns the transcript or direct English translation. Also used for dictation and synthesized speech. | Choose a reference for the intended script. A round trip combines two models. |
| [Bulbul v4 Flash](backend/labs.py) | `bulbul:v4-flash` · `/text-to-speech` | Script or displayed answer, language, speaker and pace. The server decodes WAV and measures the signal locally. | V1 and V2 are synthetic observations. The presenter verified one audible English reply. |
| [Mayura](backend/labs.py) | `mayura:v1` · `/translate` | Native Saaras output up to 1,000 characters, Hindi or Marathi source and English target. Returns `translated_text`. | T1 exercised Hindi. The intermediate transcript can change the result. Marathi support in code does not establish equal quality. |
| [Sarvam 105B](backend/companion.py) | `sarvam-105b` · `/v1/chat/completions` | A classification instruction plus the question, answer language and source class. Returns candidate topic labels. | Local code validates the selected evidence, renders measured values and can abstain. The model can select an irrelevant operation. |

The [lab client](backend/labs.py) requests temperature zero and at most 80 output tokens for classification. Each question stands alone. The browser sends a restricted summary or catalogue ID to the local server. No report transcript or earlier message is automatically attached to the provider chat request. A typed question or approved spoken answer may itself include sensitive details.

Direct English comparison requires one recognition request. The second path requires native transcription followed by translation. A full comparison normally uses three requests. Dictation, question routing and playback are separately approved. Enabled `MAX_REQUESTS` and `MAX_INR` limits also apply to a rolling 24-hour window across processes sharing the same persistent database. Reservations are estimates. Check the provider account for actual billing.

[Optional text transliteration](backend/sarvam_transliteration.py) is a separate assisted-review path. It does not change strict scoring. The [final validation report](VOICEBENCH_COMPANION_FINAL_VALIDATION_REPORT.md) records the later voice tests and routing limitations. The contract below documents the earlier implementation only.

---

> **Historical V11 record.** The GitHub source edition retains the text, measurements and waveforms. Generated audio is excluded, so original clip playback and download steps apply only to the private freeze. See the [current README](README.md#v11-privacy-revision) for changes.

# V11 · Sarvam integration contract

Only the backend reads SARVAM_API_KEY. Requests use HTTPS to api.sarvam.ai with the api-subscription-key header. No new SDK or browser key is required. The optional historical review paths remain separate.

| Product | POST path | Inputs and result |
|---|---|---|
| [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview) | /speech-to-text | Existing multipart saaras:v4 client. Transcribe, translit, codemix and English translate use the same converted clip in Compare outputs. Dictation and round trips request transcription. |
| [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) | /text-to-speech | bulbul:v4-flash, text, language_code, speaker, pace, speech_sample_rate 16000, output_audio_codec wav. Decode the first base64 audio. [Voice identifiers](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/how-to/change-the-speaker-voice) are limited to two tested presets. |
| [Mayura](https://docs.sarvam.ai/api/api-guides-tutorials/models/mayura) | [/translate](https://docs.sarvam.ai/api-reference/text/translate-text) | mayura:v1 supports English and ten Indian languages including Hindi and Marathi. Only hi-IN or mr-IN to en-IN is enabled. Send native input up to 1,000 characters with source_language_code and target_language_code. Read translated_text. |
| [Transliteration](https://docs.sarvam.ai/api-reference/text/transliterate-text) | /transliterate | Existing optional text evidence only. No new live request or automatic approval of a spelling pair. |
| [Sarvam LLM](https://docs.sarvam.ai/api-reference/chat/chat-completions-v1) | /v1/chat/completions | sarvam-105b, temperature zero, reasoning_effort null, max_tokens 80. Send the question and validated evidence. Accept one of eight topics and render local text in English, Hindi or Marathi. |

## Data flow and cost

GET /api/labs/findings reads local controls and saved synthetic evidence. POST /api/labs/run takes multipart options and optional file. Actions are voice, compare, translate, ask, dictate and speak. A voice setting can use two requests. Compare uses one per mode. Translation uses three if native transcription succeeds. Dictation, asking and speaking each require a separate action. The Companion sends no report transcript automatically. Users can still type sensitive data into a question. Browser resets cannot recall information already sent.

[Price reference](https://www.sarvam.ai/pricing) used for estimates at implementation time. Saaras defaults to ₹0.49 per audio minute, configurable by RATE_INR. Bulbul and Mayura use ₹2 per thousand input characters. Chat reserves ₹0.03 and revises using returned prompt and completion counts at ₹10 and ₹25 per million tokens. Event totals can include failed attempts. Invoicing increments, pricing changes, discounts and taxes can differ. Limits apply per lab run, not to an account balance.

Live verification covered two synthesis voices, Hindi and Marathi transcription, Hindi to English by both routes and English question routing. Other combinations, microphone dictation, spoken answers and provider error states were not independently validated live. See the [ledger](V11_BENCHMARK_RESULTS.md).
