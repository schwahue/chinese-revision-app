import { expect, test } from "@playwright/test";
import { fresh } from "../../src/review/review.ts";
import { seedProgress } from "./helpers/progress.ts";

test("usage and measure phrases can accompany In context on a narrow word page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 766 });
  const saved = fresh();
  saved.myWords = ["猫", "只", "只#975"];
  await seedProgress(page, saved);
  await page.locator("#bank").click();

  await page.locator('[data-word="猫"]').click();
  await expect(page.locator(".usage h2")).toHaveText("养猫");
  await expect(page.locator(".measure h2")).toHaveText("这只猫");
  await expect(page.locator(".measure em")).toHaveText("zhè zhī māo");
  await expect(page.locator(".measure p")).toHaveText("this cat");
  await expect(page.locator(".memory-cue h2")).toHaveText("In context");
  await expect(page.locator(".memory-cue p")).toContainText("这只猫");
  await page.locator("#back").click();

  for (const [key, reading, usage] of [["只", "zhī", "两只狗"], ["只#975", "zhǐ", "只买一个"]]) {
    await page.locator(`[data-word="${key}"]`).click();
    await expect(page.locator(".headword em")).toHaveText(reading);
    await expect(page.locator(".usage h2")).toHaveText(usage);
    await expect(page.locator(".measure")).toHaveCount(0);
    await expect(page.locator(".memory-cue h2")).toHaveText("In context");
    await page.locator("#back").click();
  }
});
