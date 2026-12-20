import { test, expect } from "@playwright/test";
test("rehearsal uses local voices only and preserves the previous draft", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const voices = [
      { lang: "en-GB", name: "remote", localService: false },
      { lang: "en-US", name: "local", localService: true },
    ];
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => voices,
        addEventListener() {},
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = [u.text, u.rate, u.voice?.name].join(
            "|",
          );
          u.onend?.(new Event("end") as SpeechSynthesisEvent);
        },
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
  });
  await page.goto("/zh/?lang=zh");
  await expect(page.locator("body")).toHaveAttribute("data-dict", "ready");
  await page.fill("#script-input", "My saved draft.");
  await page.goto("/zh/guides/second-language-intonation/");
  await page.click("[data-listen]");
  await expect(page.locator("#listen-dialog option")).toHaveCount(1);
  await page.check("#listen-dialog input");
  await page.click("[data-next]");
  await page.click("[data-play]");
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "I sent the file.|0.75|local",
  );
  await page.click("[data-all]");
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "Which one do you need?|0.75|local",
  );
  await page.click("[data-close]");
  await page.click('a[href*="lesson="]');
  await expect(page.locator("#script-input")).toHaveValue(/^Did you send/);
  await expect(page.locator("[data-listen]")).toContainText("先听一遍");
  await page.click("[data-listen]");
  await expect(page.locator("#listen-dialog [data-cue]")).toContainText("SEND");
  expect(
    await page.evaluate(() => localStorage.getItem("sp.recent")),
  ).toContain("My saved draft.");
});
