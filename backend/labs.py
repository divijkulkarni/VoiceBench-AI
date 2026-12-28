"""V11 labs. No job persistence, imported reports or automatic cloud requests."""

import asyncio
import base64
import io
import json
import threading
import time
from functools import lru_cache
from pathlib import Path
from typing import Literal

import httpx
import numpy as np
import soundfile as sf
from fastapi import APIRouter, Form, HTTPException, Request, UploadFile
from pydantic import BaseModel, Field, ValidationError, model_validator

from . import advisory, analyst, companion, provider, scope, synthetic
from .audio import wav
from .companion import Evidence
from .metrics import normalize, score
from .regions import cues

router = APIRouter(prefix="/api/labs")

# Synthetic contrasts, never passed off as measured provider responses.
CONTROLS = [
    (
        "Script mismatch",
        "hi-IN",
        "Cross-script",
        "Medium",
        "VoiceBench",
        "नीली पतंग लाओ",
        "neeli patang laao",
        "Different writing systems can produce literal edits for the same reading.",
        "Use a same-script reference. Inspect proposals without assuming equivalence.",
        "Return script metadata alongside detected language.",
    ),
    (
        "Roman vowel length",
        "mr-IN",
        "Romanized spelling",
        "Medium",
        "VoiceBench",
        "mala ghari jayche aahe",
        "mala ghari jaayche aahe",
        "A spelling difference can change the edit path. Vowel length can also change meaning.",
        "Check the original Marathi with a speaker.",
        "Expose ranked readings with uncertainty.",
    ),
    (
        "Hindi switch",
        "hi-IN",
        "Code-mixing",
        "Low",
        "Saaras",
        "नीला folder खोलो",
        "नीला फोल्डर खोलो",
        "A loanword changed script.",
        "Compare Codemix and Transcribe with separate references.",
        "Document script choices for borrowed words.",
    ),
    (
        "Marathi switch",
        "mr-IN",
        "Code-mixing",
        "Low",
        "Saaras",
        "नवीन file जतन करा",
        "नवीन फाइल जतन करा",
        "One mixed-script word changed form.",
        "Keep independent script-specific references.",
        "Expose word-level script hints.",
    ),
    (
        "Missing prohibition",
        "hi-IN",
        "Negation",
        "High",
        "Saaras",
        "दरवाज़ा मत खोलो",
        "दरवाज़ा खोलो",
        "The constructed omission reverses a command.",
        "Require explicit confirmation before acting.",
        "Offer timestamps around low-confidence command words.",
    ),
    (
        "Decimal place",
        "mr-IN",
        "Numbers and currency",
        "High",
        "Saaras",
        "रक्कम ₹42.05 आहे",
        "रक्कम ₹42.50 आहे",
        "Fractional digits differ despite similar text.",
        "Read back the complete value.",
        "Return alternate numeric spans.",
    ),
    (
        "Clock shift",
        "hi-IN",
        "Dates and time",
        "High",
        "Saaras",
        "मंगलवार 09:15 बजे",
        "बुधवार 09:50 बजे",
        "Day and minute differ.",
        "Check day and time independently.",
        "Preserve spoken temporal spans alongside formatted text.",
    ),
    (
        "Parcel label",
        "mr-IN",
        "Names and identifiers",
        "High",
        "Saaras",
        "तारा पेटी ZX-104",
        "सारा पेटी ZX-140",
        "A fictional name and code both changed.",
        "Spell out identifiers and check the source.",
        "Offer character-level alternatives for codes.",
    ),
    (
        "Word added in noise",
        "hi-IN",
        "Noise",
        "Medium",
        "Saaras",
        "लाल दीप जलाओ",
        "लाल दो दीप जलाओ",
        "This insertion simulates a noisy output. No audio was tested in this control.",
        "Run a seeded sweep with the same clip.",
        "Provide uncertainty around inserted words.",
    ),
    (
        "Repeated syllable probe",
        "mr-IN",
        "Synthesis",
        "Medium",
        "Bulbul",
        "निळी छत्री घ्या",
        "निळी निळी छत्री घ्या",
        "A repeated word in round-trip text cannot identify the failing stage.",
        "Listen before blaming synthesis.",
        "Provide word boundaries for synthesized speech.",
    ),
    (
        "Reversed instruction",
        "mr-IN",
        "Translation",
        "High",
        "Mayura",
        "Do not close the blue box",
        "Close the blue box",
        "The English prohibition is missing from this constructed contrast.",
        "Ask a bilingual reviewer to check polarity.",
        "Expose aligned source and target spans.",
    ),
]


