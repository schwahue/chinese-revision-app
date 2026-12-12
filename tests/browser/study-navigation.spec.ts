import { expect, test, type Page } from "@playwright/test";
import { progressKey } from "../../src/storage.ts";
import { fresh } from "../../src/review/review.ts";
import { holdWriter, readProgress, releaseWriter, seedProgress, waitForWriters } from "./helpers/progress.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const filter = (page: Page) => page.getByRole("searchbox", { name: "Search by pinyin or Chinese" });

test("the Review tab resumes a lookup while Personal has a separate explicit start", async ({ page }) => {
  await page.goto("/");
  await page.locator(".target").click();
  await expect.poll(async () => (await readProgress(page)).prompt.looked).toBe(true);
  const before = await readProgress(page);
  await page.locator("#back").click();
  await button(page, "Word Bank").click();
  await button(page, "Add word").click();
  await page.locator("#query").fill("xuexi");
  await button(page, "Add 学习 xuéxí").click();
  await button(page, "Done").click();
  await button(page, "Review").click();
  await expect(page.locator(".target")).toHaveText("借");
  expect((await readProgress(page)).prompt).toEqual(before.prompt);
  await button(page, "Word Bank").click();
  await expect(button(page, "Review personal words")).toHaveText("Review personal words");
  await button(page, "Review personal words").click();
  await expect(page.locator(".target")).toHaveText("学习");
  expect((await readProgress(page)).credited).toEqual([]);
});

test("filtered browsing keeps collection, page, exact sense and focus across Settings and browser navigation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/");
  await button(page, "Word Bank").click();
  const picker = page.getByLabel("Word collection");
  await picker.selectOption("all");
  await filter(page).fill("s");
  await button(page, "Page 2").click();
  const word = await page.locator("[data-word]").last().getAttribute("data-word");
  const row = page.locator(`[data-word="${word}"]`);
  await row.focus();
  const scroll = await page.evaluate(() => window.scrollY);
  expect(scroll).toBeGreaterThan(0);
  await row.press("Enter");
  const title = await page.locator(".headword h1").innerText();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Chinese font")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".headword h1")).toHaveText(title);
  await page.goBack();
  await expect(picker).toHaveValue("all");
  await expect(filter(page)).toHaveValue("s");
  await expect(button(page, "Page 2")).toHaveAttribute("aria-current", "page");
  await expect(row).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await page.goForward();
  await expect(page.locator(".headword h1")).toHaveText(title);
  await page.locator("#back").click();
  await expect(row).toBeFocused();
  await picker.selectOption("1");
  await expect(filter(page)).toHaveValue("");
  await filter(page).fill("还");
  await expect(filter(page)).toHaveCSS("font-family", /Study Hei/);
  await expect(page.locator('[data-word="还"]')).toBeVisible();
  await expect(page.locator('[data-word="还#678"]')).toHaveCount(0);
  await picker.selectOption("3");
  await filter(page).fill("huan2");
  await expect(filter(page)).toHaveCSS("font-family", /Andika/);
  await page.locator('[data-word="还#678"]').click();
  await expect(page.locator(".headword em")).toHaveText("huán");
  await button(page, "Save to Personal").click();
  await expect(button(page, "Saved in Personal")).toBeDisabled();
  await page.goBack();
  await expect(filter(page)).toHaveValue("huan2");
  await expect(page.locator('[data-word="还#678"]')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await readProgress(page)).myWords).toEqual(["还#678"]);
});

test("saving from a sentence keeps the guide and prompt intact and syncs with Personal", async ({ page, context }) => {
  await page.goto("/");
  await button(page, "想").click();
  await page.locator("summary").click();
  await expect(page.locator(".strokes")).toBeVisible();
  const before = await readProgress(page);
  const other = await context.newPage();
  await other.goto("/");
  await button(other, "Word Bank").click();
  await holdWriter(other);
  try {
    await button(page, "Save to Personal").click();
    await waitForWriters(page, 1);
  } finally {
    await releaseWriter(other);
  }
  await expect(button(page, "Saved in Personal")).toBeDisabled();
  await button(page, "Saved in Personal").dispatchEvent("click");
  expect(await readProgress(page)).toEqual({ ...before, myWords: ["想"] });
  await expect(page.locator("details[open] .strokes")).toBeVisible();
  await other.locator('[data-word="想"]').click();
  await button(other, "Remove from Personal").click();
  await expect(button(page, "Save to Personal")).toBeEnabled();
  await expect(page.locator("details[open] .strokes")).toBeVisible();
  await page.goBack();
  await expect(button(page, "想")).toBeFocused();
  expect((await readProgress(page)).prompt).toEqual(before.prompt);
});

