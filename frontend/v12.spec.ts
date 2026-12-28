import { test, expect, type Page } from "@playwright/test";
import { sample } from "./syntheticWav";
import { outcome } from "./src/Retest";

test("controlled comparisons accept exactly one declared setting and matching evidence", () => {
  const base = {
    state: "complete",
    id: "a",
    pairing: "clip",
    config: {
      source: "Live",
      terms: "",
      levels: [],
      language: "hi-IN",
      model: "saaras:v4",
    },
    rows: [{ label: "Clean", strict: { wer: 0.5, errors: 1 } }],
  };
  const b = { ...base, id: "b", config: { ...base.config, terms: "Delhi" } };
  expect(outcome(base, b, "terms")).toBe("Unchanged");
  for (const [errors, expected] of [
    [0, "Improved"],
    [2, "Worsened"],
  ] as const)
    expect(
      outcome(
        base,
        {
          ...b,
          rows: [{ label: "Clean", strict: { wer: errors / 2, errors } }],
        },
        "terms",
      ),
    ).toBe(expected);
  for (const other of [
    { ...b, state: "partial" },
    { ...b, pairing: "different" },
    { ...b, config: { ...b.config, language: "unknown" } },
    { ...b, config: { ...b.config, terms: " , " } },
    { ...b, rows: [] },
  ]) {
    expect(outcome(base, other, "terms")).toBe("Inconclusive");
  }
  expect(outcome(base, b, "model")).toBe("Inconclusive");
});

test("loud crests stay clear, flattened peaks warn and play locally", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("navigation").getByText("Evaluate Speech").click();
  const file = page.locator("input[type=file]").first();
  const waveform = page.locator("svg.signal");
  for (const damaged of [false, true]) {
    const buffer = Buffer.from(sample.buffer);
    for (let i = 0; i < 32000; i++) {
      const sine = Math.sin((2 * Math.PI * i) / 16);
      const value =
        damaged && i >= 8000 && i < 20000
          ? Math.max(-0.99, Math.min(0.99, 2 * sine))
          : 0.9995 * sine;
      buffer.writeInt16LE(Math.round(value * 32768), 44 + i * 2);
    }
    await file.setInputFiles({ ...sample, buffer });
    if (!damaged) {
      await page.getByText(/Acoustic review/).click();
      await expect(waveform.locator("line")).toHaveCount(180);
      await expect(page.getByText(/No regions met/)).toBeVisible();
      await expect(page.locator(".caution")).toHaveCount(0);
    }
  }
  await expect(page.locator(".caution")).toContainText("Possible clipping");
  if (!(await waveform.isVisible()))
    await page.getByText(/Acoustic review/).click();
  await expect(waveform.locator("line")).toHaveCount(180);
  const span = waveform
    .locator("rect")
    .filter({ hasText: "Possible clipping" });
  await expect(span).toBeVisible();
  await capture(page, "rc-clipping", "details.v12");
  await span.click();
  const audio = page.getByLabel("Audio playback", { exact: true });
  await expect
    .poll(() =>
      audio.evaluate(
        (a: HTMLAudioElement) =>
          a.paused && a.currentTime >= 1.24 && a.currentTime < 1.55,
      ),
    )
    .toBe(true);
});

const capture = async (page: Page, name: string, selector: string) => {
  if (process.env.VB_SCREENSHOTS)
    await page
      .locator(selector)
      .first()
      .screenshot({ path: process.env.VB_SCREENSHOTS + "/" + name + ".png" });
};
test("study is aggregate only and local clip warnings seek and stop without a provider", async ({
  page,
}) => {
  let paid = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("/api/labs/run")) paid++;
  });
  await page.goto("/");
  await page.getByRole("navigation").getByText("Findings Lab").click();
  await page.getByText(/IndicVoices · 100/).click();
  await expect(page.getByText(/30.22% – 37.62%/)).toBeVisible();
  await capture(page, "study", "details.v12");
  await page.getByRole("navigation").getByText("Evaluate Speech").click();
  const buffer = Buffer.from(sample.buffer);
  buffer.fill(0, 44 + 16000, 44 + 40000);
  await page
    .locator("input[type=file]")
    .first()
    .setInputFiles({ ...sample, buffer });
  await page.getByText(/Acoustic review/).click();
  await capture(page, "acoustics", "details.v12");
  const audio = page.getByLabel("Audio playback", { exact: true });
  await page.getByRole("button", { name: /Prolonged quiet/ }).click();
  await expect
    .poll(() => audio.evaluate((a: HTMLAudioElement) => a.currentTime))
    .toBeGreaterThanOrEqual(0.49);
  await expect
    .poll(() =>
      audio.evaluate(
        (a: HTMLAudioElement) =>
          a.paused && a.currentTime >= 1.24 && a.currentTime < 1.55,
      ),
    )
    .toBe(true);
  await page.getByText(/Dictate · raw/).click();
  await expect(
    page.getByRole("button", { name: "Approve Dictate comparison" }),
  ).toBeDisabled();
  expect(paid).toBe(0);
});

