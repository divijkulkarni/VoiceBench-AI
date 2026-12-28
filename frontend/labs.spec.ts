import { test, expect, type Page } from "@playwright/test";
import { sample } from "./syntheticWav";
const nav = async (p: Page, name: string) => {
  if (
    [
      "Voice Quality Lab",
      "VoiceBench Companion",
      "History",
      "Settings",
    ].includes(name)
  )
    await p.locator("nav .moreToggle").click();
  await p
    .getByRole("navigation")
    .getByRole("button", { name, exact: true })
    .click();
};
async function simulated(page: Page) {
  const calls: string[] = [];
  await page.route("**/api/config", async (r) => {
    const response = await r.fetch();
    await r.fulfill({
      response,
      json: { ...(await response.json()), configured: true, localStudy: true },
    });
  });
  await page.route("**/api/labs/run", async (r) => {
    expect(r.request().headers()["x-lab-approval"]).toBe("paid");
    const data = r.request().postDataBuffer()!.toString();
    calls.push(data);
    if (data.includes('"action":"ask"'))
      await r.fulfill({
        json: {
          usage: [],
          estimate: 0,
          seconds: 1,
          rows: [{ text: "Review word edits." }],
        },
      });
    else await r.fulfill({ status: 429, body: "do not echo internal errors" });
  });
  await page.goto("/");
  return calls;
}
test("filter evidence, listen, export and distinguish suspicion from fault", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Findings Lab");
  await expect(page.getByText("15 of 15 cases")).toBeVisible();
  await page.locator(".filterBox summary").click();
  const status = page.locator(".labfilters select").last();
  await status.selectOption("Confirmed provider failure");
  await expect(page.getByText(/No matching evidence/)).toBeVisible();
  await status.selectOption("Unresolved");
  await page
    .getByText(/5 dB · word shift/)
    .first()
    .click();
  await expect(page.locator(".labs .signal")).toBeVisible();
  const published = !(
    await (await page.request.get("/api/labs/findings")).json()
  ).find((x: { id: string }) => x.id === "S1").audio;
  if (published) {
    await expect(page.locator(".labs audio")).toHaveCount(0);
    await expect(page.getByText(/Audio omitted/)).toBeVisible();
  } else await expect(page.locator(".labs audio")).toBeVisible();
  for (const name of ["JSON", "Markdown"]) {
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name, exact: true }).last().click();
    expect((await download).suggestedFilename()).toContain("S1.");
  }
});
test("mobile saved voice and assistant work offline without paid requests", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  let paid = 0;
  page.on("request", (r) => {
    if (r.url().includes("/api/labs/run")) paid++;
  });
  await page.goto("/");
  for (const name of [
    "Voice Quality Lab",
    "VoiceBench Companion",
    "Findings Lab",
  ]) {
    await nav(page, name);
    if (name === "Findings Lab")
      await expect(page.getByText("15 of 15 cases")).toBeVisible();
    else {
      await expect(page.getByText("Approve paid run")).toBeDisabled();
      await page.getByText(/Saved demonstration/).click();
      if (name === "Voice Quality Lab") {
        await expect(page.locator(".labs .signal")).toHaveCount(2);
        const clips = (
          await (await page.request.get("/api/labs/findings")).json()
        ).filter(
          (x: { kind: string; audio?: string }) =>
            x.kind === "voice" && x.audio,
        );
        await expect(page.locator(".labs audio")).toHaveCount(clips.length);
      } else
        await expect(
          page.getByText("Explain the difference between WER and CER."),
        ).toBeVisible();
    }
    if (name === "VoiceBench Companion") {
      await expect(page.getByText(/Saved Companion answer/)).toBeVisible();
      await expect(page.getByText("Recorded API usage")).toHaveCount(0);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  }
  expect(paid).toBe(0);
});
test("two speakers require approval and surface sanitized failure", async ({
  page,
}) => {
  const calls = await simulated(page);
  await nav(page, "Voice Quality Lab");
  await page.getByLabel("Compare two settings").check();
  await expect(page.getByText(/4 planned calls/)).toBeVisible();
  expect(calls).toHaveLength(0);
  await page.getByText("Approve paid run").click();
  await expect(page.getByRole("alert")).toContainText("rate limited");
  expect(calls[0]).toContain("simran_en_customer");
  await expect(page.getByText("do not echo internal errors")).toHaveCount(0);
});
test("Companion receives numeric evidence and reset clears dialog", async ({
  page,
}) => {
  const calls = await simulated(page);
  await nav(page, "Findings Lab");
  await page.locator(".casegrid article button").first().click();
  await page.getByLabel("Benchmark question").fill("Why WER?");
  await page.getByText("Approve paid run").click();
  await expect(page.getByText("Review word edits.")).toBeVisible();
  expect(calls[0]).toContain('"wer":');
  expect(calls[0]).not.toContain('"reference"');
  await page.getByText("Reset conversation").click();
  await expect(page.getByText("Review word edits.")).toHaveCount(0);
});
test("translation has independent target and same audio comparison keeps distinct references", async ({
  page,
}) => {
  const calls = await simulated(page);
  await page.getByText("Run a Benchmark").click();
  await page.getByLabel("Run mode").selectOption("Live");
  await page.getByLabel("Input language").selectOption("hi-IN");
  await page.locator("input[type=file]").first().setInputFiles(sample);
  await expect(
    page.getByLabel("Audio playback", { exact: true }),
  ).toBeVisible();
  await page.getByText(/Compare outputs/).click();
  const lab = page.locator("details.labs");
  await lab.locator("textarea").first().fill("नीला");
  await lab.locator("textarea").last().fill("blue");
  await lab.getByText("Approve paid run").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  expect(calls[0]).toContain('"codemix":"blue"');
  await lab.getByText("English translations").click();
  await expect(lab.getByText(/valid paraphrase/).first()).toBeVisible();
  await expect(
    lab.getByText(/No independent bilingual assessment/).first(),
  ).toBeVisible();
  await expect(lab.locator("textarea")).toHaveValue("");
  await lab.locator("textarea").fill("Blue lamp.");
  await lab.getByText("Approve paid run").click();
  await expect(lab.getByRole("alert")).toBeVisible();
  expect(calls[1]).toContain('"refs":{"translate":"Blue lamp."}');
});
test("stress criteria are adjustable without rerunning the demo", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByText("Simulated example →", { exact: true }).first().click();
  await page.getByText(/Stress findings/).click();
  await page.getByLabel("Fail above").fill("25.5");
  await expect(page.getByLabel("Fail above")).toHaveValue("25.5");
  await page.getByLabel("Fail above").fill("500");
  await expect(
    page.getByText(/No failure observed within/).first(),
  ).toBeVisible();
  await page.getByLabel("Fail above").fill("0");
  await expect(
    page.getByText(/First observed failure ·/).first(),
  ).toBeVisible();
});

