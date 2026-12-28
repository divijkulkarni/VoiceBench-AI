import {
  Signal,
  HeroEvidence,
  Findings,
  Voice,
  Companion,
  Compare,
  Saved,
  evidence,
} from "./Labs";
import { Telescope, Radio, MessagesSquare, ChevronDown } from "lucide-react";
import { Dataset } from "./Dataset";
import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  ArrowRight,
  Mic,
  Upload,
  Activity,
  FlaskConical,
  History,
  Settings2,
  Square,
  Pause,
  Play,
  Download,
  Trash2,
  Layers3,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import { Report, pct, save } from "./Report";
type Opt = Record<string, any>;
const initial: Opt = {
  name: "My benchmark",
  reference: "",
  language: "unknown",
  mode: "transcribe",
  model: "saaras:v4",
  terms: "",
  critical: "",
  levels: [],
  seed: 42,
  noise: "Pink",
  limit: 0.25,
  source: "Sample",
  retain: false,
  fillers: "",
  digits: true,
  punctuation: true,
  accent: "",
};
const quick = ["20 dB", "10 dB", "5 dB"];
async function api(
  path: string,
  init?: RequestInit,
  onHeaders?: (headers: Headers) => void,
) {
  const res = await fetch("/api/" + path, {
    ...init,
    signal: AbortSignal.timeout(path === "validation/study" ? 600000 : 60000),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.detail ||
        "Request failed. Check the local server.",
    );
  onHeaders?.(res.headers);
  return res.headers.get("content-type")?.includes("audio")
    ? res.blob()
    : res.json();
}
function upload(path: string, file: File | undefined, c: Opt, label = "Clean") {
  const body = new FormData();
  if (file) body.append("file", file);
  body.append("settings", JSON.stringify(c));
  body.append("label", label);
  return api(path, { method: "POST", body });
}
function wave(n: number) {
  return Array.from(
    { length: n },
    (_, i) =>
      0.08 +
      0.92 *
        Math.abs(Math.sin(i * 0.093) * Math.cos(i * 0.031)) *
        (0.24 + 0.76 * Math.abs(Math.cos(i * 7.19))),
  );
}
function Wave({
  data,
  pos = 0,
  onSeek,
}: {
  data: number[];
  pos?: number;
  onSeek?: (x: number) => void;
}) {
  return (
    <div
      className="wave"
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        onSeek?.((e.clientX - r.left) / r.width);
      }}
    >
      {data.map((v, i) => (
        <i
          key={i}
          style={{
            height: Math.max(3, v * 96) + "%",
            background: i / data.length < pos ? "#49e1ca" : undefined,
          }}
        />
      ))}
    </div>
  );
}
function Home({ go, demo }: any) {
  const [pos, set] = useState(0.48);
  return (
    <main>
      <section className="hero intro">
        <div>
          <small>
            <b /> SARVAM AI / SPEECH EVALUATION
          </small>
          <h1 tabIndex={-1}>
            Find where <br />
            speech AI <em>breaks.</em>
          </h1>
          <p>
            Test Hindi, Marathi and code-mixed speech. See which words changed,
            check meaning and retest one setting at a time.
          </p>
          <div className="row startActions">
            <button className="primary" onClick={() => go("Findings Lab")}>
              <Play />
              Explore Saved Demo
            </button>
            <button onClick={() => go("Studio")}>
              Run a Benchmark <ArrowRight />
            </button>
          </div>
          <span className="freeHint">
            No upload or API charge for the saved demo.
          </span>
        </div>
        <HeroEvidence />
      </section>
      <section className="homeTools" aria-label="Evaluation workflows">
        <div>
          <small>
            <Mic />
            01 / TEST
          </small>
          <h3>Compare transcripts</h3>
          <p>
            Inspect audio for clipping and quiet sections. Compare three Saaras
            modes, Mayura translation or Dictate cleanup.
          </p>
        </div>
        <div>
          <small>
            <SlidersHorizontal />
            02 / REVIEW
          </small>
          <h3>Check meaning</h3>
          <p>
            After a scored live run, review Prism and Token Factory (GLM)
            verdicts independently. Each review needs approval.
          </p>
        </div>
        <div>
          <small>
            <Layers3 />
            03 / RETEST
          </small>
          <h3>Verify a change</h3>
          <p>
            Follow a recommendation and compare one setting. Explore confidence
            intervals for 100 speakers in Findings Lab.
          </p>
        </div>
      </section>
      <div className="moreTools">
        <span>
          <strong>Voice Quality Lab</strong> · Bulbul synthesis
        </span>
        <span>
          <strong>Companion</strong> · Sarvam 105B failure analysis
        </span>
        <span>Find both under More</span>
      </div>
      <div className="illustration">
        <article className="scope">
          <div className="row split">
            <small>
              <Activity /> ILLUSTRATIVE SIGNAL
            </small>
            <button className="tag" onClick={demo}>
              Simulated example →
            </button>
          </div>
          <div className="plot">
            <Wave data={wave(110)} pos={pos} onSeek={set} />
            <div className="cursor" style={{ left: pos * 100 + "%" }} />
          </div>
          <input
            aria-label="Explore waveform"
            type="range"
            min="0"
            max="100"
            value={pos * 100}
            onChange={(e) => set(+e.target.value / 100)}
          />
          <div className="ticks">
            {["00:00", "00:02", "00:04", "00:06", "00:08"].map((t) => (
              <span key={t}>{t}</span>
            ))}
          </div>
          <div className="quote">
            {"Kal morning mujhe Pune se Mumbai ki ticket book karni hai"
              .split(" ")
              .map((w, i) => (
                <span
                  key={i}
                  className={
                    i === Math.min(10, Math.floor(pos * 11)) ? "highlight" : ""
                  }
                >
                  {w}{" "}
                </span>
              ))}
          </div>
        </article>
        <div>
          <h3>Try a simulated report</h3>
          <p>
            Explore a fixed Hinglish transcript and its word alignment. The
            signal is illustrative and uses no provider measurements.
          </p>
        </div>
      </div>
    </main>
  );
}