def evaluate(ref, text, lang, terms=""):
    from .main import enrich, match_rates

    a, b = normalize(ref), normalize(text)
    row = dict(
        reference=ref,
        text=text,
        strict=score(ref, text),
        normalized=score(a, b),
        normalizedRef=a,
        normalizedText=b,
    )
    enrich(row, ref, text, terms, lang, lang)
    match_rates(row, ref)
    return row


@router.get("/findings")
@lru_cache(maxsize=1)
def findings():
    result = []
    for i, (
        title,
        lang,
        category,
        severity,
        product,
        ref,
        text,
        why,
        workaround,
        suggestion,
    ) in enumerate(CONTROLS):
        row = evaluate(ref, text, "en-IN" if category == "Translation" else lang)
        result.append(
            dict(
                id=f"C{i + 1:02}",
                title=title,
                language=lang,
                category=category,
                severity=severity,
                product=product,
                status="Evaluator limitation"
                if product == "VoiceBench"
                else "Constructed control",
                origin="Authored text pair · no provider output",
                why=why,
                workaround=workaround,
                suggestion=suggestion,
                steps="Open Findings Lab, select this case and compare the supplied pair in Strict and Enhanced. Inspect the word edits. This reproduces evaluator behavior only.",
                row=row,
            )
        )
    path = Path(__file__).with_name("lab_examples.json")
    if path.is_file():
        result.extend(json.loads(path.read_bytes()))
    return result


voices = ("shubh_enhi_ads", "simran_en_customer")
Language = Literal["hi-IN", "mr-IN", "en-IN"]


class Voice(BaseModel, extra="forbid"):
    speaker: Literal["shubh_enhi_ads", "simran_en_customer"] = "shubh_enhi_ads"
    pace: float = Field(default=1, ge=0.5, le=2)


class Lab(BaseModel, extra="forbid", str_strip_whitespace=True):
    action: Literal[
        "voice",
        "compare",
        "translate",
        "ask",
        "dictate",
        "speak",
        "cleanup",
        "meaning",
        "second",
    ]
    target: str = Field("", max_length=3000)
    hypothesis: str = Field("", max_length=5000)
    language: Language = "hi-IN"
    text: str = Field(default="", max_length=2000)
    voices: list[Voice] = Field(
        default_factory=lambda: [Voice()], min_length=1, max_length=2
    )
    loop: bool = True
    start: float = Field(0, ge=0, le=30)
    end: float = Field(0, ge=0, le=30)
    refs: dict[Literal["transcribe", "codemix", "translit", "translate"], str] = Field(
        default_factory=dict, max_length=4
    )
    entities: str = Field(default="", max_length=180)
    verify_scope: bool = Field(default=False, strict=True)
    analysis: analyst.Selection | None = None
    evidence: dict = Field(default_factory=dict, max_length=50)

    @model_validator(mode="after")
    def check_text(self):
        if self.action != "speak" and len(self.text) > 350:
            raise ValueError("Question or script too long")
        if self.verify_scope and not self.analysis:
            raise ValueError("Select saved analysis")
        if self.analysis and (
            self.action != "ask"
            or not self.text
            or self.evidence.keys() - {"case", "wer"}
        ):
            raise ValueError("Use saved evidence only")
        return self


def acoustic(data, *, playback=False):
    with sf.SoundFile(io.BytesIO(data)) as f:
        if (
            f.channels != 1
            or f.format != "WAV"
            or f.samplerate not in (8000, 16000, 22050, 24000, 44100, 48000)
            or not 0.1 <= len(f) / f.samplerate <= (90 if playback else 30)
        ):
            raise ValueError
        sr = f.samplerate
        x = f.read(dtype="float64")
    if not np.isfinite(x).all() or not len(x):
        raise ValueError
    duration = len(x) / sr
    amp = np.abs(x)
    size = sr // 50
    starts = np.arange(0, len(x), size)
    power = np.add.reduceat(x * x, starts) / np.minimum(size, len(x) - starts)
    quiet = power < 0.003**2
    edges = np.flatnonzero(np.diff(np.r_[False, quiet, False].astype(int)))
    silences = []
    for i, j in edges.reshape(-1, 2):
        a, b = i * size / sr, min(duration, j * size / sr)
        if a == 0 or b == duration or b - a >= 0.199999:
            silences.append([a, b])
    full = int(np.sum(amp >= 32767 / 32768))
    near = int(np.sum((amp >= 0.98) & (amp < 32767 / 32768)))
    return dict(
        duration=duration,
        sampleRate=sr,
        peak=float(max(amp)),
        rms=float(np.sqrt(np.mean(x * x))),
        fullScale=full,
        nearScale=near,
        leading=next((b for a, b in silences if a == 0), 0),
        trailing=next((duration - a for a, b in silences if b == duration), 0),
        internal=[[a, b] for a, b in silences if a and b < duration],
        silences=silences,
        regions=cues(x, sr) if not playback else [],
        waveform=[round(float(v.max()), 4) for v in np.array_split(amp, 180)],
    )