async function studio(page: Page) {
  await page.route("**/api/config", async (r) => {
    const reply = await r.fetch();
    await r.fulfill({
      json: { ...(await reply.json()), configured: true, localStudy: true },
    });
  });
  await page.goto("/");
  await page.getByText("Run a Benchmark").click();
  await page.getByLabel("Run mode").selectOption("Live");
  await page.getByLabel("Input language").selectOption("hi-IN");
  await page.locator("input[type=file]").first().setInputFiles(sample);
  await expect(
    page.getByLabel("Audio playback", { exact: true }),
  ).toBeVisible();
}
test("Dictate requires consent, degraded output and three distinct mode targets", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("**/api/labs/run", async (r) => {
    expect(r.request().headers()["x-lab-approval"]).toBe("paid");
    requests.push(r.request().postDataBuffer()!.toString());
    await r.fulfill({
      json: {
        usage: [],
        estimate: 0,
        seconds: 0,
        rows: [{ raw: "fixture", degraded: true }],
      },
    });
  });
  await studio(page);
  await page.getByText(/Dictate · raw/).click();
  await page.getByLabel("Optional independent reference").fill("test");
  await capture(page, "dictate", "details.v12[open]");
  expect(requests).toHaveLength(0);
  await page.getByText("Approve Dictate comparison").click();
  await expect(page.getByText(/Finishing unavailable/)).toBeVisible();
  expect(requests[0]).toContain('"action":"cleanup"');
  await page.getByText(/Compare outputs/).click();
  await page.getByRole("checkbox", { name: /Transliterate/ }).check();
  for (const [key, v] of [
    ["Native-script reference", "एक"],
    ["Mixed-script reference", "एक day"],
    ["Romanized reference", "ek"],
  ])
    await page.getByLabel(key).fill(v);
  await capture(page, "modes", "details.labs");
  await page.locator("details.labs").getByText("Approve paid run").click();
  await expect.poll(() => requests.length).toBe(2);
  expect(requests[1]).toContain('"translit":"ek"');
});
test("advisory reviews are separate, consented and do not change lexical evidence", async ({
  page,
}) => {
  const j = await (await page.request.get("/api/demo")).json();
  j.config.source = "Live";
  j.id = "review-fixture";
  j.state = "complete";
  await page.route("**/api/runs", (r) => r.fulfill({ json: { id: j.id } }));
  await page.route("**/api/runs/review-fixture", (r) => r.fulfill({ json: j }));
  const calls: string[] = [];
  await page.route("**/api/labs/run", (r) => {
    const req = r.request().postDataBuffer()!.toString();
    calls.push(req);
    expect(req).not.toContain("probabilities");
    const v = ["preserved", "changed", "uncertain", "preserved"][
      calls.length - 1
    ];
    const labels = Object.fromEntries(
      ["meaning", "negation", "quantities", "dates", "omissions"].map((k) => [
        k,
        v,
      ]),
    );
    const probabilities = Object.fromEntries(
      Object.keys(labels).map((k) => [k, { preserved: 1 }]),
    );
    return r.fulfill({
      json: {
        usage: [],
        estimate: 0,
        seconds: 0,
        rows: [{ labels, probabilities }],
      },
    });
  });
  await studio(page);
  page.once("dialog", (d) => d.accept());
  await page.getByText("Run paid benchmark").click();
  await page.getByText(/Meaning preservation · optional/).click();
  await capture(page, "review", "details.v12[open]");
  await capture(page, "recommendations", "article.v12");
  const before = await page.locator(".overview").first().innerText();
  expect(calls).toHaveLength(0);
  for (const [i, label] of [
    "Unavailable · both",
    "Disagreement",
    "Uncertain · check",
    "Agreement · advisory",
  ].entries()) {
    await page
      .getByText(i ? "Approve GLM second opinion" : "Approve Prism review")
      .click();
    await expect(page.getByText(label)).toBeVisible();
  }
  expect(calls.length).toBe(4);
  expect(await page.locator(".overview").first().innerText()).toBe(before);
});

test("Improve and retest preserves the baseline and invalidates a second change", async ({
  page,
}) => {
  const example = await (await page.request.get("/api/demo")).json();
  const configs: any[] = [];
  await page.route("**/api/runs", async (route) => {
    const data = route.request().postDataBuffer()!.toString();
    const config = JSON.parse(
      data.split('name="settings"')[1].split("\r\n\r\n")[1].split("\r\n")[0],
    );
    configs.push(config);
    await route.fulfill({ json: { id: "trial" + configs.length } });
  });
  await page.route("**/api/runs/trial*", async (route) => {
    const config = { ...example.config, ...configs.at(-1) };
    await route.fulfill({
      json: {
        ...example,
        id: "trial" + configs.length,
        simulation: false,
        config,
        rows: [example.rows[0]],
        state: "complete",
        pairing: "same-audio",
      },
    });
  });
  await studio(page);
  await page.locator("textarea").fill(example.config.reference);
  page.on("dialog", (d) => d.accept());
  await page.getByText("Run paid benchmark").click();
  await page.getByRole("button", { name: "Improve & retest" }).click();
  await page.getByLabel("Controlled variable").selectOption("language");
  await page.getByLabel("Input language").selectOption("mr-IN");
  await page.getByText("Run paid benchmark").click();
  await expect(
    page.getByText(/Controlled retest · language · Unchanged/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Improve & retest" }).click();
  await page.getByLabel("Controlled variable").selectOption("language");
  await page.getByLabel("Input language").selectOption("hi-IN");
  await page.getByText("Advanced transcription").click();
  await page.getByLabel(/Keyterms · comma/).fill("example");
  await page.getByText("Run paid benchmark").click();
  await expect(
    page.getByText(/Controlled retest · language · Inconclusive/),
  ).toBeVisible();
  expect(
    configs.every((c) => c.reference === example.config.reference),
  ).toBeTruthy();
});
