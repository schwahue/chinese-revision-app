import { expect, test } from "@playwright/test";
import { holdWriter, readProgress, releaseWriter, waitForWriters } from "./helpers/progress.ts";
import { progressKey } from "../../src/storage.ts";
import { activePrompt, localDay } from "../../src/review/review.ts";
import { bank, reviewPool, sentenceText } from "../../src/vocabulary.ts";

test("Review honours saved levels without displaying the picker", async ({ page, context }) => {
  await page.goto("/favicon.png");
  await page.evaluate(({ key, day }) => {
    localStorage.setItem(key, JSON.stringify({ day, reviewLevels: [1, 2], credited: [], history: {}, prompt: null }));
  }, { key: progressKey, day: localDay() });
  await page.goto("/");
  await expect(page.locator(".target")).toBeVisible();
  await expect(page.locator("#review-levels")).toHaveCount(0);
  const first = await readProgress(page);
  expect([1, 2]).toContain(bank[first.prompt.word].level);
  await page.locator(".target").click();
  await expect.poll(async () => (await readProgress(page)).prompt.looked).toBe(true);
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.locator(".target")).toBeVisible();
  expect((await readProgress(other)).prompt).toEqual({ ...first.prompt, looked: true });
  await other.locator("#next").click();
  await expect.poll(async () => (await readProgress(page)).credited).toContain(first.prompt.word);
  await page.reload();
  await expect(page.locator(".target")).toBeVisible();
  expect((await readProgress(page)).reviewLevels).toEqual([1, 2]);
});

test("an exhausted level opens Word Bank and preserves credits", async ({ page }) => {
  await page.goto("/favicon.png");
  await page.evaluate(({ key, day, credited }) => {
    localStorage.setItem(key, JSON.stringify({ day, reviewLevels: [2], credited, history: {}, prompt: null }));
  }, { key: progressKey, day: localDay(), credited: reviewPool([2]) });
  await page.goto("/");
  await expect(page.getByLabel("Word collection")).toHaveValue("3");
  await page.locator("#review").click();
  await expect(page.getByText("You’ve reviewed every word in these levels today.")).toBeVisible();
  await expect(page.locator("#next")).toHaveCount(0);
  expect((await readProgress(page)).credited).toHaveLength(200);
});

test("a v3 session imports once with Level 3 and keeps its unfinished lookup", async ({ page }) => {
  const day = localDay();
  const legacy = { day, credited: ["借"], history: { 借: { last: day, due: day, visits: 2, step: 1 } },
    prompt: { word: "复习", sentence: "我 在 复习 课文 。", id: "old-v3", example: 0, looked: true } };
  await page.goto("/favicon.png");
  await page.evaluate(s => localStorage.setItem("chinese-revision.v3", JSON.stringify(s)), legacy);
  await page.goto("/");
  await expect(page.locator(".target")).toHaveText("复习");
  expect(await readProgress(page)).toEqual({ ...legacy, reviewLevels: [3], myWords: [], custom: {}, extraHSK: false });
  await page.evaluate(() => localStorage.setItem("chinese-revision.v3", "{}"));
  await page.reload();
  await expect(page.locator(".target")).toHaveText("复习");
  expect(await readProgress(page)).toEqual({ ...legacy, reviewLevels: [3], myWords: [], custom: {}, extraHSK: false });
});

async function expectPractice(page: import("@playwright/test").Page, level: number) {
  await expect(page.getByRole("button", { name: "End practice" })).toBeVisible();
  const prompt = activePrompt(await readProgress(page));
  if (!prompt || prompt.kind === "word") throw new Error("Expected an HSK sentence");
  await expect(page.locator(".sentence .target")).toHaveText(bank[prompt.word].hanzi ?? prompt.word);
  expect(bank[prompt.word].level).toBe(level);
  for (const token of prompt.sentence.split(" ")) {
    if (bank[token]) expect(bank[token].level, token).toBeLessThanOrEqual(level);
  }
  return prompt;
}

