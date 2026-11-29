import { expect, test } from "@playwright/test";
import { progressKey } from "../../src/storage.ts";

test("opening the pilot directly and practising across midnight never starts Daily Review", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 29, 23, 59, 59) });
  await page.goto("/revision");
  await page.getByRole("button", { name: "Start pilot" }).click();
  await page.clock.fastForward("00:02");
  await page.getByRole("radio").nth(1).check();
  await page.getByRole("button", { name: "Check answer" }).click();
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
  // Deliberately miss the experiential 过 and the spending sense of 花.
  const answers = [0, 1, 2, 0, 2, 0, 0, 2, 2, 1];
  for (const [i, answer] of answers.entries()) {
    await expect(pilot.getByText(`Question ${i + 1} of 10`, { exact: true })).toBeVisible();
    await pilot.getByRole("radio").nth(answer).check();
    await pilot.getByRole("button", { name: "Check answer" }).click();
    await expect(pilot.getByRole("heading", { name: i === 0 || i === 5 ? "Incorrect" : "Correct", exact: true })).toBeVisible();
    if (i === 3) {
      await pilot.close();
      pilot = await context.newPage();
      await pilot.goto("/revision");
      await pilot.reload();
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
    await pilot.getByRole("radio").nth(1).check();
    await pilot.getByRole("button", { name: "Check answer" }).click();
    await expect(pilot.getByRole("heading", { name: "Correct", exact: true })).toBeVisible();
    await pilot.reload();
  }
  await expect(pilot.getByText("Retry: 2 of 2 correct.")).toBeVisible();
  await expect(pilot.getByText("8 of 10 correct", { exact: true })).toBeVisible();
  expect(await pilot.evaluate(k => localStorage.getItem(k), progressKey)).toBe(daily);
  await page.reload();
  await expect(page.locator(".target")).toHaveText("复习");
});
