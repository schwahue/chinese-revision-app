import { expect, test } from "@playwright/test";
import { progressKey } from "../../src/storage.ts";
import { examples } from "../../src/vocabulary.ts";
import { fresh, start } from "../../src/review/review.ts";
import { readProgress, seedProgress } from "./helpers/progress.ts";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

test("tapping 想 opens its Word Bank entry and returns to the same sentence", async ({ page }) => {
  await seedProgress(page, { ...fresh(), myWords: ["想"], extraHSK: true });
  const word = page.getByRole("button", { name: "想", exact: true });
  const home = page.getByRole("link", { name: /复习.*Home/ });
  await expect(word).toBeVisible();
  const progress = await readProgress(page);
  await word.tap();
  await expect(page.locator(".headword h1")).toHaveText("想");
  await expect(page.getByRole("button", { name: "Play pronunciation for 想, xiǎng" })).toBeVisible();
  const detail = page.locator(".roles, .learning");
  const fromSentence = await detail.allInnerTexts();
  await page.locator("#back").tap();
  await expect(word).toBeFocused();
  await page.locator("#bank").tap();
  await page.locator('[data-word="想"]').tap();
  await expect(page.locator(".headword")).toContainText("想");
  expect(await detail.allInnerTexts()).toEqual(fromSentence);
  await home.tap();
  await expect(word).toBeVisible();
  expect((await readProgress(page)).prompt).toEqual(progress.prompt);
});

test("switching focus between 了 and 我 keeps the mobile definition in place", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".target")).toBeVisible();
  await page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key)!);
    Object.assign(saved.prompt, { word: "忘记", example: 1, sentence: "我 忘记 了 他 的 名字 。" });
    localStorage.setItem(key, JSON.stringify(saved));
  }, progressKey);
  await page.reload();
  const entry = page.locator("#entry");
  async function expectCueAtWord() {
    const word = await page.locator('.sentence [aria-expanded="true"]').boundingBox();
    const row = await entry.boundingBox();
    const expected = Math.max(5, Math.min(row!.width - 5, word!.x + word!.width / 2 - row!.x));
    const left = await entry.evaluate(el => parseFloat(getComputedStyle(el, "::before").left));
    expect(Math.abs(left - expected)).toBeLessThan(1);
  }
  await page.getByRole("button", { name: "了", exact: true }).focus();
  await expect(entry.locator(".pinyin")).toHaveText("le");
  await expectCueAtWord();
  const position = await entry.boundingBox();
  const meaning = await entry.locator(".meaning").boundingBox();
  await page.getByRole("button", { name: "我", exact: true }).focus();
  await expect(entry.locator(".meaning")).toHaveText("I");
  expect(await entry.boundingBox()).toEqual(position);
  expect((await entry.locator(".meaning").boundingBox())!.x).toBe(meaning!.x);
  await expectCueAtWord();
  await page.keyboard.press("Escape");
  await expect(entry).toHaveCount(0);
  await page.getByRole("button", { name: "了", exact: true }).focus();
  await page.getByRole("button", { name: "我", exact: true }).focus();
  await entry.tap();
  await expect(page.locator(".headword h1")).toHaveText("我");
});

test("moving the review highlight across wrapped lines fades it in place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const heading = page.locator(".sentence");
  await expect(heading.locator(".target")).toBeVisible();
  // Force a deterministic wrap independent of the installed Han font metrics.
  const frames = await heading.evaluate(el => {
    el.style.width = "2em";
    const target = el.querySelector<HTMLButtonElement>(".target")!;
    const other = Array.from(el.querySelectorAll("button")).find(button =>
      Math.abs(button.offsetTop - target.offsetTop) > target.offsetHeight / 2)!;
    other.focus();
    const animation = other.querySelector(".word-highlight")!.getAnimations()[0];
    return (animation.effect as KeyframeEffect).getKeyframes().map(frame => frame.opacity);
  });
  expect(frames).toEqual(["0.25", "1"]);
});

test("the two adjacent 长 tokens open their own definitions and share one guide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  const saved = fresh();
  start(saved, "长#968", examples("长#968"));
  await seedProgress(page, saved);
  const requests: string[] = [];
  page.on("request", request => {
    if (request.url().includes("/hanzi/")) requests.push(request.url());
  });
  const words = page.getByRole("button", { name: "长", exact: true });
  await words.nth(1).focus();
  await expect(page.locator("#entry .pinyin")).toHaveText("cháng");
  await page.locator("#entry").tap();
  await expect(page.locator(".headword p")).toHaveText("long");
  await expect(page.locator(".other-meanings p")).toHaveText("zhǎng to grow, to look (长得), elder or head");
  await page.locator(".writing-guide summary").tap();
  await expect(page.locator(".strokes li")).toHaveCount(4);
  const guide = await page.locator(".character-facts").innerText();
  await page.locator("#back").tap();
  await expect(words.nth(1)).toBeFocused();
  expect((await readProgress(page)).prompt.looked).toBe(false);
  await words.first().tap();
  await expect(page.locator(".headword em")).toHaveText("zhǎng");
  await expect(page.locator(".other-meanings p")).toHaveText("cháng long");
  await page.locator(".writing-guide summary").tap();
  await expect(page.locator(".character-facts")).toHaveText(guide, { useInnerText: true });
  expect(requests).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator("#practise").tap();
  await expect(page.locator(".target")).toHaveText("长");
  expect((await readProgress(page)).prompt).toMatchObject({ word: "长#968", looked: true });
});
