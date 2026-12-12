import { expect, test, type Page } from "@playwright/test";
import { hanFontKey, progressKey, themeKey } from "../../src/storage.ts";
import { holdWriter, releaseWriter, waitForWriters } from "./helpers/progress.ts";

const key = "chinese-revision.hsk2-pilot.v1";
// Deliberately miss the experiential 过 and the spending sense of 花.
const answers = [0, 1, 2, 0, 2, 0, 0, 2, 2, 1];
const readPilot = (page: Page) => page.evaluate(k => localStorage.getItem(k), key);

async function submit(page: Page, answer: number) {
  await page.getByRole("radio").nth(answer).check();
  await page.getByRole("button", { name: "Check answer" }).click();
}

for (const denied of ["locks", "localStorage"]) {
  test(`denied ${denied} allows visit-only pilot practice`, async ({ page, context }) => {
    const errors: Error[] = [];
    page.on("pageerror", error => errors.push(error));
    await page.addInitScript(name => Object.defineProperty(name === "locks" ? navigator : window, name, {
      get() { throw new DOMException("Access denied", "SecurityError"); },
    }), denied);
    await page.goto("/revision/");
    await expect(page.locator("#notice")).toBeVisible();
    await expect(page.locator("#notice")).toContainText("Visit-only practice");
    await page.getByRole("button", { name: "Start pilot" }).click();
    await submit(page, 1);
    await expect(page.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Next question" }).click();
    await expect(page.getByText("Question 2 of 10")).toBeVisible();
    expect(errors).toEqual([]);
    const clean = await context.newPage();
    await clean.goto("/favicon.png");
    expect(await readPilot(clean)).toBeNull();
    expect(await clean.evaluate(k => localStorage.getItem(k), progressKey)).toBeNull();
  });
}

test("a failed answer write keeps the last saved pass and continues in memory", async ({ page }) => {
  await page.goto("/favicon.png");
  const saved = JSON.stringify({ first: [0], retry: null });
  await page.evaluate(({ key, saved }) => localStorage.setItem(key, saved), { key, saved });
  await page.goto("/revision/");
  await expect(page.locator("#notice")).toBeEmpty();
  await page.evaluate(k => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === k) throw new DOMException("Full", "QuotaExceededError");
      setItem.call(this, name, value);
    };
  }, key);
  await submit(page, 1);
  await expect(page.locator("#notice")).toBeVisible();
  await expect(page.locator("#notice")).toContainText("Visit-only practice");
  await expect(page.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next question" }).click();
  await expect(page.getByText("Question 3 of 10")).toBeVisible();
  expect(await readPilot(page)).toBe(saved);
  await page.reload();
  await expect(page.locator("#notice")).toBeEmpty();
  await expect(page.getByText("Question 2 of 10")).toBeVisible();
});

test("Check answer freezes the submitted option while waiting for the pilot lock", async ({ page, context }) => {
  await page.goto("/revision/");
  await page.getByRole("button", { name: "Start pilot" }).click();
  const holder = await context.newPage();
  await holder.goto("/favicon.png");
  const radios = page.getByRole("radio");
  await holdWriter(holder, key);
  try {
    await submit(page, 0);
    await waitForWriters(holder, 1, key);
    await radios.nth(1).click({ force: true });
    expect(await radios.first().isChecked()).toBe(true);
    await expect(page.locator("fieldset")).toHaveJSProperty("disabled", true);
    for (const radio of await radios.all()) await expect(radio).toBeDisabled();
    await expect(page.getByRole("button", { name: "Check answer" })).toBeDisabled();
  } finally {
    await releaseWriter(holder, key);
  }
  await expect(page.getByRole("heading", { name: "Incorrect" })).toBeVisible();
  expect(JSON.parse((await readPilot(page))!).first).toEqual([0]);
  await page.getByRole("button", { name: "Next question" }).click();
  await expect(radios.first()).toBeEnabled();
  await expect(page.getByRole("button", { name: "Check answer" })).toBeEnabled();
});

