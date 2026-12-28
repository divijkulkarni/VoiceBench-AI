type Obj = Record<string, any>;
export function outcome(base: Obj, run: Obj, variable: string) {
  const incomplete = "Inconclusive";
  if (
    !variable ||
    !base ||
    base.id === run.id ||
    base.replay ||
    !base.pairing ||
    base.pairing !== run.pairing ||
    base.normalizationVersion !== run.normalizationVersion ||
    base.version !== run.version ||
    base.modelRevision !== run.modelRevision
  )
    return incomplete;
  const a = base.config,
    b = run.config;
  const changed = Object.keys({ ...a, ...b }).filter(
    (k) =>
      !["approve", "retain", "name"].includes(k) &&
      JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  );
  if (
    changed.length !== 1 ||
    changed[0] !== variable ||
    !["language", "terms", "model"].includes(variable)
  )
    return incomplete;
  if (
    variable === "terms" &&
    JSON.stringify(
      a.terms
        .split(",")
        .map((t: string) => t.trim())
        .filter(Boolean),
    ) ===
      JSON.stringify(
        b.terms
          .split(",")
          .map((t: string) => t.trim())
          .filter(Boolean),
      )
  )
    return incomplete;
  if (
    [base, run].some(
      (j) =>
        j.state !== "complete" ||
        j.config.source !== "Live" ||
        j.replay ||
        j.rows.length !== j.config.levels.length + 1 ||
        j.rows.some(
          (r: Obj, i: number) =>
            r.error ||
            r.skipped ||
            r.label !== base.rows[i]?.label ||
            !Number.isFinite(r.strict?.wer) ||
            !Number.isInteger(r.strict?.errors) ||
            r.strict?.words !== base.rows[i]?.strict?.words,
        ),
    )
  )
    return incomplete;
  const total = (j: Obj) =>
    j.rows.reduce((s: number, r: Obj) => s + r.strict.errors, 0);
  const delta = total(run) - total(base);
  return delta < 0 ? "Improved" : delta > 0 ? "Worsened" : "Unchanged";
}
export function Advice({ j, r, baseline, trial }: any) {
  const c = j.config,
    s = r?.strict,
    n = r?.normalized;
  const tips: string[] = [];
  if (r?.risks?.length)
    tips.push(
      "Critical detail flagged. Check the highlighted terms against the recording before accepting this output.",
    );
  if (r?.error)
    tips.push(
      "There is no transcript for this condition. Review the request error before trying again.",
    );
  else if (!s)
    tips.push(
      "No scored reference here. Check the target and output format before comparing errors.",
    );
  else {
    if (s.wer > n?.wer)
      tips.push(
        "Normalization removes some edits. Inspect punctuation, script and surface differences before changing the recognizer.",
      );
    if (r.label !== "Clean" && s.wer > j.rows[0]?.strict?.wer)
      tips.push(
        "More edits than clean audio. Replay this condition and keep the same seed on retest.",
      );
    if (
      s.errors &&
      /[a-z]/i.test(c.reference) &&
      /[\u0900-\u097f]/.test(c.reference)
    )
      tips.push(
        "Mixed scripts with word errors. Compare Code-mix against its own target in Evaluate Speech.",
      );
    if (s.errors && c.model === "saaras:v4")
      tips.push(
        c.terms
          ? "Hints were used. Clear only keyterms to check their effect."
          : "For a missed name, test only an independently known keyterm. Do not copy the target into hints.",
      );
    if (s.errors && c.language === "unknown")
      tips.push(
        "Language was auto-detected. Retest with only the known language selected.",
      );
    if (!tips.length)
      tips.push(
        s.errors
          ? "Word edits remain. Review alignment and test one language or model change."
          : "No strict word edits here. Keep this setting as a baseline.",
      );
  }
  const result =
    trial && trial.id === j.id
      ? outcome(
          trial.baseId === baseline?.id ? baseline : undefined,
          j,
          trial.variable,
        )
      : null;
  const previous =
    result && result !== "Inconclusive"
      ? baseline.rows.find((row: Obj) => row.label === r.label)
      : undefined;
  return (
    <article className="v12 advice">
      <strong>Recommended next test · {r?.label}</strong>
      {tips.map((x) => (
        <p key={x}>{x}</p>
      ))}
      {result && (
        <section className="pairedCheck" role="status">
          <strong>
            Controlled retest · {trial.variable} · {result}
          </strong>
          <p>
            Based on pooled strict WER. Only comparable completed runs with one
            declared change qualify. This applies to this clip only.
          </p>
          {previous && (
            <>
              <small>{r.label} · Strict WER for this condition</small>
              <div className="pairedValues">
                {[previous, r].map((row, i) => (
                  <div key={i}>
                    <span>
                      {i ? "Retest" : "Baseline"}
                      {trial.variable !== "terms" &&
                        " · " + (i ? c : baseline.config)[trial.variable]}
                    </span>
                    <strong>{(row.strict.wer * 100).toFixed(2)}%</strong>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}
      {c.source === "Live" && !j.replay ? (
        <small>
          Choose Improve &amp; retest and declare one variable. Keep the clip,
          target and conditions fixed.
        </small>
      ) : (
        <small>Controlled retests need the original live audio.</small>
      )}
    </article>
  );
}