class Failure(Exception):
    pass


class Session:
    def __init__(self):
        self.events = []
        self.stop = threading.Event()
        self.start = time.monotonic()

    def call(self, name, price, func, *, speech_transport=False, single=False):
        for attempt in range(1 if single else 2):
            if self.stop.is_set():
                raise Failure("Cancelled")
            if len(self.events) >= min(6, provider.CAP or 6) or sum(
                x["inr"] for x in self.events
            ) + price > min(5, provider.BUDGET or 5):
                raise Failure("Request or estimate limit reached")
            # The shared Saaras client debits each HTTP attempt itself.
            if not speech_transport:
                try:
                    provider.reserve(price)
                except provider.ProviderError as exc:
                    raise Failure(str(exc)) from None
            event = dict(product=name, inr=price, status="interrupted")
            self.events.append(event)
            t = time.monotonic()
            try:
                result = func()
                event["status"] = "ok"
                return result
            except httpx.ConnectError:
                event["status"] = "connection failed"
                if single or attempt:
                    raise Failure("Connection failed") from None
                self.stop.wait(0.3)
            except provider.UsageLimit as e:
                self.events.pop()
                raise Failure(str(e)) from None
            except provider.ProviderError as e:
                event["status"] = "speech unavailable"
                raise Failure(str(e)) from None
            except httpx.HTTPStatusError as e:
                status = e.response.status_code
                event["status"] = status
                raise Failure(
                    {
                        429: "Rate limited. Try later.",
                        402: "Insufficient credits",
                        401: "Check server credentials",
                        403: "Access denied",
                    }.get(status, f"Provider HTTP {status}")
                ) from None
            except (
                httpx.HTTPError,
                ValueError,
                KeyError,
                IndexError,
                TypeError,
                RuntimeError,
                AttributeError,
            ):
                raise Failure(
                    "Network interruption or invalid provider response. Check usage before retrying."
                ) from None
            finally:
                event["seconds"] = round(time.monotonic() - t, 4)

    def post(self, path, payload):
        with httpx.stream(
            "POST",
            "https://api.sarvam.ai/" + path,
            json=payload,
            headers={"api-subscription-key": provider.key()},
            timeout=min(
                4
                if payload.get("model") == "sarvam-prism"
                and "scope" in payload.get("questions", {})
                else 45,
                provider.TIMEOUT,
            ),
        ) as r:
            r.raise_for_status()
            data = bytearray()
            for part in r.iter_bytes():
                data.extend(part)
                if len(data) > 4500000:
                    raise ValueError
            return json.loads(data)

    def tts(self, text, lang, voice, *, playback=False):
        def run():
            obj = self.post(
                "text-to-speech",
                dict(
                    text=text,
                    language_code=lang,
                    model=synthetic.TTS,
                    output_audio_codec="wav",
                    speech_sample_rate=16000,
                    **voice.model_dump(),
                ),
            )
            data = obj["audios"][0]
            if not isinstance(data, str):
                raise ValueError
            m = acoustic(base64.b64decode(data, validate=True), playback=playback)
            return dict(audio=data, measurements=m, script=text, **voice.model_dump())

        return self.call("Bulbul", len(text) * 0.002, run)

    def stt(self, audio, duration, lang, mode):
        config = provider.Config(language=lang, mode=mode)
        return self.call(
            "Saaras " + mode,
            provider.RATE * duration / 60,
            lambda: provider.SarvamProvider().transcribe(
                audio, config, retry_connect=False
            )[0],
            speech_transport=True,
        )

    def voice(self, c, v):
        result = {}
        try:
            result = self.tts(c.text, c.language, v, playback=c.action == "speak")
            if c.loop:
                text = self.stt(
                    base64.b64decode(result["audio"]),
                    result["measurements"]["duration"],
                    c.language,
                    "transcribe",
                )
                result["row"] = evaluate(c.text, text, c.language, c.entities)
        except Failure as e:
            result["error"] = str(e)
        return result

    def review(self, c):
        second = c.action == "second"
        path, body, price = advisory.request(c.target, c.hypothesis, second)
        return self.call(
            body["model"], price, lambda: advisory.parse(self.post(path, body), second)
        )

    def cleanup(self, c, audio, duration):
        def request():
            with httpx.stream(
                "POST",
                "https://api.sarvam.ai/v2/dictate",
                data={"model": advisory.SNAPSHOT, "language_code": c.language},
                files={"file": ("clip.wav", audio, "audio/wav")},
                headers={"api-subscription-key": provider.key()},
                timeout=min(45, provider.TIMEOUT),
            ) as response:
                response.raise_for_status()
                data = bytearray()
                for part in response.iter_bytes():
                    data.extend(part)
                    if len(data) > 200000:
                        raise ValueError
                return advisory.clean_pair(json.loads(data))

        raw, clean = self.call("Dictate", duration * 0.50 / 60, request)
        result = dict(model=advisory.SNAPSHOT, raw=raw, degraded=clean is None)
        if clean is not None:
            result.update(
                clean=clean, changes=evaluate(raw, clean, c.language, c.entities)
            )
        if c.target:
            result["scores"] = [
                dict(
                    strict=score(c.target, t),
                    normalized=score(normalize(c.target), normalize(t)),
                )
                for t in (raw, clean)
                if t is not None
            ]
        return result

    def run(self, c, audio, duration):
        rows = []
        try:
            if c.action in ("voice", "speak"):
                if not c.text:
                    raise Failure("Enter a script")
                for v in c.voices:
                    if self.stop.is_set():
                        break
                    rows.append(self.voice(c, v))
                    if rows[-1].get("error"):
                        break
            elif c.action in ("meaning", "second"):
                rows.append(self.review(c))
            elif c.action == "cleanup":
                rows.append(self.cleanup(c, audio, duration))
            elif c.action == "dictate":
                rows.append(
                    dict(text=self.stt(audio, duration, c.language, "transcribe"))
                )
            elif c.action == "ask":
                rows.append(self.explain(c))
            else:
                self.compare(rows, c, audio, duration)
        except Failure as e:
            rows.append(dict(error=str(e)))
        return dict(
            rows=rows,
            usage=self.events,
            estimate=sum(x["inr"] for x in self.events),
            seconds=time.monotonic() - self.start,
        )

    def compare(self, rows, c, audio, duration):
        labels = (
            ["Direct English", "Native → Mayura"]
            if c.action == "translate"
            else list(c.refs)
        )
        for label in labels:
            if self.stop.is_set():
                break
            t = time.monotonic()
            first_event = len(self.events)
            item = dict(label=label)
            rows.append(item)
            try:
                mode = (
                    "translate"
                    if label == "Direct English"
                    else "transcribe"
                    if label == "Native → Mayura"
                    else label
                )
                result = self.stt(audio, duration, c.language, mode)
                if label == "Native → Mayura":
                    item["native"] = result
                    if not result.strip() or len(result) > 1000:
                        raise Failure("Missing or overlong native transcript")

                    def translate():
                        value = self.post(
                            "translate",
                            dict(
                                input=result,
                                model="mayura:v1",
                                source_language_code=c.language,
                                target_language_code="en-IN",
                            ),
                        )["translated_text"]
                        if (
                            not isinstance(value, str)
                            or not 0 < len(value.strip()) <= 5000
                        ):
                            raise ValueError
                        return value

                    result = self.call("Mayura", len(result) * 0.002, translate)
                english = c.action == "translate" or mode == "translate"
                ref = c.refs.get("translate" if english else mode, "").strip()
                item["row"] = evaluate(
                    ref, result, "en-IN" if english else c.language, c.entities
                )
                if ref:
                    item["checks"] = [
                        dict(
                            term=k,
                            reference=ref.casefold().count(k.casefold()),
                            output=result.casefold().count(k.casefold()),
                        )
                        for k in (w.strip() for w in c.entities.split(","))
                        if k
                    ]
            except Failure as e:
                item["error"] = str(e)
            finally:
                item["seconds"] = time.monotonic() - t
                item["inr"] = sum(e["inr"] for e in self.events[first_event:])

    def check_scope(self, t, data):
        payload = scope.payload(t, data)
        price = (len(json.dumps(payload, ensure_ascii=False).encode()) + 1024) * 4 / 1e6
        start = len(self.events)
        try:
            body = self.call(
                "Sarvam Prism",
                price,
                lambda: self.post("v2/systemone", payload),
                single=True,
            )
        except Failure:
            if (
                len(self.events) == start
                or self.stop.is_set()
                or self.events[-1]["status"] in (401, 402, 403, 429)
            ):
                raise
            return None
        try:
            result = scope.decision(body)
            count = body["usage"]["input_tokens"]
            if type(count) is not int or not 0 <= count < 100000:
                raise ValueError
            self.events[-1].update(tokens=[count, 0], inr=count * 4 / 1e6)
            return result
        except (ValueError, TypeError, KeyError, AttributeError):
            self.events[-1]["status"] = "invalid verification"
            return None

    def analyze(self, c, evidence):
        data, payload = analyst.request(c.analysis, evidence, c.text, c.language)
        case = next((x for x in findings() if x["id"] == evidence.case), None)
        size = len(json.dumps(payload, ensure_ascii=False).encode("utf8"))
        ceiling = max(0.03, ((size + 512) * 10 + analyst.LIMIT * 25) / 1e6)
        plan = None
        try:
            body = self.call(
                "Sarvam 105B",
                ceiling,
                lambda: self.post("v1/chat/completions", payload),
                single=True,
            )
        except Failure as exc:
            # No retry. Preserve access, quota and public-demo error handling.
            if (
                not self.events
                or self.events[-1]["status"] in (401, 402, 403, 429)
                or self.stop.is_set()
            ):
                raise
            failure = str(exc)
        else:
            if isinstance(body, dict):
                self.record_tokens(body.get("usage"))
            try:
                plan = analyst.parse(body, data)
            except (ValueError, TypeError, AttributeError, KeyError, RecursionError):
                self.events[-1]["status"] = "invalid analysis"
                failure = "Unverified analysis"
        outside = analyst.outside(c.text, evidence, data)
        refusal = False
        unavailable = False
        if c.verify_scope:
            prior = c.analysis.previous
            t = dict(q=c.text, prior=prior.model_dump() if prior else None)
            state = scope.inspect_request(
                t, data, dict(plan=plan.model_dump() if plan else None)
            )
            refusal = state == "refuse"
            if refusal:
                outside = True
            elif (
                not outside
                and plan
                and plan.finding != "insufficient"
                and state != "qualified"
                and scope.verify_needed(t, data)
            ):
                check = self.check_scope(t, data)
                outside = check is True
                unavailable = check is None
        if outside:
            plan = analyst.Plan(
                finding="insufficient", basis="none", retest="none", focus="limits"
            )
        follow = c.analysis.previous is not None
        focus = analyst.requested_focus(c.text) if follow else None
        if plan is None:
            if follow and c.analysis.previous.finding != "insufficient":
                local = c.analysis.previous.model_copy(
                    update={"focus": focus or "explain"}
                )
                text = analyst.render(
                    data,
                    evidence,
                    local,
                    c.language,
                    case,
                    question=c.text,
                    follow=True,
                )
            elif case:
                text = answer(evidence, ["errors"], c.language, question=c.text)
            else:
                finding, basis, test = analyst.supported(data)[0]
                local = analyst.Plan(
                    finding=finding, basis=basis, retest=test, focus="explain"
                )
                text = analyst.render(
                    data, evidence, local, c.language, None, question=c.text
                )
            return dict(text=text, fallback=failure, scope=c.analysis.id)
        if focus and plan.finding != "insufficient":
            plan = plan.model_copy(update={"focus": focus})
        return dict(
            **({"fallback": "Scope check unavailable"} if unavailable else {}),
            text=scope.refusal(data["case"], c.language)
            if refusal
            else analyst.render(
                data, evidence, plan, c.language, case, question=c.text, follow=follow
            ),
            scope=c.analysis.id,
            plan=plan.model_dump(),
            guarded=bool(outside),
        )

    def record_tokens(self, usage):
        if isinstance(usage, dict):
            counts = [usage.get(k) for k in ("prompt_tokens", "completion_tokens")]
            if all(type(x) is int and 0 <= x < 100000 for x in counts):
                self.events[-1].update(
                    tokens=counts, inr=(counts[0] * 10 + counts[1] * 25) / 1e6
                )

    def explain(self, c):
        if not c.text:
            raise Failure("Ask a benchmark question")
        evidence = resolve_evidence(c.evidence)
        if c.analysis:
            return self.analyze(c, evidence)
        payload = dict(
            model="sarvam-105b",
            reasoning_effort=None,
            max_tokens=80,
            temperature=0,
            messages=[
                dict(
                    role="system",
                    content=companion.PROMPT,
                ),
                dict(
                    role="user",
                    content=json.dumps(
                        dict(
                            question=c.text,
                            language=c.language,
                            source=evidence.source,
                        ),
                        ensure_ascii=False,
                    ),
                ),
            ],
        )

        def select():
            body = self.post("v1/chat/completions", payload)
            tags = companion.parse(
                body["choices"][0]["message"]["content"], c.text, evidence
            )
            return tags, body.get("usage") or {}

        # Reserve for UTF-8 bytes, chat framing and the output token limit.
        size = len(json.dumps(payload, ensure_ascii=False).encode("utf8"))
        ceiling = max(0.03, ((size + 512) * 10 + 80 * 25) / 1e6)
        tags, usage = self.call("Sarvam 105B", ceiling, select)
        self.record_tokens(usage)
        return dict(
            topic=tags[0],
            topics=tags,
            text=answer(evidence, tags, c.language, question=c.text),
        )


