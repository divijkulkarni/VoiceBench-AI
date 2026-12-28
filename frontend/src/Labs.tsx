import { useState, useEffect, useRef } from "react";
import "./labs.css";
import study from "./indicvoices.json";
function StudyIntervals() {
  return (
    <details className="v12 studyReadout">
      <summary>
        IndicVoices · {study.n} speakers · 95% confidence intervals
      </summary>
      <p>
        Archived Saaras v4 study · {study.perLanguage} independent speakers per
        language, one recording each. Bengali, Hindi, Marathi, Tamil and Telugu.
        Separate from the 149,207 text-only evaluation pairs and the examples
        below.
      </p>
      <div className="labstats">
        {study.rows.map(([value, lo, hi], i) => {
          const fmt = (v: number) =>
            (v * 100).toFixed(2) + (i === 2 ? " pp" : "%");
          return (
            <div key={i}>
              <small>
                {
                  [
                    "Pooled strict WER",
                    "Pooled normalized WER",
                    "Strict minus normalized",
                  ][i]
                }
              </small>
              <b>{fmt(value)}</b>
              <div className="ciTrack" aria-hidden="true">
                <i
                  style={{ left: lo * 100 + "%", width: (hi - lo) * 100 + "%" }}
                />
                <span style={{ left: value * 100 + "%" }} />
              </div>
              95% CI {fmt(lo)} – {fmt(hi)}
            </div>
          );
        })}
      </div>
      <p>
        Bars span 0–100% for WER and 0–100 percentage points for the difference.
        Dots mark estimates. Normalization changes the score on the same
        transcripts.
      </p>
      <p>
        Paired percentile bootstrap · {study.iterations.toLocaleString("en-US")}{" "}
        draws · NumPy PCG64 seed {study.seed}. Resample speakers within each
        language, pool edit counts over reference words, then take the paired
        difference in percentage points. Normalization changes scoring, not the
        recognizer. Intervals describe sampling uncertainty for this study
        design only.
      </p>
    </details>
  );
}
type Obj = Record<string, any>;
const pct = (v: any) => (Number.isFinite(v) ? (v * 100).toFixed(1) + "%" : "—");
const money = (v: number) => "₹" + v.toFixed(4);
const sec = (v: number) => v.toFixed(2) + " s";
const rateLine = (row: Obj, k: string) =>
  k + " WER " + pct(row[k]?.wer) + " · CER " + pct(row[k]?.cer);
function Pair({ row: r, control = false }: { row: Obj; control?: boolean }) {
  return (
    <div className="labpair">
      <div className="labcols">
        <div>
          <small>Reference</small>
          {r.reference || "Unscored · no reference"}
        </div>
        <div>
          <small>{control ? "Constructed contrast" : "Output"}</small>
          {r.text || "Empty output"}
        </div>
      </div>
      {r.strict && (
        <>
          <div className="labedits">
            {r.strict.alignment.map(([tag, a, b]: string[], i: number) => (
              <span key={i} className={tag}>
                {tag === "equal"
                  ? a
                  : tag === "insert"
                    ? "+ " + b
                    : tag === "delete"
                      ? "− " + a
                      : a + " → " + b}
              </span>
            ))}
          </div>
          <p>
            {r.strict.replace} substitutions · {r.strict.insert} insertions ·{" "}
            {r.strict.delete} deletions
          </p>
          <div className="labstats">
            {["strict", "normalized", "enhanced"].map((k) => (
              <div key={k}>
                <small>{k}</small>
                <b>{pct(r.matches?.[k]?.wordRate)} word match</b>
                <br />
                {pct(r.matches?.[k]?.characterRate)} character match
                <br />
                WER {pct(r[k]?.wer)} · CER {pct(r[k]?.cer)}
              </div>
            ))}
          </div>
          {r.diagnostic && (
            <p>
              Experimental cross-script WER {pct(r.diagnostic.score?.wer)} ·{" "}
              {r.diagnostic.unresolved ?? "—"} unresolved. Proposals require
              review.
            </p>
          )}
          {r.contextReview && (
            <p>
              Experimental grouped WER {pct(r.contextReview.wer)} ·{" "}
              {r.contextReview.precisionChanged
                ? "Precision differs"
                : "Check uncertain spans"}
            </p>
          )}
          {r.risks?.length ? (
            <div className="caution">
              Check meaning ·{" "}
              {r.risks
                .map((x: Obj) => x.label || x.kind || x.type || "review")
                .join(", ")}
            </div>
          ) : (
            <p>
              No local flags. Names, dates, values and intent still need human
              review.
            </p>
          )}
          {r.warnings?.map((w: string, i: number) => (
            <p key={i}>{w}</p>
          ))}
        </>
      )}
    </div>
  );
}
function exportCases(items: Obj[], md: boolean) {
  const content = md
    ? items
        .map((x) =>
          [
            "## " + x.id + " · " + x.title,
            x.status + " · " + x.origin,
            [x.language, x.product, x.category, x.severity].join(" · "),
            "Reference · " + x.row.reference,
            "Comparison · " + x.row.text,
            ...["strict", "normalized", "enhanced"].map((k) =>
              rateLine(x.row, k),
            ),
            "Edits · " + JSON.stringify(x.row.strict?.alignment ?? []),
            "Review flags · " + JSON.stringify(x.row.risks ?? []),
            x.why,
            "Reproduce · " + x.steps,
            "Workaround · " + x.workaround,
            "Provider suggestion · " + x.suggestion,
            x.measurements ? JSON.stringify(x.measurements) : "",
            x.extra ? "Comparison rows · " + JSON.stringify(x.extra) : "",
            x.usage ? "Recorded usage · " + JSON.stringify(x.usage) : "",
          ].join("\n\n"),
        )
        .join("\n\n")
    : JSON.stringify(items, null, 2);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([content], { type: md ? "text/markdown" : "application/json" }),
  );
  a.download =
    "VoiceBench-" +
    (items.length === 1 ? items[0].id : "findings") +
    (md ? ".md" : ".json");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Exports({ items, label }: { items: Obj[]; label: string }) {
  return (
    <div className="row">
      <small>{label}</small>
      {[false, true].map((md) => (
        <button key={String(md)} onClick={() => exportCases(items, md)}>
          {md ? "Markdown" : "JSON"}
        </button>
      ))}
    </div>
  );
}
function useCases() {
  const [items, set] = useState<Obj[]>([]),
    [error, fail] = useState(false);
  useEffect(() => {
    fetch("/api/labs/findings")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(set)
      .catch(() => fail(true));
  }, []);
  return { items, error };
}
const observationOrder = ["V1", "S1", "V2", "T1"];
export function HeroEvidence() {
  const { items, error } = useCases();
  const clean = items.find((t) => t.id === "V1"),
    noise = items.find((t) => t.id === "S1");
  return (
    <article
      className="tracePanel"
      aria-busy={!error && !items.length}
      aria-label="Saved Hindi comparison"
    >
      <div className="traceTitle">
        <strong>Hindi · Noise test</strong>
        <small>Saved evidence</small>
      </div>
      {clean && noise ? (
        <>
          {[clean, noise].map((t, index) => (
            <div className="traceLine" key={t.id}>
              <div className="traceMeta">
                <span>
                  {t.id} / {index ? "5 dB pink noise" : "Clean"}
                </span>
                <span>
                  Strict <abbr title="Word error rate">WER</abbr>{" "}
                  <strong>{pct(t.row.strict?.wer)}</strong>
                </span>
              </div>
              {t.measurements?.waveform && (
                <svg viewBox="0 0 540 56" aria-hidden="true">
                  {t.measurements.waveform.map((v: number, i: number) => (
                    <line
                      key={i}
                      x1={3 * i + 1}
                      x2={3 * i + 1}
                      y1={28 - 26 * v}
                      y2={28 + 26 * v}
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  ))}
                </svg>
              )}
              <div lang="hi">{t.row.text}</div>
            </div>
          ))}
          <footer>
            <strong>“Lamp” became “island” in noise.</strong> One synthetic
            Bulbul clip transcribed by Saaras.
          </footer>
        </>
      ) : (
        <p role="status">
          {error || items.length
            ? "Saved comparison unavailable. You can still evaluate a clip."
            : "Loading saved comparison…"}
        </p>
      )}
    </article>
  );
}
function findingRank(item: Obj) {
  const rank = observationOrder.indexOf(item.id);
  return rank < 0 ? observationOrder.length : rank;
}