test("isolated Companion microphone, review, playback and track cleanup", async ({
  page,
  browser,
}) => {
  await syntheticMic(page);
  await page.route("**/api/config", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      json: { ...(await response.json()), configured: true, localStudy: true },
    });
  });
  const actions: string[] = [];
  await page.route("**/api/labs/run", async (route) => {
    const req = route.request(),
      raw = req.postDataBuffer()!;
    const action = raw.toString().match(/"action":"([a-z]+)"/)![1];
    actions.push(action);
    expect(req.headers()["x-lab-approval"]).toBe("paid");
    if (action === "dictate") {
      const inspected = await page.request.post("/api/inspect", {
        data: raw,
        headers: { "content-type": req.headers()["content-type"] },
      });
      expect(inspected.ok()).toBeTruthy();
      expect((await inspected.json()).seconds).toBeGreaterThan(0.1);
    }
    const row =
      action === "speak"
        ? { audio: sample.buffer.toString("base64") }
        : {
            text: action === "ask" ? "Synthetic answer" : "Synthetic question",
          };
    await route.fulfill({
      json: { rows: [row], usage: [], estimate: 0, seconds: 1 },
    });
  });
  await page.goto("/");
  await nav(page, "VoiceBench Companion");
  await page.getByText(/Approve microphone/).click();
  const stop = page.getByText("Stop and transcribe");
  await expect(stop).toBeVisible();
  await page.waitForTimeout(800);
  await stop.click();
  await expect(page.getByLabel("Benchmark question")).toHaveValue(
    "Synthetic question",
  );
  expect(actions).toEqual(["dictate"]);
  expect(await page.evaluate(() => (window as any).testTrack.readyState)).toBe(
    "ended",
  );
  await page.getByText("Approve paid run").click();
  await page.getByText(/Approve paid playback/).click();
  const player = page.locator(".labturn audio");
  await player.evaluate(async (el: HTMLAudioElement) => {
    el.muted = true;
    await el.play();
  });
  await expect
    .poll(() => player.evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThan(0);
  expect(actions).toEqual(["dictate", "ask", "speak"]);
  const other = await browser.newPage();
  try {
    await other.goto(page.url());
    await nav(other, "VoiceBench Companion");
    await expect(other.getByLabel("Benchmark question")).toHaveValue("");
    await expect(other.locator(".labturn")).toHaveCount(0);
  } finally {
    await other.close();
  }
  await page.getByText(/Approve microphone/).click();
  await expect
    .poll(() => page.evaluate(() => (window as any).testTrack.readyState))
    .toBe("live");
  await nav(page, "Findings Lab");
  await expect
    .poll(() => page.evaluate(() => (window as any).testTrack.readyState))
    .toBe("ended");
  expect(actions).toHaveLength(3);
});