test("Personal search respects custom words, composition, empty results and the whole review list", async ({ page }) => {
  const saved = fresh();
  saved.myWords = ["书", "花", "花#357", "custom-tea"];
  saved.custom["custom-tea"] = { hanzi: "牛奶茶", pinyin: "niú nǎi chá" };
  await seedProgress(page, saved);
  await button(page, "Word Bank").click();
  const query = filter(page);
  await query.fill("niunaicha");
  await expect(page.locator("[data-word]")).toHaveText([/牛奶茶/]);
  await query.fill("没有这个词");
  await expect(page.getByText("No matches in Personal.")).toBeVisible();
  await button(page, "Clear search").click();
  await expect(query).toBeFocused();
  await expect(page.locator("[data-word]")).toHaveCount(4);
  await query.fill("花");
  await expect(page.locator("[data-word]")).toHaveCount(2);
  await query.evaluate((input: HTMLInputElement) => {
    input.dispatchEvent(new CompositionEvent("compositionstart"));
    input.value = "牛奶";
    input.dispatchEvent(new InputEvent("input", { isComposing: true, bubbles: true }));
  });
  await expect(page.locator("[data-word]")).toHaveCount(2);
  await query.dispatchEvent("compositionend");
  await expect(page.locator("[data-word]")).toHaveText([/牛奶茶/]);
  await page.locator("[data-word]").click();
  await expect(page.locator("#edit-custom")).toBeVisible();
  await page.goBack();
  await expect(query).toHaveValue("牛奶");
  await button(page, "Review personal words").click();
  await expect(page.locator(".target")).toHaveText("书");
});