const formats: Record<string, [string, string, string]> = {
  transcribe: [
    "Native script",
    "For Hindi and Marathi native-script transcription, enter your reference transcript in Devanagari for a directly comparable evaluation.",
    "मुझे कल ऑफिस जाना है।  •  मला उद्या ऑफिसला जायचे आहे.",
  ],
  codemix: [
    "Mixed language",
    "Use Devanagari with English words where appropriate.",
    "मला उद्या office ला जायचे आहे.",
  ],
  translit: [
    "Romanized",
    "Write Hindi or Marathi using Latin letters.",
    "Mala udya office la jayche aahe.",
  ],
  translate: [
    "English translation",
    "Enter an English reference translation for manual review. Translation quality is unscored.",
    "I want to go to the office tomorrow.",
  ],
  verbatim: [
    "Verbatim",
    "Include fillers and repetitions in the expected script.",
    "मुझे, उम, कल ऑफिस जाना है।",
  ],
};
function Guidance({ text, mode }: { text: string; mode: string }) {
  const deva = /[\u0904-\u0939\u0958-\u0961]/u.test(text),
    latin = /[a-z]/i.test(text);
  const expected = deva
    ? latin
      ? "codemix"
      : "transcribe"
    : latin
      ? "translit"
      : "";
  const warn =
    expected &&
    mode !== "verbatim" &&
    (mode === "translate" ? deva : mode !== expected);
  return (
    <div className="guide" aria-live="polite">
      <p>{formats[mode][1]}</p>
      <div>Example · {formats[mode][2]}</div>
      {warn && (
        <p className="caution">
          Check the reference format.{" "}
          {mode === "translate"
            ? "Use English for translation review."
            : "Different writing systems can inflate strict WER and CER even when speech is correct."}{" "}
          For this script, consider <strong>{expected}</strong>. You can
          continue with your selection.
        </p>
      )}
    </div>
  );
}
function AudioNotes({ meta: m }: { meta: Opt }) {
  const warnings = [
    m.seconds < 0.5 && "Recording may be too short for reliable evaluation.",
    m.silence > 0.8 && "Excessive silence detected.",
    m.rms < 0.01 && "Recording volume is too low.",
    m.possibleClipping && "Possible clipping. Review highlighted peaks.",
  ].filter(Boolean);
  return (
    <div role="status">
      {warnings.length > 0 && <p className="caution">{warnings.join(" ")}</p>}
      <details>
        <summary>Audio details</summary>
        {[
          m.format,
          m.rate && m.rate + " Hz",
          m.channels && m.channels + " ch",
          "RMS " + m.rms.toFixed(3),
          "Peak " + m.peak.toFixed(3),
          pct(m.silence) + " silence",
          pct(m.clip) + " at or above 99.9% of full scale",
        ]
          .filter(Boolean)
          .join(" · ")}
      </details>
    </div>
  );
}
const researchHost = ["localhost", "127.0.0.1", "[::1]"].includes(
  location.hostname,
);
function App() {
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const moreButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!more) return;
    function close(e: PointerEvent) {
      if (!moreRef.current?.contains(e.target as Node)) setMore(false);
    }
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [more]);
  const [start, Start] = useState(0),
    [end, End] = useState(0);
  const [context, Context] = useState<Opt>();
  const [cfg, C] = useState<Opt>(),
    [page, P] = useState(
      researchHost && location.hash === "#research" ? "Datasets" : "Home",
    ),
    [c, set] = useState(initial),
    [file, F] = useState<File>(),
    [url, U] = useState(""),
    [meta, M] = useState<Opt>(),
    [data, D] = useState(wave(160)),
    [pos, X] = useState(0),
    [err, E] = useState(""),
    [busy, B] = useState(false),
    [job, J] = useState<Opt>(),
    [historyPending, pendingHistory] = useState(false),
    [history, H] = useState<Opt[]>([]),
    [skippedHistory, setSkippedHistory] = useState(0),
    [search, S] = useState(""),
    [record, R] = useState(""),
    [variable, declareChange] = useState(""),
    [trial, setTrial] = useState<Opt>(),
    [timer, T] = useState(0),
    [preview, V] = useState(""),
    [baseline, A] = useState<Opt>(),
    [allowReview, allow] = useState(true);
  const previewToken = useRef(0);
  useEffect(() => {
    previewToken.current++;
    V("");
  }, [file, c.noise, c.seed, c.levels, page]);
  const audio = useRef<HTMLAudioElement>(null),
    rec = useRef<MediaRecorder | null>(null),
    input = useRef<HTMLInputElement>(null);
  const patch = (v: Opt) => set((old) => ({ ...old, ...v }));
  const fail = (e: any) => E(e.message || "Unable to complete request.");
  const go = (p: string) => {
    if (p !== "VoiceBench Companion") Context(undefined);
    if (location.hash === "#research" && p !== "Datasets")
      window.history.replaceState(
        null,
        "",
        location.pathname + location.search,
      );
    setMore(false);
    P(p);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>("main [data-page-title],main h1")
        ?.focus({ preventScroll: true }),
    );
    E("");
    window.scrollTo(0, 0);
    if (p === "History") {
      H([]);
      pendingHistory(true);
      setSkippedHistory(0);
      api("runs", undefined, (h) =>
        setSkippedHistory(Number(h.get("X-History-Skipped"))),
      )
        .then(H)
        .catch(fail)
        .finally(() => pendingHistory(false));
    }
  };
  useEffect(() => {
    api("config")
      .then((config) => {
        C(config);
        if (config.configured) patch({ source: "Live" });
      })
      .catch(fail);
    const release = () =>
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    window.addEventListener("pagehide", release);
    return () => {
      window.removeEventListener("pagehide", release);
      release();
    };
  }, []);
  useEffect(() => {
    function internal() {
      if (researchHost && location.hash === "#research" && !busy && !record)
        go("Datasets");
    }
    window.addEventListener("hashchange", internal);
    return () => window.removeEventListener("hashchange", internal);
  }, [busy, record]);
  useEffect(() => () => URL.revokeObjectURL(url), [url]);
  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);
  useEffect(() => {
    if (record === "recording") {
      const i = setInterval(() => T((t) => t + 1), 1000);
      return () => clearInterval(i);
    }
  }, [record]);
  useEffect(() => {
    if (timer >= 29 && record === "recording") rec.current?.stop();
  }, [timer]);
  async function load(f: File) {
    // Clear inherited demo text before inspection. Preserve edits made during decoding.
    if (job?.id === "example" && c.reference === cfg?.fixture)
      patch({ reference: "", critical: "", name: "My benchmark" });
    E("");
    M(undefined);
    F(undefined);
    V("");
    U("");
    B(true);
    X(0);
    try {
      if (f.size > 12000000) throw Error("Choose audio up to 12 MB.");
      const m = await upload("inspect", f, {});
      A(undefined);
      F(f);
      J(undefined);
      M(m);
      Start(0);
      End(m.seconds);
      U(URL.createObjectURL(f));
      const ctx = new AudioContext();
      try {
        const b = await ctx.decodeAudioData(await f.arrayBuffer());
        const a = b.getChannelData(0),
          n = Math.floor(a.length / 180);
        D(
          Array.from(
            { length: 180 },
            (_, i) =>
              a
                .subarray(i * n, (i + 1) * n)
                .reduce((v, w) => Math.max(v, Math.abs(w)), 0) /
              Math.max(0.01, m.peak),
          ),
        );
      } catch {
        D([]);
      } finally {
        ctx.close();
      }
    } catch (e) {
      fail(e);
    } finally {
      B(false);
    }
  }
  async function mic() {
    let stream: MediaStream | undefined;
    try {
      B(true);
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      r.onerror = () => {
        r.onstop = null;
        B(false);
        stream?.getTracks().forEach((t) => t.stop());
        R("");
        E("Recording failed. Check the audio device.");
      };
      rec.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        r.stream.getTracks().forEach((t) => t.stop());
        R("");
        load(
          new File(
            chunks,
            "Microphone." + (r.mimeType.includes("mp4") ? "m4a" : "webm"),
            { type: r.mimeType },
          ),
        );
      };
      r.start();
      B(false);
      R("recording");
      T(0);
      E("");
    } catch {
      B(false);
      stream?.getTracks().forEach((t) => t.stop());
      E(
        "Microphone unavailable. Allow microphone access on localhost or upload a file.",
      );
    }
  }
  const paired =
    baseline && !baseline.replay && file && baseline.config.source === c.source;
  const levels = page === "Stress Lab" ? c.levels : [];
  const seconds =
    (meta?.seconds || 0) *
    (1 +
      levels.reduce(
        (s: number, l: string) => s + (l.endsWith("x") ? 1 / parseFloat(l) : 1),
        0,
      ));
  const estimate = (seconds * (cfg?.rate || 0)) / 60;
  const overBudget = cfg?.budget != null && estimate > cfg.budget;
  const overCap = cfg?.cap != null && levels.length + 1 > cfg.cap;
  async function run(f: File | undefined, opts: Opt) {
    B(true);
    E("");
    J(undefined);
    try {
      const { id } = await upload("runs", f, opts);
      setTrial(
        paired && variable ? { id, variable, baseId: baseline.id } : undefined,
      );
      go("Results");
      for (;;) {
        const result = await api("runs/" + id);
        J(result);
        if (!["running", "queued"].includes(result.state)) break;
        await new Promise((r) => setTimeout(r, 400));
      }
    } catch (e) {
      J(undefined);
      go("History");
      fail(e);
    } finally {
      B(false);
    }
  }
  function demo() {
    A(undefined);
    const opts = {
      ...initial,
      reference: cfg!.fixture,
      critical: "Pune,Mumbai,fifteen hundred",
      levels: quick,
      name: "Hinglish • illustrative",
    };
    set({
      ...opts,
      language: c.language,
      mode: c.mode,
      model: c.model,
      retain: c.retain,
      digits: c.digits,
      punctuation: c.punctuation,
      fillers: c.fillers,
    });
    F(undefined);
    M(undefined);
    U("");
    B(true);
    api("demo")
      .then((j) => {
        J(j);
        go("Results");
      })
      .catch(fail)
      .finally(() => B(false));
  }
  if (!cfg)
    return (
      <main>
        <h2>VoiceBench AI</h2>
        {err ? (
          <p role="alert">{err}</p>
        ) : (
          <p role="status">Connecting to the local server…</p>
        )}
      </main>
    );
  const field = (k: string, title: string, options?: string[]) => (
    <label>
      {title}
      {options ? (
        <select value={c[k]} onChange={(e) => patch({ [k]: e.target.value })}>
          {options.map((x) => (
            <option key={x} value={x}>
              {k === "source"
                ? x === "Live"
                  ? "Live Sarvam"
                  : "Simulated text"
                : x === "unknown"
                  ? "Auto detect"
                  : x === "hi-IN"
                    ? "Hindi · hi-IN"
                    : x === "mr-IN"
                      ? "Marathi · mr-IN"
                      : x}
            </option>
          ))}
        </select>
      ) : (
        <input value={c[k]} onChange={(e) => patch({ [k]: e.target.value })} />
      )}
    </label>
  );
  const ask = (row: Opt, title: string, m?: Opt, details?: Opt) => {
    Context({ title, evidence: evidence(row, m, details) });
    go("VoiceBench Companion");
  };
  const ready = !!(cfg.localStudy && cfg.configured);
  const live = c.source === "Live";
  const languageOptions = ["hi-IN", "mr-IN", "unknown"];
  if (!languageOptions.includes(c.language)) languageOptions.push(c.language);
  const sections: Record<string, string> = {
    Studio: "Evaluate Speech",
    Datasets: "Research tools",
    Results: "Benchmark Results",
  };
  const primary = [
    ["Studio", Mic],
    ["Stress Lab", FlaskConical],
    ["Findings Lab", Telescope],
    ["Results", Activity],
  ];
  const secondary = [
    ["Voice Quality Lab", Radio],
    ["VoiceBench Companion", MessagesSquare],
    ["History", History],
    ["Settings", Settings2],
  ];
  const navButton = ([p, Icon]: any) => (
    <button
      key={p}
      aria-current={page === p ? "page" : undefined}
      className={page === p ? "active" : ""}
      disabled={busy || !!record}
      onClick={() => {
        if (p === "Stress Lab" && !c.levels.length) patch({ levels: quick });
        go(p);
      }}
    >
      <Icon />
      {p === "Results" ? "Results" : (sections[p] ?? p)}
    </button>
  );
  const sourceLabel = () => {
    switch (page) {
      case "Home":
        return "Free to explore";
      case "Findings Lab":
        return "Saved demo";
      case "Voice Quality Lab":
      case "VoiceBench Companion":
        return ready ? "Live on approval" : "Saved demo";
      case "Studio":
      case "Stress Lab":
        return live ? "Live Sarvam" : "Simulated text";
      case "Results":
        if (job?.replay) return "Saved replay";
        if (job?.config.source === "Sample") return "Simulated text";
        if (job?.config.source === "Live") return "Sarvam results";
        if (busy && live) return "Live Sarvam";
    }
    return "Local review";
  };
  return (
    <>
      <header>
        <nav aria-label="Main">
          <button
            className="brand"
            disabled={busy || !!record}
            onClick={() => go("Home")}
          >
            <img src="/voicebench.svg" width="34" height="34" alt="" />
            VoiceBench <em>AI</em>
          </button>
          {primary.map(navButton)}
          <div
            className="moreNav"
            ref={moreRef}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node))
                setMore(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setMore(false);
                moreButton.current?.focus();
              }
            }}
          >
            <button
              type="button"
              className={
                "moreToggle" +
                (secondary.some(([name]) => name === page) ? " active" : "")
              }
              ref={moreButton}
              disabled={busy || !!record}
              aria-expanded={more}
              aria-controls="other-pages"
              onClick={() => setMore(!more)}
            >
              More <ChevronDown />
            </button>
            <div id="other-pages" hidden={!more}>
              {secondary.map(navButton)}
            </div>
          </div>
          <small className="tag">{sourceLabel()}</small>
        </nav>
      </header>
      {cfg.limitsValid === false && (
        <div role="alert">
          Live disabled. Check rates, budget and timeout in .env.
        </div>
      )}
      {err && <div role="alert">{err}</div>}
      {page === "Home" ? (
        busy ? (
          <p role="status">Loading simulated example…</p>
        ) : (
          <Home go={go} demo={demo} />
        )
      ) : (
        <main>
          <div className="row split">
            <h2 data-page-title tabIndex={-1}>
              {sections[page] ?? page}
            </h2>
            {["Studio", "Stress Lab"].includes(page) && (
              <div className="runMode">
                {field("source", "Run mode", ["Live", "Sample"])}
              </div>
            )}
            {page === "Results" &&
              job &&
              !busy &&
              !job.replay &&
              !job.dataset &&
              (file ||
                (job.config.source === "Sample" && job.id !== "example")) && (
                <button
                  className="primary"
                  onClick={() => {
                    declareChange("");
                    if (!job.replay && job.id !== "example") {
                      A(job);
                      if (job.config.source === "Live" && file)
                        set({ ...job.config });
                    }
                    go(job.config.levels.length ? "Stress Lab" : "Studio");
                  }}
                >
                  Improve & retest <ArrowRight />
                </button>
              )}
          </div>
          {page === "Findings Lab" && <Findings ask={ask} />}
          {page === "Voice Quality Lab" && <Voice ask={ask} ready={ready} />}
          {page === "VoiceBench Companion" && (
            <Companion
              context={context}
              clear={() => Context(undefined)}
              ready={ready}
            />
          )}
          {page === "Results" && busy && !job && (
            <p role="status">Preparing results…</p>
          )}
          {page === "Results" && !job && !busy && (
            <article>
              <h3>No benchmark loaded</h3>
              <p>
                Explore saved observations in Findings Lab, evaluate a clip or
                reopen a run from More → History.
              </p>
              <div className="row">
                <button className="primary" onClick={() => go("Findings Lab")}>
                  Explore Saved Demo
                </button>
                <button onClick={() => go("Studio")}>Evaluate a clip</button>
              </div>
            </article>
          )}

          {["Studio", "Stress Lab"].includes(page) && (
            <div className="workspace">
              <div>
                <article
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (!busy && !record && e.dataTransfer.files[0])
                      load(e.dataTransfer.files[0]);
                  }}
                >
                  <div className="row split">
                    <small>
                      <AudioLines /> AUDIO INPUT
                    </small>
                    <span>
                      {file && meta
                        ? file.name + " · " + meta.seconds.toFixed(2) + " s"
                        : "Up to 30 s · 12 MB"}
                    </span>
                  </div>
                  {!file ? (
                    <div className="drop">
                      <AudioLines className="emptySound" />{" "}
                      <h3>
                        {record
                          ? "Recording · " + timer + " s"
                          : "Drop your recording here"}
                      </h3>
                      WAV, FLAC, MP3, OGG, WebM or M4A
                    </div>
                  ) : (
                    <>
                      <div style={{ overflowX: "auto" }}>
                        <div style={{ width: "100%" }}>
                          <Wave
                            data={data}
                            pos={pos}
                            onSeek={(v) => {
                              if (audio.current)
                                audio.current.currentTime = v * meta!.seconds;
                            }}
                          />
                        </div>
                      </div>
                      <audio
                        aria-label="Audio playback"
                        ref={audio}
                        controls
                        src={url}
                        onTimeUpdate={(e) =>
                          X(e.currentTarget.currentTime / meta!.seconds)
                        }
                      />

                      <details>
                        <summary>Trim recording</summary>
                        <div className="row">
                          <label>
                            From (s)
                            <input
                              type="number"
                              step=".1"
                              value={start}
                              onChange={(e) => Start(+e.target.value)}
                            />
                          </label>
                          <label>
                            To (s)
                            <input
                              type="number"
                              step=".1"
                              value={end}
                              onChange={(e) => End(+e.target.value)}
                            />
                          </label>
                          <button
                            disabled={
                              busy ||
                              start < 0 ||
                              end > meta!.seconds ||
                              end - start < 0.1
                            }
                            onClick={async () => {
                              try {
                                const blob = await upload("preview", file, {
                                  ...initial,
                                  start,
                                  end,
                                });
                                load(new File([blob], "Trimmed.wav"));
                              } catch (e) {
                                fail(e);
                              }
                            }}
                          >
                            Apply trim
                          </button>
                        </div>
                      </details>
                    </>
                  )}
                  <input
                    hidden
                    type="file"
                    accept="audio/*"
                    ref={input}
                    onChange={(e) => {
                      if (e.target.files?.[0]) load(e.target.files[0]);
                      e.target.value = "";
                    }}
                  />
                  <div className="row">
                    {record ? (
                      <>
                        <button
                          onClick={() => {
                            if (record === "recording") {
                              rec.current?.pause();
                              R("paused");
                            } else {
                              rec.current?.resume();
                              R("recording");
                            }
                          }}
                        >
                          <Pause />
                          {record === "paused" ? "Resume" : "Pause"}
                        </button>
                        <button
                          onClick={() => {
                            const recorder = rec.current;
                            recorder?.stop();
                            recorder?.stream
                              .getTracks()
                              .forEach((track) => track.stop());
                          }}
                        >
                          <Square /> Stop
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => input.current?.click()}
                        >
                          <Upload /> Upload audio
                        </button>
                        <button
                          disabled={busy}
                          onClick={mic}
                          aria-label="Record audio"
                        >
                          <Mic /> Record
                        </button>
                        {file && (
                          <button
                            onClick={() => {
                              F(undefined);
                              M(undefined);
                              U("");
                              V("");
                              D(wave(160));
                            }}
                          >
                            Remove
                          </button>
                        )}
                      </>
                    )}
                  </div>
                  {meta && <AudioNotes meta={meta} />}
                  {meta?.measurements && url && (
                    <details className="v12" key={url}>
                      <summary>
                        Acoustic review ·{" "}
                        {meta.measurements.regions?.length || 0}{" "}
                        {meta.measurements.regions?.length === 1
                          ? "region"
                          : "regions"}
                      </summary>
                      <div className="labs">
                        <Signal data={meta} player={audio} />
                      </div>
                    </details>
                  )}{" "}
                  {busy && !record && (
                    <p role="status">Preparing your request…</p>
                  )}
                </article>
                <article className="format">
                  <small>TRANSCRIPTION</small>
                  {field("language", "Input language", languageOptions)}
                  {live ? (
                    <>
                      <fieldset>
                        <legend>Output mode</legend>
                        <div className="modeOptions">
                          {["transcribe", "codemix", "translit", "translate"]
                            .filter((k) => cfg.modes.includes(k))
                            .map((k) => (
                              <button
                                key={k}
                                aria-pressed={c.mode === k}
                                onClick={() => patch({ mode: k })}
                              >
                                <b>{k[0].toUpperCase() + k.slice(1)}</b>
                                <span>{formats[k][0]}</span>
                              </button>
                            ))}
                        </div>
                      </fieldset>
                      {c.mode === "verbatim" && (
                        <p className="info">
                          Verbatim selected · includes spoken fillers and
                          repetitions.
                        </p>
                      )}
                      <details>
                        <summary>Advanced transcription</summary>
                        {field("model", "Sarvam model", [
                          "saaras:v4",
                          "saaras:v3",
                        ])}
                        {field(
                          "mode",
                          "Output mode including Verbatim",
                          cfg.modes,
                        )}
                        {c.model === "saaras:v4" &&
                          field("terms", "Keyterms · comma separated")}
                      </details>
                    </>
                  ) : (
                    <p className="info">
                      {file
                        ? "Audio is loaded for local preview only. Select Live Sarvam to transcribe it or remove it to use simulated text."
                        : "Simulated text uses a fixed Hinglish transcript. Only Live Sarvam sends audio for recognition."}
                    </p>
                  )}
                </article>
                {page === "Stress Lab" && (
                  <article>
                    <small>CONDITIONS · CLEAN INCLUDED</small>
                    <div className="labs">
                      <Saved kind="stress" ask={ask} />
                    </div>
                    <p>
                      Quick adds three noise levels. Full noise adds six. Lower
                      dB means stronger noise. Reset keeps only clean audio.
                    </p>
                    <div className="row">
                      {["Quick", "Full noise", "Reset"].map((v, i) => (
                        <button
                          key={v}
                          onClick={() =>
                            patch({
                              levels: [quick, cfg.levels.slice(0, 6), []][i],
                            })
                          }
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                    {field("noise", "Synthetic noise", ["Pink", "White"])}
                    <div className="row">
                      {cfg.levels.map((l: string) => (
                        <button
                          key={l}
                          aria-pressed={levels.includes(l)}
                          className={levels.includes(l) ? "active" : ""}
                          onClick={() =>
                            patch({
                              levels: levels.includes(l)
                                ? levels.filter((v: string) => v !== l)
                                : [...levels, l],
                            })
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                    <label>
                      Maximum WER (%)
                      <input
                        type="number"
                        min="0"
                        max="1000"
                        value={Math.round(c.limit * 100)}
                        onChange={(e) =>
                          patch({ limit: +e.target.value / 100 })
                        }
                      />
                    </label>
                    <details>
                      <summary>Advanced conditions</summary>
                      <label>
                        Random seed
                        <input
                          type="number"
                          min="0"
                          max="2147483647"
                          value={c.seed}
                          onChange={(e) =>
                            patch({
                              seed: Math.max(
                                0,
                                Math.min(
                                  2147483647,
                                  Math.trunc(+e.target.value),
                                ),
                              ),
                            })
                          }
                        />
                      </label>
                      <p>
                        Reuse the same seed and clip to reproduce generated
                        noise. Speed presets change duration.
                      </p>
                    </details>
                    {file && (
                      <>
                        <label>
                          Preview condition
                          <select
                            key={JSON.stringify([c.noise, c.seed, c.levels])}
                            defaultValue=""
                            onChange={async (e) => {
                              const token = ++previewToken.current;
                              V("");
                              try {
                                const blob = await upload(
                                  "preview",
                                  file,
                                  c,
                                  e.target.value,
                                );
                                if (token === previewToken.current)
                                  V(URL.createObjectURL(blob));
                              } catch (e) {
                                fail(e);
                              }
                            }}
                          >
                            <option disabled value="">
                              Select audio
                            </option>
                            {["Clean", ...levels].map((l) => (
                              <option key={l}>{l}</option>
                            ))}
                          </select>
                        </label>
                        {preview && (
                          <audio
                            aria-label="Condition preview"
                            controls
                            src={preview}
                          />
                        )}
                      </>
                    )}
                  </article>
                )}
                <article>
                  <small>REFERENCE</small>
                  <label>
                    {live && c.mode === "translate"
                      ? "English reference translation"
                      : "Reference transcript"}{" "}
                    · optional
                    <textarea
                      value={c.reference}
                      placeholder={
                        live && c.mode === "translate"
                          ? "Enter an independent English translation"
                          : "Enter exactly what was said"
                      }
                      onChange={(e) => patch({ reference: e.target.value })}
                    />
                  </label>
                  {live && <Guidance mode={c.mode} text={c.reference} />}
                  {(!live || c.mode !== "translate") &&
                    field(
                      "critical",
                      "Critical words or phrases, comma separated",
                    )}
                </article>
                {page === "Studio" && (
                  <Compare
                    duration={meta?.seconds}
                    rate={cfg.rate}
                    key={url}
                    file={file}
                    c={c}
                    start={0}
                    end={0}
                    ready={ready}
                    ask={ask}
                  />
                )}
              </div>
              <aside>
                {paired && (
                  <article>
                    <small>RETEST · ONE CHANGE</small>
                    <label>
                      Controlled variable
                      <select
                        value={variable}
                        onChange={(e) => declareChange(e.target.value)}
                      >
                        <option value="">Exploratory</option>
                        <option value="language">Language</option>
                        <option value="terms">Keyterms</option>
                        <option value="model">Model</option>
                      </select>
                    </label>
                    <small>
                      Changing multiple settings makes this comparison
                      inconclusive.
                    </small>
                    <p>
                      Reuse the clip and conditions. Confirm any new charge
                      below.
                    </p>
                    <button
                      onClick={() => (
                        declareChange("language"),
                        set({ ...baseline.config, language: "unknown" })
                      )}
                    >
                      Auto detect
                    </button>
                    <button
                      onClick={() => (
                        declareChange("terms"),
                        set({ ...baseline.config, terms: "" })
                      )}
                    >
                      Clear keyterms
                    </button>
                    <button
                      onClick={() => (
                        declareChange("model"),
                        set({
                          ...baseline.config,
                          terms: "",
                          model:
                            baseline.config.model === "saaras:v4"
                              ? "saaras:v3"
                              : "saaras:v4",
                        })
                      )}
                    >
                      Switch model without hints
                    </button>
                  </article>
                )}
                <article className="runCard">
                  <small>
                    <Settings2 /> RUN SUMMARY
                  </small>
                  {field("name", "Run name")}
                  {live ? (
                    <>
                      <dl className="facts">
                        <dt>Model</dt>
                        <dd>{c.model}</dd>
                        <dt>Output</dt>
                        <dd>{formats[c.mode][0]}</dd>
                        <dt>History</dt>
                        <dd>{c.retain ? "Save text" : "Metrics only"}</dd>
                      </dl>
                      <p>
                        {cfg.configured
                          ? "Audio and keyterms go to Sarvam after confirmation."
                          : "Missing API key. Choose Simulated text for a local demo."}
                      </p>
                    </>
                  ) : (
                    <>
                      <p>Illustrative text only · no provider requests.</p>
                      <details>
                        <summary>Demo input</summary>
                        <p>{cfg.fixture}</p>
                      </details>
                      <button
                        disabled={!!file || busy}
                        onClick={() => patch({ reference: cfg.fixture })}
                      >
                        Use demo reference
                      </button>
                    </>
                  )}
                  <details>
                    <summary>Scoring & privacy</summary>
                    {c.annotations && field("annotations", "Language tags")}
                    {field("accent", "Self-reported accent")}
                    {field("fillers", "Ignore fillers · space separated")}
                    {[
                      ["digits", "Convert decimal digits"],
                      ["punctuation", "Clean punctuation"],
                      ["retain", "Save transcript and reference in history"],
                    ].map(([k, l]) => (
                      <label key={k}>
                        <input
                          type="checkbox"
                          checked={c[k]}
                          onChange={() => patch({ [k]: !c[k] })}
                        />
                        {l}
                      </label>
                    ))}
                  </details>
                  <hr />
                  {live && !file
                    ? "Add audio for a cost estimate."
                    : live
                      ? levels.length +
                        1 +
                        (levels.length ? " clips · " : " clip · ") +
                        seconds.toFixed(1) +
                        " s · " +
                        (levels.length + 1) +
                        (levels.length ? " requests" : " request")
                      : levels.length +
                        1 +
                        " illustrative " +
                        (levels.length ? "rows" : "row") +
                        " · 0 requests"}
                  {live && (overBudget || overCap) && (
                    <p role="alert">
                      {overBudget && (
                        <>Estimated cost exceeds ₹{cfg.budget}. </>
                      )}
                      {overCap && (
                        <>Selected conditions exceed {cfg.cap} requests.</>
                      )}
                    </p>
                  )}
                  {(!live || file) && (
                    <h3>
                      Estimated cost · ₹{live ? estimate.toFixed(3) : "0"}
                    </h3>
                  )}
                  <button
                    className="primary full"
                    disabled={
                      (live ? !file : !!file) ||
                      !!record ||
                      busy ||
                      (live && (!cfg.configured || overBudget || overCap))
                    }
                    onClick={() => {
                      if (
                        !live ||
                        confirm(
                          "Send " +
                            (levels.length + 1) +
                            " clips to Sarvam for approximately ₹" +
                            estimate.toFixed(3) +
                            "?",
                        )
                      )
                        run(live ? file : undefined, {
                          ...c,
                          mode: live ? c.mode : "transcribe",
                          terms: live && c.model === "saaras:v4" ? c.terms : "",
                          levels,
                          approve: live,
                        });
                    }}
                  >
                    {busy
                      ? "Processing…"
                      : live
                        ? "Run paid benchmark"
                        : "Run simulation"}
                    <ArrowRight />
                  </button>
                </article>
              </aside>
            </div>
          )}
          {page === "Results" && job && (
            <>
              {busy ? (
                <article role="status">
                  <progress
                    aria-label="Benchmark progress"
                    value={job.rows.length}
                    max={job.config.levels.length + 1}
                  />{" "}
                  {job.state} · {job.current} · {job.rows.length} /{" "}
                  {job.config.levels.length + 1}
                  <button
                    onClick={() =>
                      api("runs/" + job.id + "/cancel", {
                        method: "POST",
                        body: "{}",
                      }).catch(fail)
                    }
                  >
                    Cancel
                  </button>
                </article>
              ) : (
                <>
                  {job.id !== "example" &&
                    (job.replay || job.config.source === "Live") &&
                    (job.replay || job.dataset || !file ? (
                      <p className="interactive replayNote">
                        Retest unavailable. Original audio was not saved.{" "}
                        {!job.config.reference &&
                          "The reference is also unavailable."}{" "}
                        <button onClick={() => go("Studio")}>
                          Open Evaluate Speech
                        </button>
                      </p>
                    ) : (
                      !job.config.reference?.trim() && (
                        <p className="interactive">
                          Enter a reference in Evaluate Speech to score a
                          retest. Without it, only transcription is available.
                        </p>
                      )
                    ))}
                  <Report
                    key={job.id}
                    j={job}
                    ask={ask}
                    preview={
                      job.config.source === "Live" &&
                      !job.replay &&
                      !job.dataset &&
                      file
                        ? (label: string) =>
                            upload("preview", file, job.config, label)
                        : undefined
                    }
                    baseline={baseline}
                    trial={trial}
                    ready={ready}
                    allowReview={allowReview}
                    audioUrl={
                      job.config.source === "Live" &&
                      !job.replay &&
                      !job.dataset &&
                      file
                        ? url
                        : undefined
                    }
                  />
                </>
              )}
            </>
          )}
          {page === "History" && (
            <>
              <div className="row">
                <input
                  aria-label="Search runs"
                  placeholder="Search runs"
                  value={search}
                  onChange={(e) => S(e.target.value)}
                />
                <button onClick={() => go("Studio")}>New benchmark</button>
              </div>
              <p>
                History is private to this browser profile. Clearing cookies
                loses access. Older unassigned runs stay in the local database.
              </p>
              <p>
                {history.length} saved runs ·{" "}
                {history.reduce((s, j) => s + (j.summary.success ?? 0), 0)}{" "}
                successful clips · ₹
                {history.reduce((s, j) => s + j.estimated, 0).toFixed(3)}{" "}
                estimated
              </p>
              {skippedHistory > 0 && (
                <p role="alert">
                  Skipped {skippedHistory} unreadable history entries. Originals
                  preserved.
                </p>
              )}
              {historyPending && <p role="status">Loading saved runs…</p>}{" "}
              {history.length > 0 &&
                !history.some((j) =>
                  j.config.name.toLowerCase().includes(search.toLowerCase()),
                ) && <p role="status">No saved runs match this name.</p>}
              {!historyPending &&
                !err &&
                !history.length &&
                !skippedHistory && (
                  <p>
                    Run a benchmark to see results here.{" "}
                    <button onClick={() => go("Findings Lab")}>
                      Explore Saved Demo
                    </button>
                  </p>
                )}
              {history
                .filter((j) =>
                  j.config.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((j) => (
                  <article key={j.id} className="row split saved">
                    <div>
                      <h3>
                        {j.config.name} · {j.state}
                      </h3>
                      <p>
                        {new Date(j.created * 1000).toLocaleString()} ·{" "}
                        {j.config.source === "Sample"
                          ? "Simulated text"
                          : j.config.source}{" "}
                        · {j.config.levels?.length ? "Stress Lab" : "Clean"} ·{" "}
                        {j.config.model} ·{" "}
                        {j.config.language === "unknown"
                          ? j.rows[0]?.language || "Auto"
                          : j.config.language}{" "}
                        · {j.config.mode}
                      </p>
                      <div>
                        {j.config.mode === "translate"
                          ? "Translation · unscored"
                          : j.summary.micro == null
                            ? "Unscored"
                            : "Normalized micro WER " +
                              pct(j.summary.micro)}{" "}
                        · {j.normalizationVersion ?? "legacy"} ·{" "}
                        {j.rows.find((row: any) => row.contextReview)
                          ?.contextReview.method || "No grouped review"}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        J({ ...j, replay: true });
                        go("Results");
                      }}
                    >
                      Replay
                    </button>
                    <button
                      onClick={() => {
                        declareChange("");
                        A(j);
                      }}
                    >
                      {baseline?.id === j.id ? "Pinned" : "Pin to compare"}
                    </button>
                    <button aria-label="Download JSON" onClick={() => save(j)}>
                      <Download />
                    </button>
                    <button
                      aria-label="Delete"
                      onClick={async () => {
                        if (confirm("Delete saved run?")) {
                          try {
                            await api("runs/" + j.id, { method: "DELETE" });
                          } catch (e) {
                            fail(e);
                            return;
                          }
                          go("History");
                        }
                      }}
                    >
                      <Trash2 />
                    </button>
                  </article>
                ))}
            </>
          )}
          {researchHost && (
            <div hidden={page !== "Datasets"}>
              <p>
                Datasets, evaluator validation and annotation tools. Synthetic
                and text studies do not measure real speech recognition.
              </p>
              <Dataset
                lockNavigation={B}
                cfg={cfg}
                c={c}
                api={api}
                upload={upload}
                open={(j: Opt) => {
                  J({ ...j, dataset: true });
                  go("Results");
                }}
              />
            </div>
          )}
          {page === "Settings" && (
            <div className="settingsGrid">
              <div>
                <article>
                  <h3>Transcription defaults</h3>
                  <p>
                    Changes apply to the current setup and subsequent runs in
                    this tab.
                  </p>
                  {field("model", "Sarvam model", ["saaras:v4", "saaras:v3"])}
                  {field("language", "Default language", languageOptions)}
                  {field("mode", "Default output mode", cfg.modes)}
                  <p>
                    Choose Verbatim to include spoken repetitions and fillers.
                    Simulated runs use fixed text without calling Sarvam.
                  </p>
                </article>
                <article>
                  <h3>Scoring & privacy</h3>
                  {field("fillers", "Ignore fillers · space separated")}
                  {[
                    ["digits", "Convert decimal digits"],
                    ["punctuation", "Clean punctuation"],
                    ["retain", "Save transcript and reference in history"],
                  ].map(([k, l]) => (
                    <label key={k}>
                      <input
                        type="checkbox"
                        checked={c[k]}
                        onChange={() => patch({ [k]: !c[k] })}
                      />
                      {l}
                    </label>
                  ))}
                  <p>
                    Audio is temporary. Run names and metrics are saved locally.
                    Enable text retention only for authorized material.
                  </p>
                </article>
              </div>
              <div>
                <article>
                  <h3>Assisted review</h3>
                  <p>
                    Local review is the default. Optional providers require
                    explicit text sharing for each review.
                  </p>
                  <label>
                    <input
                      type="checkbox"
                      checked={allowReview}
                      onChange={(e) => allow(e.target.checked)}
                    />{" "}
                    Offer Sarvam Transliteration and Groq in Results
                  </label>
                </article>
                <article>
                  <h3>Local server connected</h3>
                  <p>
                    IndicXlit ·{" "}
                    {cfg.modelInstalled ? "installed" : "unavailable"}
                  </p>
                  Sarvam key{" "}
                  {cfg.configured ? "present (unverified)" : "missing"} · ₹
                  {cfg.rate}/min
                  {cfg.cap != null && <> · {cfg.cap} requests per 24h</>}
                  {cfg.budget != null && <> · ₹{cfg.budget} per 24h</>}
                  <p>
                    Edit the server’s .env and restart to update credentials.
                    Use History to delete saved records.
                  </p>
                  <p>
                    <strong>VoiceBench AI</strong>
                    <br />
                    Developed by{" "}
                    <a href="https://github.com/divijkulkarni">
                      Divij Kulkarni
                    </a>
                    <br />
                    Powered by Sarvam AI
                  </p>
                  <p>
                    <a href="/LICENSE">MIT License</a> ·{" "}
                    <a href="/THIRD_PARTY_NOTICES.md">Third-party notices</a>
                  </p>
                </article>
              </div>
            </div>
          )}
        </main>
      )}
      {page !== "Settings" && (
        <footer className="app-footer">© 2026 Divij Kulkarni</footer>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