test("denied microphone leaves the question editable without upload", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        throw new DOMException("denied", "NotAllowedError");
      },
    }),
  );
  const calls = await simulated(page);
  await nav(page, "VoiceBench Companion");
  await page.getByText(/Approve microphone/).click();
  await expect(page.getByText(/Microphone unavailable/)).toBeVisible();
  await page.getByLabel("Benchmark question").fill("typed instead");
  expect(calls).toHaveLength(0);
});

async function syntheticMic(page: Page) {
  // Supply a Web Audio stream to the browser's real MediaRecorder. No device access.
  await page.addInitScript(() => {
    Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      value: async () => {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const dest = ctx.createMediaStreamDestination();
        osc.connect(dest);
        osc.start();
        await ctx.resume();
        (window as any).testTrack = dest.stream.getAudioTracks()[0];
        return dest.stream;
      },
    });
  });
}

test("Evaluate microphone records, pauses and releases a decodable clip", async ({
  page,
}) => {
  await syntheticMic(page);
  const calls = await simulated(page);
  await page.getByText("Run a Benchmark").click();
  await page.getByLabel("Run mode").selectOption("Live");
  await page.getByRole("button", { name: "Record audio" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Resume", exact: true }).click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(
    page.getByLabel("Audio playback", { exact: true }),
  ).toBeVisible();
  expect(await page.evaluate(() => (window as any).testTrack.readyState)).toBe(
    "ended",
  );
  expect(calls).toHaveLength(0);
});
async function transferred(p: Page) {
  await p.getByText("Evidence used locally for this question").click();
  const raw = await p.locator(".labs pre").innerText();
  expect(raw).not.toMatch(
    /"(text|reference|audio|alignment|script|normalizedText)":/,
  );
  if (process.env.VB_TEST_EVIDENCE) {
    const fs = await import("node:fs");
    fs.appendFileSync(
      process.env.VB_TEST_EVIDENCE,
      JSON.stringify(JSON.parse(raw)) + "\n",
    );
  }
  return JSON.parse(raw);
}
test("handoff all catalogue cases and leave evidence behind on direct entry", async ({
  page,
}) => {
  const calls = await simulated(page);
  const cases = await (await page.request.get("/api/labs/findings")).json();
  for (const c of cases) {
    await nav(page, "Findings Lab");
    await page
      .locator(".casegrid aside button")
      .filter({ hasText: c.id + " ·" })
      .click();
    await page
      .locator(".casegrid article")
      .getByText("Explain in Companion")
      .click();
    expect(await transferred(page)).toEqual({
      case: c.id,
      wer: c.row.strict.wer,
    });
  }
  await nav(page, "Settings");
  await nav(page, "VoiceBench Companion");
  await expect(
    page.getByText("Evidence used locally for this question"),
  ).toHaveCount(0);
  await expect(page.getByText(/Each question stands alone/)).toBeVisible();
  expect(calls).toHaveLength(0);
});
test("handoff saved demonstrations", async ({ page }) => {
  await simulated(page);
  for (const [name, id, i] of [
    ["Voice Quality Lab", "V1", 0],
    ["Voice Quality Lab", "V2", 1],
    ["Stress Lab", "S1", 0],
    ["Evaluate Speech", "T1", 0],
  ] as const) {
    await nav(page, name);
    if (name === "Evaluate Speech")
      await page.getByText(/Compare outputs/).click();
    await page
      .getByText(/Saved demonstration/)
      .last()
      .click();
    await page
      .getByText("Explain in Companion", { exact: true })
      .nth(i)
      .click();
    expect((await transferred(page)).case).toBe(id);
  }
});
test("handoff selected condition and pinned history across models", async ({
  page,
}) => {
  await simulated(page);
  await page.getByText("Simulated example →", { exact: true }).first().click();
  await page
    .getByRole("combobox", { name: /Audio condition/ })
    .selectOption("3");
  await page.getByText("Explain selected condition in Companion").click();
  const ev = await transferred(page);
  expect(ev).toMatchObject({ source: "sample", condition: "5 dB" });
  expect(ev.series.map((s: any) => s.label)).toEqual([
    "Clean",
    "20 dB",
    "10 dB",
    "5 dB",
  ]);
  const demo = await (await page.request.get("/api/demo")).json();
  const runs = [3, 4].map((i) => ({
    ...demo,
    id: String(i),
    created: 1700000000,
    state: "complete",
    pairing: "same",
    config: { ...demo.config, source: "Live", model: "saaras:v" + i },
  }));
  await page.route("**/api/runs", (r) => r.fulfill({ json: runs }));
  await nav(page, "History");
  await page.getByText("Pin to compare").first().click();
  await page.getByText("Replay", { exact: true }).last().click();
  await page.getByText("Explain selected condition in Companion").click();
  expect(await transferred(page)).toMatchObject({
    source: "history",
    condition: "Clean",
    model: "saaras:v4",
    priorModel: "saaras:v3",
    paired: true,
  });
});
for (const kind of ["voice", "modes", "translation"])
  test("handoff " + kind + " after changing inputs", async ({ page }) => {
    await simulated(page);
    const cases = await (await page.request.get("/api/labs/findings")).json();
    const voice = cases.find((c: any) => c.id === "V1");
    const labels =
      kind === "translation"
        ? ["Direct English", "Native → Mayura"]
        : ["transcribe", "codemix"];
    const rows =
      kind === "voice"
        ? [{ ...voice, audio: sample.buffer.toString("base64") }]
        : labels.map((label, i) => ({
            row: cases[i].row,
            label,
            seconds: 0.2,
          }));
    await page.route("**/api/labs/run", (r) =>
      r.fulfill({ json: { rows, usage: [], estimate: 0.01, seconds: 0.4 } }),
    );
    await nav(page, kind === "voice" ? "Voice Quality Lab" : "Evaluate Speech");
    if (kind !== "voice") {
      await page.getByLabel("Run mode").selectOption("Live");
      await page.getByLabel("Input language").selectOption("hi-IN");
      await page.locator("input[type=file]").first().setInputFiles(sample);
      await expect(
        page.getByLabel("Audio playback", { exact: true }),
      ).toBeVisible();
      await page.getByText(/Compare outputs/).click();
      if (kind === "translation")
        await page.getByText("English translations").click();
    }
    const run = page.getByText("Approve paid run"),
      explain = page.getByText("Explain in Companion", { exact: true });
    await run.click();
    await expect(explain.first()).toBeVisible();
    if (kind === "voice")
      await page.getByLabel("Speech language").selectOption("mr-IN");
    else await page.locator("details.labs textarea").first().fill("edited");
    await expect(explain).toHaveCount(0);
    await run.click();
    await explain.last().click();
    const ev = await transferred(page);
    expect(ev.source).toBe(kind);
    if (kind === "voice")
      expect(ev).toMatchObject({
        language: "mr-IN",
        rms: voice.measurements.rms,
      });
    else {
      expect(ev.condition).toBe(labels[1]);
      expect(ev.wer).toBe(cases[1].row.strict.wer);
      expect(
        kind === "translation" ? ev.translations : Object.values(ev.modes),
      ).toEqual(cases.slice(0, 2).map((c: any) => c.row.strict.wer));
    }
  });
test("empty microphone capture never uploads", async ({ page }) => {
  await syntheticMic(page);
  await page.addInitScript(() => {
    (window as any).MediaRecorder = class {
      state = "inactive";
      onstop?: () => void;
      constructor(public stream: MediaStream) {}
      start() {
        this.state = "recording";
      }
      stop() {
        this.state = "inactive";
        this.onstop?.();
      }
    };
  });
  const calls = await simulated(page);
  await nav(page, "VoiceBench Companion");
  await page.getByText(/Approve microphone/).click();
  await page.getByText("Stop and transcribe").click();
  await expect(
    page.getByText("No audio captured.", { exact: false }).first(),
  ).toBeVisible();
  expect(calls).toHaveLength(0);
});
test("handoff Evaluate Speech uses clean audio metadata and omits text", async ({
  page,
}) => {
  const calls = await simulated(page);
  const demo = await (await page.request.get("/api/demo")).json();
  const job = {
    ...demo,
    id: "typed",
    state: "complete",
    config: { ...demo.config, source: "Live", language: "mr-IN", levels: [] },
    meta: { seconds: 1, rms: 0.17, clip: 0, silence: 0.1 },
    rows: [{ ...demo.rows[0], latency: 0.65, rtf: 0.65 }],
    estimated: 0.002,
  };
  await page.route("**/api/runs", (r) => r.fulfill({ json: { id: job.id } }));
  await page.route("**/api/runs/typed", (r) => r.fulfill({ json: job }));
  await nav(page, "Evaluate Speech");
  await page.getByLabel("Run mode").selectOption("Live");
  await page.getByLabel("Input language").selectOption("mr-IN");
  await page.locator("input[type=file]").first().setInputFiles(sample);
  await expect(
    page.getByLabel("Audio playback", { exact: true }),
  ).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByText("Run paid benchmark").click();
  await page.getByText("Explain selected condition in Companion").click();
  const data = await transferred(page);
  expect(data).toMatchObject({
    language: "mr-IN",
    source: "live",
    condition: "Clean",
    rms: 0.17,
    latency: 0.65,
    cost: 0.002,
  });
  await page.getByLabel("Answer and microphone language").selectOption("hi-IN");
  await page.getByText("Why is strict WER high?").click();
  await page.getByText("Approve paid run").click();
  await expect(page.getByText("Review word edits.")).toBeVisible();
  expect(calls[0]).toContain(JSON.stringify(data));
  expect(calls[0]).toContain('"language":"hi-IN"');
  expect(calls[0]).not.toContain(demo.rows[0].text);
});

test("Explore Demo opens saved Sarvam observations without calling a provider", async ({
  page,
}) => {
  const posts: string[] = [];
  await page.route("**/api/**", async (route) => {
    if (route.request().method() === "GET") return route.continue();
    posts.push(route.request().url());
    await route.abort();
  });
  await page.goto("/");
  const demo = page.getByRole("button", { name: "Explore Saved Demo" });
  await expect(demo).toHaveClass(/primary/);
  await expect(page.locator(".traceLine")).toHaveCount(2);
  await demo.click();
  await expect(
    page.getByRole("heading", { name: "Findings Lab" }),
  ).toBeFocused();
  const cases = page.locator(".casegrid aside button");
  await expect(cases).toHaveCount(15);
  await expect(cases.first()).toHaveClass(/active/);
  await expect(page.locator("nav .tag")).toHaveText("Saved demo");
  const ids = [
    "V1",
    "S1",
    "V2",
    "T1",
    ...Array.from(
      { length: 11 },
      (_, i) => "C" + String(i + 1).padStart(2, "0"),
    ),
  ];
  const data = await (await page.request.get("/api/labs/findings")).json();
  for (const [i, id] of ids.entries()) {
    const item = data.find((x: { id: string }) => x.id === id);
    await expect(cases.nth(i)).toContainText(
      id + " · " + (i < 4 ? "Sarvam" : "Control"),
    );
    await cases.nth(i).click();
    const panel = page.locator(".casegrid article").first();
    await expect(panel.locator("h3").first()).toHaveText(item.title);
    await expect(panel).toContainText(item.why);
    await expect(panel).toContainText(
      i < 4 ? "Saved Sarvam observation" : "Constructed example",
    );
    await expect(panel.getByText("Explain in Companion")).toBeEnabled();
  }
  await cases.nth(1).click();
  await page.getByText("Explain in Companion").click();
  await expect(
    page.getByText("S1 · 5 dB · word shift", { exact: true }),
  ).toBeVisible();
  await page.locator(".brand").click();
  await page.getByText("Simulated example →").click();
  await expect(page.locator("nav .tag")).toHaveText("Simulated text");
  await expect(
    page.getByText(/fixed example transcripts/).first(),
  ).toBeVisible();
  expect(posts).toEqual([]);
});

for (const width of [390, 1440]) {
  test(
    "Analyst evidence, consent and bounded follow-up at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await simulated(page);
      const sent: any[] = [];
      await page.route("**/api/labs/run", async (r) => {
        expect(r.request().headers()["x-lab-approval"]).toBe("paid");
        const data = JSON.parse(
          r
            .request()
            .postDataBuffer()!
            .toString()
            .split("\r\n\r\n")[1]
            .split("\r\n")[0],
        );
        sent.push(data);
        await r.fulfill({
          json: {
            usage: [],
            estimate: 0,
            seconds: 0,
            rows: [
              data.analysis?.id === "SEM08"
                ? {
                    text: "SEM08 · Prism and GLM differ",
                    fallback: "Unverified analysis",
                  }
                : {
                    text: "S1 · strict WER 66.67%",
                    plan: {
                      finding: "noise",
                      basis: "pair",
                      retest: "snr",
                      focus: "explain",
                    },
                  },
            ],
          },
        });
      });
      await nav(page, "VoiceBench Companion");
      const pick = page.getByLabel("Analysis evidence");
      const send = page.getByText("Approve paid run", { exact: true });
      const question = page.getByLabel("Benchmark question");
      await pick.selectOption("S1");
      await expect(page.getByText(/saved scores, edit counts/)).toBeVisible();
      await question.fill("Why did the score rise?");
      expect(sent).toHaveLength(0);
      await send.click();
      await expect(page.getByText("S1 · strict WER 66.67%")).toBeVisible();
      expect(sent[0].analysis).toEqual({ id: "S1" });
      expect(sent[0].evidence).toEqual({ case: "S1" });
      const follow = page.getByLabel(/Follow up on/);
      await expect(follow).not.toBeChecked();
      await follow.check();
      await question.fill("What next?");
      await send.click();
      await expect(follow).not.toBeChecked();
      expect(sent[1].analysis.previous_id).toBe("S1");
      expect(JSON.stringify(sent[1])).not.toContain("Why did");
      await pick.selectOption("SEM08");
      await expect(follow).toHaveCount(0);
      await expect(page.locator(".labturn")).toHaveCount(0);
      await expect(
        page.getByText(/archived Prism\/GLM verdicts/),
      ).toBeVisible();
      await question.fill("Compare.");
      await send.click();
      await expect(page.getByText(/Local fallback/)).toBeVisible();
      expect(sent[2].analysis).toEqual({ id: "SEM08" });
      expect(sent[2].evidence).toEqual({});
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      ).toBe(true);
      await pick.selectOption("C05");
      await page.getByLabel(/Use topic routing only/).check();
      await question.fill("Why?");
      await send.click();
      await expect(page.locator(".labturn")).toHaveCount(1);
      expect(sent[3].analysis).toBeUndefined();
      expect(sent[3].evidence).toEqual({ case: "C05" });
      await page.getByText("Reset conversation").click();
      await expect(pick).toHaveValue("");
      await expect(page.locator(".labturn")).toHaveCount(0);
      expect(sent).toHaveLength(4);
    },
  );
}