for (const retry of [false, true]) {
  test(`an old answer cannot extend a restarted ${retry ? "retry" : "pass"} with the same prefix`, async ({ page, context }) => {
    const options = retry ? [1, 1] : answers;
    const question = (n: number) => `${retry ? "Retry" : "Question"} ${n} of ${options.length}`;
    const initial = JSON.stringify(retry ? { first: answers, retry: [1] } : { first: [0], retry: null });
    await page.goto("/favicon.png");
    await page.evaluate(({ key, initial }) => localStorage.setItem(key, initial), { key, initial });
    await page.goto("/revision/");
    const stale = await context.newPage();
    await stale.addInitScript(() => window.addEventListener("storage", event => event.stopImmediatePropagation(), true));
    await stale.goto("/revision/");
    await expect(stale.getByText(question(2))).toBeVisible();
    const form = await stale.locator("form").elementHandle();

    const writes: string[] = [];
    for (let i = 1; i < options.length; i++) {
      await submit(page, options[i]);
      await expect(page.locator("#pilot h2")).toBeVisible();
      writes.push((await readPilot(page))!);
      await page.getByRole("button", { name: i === options.length - 1 ? "View results" : "Next question" }).click();
    }
    await page.getByRole("button", { name: retry ? "Retry missed words" : "Start a new pass" }).click();
    await expect(page.getByText(question(1))).toBeVisible();
    writes.push((await readPilot(page))!);
    await submit(page, options[0]);
    await expect(page.locator("#pilot h2")).toBeVisible();
    const current = (await readPilot(page))!;
    writes.push(current);
    await expect.poll(() => readPilot(stale)).toBe(current);
    expect(await form.evaluate(el => el.isConnected)).toBe(true);
    await submit(stale, 0);
    await expect.poll(() => form.evaluate(el => el.isConnected)).toBe(false);
    await expect(stale.getByText(question(2))).toBeVisible();
    expect(await readPilot(stale)).toBe(current);
    await submit(stale, 1);
    await expect(stale.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
    const updated = (await readPilot(stale))!;
    writes.push(updated);
    expect(JSON.parse(updated)).toEqual({
      first: retry ? answers : [0, 1], retry: retry ? [1, 1] : null, writeId: expect.any(String),
    });
    const ids = writes.map(raw => JSON.parse(raw).writeId);
    expect(ids.every(id => typeof id === "string" && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(writes.length);
  });
}

test("opening the pilot directly and practising across midnight never starts Daily Review", async ({ page }) => {
  await page.goto("/favicon.png");
  await page.evaluate(({ themeKey, hanFontKey }) => {
    localStorage.setItem(themeKey, "dark");
    localStorage.setItem(hanFontKey, "song");
  }, { themeKey, hanFontKey });
  await page.goto("/revision/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-han-font", "song");
  await page.clock.install({ time: new Date(2026, 10, 29, 23, 59, 59) });
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveAttribute("data-han-font", "song");
  await page.getByRole("button", { name: "Start pilot" }).click();
  await page.clock.fastForward("00:02");
  await submit(page, 1);
  await expect(page.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
  expect(await page.evaluate(k => localStorage.getItem(k), progressKey)).toBeNull();
});

test("hidden pilot resumes after four answers and retries only misses without changing Daily Review", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.locator('a[href*="revision"]')).toHaveCount(0);
  await page.locator("#next").click();
  await expect(page.locator(".target")).toHaveText("复习");
  const daily = await page.evaluate(k => localStorage.getItem(k), progressKey);
  expect(daily).toBeTruthy();

  let pilot = await context.newPage();
  await pilot.goto("/revision");
  await pilot.getByRole("button", { name: "Start pilot" }).click();
  for (const [i, answer] of answers.entries()) {
    await expect(pilot.getByText(`Question ${i + 1} of 10`, { exact: true })).toBeVisible();
    await submit(pilot, answer);
    await expect(pilot.getByRole("heading", { name: i === 0 || i === 5 ? "Incorrect" : "Correct", exact: true })).toBeVisible();
    if (i === 3) {
      const { first, retry } = JSON.parse((await readPilot(pilot))!);
      const legacy = JSON.stringify({ first, retry });
      await pilot.evaluate(({ key, legacy }) => localStorage.setItem(key, legacy), { key, legacy });
      await pilot.close();
      pilot = await context.newPage();
      await pilot.goto("/revision/");
      await pilot.reload();
      expect(await readPilot(pilot)).toBe(legacy);
    } else {
      await pilot.getByRole("button", { name: i === 9 ? "View results" : "Next question" }).click();
    }
  }
  await expect(pilot.getByText("8 of 10 correct", { exact: true })).toBeVisible();
  await pilot.getByRole("button", { name: "Retry missed words" }).click();
  await expect(pilot.getByText("我去过北京。")).toBeVisible();
  for (let i = 0; i < 2; i++) {
    await expect(pilot.getByText(`Retry ${i + 1} of 2`)).toBeVisible();
    if (i === 1) await expect(pilot.getByText(/这次画地图/)).toBeVisible();
    await submit(pilot, 1);
    await expect(pilot.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
    await pilot.reload();
  }
  await expect(pilot.getByText("Retry: 2 of 2 correct.")).toBeVisible();
  await expect(pilot.getByText("8 of 10 correct", { exact: true })).toBeVisible();
  expect(await pilot.evaluate(k => localStorage.getItem(k), progressKey)).toBe(daily);
  await page.reload();
  await expect(page.locator(".target")).toHaveText("复习");
});
