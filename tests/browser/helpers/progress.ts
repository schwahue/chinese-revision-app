import { expect, type Page } from "@playwright/test";
import type { Progress } from "../../../src/review/review.ts";
import { progressKey } from "../../../src/storage.ts";

export function readProgress(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)!), progressKey);
}

export async function seedProgress(page: Page, progress: Progress) {
  // Establish the origin without starting the scheduler before the save is in place.
  await page.goto("./favicon.png");
  await page.evaluate(({ key, progress }) => localStorage.setItem(key, JSON.stringify(progress)), { key: progressKey, progress });
  await page.goto("./");
}

export async function holdWriter(page: Page, key = progressKey) {
  await page.evaluate(async k => {
    const release = new Promise<void>(resolve => window.addEventListener("release-lock", () => resolve(), { once: true }));
    await new Promise<void>(ready => {
      void navigator.locks.request(k, () => { ready(); return release; });
    });
  }, key);
}

export async function waitForWriters(page: Page, count: number, key = progressKey) {
  await expect.poll(() => page.evaluate(async k => {
    const { pending } = await navigator.locks.query();
    return pending!.filter(lock => lock.name === k).length;
  }, key)).toBeGreaterThanOrEqual(count);
}

export async function releaseWriter(page: Page, key = progressKey) {
  await page.evaluate(async k => {
    window.dispatchEvent(new Event("release-lock"));
    await navigator.locks.request(k, () => {});
  }, key);
}