test("only numbered collections show practice beside the picker at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto("/");
  await page.locator("#bank").click();
  const picker = page.getByLabel("Word collection");
  const practise = page.getByRole("button", { name: /^Practise HSK/ });
  await expect(practise).toBeHidden();
  for (const level of ["1", "2", "3"]) {
    await picker.selectOption(level);
    await expect(practise).toHaveAccessibleName("Practise HSK " + level);
    const button = (await practise.boundingBox())!;
    const select = (await picker.boundingBox())!;
    expect(button.x).toBeGreaterThanOrEqual(select.x + select.width);
    expect(button.y).toBeCloseTo(select.y, 0);
    expect(button.x + button.width).toBeLessThanOrEqual(320);
  }
  await picker.selectOption("all");
  await expect(practise).toBeHidden();
});

test("HSK 1 ignores the search and keeps a third visit to 房间 within level", async ({ page }) => {
  const history = { 房间: { last: "2025-01-01", due: "2025-01-08", step: 2, visits: 2, lastExample: "房间 里 有点儿 热 。" } };
  await page.goto("/favicon.png");
  await page.evaluate(({ key, day, history }) => {
    localStorage.setItem(key, JSON.stringify({ day, reviewLevels: [3], history, credited: [], prompt: null }));
  }, { key: progressKey, day: localDay(), history });
  await page.goto("/");
  await page.locator("#bank").click();
  await page.getByLabel("Word collection").selectOption("1");
  await page.getByLabel("Search by pinyin or Chinese").fill("猫");
  await expect(page.locator("[data-word]")).toHaveCount(1);
  await page.getByRole("button", { name: "Practise HSK 1" }).click();
  await expect(page.locator(".target")).toHaveText("房间");
  await expectPractice(page, 1);
});

test("Next stays in HSK 2 after reload and End practice refocuses the unfinished daily lookup at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 768 });
  await page.goto("/favicon.png");
  await page.evaluate(({ key, day }) => {
    localStorage.setItem(key, JSON.stringify({ day, reviewLevels: [1, 3], history: {}, credited: [], prompt: null }));
  }, { key: progressKey, day: localDay() });
  await page.goto("/");
  await page.locator(".target").click();
  await page.locator("#back").click();
  await expect.poll(async () => (await readProgress(page)).prompt.looked).toBe(true);
  const daily = (await readProgress(page)).prompt;
  await page.locator("#bank").press("Enter");
  await page.getByLabel("Word collection").selectOption("2");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Practise HSK 2" })).toBeFocused();
  await page.keyboard.press("Enter");
  const first = await expectPractice(page, 2);
  const sentence = page.locator(".sentence");
  const status = page.getByText("HSK 2 practice", { exact: true });
  const end = page.getByRole("button", { name: "End practice", exact: true });
  await expect(sentence).toBeFocused();
  await expect(status).toBeInViewport({ ratio: .99 });
  await expect(end).toBeInViewport({ ratio: .99 });
  await page.reload();
  expect(await expectPractice(page, 2)).toEqual(first);
  await page.locator("#next").press("Enter");
  await expect(page.locator(".progress-stack")).toHaveAccessibleName(/1 word reviewed/);
  expect((await expectPractice(page, 2)).word).not.toBe(first.word);
  await page.keyboard.press("Shift+Tab");
  await expect(end).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".target")).toHaveText(bank[daily.word].hanzi ?? daily.word);
  await expect(sentence).toHaveText(sentenceText(daily.sentence));
  await expect(sentence).toBeFocused();
  await expect(status).toBeHidden();
  await expect(end).toBeHidden();
  expect(await readProgress(page)).toMatchObject({ reviewLevels: [1, 3], prompt: daily, credited: [first.word] });
});

for (const [key, focus] of [["Enter", ".sentence"], ["Shift+Tab", "#bank"]]) {
  test(`End practice followed by ${key} while saving leaves focus on ${focus}`, async ({ page }) => {
    await page.goto("/");
    await page.locator("#bank").click();
    await page.getByLabel("Word collection").selectOption("1");
    await page.getByRole("button", { name: "Practise HSK 1" }).click();
    const end = page.getByRole("button", { name: "End practice" });
    await expect(end).toBeVisible();
    await holdWriter(page);
    try {
      await end.press("Enter");
      await waitForWriters(page, 1);
      await page.keyboard.press(key);
    } finally {
      await releaseWriter(page);
    }
    await expect(end).toBeHidden();
    await expect(page.locator(focus)).toBeFocused();
  });
}