export function Findings({ ask }: any) {
  const { items, error } = useCases(),
    [filters, F] = useState<Obj>({}),
    [id, I] = useState("");
  const list = items
      .filter((x) =>
        Object.keys(filters).every((k) => !filters[k] || x[k] === filters[k]),
      )
      .sort((a, b) => findingRank(a) - findingRank(b)),
    x = list.find((t) => t.id === id) || list[0];
  return (
    <div className="labs catalogue">
      <p className="caseIntro">
        Compare V1 (clean Hindi) with S1 (5 dB noise). V2 shows how Marathi
        punctuation changes the score. No API calls.
      </p>
      <div className="caseTools">
        <StudyIntervals />
        {items.length > 0 && (
          <div className="toolRow">
            <span role="status">
              {list.length} of {items.length} cases
            </span>
            <details className="filterBox">
              <summary>
                Filters {Object.values(filters).some(Boolean) ? "· Active" : ""}
              </summary>
              <div className="labfilters">
                {["language", "product", "severity", "category", "status"].map(
                  (k) => (
                    <label key={k}>
                      {k}
                      <select
                        value={filters[k] || ""}
                        onChange={(e) => F({ ...filters, [k]: e.target.value })}
                      >
                        <option value="">All</option>
                        {Array.from(
                          new Set([
                            ...items.map((t) => t[k]),
                            ...(k === "status"
                              ? ["Confirmed provider failure", "Unresolved"]
                              : []),
                          ]),
                        ).map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    </label>
                  ),
                )}
              </div>
            </details>
            <details className="exportBox">
              <summary>Export all</summary>
              <Exports items={items} label="All cases" />
            </details>
          </div>
        )}
      </div>
      {!x ? (
        <p role="status">
          {error
            ? "Could not load the catalogue."
            : items.length
              ? "No matching evidence. Try another filter."
              : "Loading local findings…"}
        </p>
      ) : (
        <div className="casegrid">
          <aside>
            {list.map((t) => (
              <button
                className={x.id === t.id ? "active" : ""}
                key={t.id}
                aria-pressed={x.id === t.id}
                onClick={() => I(t.id)}
              >
                <small>
                  {t.id} · {t.id.startsWith("C") ? "Control" : "Sarvam"} ·{" "}
                  {t.language} · {t.severity}
                </small>
                {t.title}
              </button>
            ))}
          </aside>
          <article key={x.id} aria-label={x.id + " finding"}>
            <small>
              {x.id.startsWith("C")
                ? "Constructed example"
                : "Saved Sarvam observation"}{" "}
              · {x.product} / {x.status}
            </small>
            <h3>{x.title}</h3>
            <p>{x.origin}</p>
            <Pair row={x.row} control={x.id.startsWith("C")} />
            {x.measurements && <Signal data={x} />}
            {x.kind === "translation" && <TranslationEvidence saved />}
            {x.extra?.map((r: Obj, i: number) => (
              <div key={i}>
                <h4>{r.label}</h4>
                <Pair row={r} />
              </div>
            ))}
            <p className={x.severity === "High" ? "caution" : "info"}>
              {x.why}
            </p>
            {[
              ["Reproduce", x.steps],
              ["Workaround", x.workaround],
              ["Provider suggestion", x.suggestion],
            ].map(([k, v]) => (
              <p key={k}>
                <b>{k}</b>
                <br />
                {v}
              </p>
            ))}
            <button
              onClick={() =>
                ask(x.row, x.id + " · " + x.title, undefined, { case: x.id })
              }
            >
              Explain in Companion
            </button>
            <Exports items={[x]} label="This case" />
          </article>
        </div>
      )}
    </div>
  );
}

export function Signal({ data: d, player }: any) {
  const own = useRef<HTMLAudioElement>(null),
    ref = player || own;
  const [selected, pick] = useState(-1);
  const [error, fail] = useState(false);
  const stop = useRef<number | null>(null),
    playId = useRef(0);
  useEffect(
    () => () => {
      playId.current++;
      if (stop.current !== null) window.cancelAnimationFrame(stop.current);
    },
    [],
  );
  function play(i: number) {
    pick(i);
    const a = ref.current,
      region = m.regions[i];
    if (!a || !region) return;
    if (stop.current !== null) window.cancelAnimationFrame(stop.current);
    fail(false);
    const id = ++playId.current;
    a.currentTime = region.start;
    const tick = () => {
      if (id !== playId.current) return;
      if (a.currentTime >= region.end) {
        a.pause();
        stop.current = null;
      } else if (!a.paused) stop.current = requestAnimationFrame(tick);
    };
    a.play()
      .then(() => {
        if (id === playId.current) stop.current = requestAnimationFrame(tick);
      })
      .catch(() => fail(true));
  }
  const m = d.measurements,
    src = "data:audio/wav;base64," + d.audio;
  return (
    <div>
      <svg
        className="signal"
        role="img"
        aria-label="Peak waveform with shaded quiet regions"
        viewBox="0 0 540 100"
      >
        <rect width="540" height="100" fill="#090e19" />
        {m.silences.map(([a, b]: number[], i: number) => (
          <rect
            key={i}
            x={(540 * a) / m.duration}
            width={(540 * (b - a)) / m.duration}
            height="100"
            fill="#563a26"
          />
        ))}
        {m.waveform.map((v: number, i: number) => (
          <line
            key={i}
            x1={i * 3}
            x2={i * 3}
            y1={50 - v * 48}
            y2={50 + v * 48}
            stroke="#62d8c4"
            strokeWidth="2"
          />
        ))}
        {m.regions?.map((v: Obj, i: number) => (
          <rect
            key={i}
            x={(540 * v.start) / m.duration}
            width={Math.max(0.8, (540 * (v.end - v.start)) / m.duration)}
            y="0"
            height="100"
            fill={i === selected ? "#ff9740" : "#f4b74b"}
            opacity={i === selected ? 0.65 : 0.33}
            style={{ cursor: "pointer" }}
            onClick={() => play(i)}
          >
            <title>
              {v.name} · {sec(v.start)} to {sec(v.end)}
            </title>
          </rect>
        ))}
      </svg>
      {m.regions && (
        <>
          <p>
            Review cues · 20 ms frames. Tap a highlighted span or select a time
            to listen. Quiet pauses and steady tones can be intentional.
          </p>
          {m.regions.length === 0 ? (
            <small>No regions met the warning thresholds.</small>
          ) : (
            <div className="regionList">
              {m.regions.map((v: Obj, i: number) => (
                <button
                  key={i}
                  aria-pressed={selected === i}
                  onClick={() => play(i)}
                  disabled={!player && !d.audio}
                >
                  {sec(v.start)} – {sec(v.end)} · {v.name} · {v.detail}
                </button>
              ))}
            </div>
          )}
          {error && (
            <p role="alert">Playback unavailable for this recording.</p>
          )}
        </>
      )}
      {player ? null : d.audio ? (
        <>
          <audio ref={own} controls src={src} />
          <a download="VoiceBench-synthesis.wav" href={src}>
            Download WAV
          </a>
        </>
      ) : (
        <p>Saved measurements only. Audio omitted from the public edition.</p>
      )}
      <div className="labstats">
        {Object.entries({
          Duration: sec(m.duration),
          Sample: m.sampleRate + " Hz",
          Peak: m.peak.toFixed(3),
          RMS: m.rms.toFixed(3),
          "Full-scale samples": m.fullScale,
          "Near clipping": m.nearScale,
          "Leading quiet": sec(m.leading),
          "Trailing quiet": sec(m.trailing),
        }).map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            {v}
          </div>
        ))}
      </div>
      <p>
        Internal quiet ≥200 ms ·{" "}
        {m.internal
          .map(([a, b]: number[]) => sec(a) + " – " + sec(b))
          .join(", ") || "none"}
      </p>
      <small>
        Amber spans mark regions to review. Full-scale and near-clipping counts
        alone cannot confirm a defect.
      </small>
    </div>
  );
}
function useLab(scope = "") {
  const activeScope = useRef(scope);
  const serial = useRef(0);
  const [result, R] = useState<Obj>(),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    ref = useRef<AbortController | null>(null);
  useEffect(() => {
    activeScope.current = scope;
    R(undefined);
    E("");
    B(false);
    return () => {
      serial.current++;
      ref.current?.abort();
      ref.current = null;
    };
  }, [scope]);
  async function send(opts: Obj, file?: Blob) {
    if (ref.current) return;
    const generation = ++serial.current;
    const ctrl = new AbortController();
    ref.current = ctrl;
    B(true);
    E("");
    R(undefined);
    const body = new FormData();
    body.append("options", JSON.stringify(opts));
    if (file) body.append("file", file, "clip.wav");
    try {
      const res = await fetch("/api/labs/run", {
        method: "POST",
        headers: { "X-Lab-Approval": "paid" },
        body,
        signal: ctrl.signal,
        redirect: "error",
      });
      if (!res.ok)
        throw Error(
          (
            {
              429: "Lab busy or rate limited. Try later.",
              403: "Personal access and server credentials required.",
              422: "Check the input, language, reference or audio duration.",
              413: "Upload too large.",
            } as Obj
          )[res.status] || "Service unavailable.",
        );
      const data = await res.json();
      if (generation !== serial.current) return;
      R(data);
      return data;
    } catch (e: any) {
      if (generation !== serial.current) return;
      E(
        ctrl.signal.aborted
          ? "Stopped waiting. In-flight requests may still be billed."
          : "Request failed. " + e.message,
      );
    } finally {
      if (generation === serial.current) {
        ref.current = null;
        B(false);
      }
    }
  }
  const status = (
    <>
      {busy && (
        <button onClick={() => ref.current?.abort()}>Cancel request</button>
      )}
      {error && <p role="alert">{error}</p>}
      {result && (
        <>
          <p role="status">
            {result.usage.length} attempts · estimated {money(result.estimate)}{" "}
            · total {sec(result.seconds)}
          </p>
          {result.usage.map((u: Obj, i: number) => (
            <small key={i}>
              {u.product} · {sec(u.seconds)} · {money(u.inr)} · {u.status}
            </small>
          ))}
          {result.rows.map(
            (v: Obj, i: number) =>
              v.error && (
                <p className="caution" key={i}>
                  {v.label} {v.error}
                </p>
              ),
          )}
        </>
      )}
    </>
  );
  return {
    send,
    status,
    result: activeScope.current === scope ? result : undefined,
    busy,
    reset: () => {
      R(undefined);
      E("");
    },
  };
}
const scripts = [
  ["hi-IN", "Hindi · command", "नीला दीप जलाओ।"],
  ["mr-IN", "Marathi · command", "पिवळे फूल दाखवा."],
  ["hi-IN", "Hindi · decimal and negation", "₹37.25 अभी जमा मत करो।"],
  [
    "mr-IN",
    "Marathi · time and identifier",
    "सोमवारी 10:15 वाजता फाइल RX-82 उघडा.",
  ],
  ["hi-IN", "Code-mixed · date", "12 जून को green folder खोलो।"],
  ["mr-IN", "Marathi · negation", "नवीन meeting रद्द करू नका."],
  [
    "en-IN",
    "English · loanwords",
    "Open the blue calendar and check slot B seven.",
  ],
];
const languages = { "hi-IN": "Hindi", "mr-IN": "Marathi", "en-IN": "English" };
function Select({ label, value, set, values }: any) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {Object.entries(values).map(([k, v]) => (
          <option key={k} value={k}>
            {String(v)}
          </option>
        ))}
      </select>
    </label>
  );
}
function Consent({
  text,
  go,
  lab,
  disabled,
  ready,
  label = "Approve paid run",
}: any) {
  return (
    <>
      <p className="info">
        {ready
          ? text +
            " · Sarvam cloud · charges may apply. Only send permitted data."
          : "Live unavailable. Configure credentials on a personal server or use the saved demo."}
      </p>
      <button
        className="labcta"
        disabled={!ready || lab.busy || disabled}
        onClick={go}
      >
        {label}
      </button>
      {lab.status}
    </>
  );
}
export function Voice({ ready, ask }: any) {
  const [lang, L] = useState("hi-IN"),
    [text, T] = useState(scripts[0][2]),
    [loop, Q] = useState(true),
    [compare, C] = useState(false),
    [voices, V] = useState([
      { speaker: "shubh_enhi_ads", pace: 1 },
      { speaker: "simran_en_customer", pace: 1 },
    ]),
    lab = useLab(JSON.stringify([lang, text, loop, compare, voices]));
  const count = compare ? 2 : 1;
  return (
    <div className="labs">
      <article>
        <small>BULBUL V4 FLASH · 16 kHz WAV</small>
        <h3>Listen to one script across voices</h3>
        <div className="labcols">
          <Select
            label="Test script"
            value={scripts.findIndex((x) => x[2] === text)}
            values={{ ...scripts.map((s) => s[1]), "-1": "Custom" }}
            set={(i: string) => {
              if (+i >= 0) {
                L(scripts[+i][0]);
                T(scripts[+i][2]);
              } else T("");
            }}
          />
          <Select
            label="Speech language"
            value={lang}
            values={languages}
            set={L}
          />
        </div>
        <label>
          Text to synthesize
          <textarea
            maxLength={350}
            value={text}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => Q(e.target.checked)}
          />{" "}
          Transcribe with Saaras v4 and compare
        </label>
        <label>
          <input
            type="checkbox"
            checked={compare}
            onChange={(e) => C(e.target.checked)}
          />{" "}
          Compare two settings
        </label>
        {voices.slice(0, count).map((v, i) => (
          <div className="labcols" key={i}>
            <Select
              label={"Speaker " + (i + 1)}
              value={v.speaker}
              set={(speaker: string) =>
                V(voices.map((x, j) => (j === i ? { ...x, speaker } : x)))
              }
              values={{
                shubh_enhi_ads: "Shubh · ads",
                simran_en_customer: "Simran · customer",
              }}
            />
            <label>
              Pace {v.pace}×
              <input
                type="range"
                min=".5"
                max="2"
                step=".05"
                value={v.pace}
                onChange={(e) =>
                  V(
                    voices.map((x, j) =>
                      j === i ? { ...x, pace: +e.target.value } : x,
                    ),
                  )
                }
              />
            </label>
          </div>
        ))}
        <p>
          Listen to the generated clip before attributing any discrepancy to
          pronunciation. A round trip measures both synthesis and recognition.
        </p>
        <Consent
          ready={ready}
          disabled={!text.trim()}
          lab={lab}
          text={
            count * (loop ? 2 : 1) +
            " planned calls · text" +
            (loop ? " and synthesized audio" : "") +
            " · synthesis estimate " +
            money(count * text.length * 0.002) +
            (loop ? " plus transcription by duration" : "")
          }
          go={() =>
            lab.send({
              action: "voice",
              text,
              language: lang,
              voices: voices.slice(0, count),
              loop,
            })
          }
        />
      </article>
      <div className={compare ? "labcols" : ""}>
        {lab.result?.rows.map(
          (d: Obj, i: number) =>
            d.audio && (
              <article key={i}>
                <small>
                  {d.speaker} · {d.pace}×
                </small>
                <p>{d.script}</p>
                <Signal data={d} />
                {d.row && <Pair row={d.row} />}
                {d.row?.normalized?.replace > 0 && (
                  <p>
                    Listen for the highlighted substitutions. Compare the same
                    words across voices before flagging a possible pronunciation
                    issue.
                  </p>
                )}
                <button
                  onClick={() =>
                    ask(
                      d.row || {},
                      "Synthesis · " + d.speaker + " · " + d.pace + "×",
                      d.measurements,
                      {
                        source: "voice",
                        language: lang,
                        speaker: d.speaker,
                        pace: d.pace,
                        cost: lab.result?.estimate,
                        latency: lab.result?.seconds,
                      },
                    )
                  }
                >
                  Explain in Companion
                </button>
              </article>
            ),
        )}
      </div>
      <Saved kind="voice" ask={ask} />
    </div>
  );
}