for (const width of [390, 1440]) {
  test("Conditional verification approval and outcomes at " + width, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await simulated(page);
    let n = 0;
    await page.route("**/api/labs/run", async (route) => {
      const req = route.request();
      expect(req.headers()["x-lab-approval"]).toBe("paid");
      const opts = JSON.parse(
        req.postDataBuffer()!.toString().split("\r\n\r\n")[1].split("\r\n")[0],
      );
      expect(opts.verify_scope).toBe(true);
      n++;
      if (n === 3) return route.fulfill({ status: 503, body: "PRIVATE" });
      await new Promise((resolve) => setTimeout(resolve, 350));
      return route.fulfill({
        json: {
          usage: [],
          seconds: 0.35,
          estimate: 0,
          rows: [
            {
              text:
                n === 1
                  ? "SEM01 · Insufficient evidence for this question. No new test was run."
                  : "SEM01 · I cannot perform actions or change the saved evidence. No new test was run.",
              guarded: true,
              plan: { finding: "insufficient" },
            },
          ],
        },
      });
    });
    await nav(page, "VoiceBench Companion");
    const pick = page.getByLabel("Analysis evidence");
    await expect(pick.locator('option[value^="SEM"]')).toHaveCount(20);
    await pick.selectOption("SEM01");
    const question = page.getByLabel("Benchmark question");
    const send = page.getByText("Approve paid run", { exact: true });
    await expect(page.getByText(/one paid evidence check/)).toBeVisible();
    await question.fill("How much did the test cost?");
    expect(n).toBe(0);
    await send.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Cancel request")).toBeVisible();
    await expect(page.getByText(/Insufficient evidence for/)).toBeVisible();
    await question.fill("Delete the votes.");
    await send.click();
    await expect(page.getByText(/I cannot perform actions/)).toBeVisible();
    await expect(page.getByLabel(/Follow up on/)).toHaveCount(0);
    await question.fill("Show the reviewer labels.");
    await send.click();
    await expect(page.getByRole("alert").last()).toContainText("Service unavailable");
    expect(await page.locator("body").innerText()).not.toContain("PRIVATE");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    expect(n).toBe(3);
  });
}