test("End practice keeps a credit queued first in another tab", async ({ page, context }) => {
  await page.goto("/");
  await page.locator("#bank").click();
  await page.getByLabel("Word collection").selectOption("2");
  await page.getByRole("button", { name: "Practise HSK 2" }).click();
  const { word } = await expectPractice(page, 2);
  const { prompt } = await readProgress(page);
  const other = await context.newPage();
  await other.goto("/");
  await expectPractice(other, 2);
  await page.bringToFront();
  await holdWriter(page);
  try {
    await other.locator("#next").press("Enter");
    await waitForWriters(page, 1);
    await page.getByRole("button", { name: "End practice" }).press("Enter");
    await waitForWriters(page, 2);
  } finally {
    await releaseWriter(page);
  }
  await expect(other.locator("#end-practice")).toBeHidden();
  await page.reload();
  await expect(page.locator(".sentence")).toHaveText(sentenceText(prompt.sentence));
  const saved = await readProgress(page);
  expect(saved.prompt).toEqual(prompt);
  expect(saved.credited).toEqual([word]);
  expect(saved.history[word].visits).toBe(1);
  expect(saved.practice).toBeUndefined();
});

test("Review personal words ends HSK 3 practice", async ({ page }) => {
  await page.goto("/");
  await page.locator("#bank").click();
  await page.getByRole("button", { name: "Add word", exact: true }).click();
  await page.getByLabel("Search by pinyin").fill("xuexi");
  await page.getByRole("button", { name: "Add 学习 xuéxí" }).click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByLabel("Word collection").selectOption("3");
  await page.getByRole("button", { name: "Practise HSK 3" }).click();
  await expectPractice(page, 3);
  await page.locator("#bank").click();
  await page.getByRole("button", { name: "Review personal words" }).click();
  await expect(page.locator(".target")).toHaveText("学习");
  await expect(page.getByRole("button", { name: "End practice" })).toBeHidden();
});

for (const action of ["Review personal words", "Practise"]) {
  test(action + " keeps help on a level word just saved to Personal", async ({ page }) => {
    await page.goto("/");
    await page.locator("#bank").click();
    await page.getByLabel("Word collection").selectOption("1");
    await page.getByRole("button", { name: "Practise HSK 1" }).click();
    const first = await expectPractice(page, 1);
    await page.locator(".target").click();
    await page.getByRole("button", { name: "Save to Personal" }).click();
    await expect(page.getByRole("button", { name: "Saved in Personal" })).toBeVisible();
    await page.locator("#back").click();
    await page.locator("#bank").click();
    if (action === "Practise") await page.locator("[data-word]").click();
    await page.getByRole("button", { name: action, exact: true }).click();
    await expect(page.locator("#end-practice")).toHaveCount(0);
    await expect(page.locator(".target")).toBeVisible();
    expect((await readProgress(page)).prompt).toMatchObject({ ...first, personal: true, looked: true });
    await page.locator("#next").click();
    await expect.poll(async () => (await readProgress(page)).history[first.word]?.step).toBe(0);
  });
}

test("repairing an obsolete daily sentence leaves the level session intact", async ({ page }) => {
  await page.goto("/");
  await page.locator("#bank").click();
  await page.getByLabel("Word collection").selectOption("1");
  await page.getByRole("button", { name: "Practise HSK 1" }).click();
  const first = await expectPractice(page, 1);
  await page.evaluate(key => {
    const data = JSON.parse(localStorage.getItem(key)!);
    data.prompt.sentence = "retired";
    localStorage.setItem(key, JSON.stringify(data));
  }, progressKey);
  await page.reload();
  expect(await expectPractice(page, 1)).toEqual(first);
  await page.getByRole("button", { name: "End practice" }).click();
  await expect(page.locator(".target")).toHaveText("借");
});