const hints: Obj = {
  transcribe: "Native-script reference",
  codemix: "Mixed-script reference",
  translit: "Romanized reference",
  translate: "Independent English reference",
};
function TranslationEvidence({ saved = false }) {
  return (
    <>
      <p>
        <b>Lexical differences</b> · WER counts word edits and CER counts
        character edits against the English reference. A valid paraphrase can
        score above 100% when it adds words.
      </p>
      <p>
        <b>Meaning preservation</b> · No independent bilingual assessment.
        {saved
          ? " Both saved outputs match the prewritten target. This checks wording only."
          : " Check intent, names, dates, amounts and omissions against the source with a bilingual reviewer."}
      </p>
    </>
  );
}

function TranslationRows({ rows, ask, language, cost }: any) {
  return (
    <div className="labcols">
      {rows?.map((x: Obj, i: number) => (
        <article key={i}>
          <small>
            {x.label} {x.seconds != null ? sec(x.seconds) : ""}{" "}
            {x.inr != null && " · est. " + money(x.inr)}
          </small>
          {x.native && <p>Native · {x.native}</p>}
          {x.error && <p>Unavailable · {x.error}</p>}
          {x.row && (
            <>
              <Pair row={x.row} />
              {x.checks?.map((c: Obj, j: number) => (
                <p key={j}>
                  {c.term} · {c.reference} in reference / {c.output} in output
                </p>
              ))}
              <button
                onClick={() =>
                  ask(x.row, x.label, undefined, {
                    source:
                      rows[0].label === "Direct English"
                        ? "translation"
                        : "modes",
                    language,
                    model: "saaras:v4",
                    condition: x.label,
                    latency: x.seconds,
                    cost,
                    ...(rows[0].label === "Direct English"
                      ? {
                          translations: rows.map(
                            (v: Obj) => v.row?.strict?.wer ?? null,
                          ),
                        }
                      : {
                          mode: x.label,
                          modes: Object.fromEntries(
                            rows.map((v: Obj) => [
                              v.label,
                              v.row?.strict?.wer ?? null,
                            ]),
                          ),
                        }),
                  })
                }
              >
                Explain in Companion
              </button>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
const aspects = ["meaning", "negation", "quantities", "dates", "omissions"];
function verdictDiffers(a: Obj | undefined, b: Obj | undefined, k: string) {
  const left = a?.labels?.[k],
    right = b?.labels?.[k];
  return (
    left && right && left !== right && ![left, right].includes("uncertain")
  );
}
export function agreement(a?: Obj, b?: Obj) {
  if (!a?.labels || !b?.labels)
    return "Unavailable · both completed reviews required";
  if (
    aspects.some(
      (k) =>
        a.labels[k] !== b.labels[k] &&
        ![a.labels[k], b.labels[k]].includes("uncertain"),
    )
  )
    return "Disagreement · human review required";
  if (aspects.some((k) => [a.labels[k], b.labels[k]].includes("uncertain")))
    return "Uncertain · check each aspect";

  return "Agreement · advisory only";
}
export function Semantic({ target, hypothesis, ready }: any) {
  const scope = JSON.stringify([target, hypothesis]);
  const first = useLab(scope),
    second = useLab(scope);
  const a = first.result?.rows[0],
    b = second.result?.rows[0];
  const status = agreement(a, b);
  if (!target?.trim() || !hypothesis?.trim()) return null;
  return (
    <details className="labs v12">
      <summary>
        Meaning preservation · optional text review{" "}
        <span className="reviewModels">Prism / GLM</span>
      </summary>
      <div className="labcols">
        <p>
          <strong>Reference</strong>
          <br />
          {target}
        </p>
        <p>
          <strong>Transcript</strong>
          <br />
          {hypothesis}
        </p>
      </div>
      <p>
        Advisory only. Each approved model receives the selected reference and
        transcript independently. No audio, earlier verdict or history.
        Agreement is not ground truth. Local warnings and WER/CER stay
        unchanged.
      </p>
      <div className="labcols">
        {[first, second].map((lab, i) => (
          <div key={i}>
            <Consent
              label={i ? "Approve GLM second opinion" : "Approve Prism review"}
              lab={lab}
              ready={ready}
              disabled={first.busy || second.busy}
              text={
                i
                  ? "Token Factory · glm5.3-flash · 1 text request · ₹13.50/M input and ₹45/M output, up to 512 output tokens"
                  : "Sarvam Prism · 1 text request · ₹4/M input tokens"
              }
              go={() =>
                lab.send({
                  action: i ? "second" : "meaning",
                  target,
                  hypothesis,
                })
              }
            />
          </div>
        ))}
      </div>
      {(a || b) && (
        <>
          <p
            role="status"
            className={status.startsWith("Disagreement") ? "caution" : "info"}
          >
            {status}
          </p>
          <div className="scroll">
            <table aria-label="Independent advisory verdicts">
              <thead>
                <tr>
                  <th>Check</th>
                  <th>Prism · option probability</th>
                  <th>GLM-5.3 Flash</th>
                </tr>
              </thead>
              <tbody>
                {aspects.map((k) => (
                  <tr
                    key={k}
                    className={verdictDiffers(a, b, k) ? "verdictDiff" : ""}
                  >
                    <th scope="row">
                      {k}
                      {verdictDiffers(a, b, k) && <span>Disagree</span>}
                    </th>
                    <td>
                      {a?.labels
                        ? a.labels[k] +
                          " · " +
                          pct(a.probabilities[k][a.labels[k]])
                        : "Unavailable"}
                    </td>
                    <td>{b?.labels?.[k] || "Unavailable"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </details>
  );
}
function Cleanup({ ready, file, c, start, end }: any) {
  const [target, setTarget] = useState(""),
    [opened, show] = useState(false);
  const lab = useLab(
    JSON.stringify([target, c.language, c.source, start, end, c.critical]),
  );
  const d = lab.result?.rows[0];
  const valid = ["hi-IN", "mr-IN", "en-IN"].includes(c.language);
  return (
    <details className="v12" onToggle={(e) => show(e.currentTarget.open)}>
      <summary>Dictate · raw vs cleaned</summary>
      {opened && (
        <>
          <p>
            Compare one recording before and after finishing. Cleaner text may
            change facts. A lower error rate against a written target does not
            prove better recognition.
          </p>
          <label>
            Optional independent reference
            <textarea
              maxLength={3000}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
          {(!file || !valid) && (
            <p>Select Hindi or Marathi and load a clip up to 30 seconds.</p>
          )}
          <Consent
            ready={ready && c.source === "Live"}
            disabled={!file || !valid}
            label="Approve Dictate comparison"
            lab={lab}
            text="1 Dictate call · audio and language only to Sarvam · ₹0.50/min, up to ₹0.25 per attempt. Reference stays on the app server for scoring"
            go={() =>
              lab.send(
                {
                  action: "cleanup",
                  language: c.language,
                  start,
                  end,
                  target,
                  entities: (c.critical || "").slice(0, 180),
                },
                file,
              )
            }
          />
          {d?.raw && (
            <>
              <small>{d.model}</small>
              <div className="labcols">
                {["raw", "clean"].map((key, i) => (
                  <article key={key}>
                    <h3>{i ? "Cleaned" : "Raw"}</h3>
                    <p>
                      {d[key] ?? "Finishing unavailable · degraded response"}
                    </p>
                    {d.scores?.[i] && (
                      <p>
                        Against independent reference ·{" "}
                        {rateLine(d.scores[i], "strict")} ·{" "}
                        {rateLine(d.scores[i], "normalized")}
                      </p>
                    )}
                  </article>
                ))}
              </div>
              {d.changes && (
                <>
                  <h3>Cleanup edits</h3>
                  <p>
                    Below, raw text is the comparison reference only. Check
                    changes to numbers, dates, names and negation.
                  </p>
                  <Pair row={d.changes} />
                </>
              )}
            </>
          )}
        </>
      )}
    </details>
  );
}
export function Compare({
  ready,
  ask,
  file,
  c,
  start,
  end,
  duration,
  rate,
}: any) {
  const [open, O] = useState(false),
    [translate, T] = useState(false),
    [refs, R] = useState<Obj>({
      transcribe: "",
      codemix: "",
      translit: "",
      translate: "",
    }),
    [selected, S] = useState(["transcribe", "codemix"]),
    [entities, E] = useState(""),
    lab = useLab(
      JSON.stringify([
        translate,
        refs,
        selected,
        entities,
        c.language,
        c.model,
        c.mode,
        c.source,
        start,
        end,
      ]),
    );
  const modes = translate ? ["translate"] : selected;
  return (
    <>
      <details className="labs" onToggle={(e) => O(e.currentTarget.open)}>
        <summary>Compare outputs · Saaras modes or Mayura translation</summary>
        {open && (
          <>
            <article>
              <div className="row">
                {["Transcription modes", "English translations"].map((k, i) => (
                  <button
                    key={k}
                    className={translate === !!i ? "active" : ""}
                    onClick={() => {
                      T(!!i);
                      lab.reset();
                    }}
                    disabled={lab.busy}
                  >
                    {k}
                  </button>
                ))}
              </div>
              <p>
                {translate
                  ? "A · Saaras v4 direct translation. B · native transcript followed by Mayura."
                  : "Compare selected Saaras v4 modes on the same clip. Apply any trim first."}{" "}
                Leave references blank for unscored output.
              </p>
              {!translate && (
                <div className="row">
                  {Object.keys(hints).map((k) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={selected.includes(k)}
                        onChange={() =>
                          S(
                            selected.includes(k)
                              ? selected.filter((x) => x !== k)
                              : [...selected, k],
                          )
                        }
                      />
                      {
                        (
                          {
                            transcribe: "Transcribe",
                            codemix: "Code-mix",
                            translit: "Transliterate",
                            translate: "Translate",
                          } as Obj
                        )[k]
                      }
                    </label>
                  ))}
                </div>
              )}
              {modes.map((k) => (
                <label key={k}>
                  {hints[k]}
                  <textarea
                    maxLength={1000}
                    value={refs[k]}
                    onChange={(e) => R({ ...refs, [k]: e.target.value })}
                  />
                </label>
              ))}
              <label>
                Names, identifiers or critical phrases · comma separated
                <input
                  value={entities}
                  maxLength={180}
                  onChange={(e) => E(e.target.value)}
                />
              </label>
              {translate ? (
                <TranslationEvidence />
              ) : (
                <p>
                  Check edits and phrase counts against the selected references.
                  Do not rank WER across different scripts or targets.
                </p>
              )}
              {(!file || !["hi-IN", "mr-IN"].includes(c.language)) && (
                <p>Load audio and select Hindi or Marathi to compare.</p>
              )}
              <Consent
                lab={lab}
                ready={ready && c.source === "Live"}
                disabled={
                  !file ||
                  !["hi-IN", "mr-IN"].includes(c.language) ||
                  (!translate && modes.length < 2)
                }
                text={
                  (translate ? 3 : modes.length) +
                  " planned calls · audio" +
                  (translate ? " and native transcript" : "") +
                  (translate
                    ? " · estimated by duration and translated characters"
                    : " · estimated " +
                      money((modes.length * (duration || 0) * rate) / 60) +
                      " before retries")
                }
                go={() =>
                  lab.send(
                    {
                      action: translate ? "translate" : "compare",
                      language: c.language,
                      start,
                      end,
                      entities,
                      refs: Object.fromEntries(modes.map((k) => [k, refs[k]])),
                    },
                    file,
                  )
                }
              />
            </article>
            <TranslationRows
              rows={lab.result?.rows}
              ask={ask}
              language={c.language}
              cost={lab.result?.estimate}
            />
            <Saved kind="translation" ask={ask} />
          </>
        )}
      </details>
      <Cleanup {...{ ready, file, c, start, end }} />
    </>
  );
}

export function evidence(row: Obj = {}, m?: Obj, details: Obj = {}) {
  // A public catalogue ID resolves to the immutable bundled record on the server.
  if (details.case) return { case: details.case, wer: row.strict?.wer };
  const risks = row.semanticCoverage === "unsupported" ? undefined : row.risks;
  const checks = risks?.map((r: Obj) => {
    const k = r.label || r.kind || "";
    if (/negation/.test(k)) return "negation";
    if (/temporal|date|time/.test(k)) return "time";
    if (/command/.test(k)) return "command";
    return ["currency", "number", "amount", "identifier", "quantity"].includes(
      k,
    )
      ? k
      : "other";
  });
  const s = row.strict,
    match = row.matches?.strict;
  return {
    wer: s?.wer,
    cer: s?.cer,
    normalized: row.normalized?.wer,
    enhanced: row.enhanced?.wer,
    experimental: row.diagnostic?.score?.wer,
    words: s?.words,
    sub: s?.replace,
    ins: s?.insert,
    deleted: s?.delete,
    wordMatch: match?.wordRate,
    charMatch: match?.characterRate,
    flags: risks?.length ?? row.riskCount,
    checks: checks ? [...new Set(checks)] : undefined,
    amount: checks?.some((k: string) => ["amount", "currency"].includes(k)),
    mismatch: row.scriptMismatch,
    rms: m?.rms,
    peak: m?.peak,
    duration: m?.duration ?? m?.seconds,
    clip: m?.clip,
    quiet:
      m?.silence ??
      (m?.duration && m.silences
        ? m.silences.reduce((v: number, [a, b]: number[]) => v + b - a, 0) /
          m.duration
        : undefined),
    full: m?.fullScale,
    near: m?.nearScale,
    latency: row.latency,
    rtf: row.rtf,
    ...details,
  };
}
export function Companion({ context, ready, clear }: any) {
  const [selected, select] = useState("");
  const [follow, setFollow] = useState(false);
  const { items } = useCases();
  const [routingOnly, setRoutingOnly] = useState(false);
  const saved = selected || context?.evidence?.case || "";
  const scope = routingOnly ? "" : saved;
  const archive = scope.startsWith("SEM");
  const options = Array.from(
    { length: 20 },
    (_, i) => "SEM" + String(i + 1).padStart(2, "0"),
  );
  const [lang, L] = useState("en-IN"),
    [text, T] = useState(""),
    [messages, M] = useState<Obj[]>([]),
    [rec, R] = useState(false),
    [notice, N] = useState(""),
    lab = useLab(),
    active = useRef(false),
    pending = useRef(false),
    recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);
  const last = messages.at(-1);
  const prior =
    last && last.scope === scope && last.plan?.finding !== "insufficient"
      ? last.plan
      : undefined;
  async function ask() {
    const result = await lab.send({
      action: "ask",
      text,
      language: lang,
      evidence: selected
        ? archive
          ? {}
          : { case: saved }
        : context?.evidence || {},
      ...(scope
        ? {
            verify_scope: true,
            analysis: {
              id: scope,
              ...(follow && prior
                ? { previous_id: scope, previous: prior }
                : {}),
            },
          }
        : {}),
    });
    if (result?.rows[0]?.text) {
      M((m) => [
        ...m.slice(-3),
        {
          q: text,
          a: result.rows[0].text,
          language: lang,
          scope,
          plan: result.rows[0].plan,
          fallback: result.rows[0].fallback,
          guarded: result.rows[0].guarded,
        },
      ]);
      T("");
      setFollow(false);
    }
  }
  async function mic() {
    if (recorder.current) {
      if (recorder.current.state === "recording") recorder.current.stop();
      return;
    }
    if (pending.current) return;
    pending.current = true;
    R(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      let r: MediaRecorder;
      try {
        r = new MediaRecorder(stream);
      } catch {
        stream.getTracks().forEach((t) => t.stop());
        throw Error();
      }
      recorder.current = r;
      const parts: Blob[] = [];
      r.onerror = () => {
        r.onstop = null;
        stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        R(false);
        N("Recording failed. No audio submitted.");
      };
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recorder.current = null;
        R(false);
        if (!active.current || !parts.some((p) => p.size)) {
          if (active.current) N("No audio captured.");
          return;
        }
        const result = await lab.send(
          { action: "dictate", language: lang },
          new Blob(parts, { type: r.mimeType }),
        );
        if (result?.rows[0]?.text) T(result.rows[0].text.slice(0, 350));
      };
      r.start();
      R(true);
      N("");
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 20000);
    } catch {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
      recorder.current = null;
      R(false);
      N("Microphone unavailable. Type a question instead.");
    } finally {
      pending.current = false;
    }
  }
  const prompts = [
    "Why is strict WER high?",
    "Did the amount change?",
    "Is this a script mismatch?",
    "When did noise degrade recognition?",
    "What does RMS measure?",
    "Compare the translations",
    "What should I test next?",
  ];
  return (
    <div className="labs">
      <article>
        <small>EXPERIMENTAL · SARVAM 105B</small>
        <h3>{selected || context?.title || "Choose a report for context"}</h3>
        <label>
          Analysis evidence
          <select
            value={selected}
            disabled={lab.busy || rec}
            onChange={(ev) => {
              select(ev.target.value);
              setRoutingOnly(false);
              M([]);
              T("");
              setFollow(false);
              lab.reset();
              N("");
            }}
          >
            <option value="">
              {context?.title
                ? "Current selection · " + context.title
                : "General question · topic routing"}
            </option>
            <optgroup label="Saved findings and authored controls">
              {items
                .filter((x) => x.id !== context?.evidence?.case)
                .map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.id} · {x.title}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Archived Prism / GLM text reviews">
              {options.map((id, i) => (
                <option key={id} value={id}>
                  {id} · semantic case {i + 1}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        {saved && !saved.startsWith("SEM") && (
          <label>
            <input
              type="checkbox"
              checked={routingOnly}
              disabled={lab.busy || rec}
              onChange={(ev) => {
                setRoutingOnly(ev.target.checked);
                M([]);
                setFollow(false);
                lab.reset();
              }}
            />{" "}
            Use topic routing only · keep measurements local
          </label>
        )}
        <p>
          Each question stands alone unless you select a follow-up.
          {scope
            ? " The failure analyst compares saved evidence. VoiceBench checks its conclusions and supplies the figures. Suggested tests never run automatically."
            : " Sarvam 105B selects a topic. VoiceBench explains your selection locally."}{" "}
          No audio, reference text, transcript or earlier messages are attached.
        </p>
        {archive && (
          <p>
            Archived advisory labels only.{" "}
            <a
              href="https://github.com/divijkulkarni/VoiceBench-AI/blob/main/docs/V12-EVIDENCE.md#every-case"
              target="_blank"
              rel="noopener noreferrer"
            >
              See original pairs and reviewer decisions
            </a>
          </p>
        )}
        {!selected && context && (
          <details>
            <summary>Evidence used locally for this question</summary>
            <pre>{JSON.stringify(context.evidence, null, 2)}</pre>
          </details>
        )}
        {messages.map((m, i) => (
          <div className="labturn" key={i}>
            <strong>{m.q}</strong>
            {m.scope && (
              <small>
                {m.fallback
                  ? "Local fallback · " + m.fallback
                  : m.guarded
                    ? "Evidence limit · scope check"
                    : "105B analysis · locally validated"}
              </small>
            )}
            <p style={{ whiteSpace: "pre-line" }}>{m.a}</p>
            <button
              disabled={!ready || rec || lab.busy}
              onClick={async () => {
                const res = await lab.send({
                  action: "speak",
                  text: m.a,
                  language: m.language,
                  loop: false,
                });
                if (res?.rows[0]?.audio)
                  M((msgs) =>
                    msgs.map((x) =>
                      x === m ? { ...x, audio: res.rows[0].audio } : x,
                    ),
                  );
              }}
            >
              Approve paid playback · Bulbul
            </button>
            {m.audio && (
              <audio controls src={"data:audio/wav;base64," + m.audio} />
            )}
          </div>
        ))}
        <div className="row">
          {(archive
            ? [
                "Where do Prism and GLM disagree?",
                "What should I check next?",
                "Does this prove correctness?",
              ]
            : scope
              ? [
                  "Explain the observed failure pattern.",
                  "Interpret WER, CER and edit counts.",
                  "What should I test next?",
                  "What remains uncertain?",
                ]
              : prompts
          ).map((s) => (
            <button key={s} onClick={() => T(s)}>
              {s}
            </button>
          ))}
        </div>
        <Select
          label="Answer and microphone language"
          values={languages}
          value={lang}
          set={(v: string) => {
            if (!rec && !lab.busy) L(v);
          }}
        />
        <label>
          Benchmark question
          <textarea
            value={text}
            maxLength={350}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <div className="row">
          <button disabled={!ready || lab.busy} onClick={mic}>
            {rec
              ? "Stop and transcribe"
              : "Approve microphone · paid Saaras upload after 20 s or stop"}
          </button>
          <button
            disabled={rec || lab.busy}
            onClick={() => {
              M([]);
              T("");
              clear();
              select("");
              setRoutingOnly(false);
              setFollow(false);
              lab.reset();
              N("");
            }}
          >
            Reset conversation
          </button>
        </div>
        {notice}
        {prior && (
          <label>
            <input
              type="checkbox"
              disabled={lab.busy || rec}
              checked={follow}
              onChange={(e) => setFollow(e.target.checked)}
            />{" "}
            Follow up on {scope} · share last finding, basis, suggested test and
            focus only
          </label>
        )}
        <Consent
          lab={lab}
          ready={ready}
          disabled={rec || !text.trim()}
          text={
            scope
              ? "Send question, answer language, " +
                scope +
                " and " +
                (archive
                  ? "archived Prism/GLM verdicts"
                  : "saved scores, edit counts, risk flags and available noise levels") +
                (follow && prior ? ", plus the last analysis codes" : "") +
                " to Sarvam 105B for one analysis and, when needed, to Sarvam Prism for one paid evidence check"
              : "Send this question, language and source type to Sarvam for topic selection"
          }
          go={ask}
        />
      </article>
      <Saved kind="assistant" />
    </div>
  );
}

export function Saved(props: any) {
  const [open, O] = useState(false);
  return (
    <details onToggle={(e) => O(e.currentTarget.open)}>
      <summary>Saved demonstration · no API calls</summary>
      {open && <SavedCases {...props} />}
    </details>
  );
}
function SavedCases({ kind, ask }: any) {
  const { items, error } = useCases();
  const cases = items.filter((x) =>
    kind === "assistant" ? !!x.assistant : x.kind === kind,
  );
  return (
    <>
      {!cases.length && (
        <p>{error ? "Demo unavailable" : "Loading saved evidence…"}</p>
      )}
      {cases.map((x) => (
        <article key={x.id}>
          <small>
            {kind === "assistant"
              ? "Saved Companion answer · local template after topic routing"
              : x.origin}
          </small>
          {kind !== "assistant" && x.usage && (
            <details>
              <summary>Recorded API usage</summary>
              <p>{JSON.stringify(x.usage)}</p>
            </details>
          )}
          <h3>{x.title}</h3>
          {kind === "assistant" ? (
            <>
              <p>Explain the difference between WER and CER.</p>
              <p>{x.assistant}</p>
              <p>
                The final topic may reflect a local override. The original model
                label was not recorded.
              </p>
            </>
          ) : (
            <>
              {x.measurements && <Signal data={x} />}
              {x.kind === "translation" && <TranslationEvidence saved />}
              <Pair row={x.row} />
              {x.extra?.map((r: Obj, i: number) => (
                <div key={i}>
                  <h4>{r.label}</h4>
                  <Pair row={r} />
                </div>
              ))}
              <p>{x.why}</p>
              {ask && (
                <button
                  onClick={() =>
                    ask(x.row, x.id + " · " + x.title, undefined, {
                      case: x.id,
                    })
                  }
                >
                  Explain in Companion
                </button>
              )}
            </>
          )}
        </article>
      ))}
    </>
  );
}
export function Trends({
  rows,
  mode,
  metric,
  config,
  preview,
  ask,
  current,
  report,
  comparison,
}: any) {
  const [points, setPoints] = useState(10),
    [threshold, setLimit] = useState(
      Number(((config.limit ?? 0.25) * 100).toFixed(10)),
    ),
    [critical, setCritical] = useState(false),
    [clip, C] = useState(""),
    [loading, L] = useState(""),
    [err, E] = useState("");
  const serial = useRef(0);
  useEffect(
    () => () => {
      if (clip) URL.revokeObjectURL(clip);
    },
    [clip],
  );
  useEffect(
    () => () => {
      serial.current++;
    },
    [],
  );
  const data: Obj[] = rows
    .filter((r: Obj) => r.label === "Clean" || r.label?.endsWith(" dB"))
    .map((r: Obj) => ({
      label: r.label,
      value: r[mode]?.[metric],
      flags:
        r.semanticCoverage === "unsupported"
          ? null
          : (r.risks?.length ?? r.riskCount),
    }));
  const clean = data.find((x) => x.label === "Clean")?.value,
    ok = Number.isFinite;
  const valid = data.filter((x) => ok(x.value)),
    missing =
      data.length !== valid.length ||
      !ok(clean) ||
      config.levels?.some(
        (l: string) => l.endsWith(" dB") && !data.some((x) => x.label === l),
      ) ||
      (critical && data.some((x) => x.flags == null));
  const worse = valid.find(
    (x) =>
      ok(clean) &&
      x.label !== "Clean" &&
      100 * (x.value - clean) >= points - 1e-9,
  );
  const failed = data.find(
    (x) =>
      (ok(x.value) && 100 * x.value > threshold + 1e-10) ||
      (critical && x.flags > 0),
  );
  const series = [
    "Clean",
    ...(config.levels || []).filter((k: string) => k.endsWith(" dB")),
  ].map((label: string) => data.find((x) => x.label === label) ?? { label });
  const changes = valid.slice(1).map((x, i) => x.value - valid[i].value);
  async function play(label: string) {
    const token = ++serial.current;
    L(label);
    E("");
    C("");
    try {
      const b = await preview(label);
      if (serial.current === token) C(URL.createObjectURL(b));
    } catch {
      if (serial.current === token) E("Condition unavailable.");
    } finally {
      if (serial.current === token) L("");
    }
  }
  return (
    <section className="labs">
      {ask && current && (
        <button
          onClick={() =>
            ask(
              current,
              [
                report.replay ? "History" : "Results",
                config.model,
                config.mode,
                current.label,
              ]
                .filter(Boolean)
                .join(" · "),
              current.label === "Clean" && config.source === "Live"
                ? report.meta
                : undefined,
              {
                source:
                  config.source === "Sample"
                    ? report.replay
                      ? "sample history"
                      : "sample"
                    : report.replay
                      ? "history"
                      : "live",
                language: config.language,
                model: config.model,
                mode: config.mode,
                condition: current.label,
                profile: mode,
                metric,
                series: series.length > 1 ? series : undefined,
                critical,
                limit: threshold / 100,
                rise: points / 100,
                cost: config.source === "Live" ? report.estimated : undefined,
                ...comparison,
              },
            )
          }
        >
          Explain selected condition in Companion
        </button>
      )}
      {rows.length > 1 && (
        <details>
          <summary>Stress findings · compare with Clean</summary>
          <p>
            Exploratory {mode} {metric.toUpperCase()} rules for Clean and SNR
            steps. Saved results do not change.
          </p>
          <div className="labcols">
            <label>
              Meaningful rise · percentage points
              <input
                type="number"
                min="1"
                max="1000"
                value={points}
                onChange={(e) =>
                  setPoints(Math.max(1, Math.min(1000, +e.target.value)))
                }
              />
            </label>
            <label>
              Fail above (%)
              <input
                type="number"
                min="0"
                max="1000"
                step="any"
                value={threshold}
                onChange={(e) =>
                  setLimit(Math.max(0, Math.min(1000, +e.target.value)))
                }
              />
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={critical}
              onChange={(e) => setCritical(e.target.checked)}
            />{" "}
            Also fail on any review flag
          </label>
          <p className="info">
            {failed
              ? "First observed failure · " +
                failed.label +
                (missing
                  ? ". Incomplete evidence. Some conditions could not be assessed."
                  : "")
              : missing
                ? "Incomplete evidence. No complete verdict."
                : "No failure observed within the tested range."}{" "}
            {worse
              ? "First meaningful rise · " + worse.label
              : valid.length > 1 && ok(clean)
                ? "No configured rise in scored steps."
                : ""}{" "}
            {changes.some((x) => x > 0) && changes.some((x) => x < 0)
              ? "Non-monotonic results."
              : changes.some((x) => x < 0)
                ? "Error decreased at a noisier step."
                : ""}{" "}
            No exact threshold inferred.
          </p>
          {data.map((x) => (
            <div className="trend" key={x.label}>
              <span>{x.label}</span>
              <meter
                aria-label={x.label + " review flags"}
                value={x.flags ?? 0}
                max={Math.max(1, ...data.map((d) => d.flags || 0))}
              />
              <span>
                {x.flags ?? "—"} flags · {pct(x.value)} ·{" "}
                {ok(clean) && ok(x.value)
                  ? ((x.value - clean) * 100).toFixed(1) + " pp"
                  : "—"}
              </span>
            </div>
          ))}
          {preview ? (
            <>
              <p>Regenerate the tested transformations from the current clip</p>
              <div className="row">
                {rows.map((r: Obj) => (
                  <button
                    key={r.label}
                    disabled={!!loading}
                    onClick={() => play(r.label)}
                  >
                    Listen · {r.label}
                  </button>
                ))}
              </div>
              {loading || err}
              {clip && <audio controls src={clip} />}
            </>
          ) : (
            <p>Original clip unavailable for playback.</p>
          )}
        </details>
      )}
    </section>
  );
}