def resolve_evidence(raw):
    e = Evidence.model_validate(raw)
    return companion.catalogue(e, findings()) if e.case else e


def answer(e, tag, lang, *, question=None):
    case = next((x for x in findings() if x["id"] == e.case), None) if e.case else None
    return companion.render(
        e,
        [tag] if isinstance(tag, str) else tag,
        lang,
        case,
        readback=companion.cited_series(question, e),
        question=question,
    )


_gate = threading.BoundedSemaphore(2)
_lock = threading.Lock()
_starts = []


@router.post("/run")
async def lab_run(
    request: Request, options: str = Form(), file: UploadFile | None = None
):
    from .main import decode, personal

    if (
        not personal(request)
        or request.headers.get("x-lab-approval") != "paid"
        or not provider.key()
        or not provider.LIMITS_VALID
    ):
        raise HTTPException(403, "Local approval required")
    try:
        if len(options) > 10000:
            raise ValueError
        c = Lab.model_validate_json(options)
        if any(len(v) > 1000 for v in c.refs.values()):
            raise ValueError
        if c.action in ("meaning", "second") and (
            not c.target or not c.hypothesis or file is not None
        ):
            raise ValueError
        if c.action == "ask":
            evidence = resolve_evidence(c.evidence)
            if c.analysis:
                if file is not None:
                    raise ValueError
                analyst.request(c.analysis, evidence, c.text, c.language)
        if c.action in ("compare", "translate") and (
            c.language == "en-IN" or (c.action == "compare" and len(c.refs) < 2)
        ):
            raise ValueError
        if c.action == "speak":
            c.loop = False
            c.voices = c.voices[:1]
    except (ValidationError, ValueError):
        raise HTTPException(422, "Check inputs") from None
    with _lock:
        now = time.monotonic()
        _starts[:] = [v for v in _starts if now - v < 60]
        if len(_starts) >= 12 or not _gate.acquire(False):
            raise HTTPException(429, "Lab busy")
        _starts.append(now)
    session = Session()

    def process():
        try:
            audio = None
            duration = 0.0
            if c.action in ("compare", "translate", "dictate", "cleanup"):
                _, x, _ = decode(file, json.dumps(dict(start=c.start, end=c.end)))
                audio = wav(x)
                duration = len(x) / 16000
            return session.run(c, audio, duration)
        finally:
            _gate.release()

    task = asyncio.create_task(asyncio.to_thread(process))
    try:
        while not task.done():
            await asyncio.wait([task], timeout=0.25)
            if await request.is_disconnected():
                session.stop.set()
        return task.result()
    finally:
        session.stop.set()