test("visible progress advances to the next bamboo goal and stays readable after thirty", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 650 });
  await page.goto("/");
  const count = page.locator(".progress-count");
  await expect(count).toHaveText("0 / 10");
  for (let n = 1; n <= 31; n++) {
    await page.locator("#next").click();
    if ([10, 15, 30].includes(n)) await button(page, "Continue").click();
    if ([10, 15, 29, 30].includes(n)) {
      await page.locator(".target").focus();
      const panel = await page.locator("#entry").boundingBox();
      const rect = await count.boundingBox();
      expect(rect!.x + rect!.width).toBeLessThanOrEqual(panel!.x);
    }
    const goal = [10, 15, 30].find(x => x > n);
    await expect(count).toHaveText(goal ? n + " / " + goal : String(n));
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("a legacy index still restores the exact sentence and lookup after level ordering changes", async ({ page }) => {
  const saved = fresh();
  const prompt = { word: "出", example: 0, id: "prior", looked: true };
  await page.goto("./favicon.png");
  await page.evaluate(({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: progressKey, data: { ...saved, prompt } });
  await page.goto("/");
  await expect(page.locator(".sentence")).toHaveText("每人出五元，一共一千元。");
  expect((await readProgress(page)).prompt).toMatchObject({ id: "prior", looked: true, word: "出" });
  await page.reload();
  await expect(page.locator(".sentence")).toHaveText("每人出五元，一共一千元。");
});

test("browser Back reaches the completed Personal session after the last word is finished elsewhere", async ({ page, context }) => {
  await seedProgress(page, { ...fresh(), myWords: ["学习"] });
  await page.locator(".target").click();
  const other = await context.newPage();
  await other.goto("/");
  await other.locator("#next").click();
  await expect(other.locator("#extra")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#extra")).toBeVisible();
  await page.goForward();
  await expect(page.locator("#extra")).toBeVisible();
  expect((await readProgress(page)).credited).toEqual(["学习"]);
});

test("Practise and Home do not leave extra Back steps", async ({ page }) => {
  await page.goto("./favicon.png");
  await page.goto("/");
  await page.locator(".target").click();
  await page.locator("#practise").click();
  await expect(page.locator(".target")).toBeVisible();
  await button(page, "想").click();
  await page.locator("#home").click();
  await expect(page.locator(".target")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/favicon\.png$/);
});

test("a queued save does not swallow an explicit Personal start in another tab", async ({ page, context }) => {
  await seedProgress(page, { ...fresh(), myWords: ["学习"], extraHSK: true });
  await button(page, "Word Bank").click();
  const other = await context.newPage();
  await other.goto("/");
  await button(other, "想").click();
  await holdWriter(page);
  try {
    await button(other, "Save to Personal").click();
    await waitForWriters(page, 1);
    await button(page, "Review personal words").click();
    await waitForWriters(page, 2);
  } finally {
    await releaseWriter(page);
  }
  await expect(page.locator(".target")).toHaveText("学习");
  expect((await readProgress(page)).myWords).toEqual(["学习", "想"]);
});

async function practiseFromBank(page: Page, level: string, word: string) {
  await button(page, "Word Bank").click();
  await page.getByLabel("Word collection").selectOption(level);
  await filter(page).fill(word);
  await page.locator(`[data-word="${word}"]`).click();
  await page.locator("#practise").click();
  await expect(page.locator(".target")).toHaveText(word);
}

test("the second 本 visit stays at HSK 1 and rotation survives a reload", async ({ page }) => {
  await page.goto("/");
  await practiseFromBank(page, "1", "本");
  await page.locator("#next").click();
  await expect(page.locator(".target")).toHaveText("借");
  await practiseFromBank(page, "1", "六");
  const sentence = page.locator(".sentence");
  await expect(sentence).toHaveText("这本书六块钱。");
  await button(page, "本").click();
  await page.locator("#practise").click();
  await expect(page.locator(".target")).toHaveText("本");
  await expect(sentence).toHaveText("桌子上的这本书是谁的？");
  await page.locator("#next").click();
  await expect(page.locator(".target")).toHaveText("借");
  await page.reload();
  await expect(page.locator(".target")).toHaveText("借");
  expect((await readProgress(page)).history["本"].lastExample).toBe("桌子 上 的 这 本 书 是 谁 的 ？");
  await practiseFromBank(page, "1", "本");
  await expect(sentence).toHaveText("你想借哪本书？");
  expect((await readProgress(page)).credited).toEqual(["本"]);
});

test("skipping the shared 包 sentence on the first 笔 visit rotates back to it next time", async ({ page }) => {
  await page.goto("/");
  await practiseFromBank(page, "2", "包");
  const sentence = page.locator(".sentence");
  await expect(sentence).toHaveText("我的包里有笔和本子。");
  await button(page, "笔").click();
  await page.locator("#practise").click();
  await expect(page.locator(".target")).toHaveText("笔");
  await expect(sentence).toHaveText("不好意思，我拿错笔了。");
  await page.locator("#next").click();
  await expect(page.locator(".target")).toHaveText("借");
  await practiseFromBank(page, "2", "笔");
  await expect(sentence).toHaveText("我的包里有笔和本子。");
});

test("jumping back two entries from Settings restores the filtered list and preserves Forward", async ({ page }) => {
  await page.goto("/");
  await button(page, "Word Bank").click();
  const picker = page.getByLabel("Word collection");
  await picker.selectOption("all");
  await filter(page).fill("huan");
  const row = page.locator('[data-word="还#678"]');
  await row.click();
  await button(page, "Settings").click();
  await expect(page.getByLabel("Chinese font")).toBeVisible();
  await page.evaluate(() => history.go(-2));
  await expect(picker).toHaveValue("all");
  await expect(filter(page)).toHaveValue("huan");
  await expect(row).toBeFocused();
  await page.goForward();
  await expect(page.locator(".headword h1")).toHaveText("还");
  await expect(page.locator(".headword em")).toHaveText("huán");
  await page.goForward();
  await expect(page.getByLabel("Chinese font")).toBeVisible();
  await page.goBack();
  await page.locator("#back").click();
  await expect(row).toBeFocused();
  await expect(filter(page)).toHaveValue("huan");
  expect((await readProgress(page)).credited).toEqual([]);
});

test("a delayed Practise saves the prompt without closing a reopened guide for the same word", async ({ page, context }) => {
  await page.goto("/");
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.locator(".target")).toHaveText("借");
  const guide = page.locator('[data-character="想"][open] .strokes');
  await holdWriter(other);
  try {
    await button(page, "想").click();
    await page.locator("#practise").click();
    await waitForWriters(page, 1);
    await page.goBack();
    await button(page, "想").click();
    await page.locator("summary").click();
    await expect(guide).toBeVisible();
  } finally {
    await releaseWriter(other);
  }
  await expect(other.locator(".target")).toHaveText("想");
  await expect(guide).toBeVisible();
  expect(await readProgress(page)).toMatchObject({ prompt: { word: "想", looked: false }, credited: [], history: {} });
});
