import { expect, test, type Locator, type Page } from "@playwright/test";
import { holdWriter, readProgress, releaseWriter, seedProgress, waitForWriters } from "./helpers/progress.ts";
import { progressKey } from "../../src/storage.ts";
import { fresh, localDay } from "../../src/review/review.ts";

const btn = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const selection = (input: Locator) => input.evaluate((el: HTMLInputElement) => [el.selectionStart, el.selectionEnd]);

const customId = "custom-caffeine";
function customProgress() {
  const saved = fresh();
  saved.myWords = [customId];
  saved.custom[customId] = { hanzi: "咖啡因", pinyin: "kāfēiyīn" };
  return saved;
}

test("add catalogue matches only and review them alongside an existing custom word", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await seedProgress(page, customProgress());
  await btn(page, "Word Bank").click();
  await btn(page, "Add word").click();
  await page.getByLabel("Search by pinyin").fill("xuexi");
  await expect(btn(page, "Add a different word")).toHaveCount(0);
  await btn(page, "Add 学习 xuéxí").press("Enter");
  await expect(btn(page, "Added 学习 xuéxí")).toBeVisible();
  await expect(page.locator(".capture [role=status]")).toHaveText("学习 added to Personal.");
  await expect(page.locator("#query")).toBeFocused();
  expect(await selection(page.locator("#query"))).toEqual([0, 5]);
  await page.getByLabel("Search by pinyin").fill("kāfēiyīn");
  await expect(page.getByRole("status").filter({ hasText: "No HSK matches." })).toBeVisible();
  await expect(btn(page, "Add custom word")).toHaveCount(0);
  await btn(page, "Done").click();
  await expect(page.locator(".list li")).toHaveCount(2);
  await expect(btn(page, "Review personal words")).toBeVisible();
  await btn(page, "Review").click();
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  await btn(page, "Show pinyin").click();
  await expect(page.locator("#pronunciation")).toHaveText("kāfēiyīn");
  await expect.poll(async () => (await readProgress(page)).prompt.looked).toBe(true);
  await page.reload();
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  await btn(page, "Next").click();
  await expect(page.locator(".target")).toHaveText("学习");
  await btn(page, "Next").click();
  await expect(btn(page, "Keep practising HSK")).toBeVisible();
  await page.reload();
  await btn(page, "Keep practising HSK").click();
  await expect(page.locator(".target")).toBeVisible();
  await expect(page.locator(".progress-stack")).toHaveAccessibleName(/2 words reviewed/);
  const s = await readProgress(page);
  expect(s.history[customId].step).toBe(0);
  const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
  expect(s.history[customId].due).toBe(localDay(tomorrow));
  await page.reload();
  await expect(page.locator(".target")).toBeVisible();
  expect((await readProgress(page)).prompt.id).toBe(s.prompt.id);
});

test("v4 migration, concurrent membership and custom removal preserve credit and reject stale Next", async ({ page, context }) => {
  const id = "custom-example";
  const saved = fresh();
  const legacy = { day: saved.day, credited: [], history: {}, reviewLevels: [1],
    prompt: { id: "v4-existing", word: "复习", sentence: "我 在 复习 课文 。", looked: true, example: 0 } };
  await page.goto("/favicon.png");
  await page.evaluate(s => localStorage.setItem("chinese-revision.v4", JSON.stringify(s)), legacy);
  await page.goto("/");
  await expect(page.locator(".target")).toHaveText("复习");
  expect((await readProgress(page)).prompt).toEqual(legacy.prompt);
  await page.evaluate(({ key, id }) => {
    const s = JSON.parse(localStorage.getItem(key)!);
    s.myWords = [id]; s.custom = { [id]: { hanzi: "咖啡因", pinyin: "kāfēiyīn" } };
    s.prompt = null;
    localStorage.setItem(key, JSON.stringify(s));
    localStorage.setItem("chinese-revision.v4", "{}");
  }, { key: progressKey, id });
  await page.reload();
  await expect(page.locator(".custom-head")).toBeVisible();
  const other = await context.newPage();
  await other.goto("/");
  await btn(other, "Word Bank").click();
  await other.locator("[data-word]").click();
  await btn(other, "Edit word").click();
  await other.getByLabel("Pinyin", { exact: true }).fill("kā fēi yīn");
  await btn(other, "Save word").click();
  await btn(page, "Show pinyin").click();
  await expect(page.locator("#pronunciation")).toHaveText("kā fēi yīn");
  // Keep the action bound to the old prompt even if the tab redraws after removal.
  const staleNext = await btn(page, "Next").elementHandle();
  await other.locator("[data-word]").click();
  await btn(other, "Remove from Personal").click();
  await expect.poll(async () => (await readProgress(other)).myWords).toEqual([]);
  await staleNext!.evaluate(button => (button as HTMLButtonElement).click());
  await expect(page.locator(".target")).toBeVisible();
  const state = await readProgress(page);
  expect(state.history[id]).toBeUndefined();
  expect(state.credited).toEqual([]);
  expect(state.myWords).toEqual([]);
  expect(state.reviewLevels).toEqual([1]);
});

test("catalogue search preserves sense selection after IME composition", async ({ page }) => {
  await page.goto("/");
  await btn(page, "Word Bank").click();
  await btn(page, "Add word").click();
  const input = page.getByLabel("Search by pinyin");
  await input.focus();
  await input.evaluate(el => {
    el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    (el as HTMLInputElement).value = "huan";
    el.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    el.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
  });
  await btn(page, "Add 还 huán").click();
  await expect(btn(page, "Added 还 huán")).toBeDisabled();
  await input.fill("还");
  await btn(page, "Add 还 hái").press("Enter");
  await expect(btn(page, "Added 还 hái")).toBeDisabled();
  await btn(page, "Added 还 hái").dispatchEvent("click");
  await btn(page, "Done").click();
  await expect(page.locator('[data-word="还#678"]')).toBeVisible();
  await expect(page.locator('[data-word="还"]')).toBeVisible();
  expect((await readProgress(page)).myWords).toEqual(["还#678", "还"]);
  expect((await readProgress(page)).custom).toEqual({});
});

test("the last personal word triggers the existing ten-word milestone and the caught-up screen", async ({ page }) => {
  const id = "custom-milestone";
  const s = fresh();
  s.myWords = [id];
  s.custom[id] = { hanzi: "咖啡因", pinyin: "kāfēiyīn" };
  s.credited = ["我", "是", "了", "借", "书", "学习", "地图", "学校", "在"];
  await seedProgress(page, s);
  await btn(page, "Next").click();
  await expect(page.locator(".victory.tier-10")).toBeVisible();
  await expect(page.locator('.word-slice[title="咖啡因"]')).toHaveCount(1);
  await btn(page, "Continue").click();
  await expect(btn(page, "Keep practising HSK")).toBeVisible();
  await btn(page, "Word Bank").click();
  await btn(page, "Review personal words").click();
  await expect(btn(page, "Keep practising HSK")).toBeVisible();
  expect((await readProgress(page)).credited).toHaveLength(10);
});

test("search membership updates in place and an unrelated add leaves an open guide alone", async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("/");
    await btn(tab, "Word Bank").click();
    await btn(tab, "Add word").click();
    await tab.getByLabel("Search by pinyin").fill("xuexi");
  }
  const query = page.getByLabel("Search by pinyin");
  await btn(other, "Add 学习 xuéxí").click();
  await expect(btn(page, "Added 学习 xuéxí")).toBeDisabled();
  await expect(query).toBeFocused();
  await btn(other, "Done").click();
  await other.locator('[data-word="学习"]').click();
  await btn(other, "Remove from Personal").click();
  await expect(btn(page, "Add 学习 xuéxí")).toBeEnabled();
  await expect(query).toHaveValue("xuexi");
  await btn(page, "Add 学习 xuéxí").click();
  await btn(page, "Done").click();
  await page.locator('[data-word="学习"]').click();
  const guide = page.locator("details").first();
  await guide.locator("summary").click();
  await expect(guide.locator(".strokes")).toBeVisible();
  await btn(other, "Add word").click();
  await other.getByLabel("Search by pinyin").fill("ditu");
  await btn(other, "Add 地图 dìtú").click();
  await btn(other, "Done").click();
  await expect(guide.locator(".strokes")).toBeVisible();
  await other.locator('[data-word="学习"]').click();
  await btn(other, "Remove from Personal").click();
  await expect(page.locator('[data-word="地图"]')).toBeVisible();
});

test("correcting a reviewed custom word to HSK preserves its one credit after reload", async ({ page }) => {
  const s = fresh();
  const from = "custom-class";
  s.custom[from] = { hanzi: "学习", pinyin: "xuéxiā" };
  s.myWords = [from];
  s.credited = [from];
  s.history[from] = { visits: 1, step: 1, last: s.day, due: s.day };
  await seedProgress(page, s);
  await btn(page, "Word Bank").click();
  await page.locator("[data-word]").click();
  await btn(page, "Edit word").click();
  await page.getByLabel("Pinyin", { exact: true }).fill("xuéxí");
  await btn(page, "Save word").click();
  await page.locator(".matches button").click();
  await expect(page.locator('[data-word="学习"]')).toBeVisible();
  await page.reload();
  await expect(btn(page, "Keep practising HSK")).toBeVisible();
  const saved = await readProgress(page);
  expect(saved.credited).toEqual(["学习"]);
  expect(saved.history).toEqual({ 学习: s.history[from] });
});

test("Personal pages eight words at a time with review above the list and recovers an emptied last page", async ({ page }) => {
  const s = fresh();
  for (let i = 0; i < 17; i++) {
    const id = "custom-page-" + i;
    s.myWords.push(id);
    s.custom[id] = { hanzi: "词", pinyin: "cí" };
  }
  await seedProgress(page, s);
  await btn(page, "Word Bank").click();
  const rows = page.locator(".list [data-word]");
  await expect(rows).toHaveCount(8);
  expect((await btn(page, "Review personal words").boundingBox())!.y).toBeLessThan((await rows.first().boundingBox())!.y);
  await btn(page, "Page 3").click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute("data-word", s.myWords[16]);
  await rows.first().click();
  await btn(page, "Remove from Personal").click();
  await expect(btn(page, "Page 2")).toHaveAttribute("aria-current", "page");
  await expect(rows).toHaveCount(8);
  await btn(page, "Review personal words").click();
  expect((await readProgress(page)).prompt.word).toBe(s.myWords[0]);
});

test("starting Personal retains an eligible displayed prompt even when another word is due", async ({ page }) => {
  const progress = fresh();
  progress.myWords = ["custom-open", "书"];
  progress.custom["custom-open"] = { hanzi: "咖啡因", pinyin: "kāfēiyīn" };
  progress.prompt = { kind: "word", word: "custom-open", id: "in-progress", looked: true, personal: true };
  progress.history["书"] = { due: progress.day, last: progress.day, step: 1, visits: 1 };
  await seedProgress(page, progress);
  await btn(page, "Word Bank").click();
  await btn(page, "Review personal words").click();
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  expect((await readProgress(page)).prompt).toEqual(progress.prompt);
});

// Register after startup so the app's storage listener queues its own update first.
async function observeProgress(page: Page) {
  const change = await page.evaluateHandle(key => {
    const state = { synced: false };
    window.addEventListener("storage", function observe(event) {
      if (event.key !== key) return;
      window.removeEventListener("storage", observe);
      void navigator.locks.request(key, () => {}).then(() => { state.synced = true; });
    });
    return state;
  }, progressKey);
  return () => expect.poll(() => change.evaluate(state => state.synced)).toBe(true);
}

async function correctWord(page: Page, word: "咖啡豆" | "学习") {
  await btn(page, "Word Bank").click();
  await page.locator(`[data-word="${customId}"]`).click();
  await btn(page, "Edit word").click();
  await page.getByLabel("Chinese characters").fill(word);
  await page.getByLabel("Pinyin", { exact: true }).fill(word === "学习" ? "xuéxí" : "kāfēidòu");
  await btn(page, "Save word").click();
  if (word === "学习") await page.locator(".matches button").click();
}

async function queueBehindEdit(page: Page, word: "咖啡豆" | "学习", action: string, screen = "Review") {
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  const editor = await page.context().newPage();
  await editor.goto("/");
  await expect(editor.locator(".custom-head")).toHaveText("咖啡因");
  const synced = await observeProgress(page);
  await holdWriter(editor);
  try {
    await correctWord(editor, word);
    await waitForWriters(page, 1);
    await btn(page, action).click();
    await waitForWriters(page, 2);
    if (screen === "Personal") await btn(page, "Word Bank").click();
  } finally {
    await releaseWriter(editor);
  }
  await synced();
}

for (const action of ["Next", "Show pinyin"]) {
  test(`an edited prompt ignores queued ${action} and accepts the fresh action`, async ({ page }) => {
    const saved = customProgress();
    const looked = action === "Next";
    saved.prompt = { kind: "word", id: "old", word: customId, looked, personal: true };
    await seedProgress(page, saved);
    await queueBehindEdit(page, "咖啡豆", action);
    await expect(page.locator(".custom-head")).toHaveText("咖啡豆");
    const state = await readProgress(page);
    expect(state).toMatchObject({ credited: [], prompt: { word: customId, looked } });
    expect(state.prompt.id).not.toBe("old");
    expect(state.history).toEqual({});
    await btn(page, action).click();
    if (action === "Next") {
      await expect(btn(page, "Keep practising HSK")).toBeVisible();
      expect(await readProgress(page)).toMatchObject({ credited: [customId], history: { [customId]: { visits: 1 } } });
    } else {
      await expect(page.locator("#pronunciation")).toBeVisible();
      await expect(page.locator("#pronunciation")).toHaveText("kāfēidòu");
      await expect.poll(async () => (await readProgress(page)).prompt.looked).toBe(true);
    }
  });
}

for (const word of ["咖啡豆", "学习"] as const) {
  test(`Personal opened during queued Next reflects the change to ${word}`, async ({ page }) => {
    const saved = customProgress();
    saved.prompt = { kind: "word", id: "old", word: customId, looked: false, personal: true };
    await seedProgress(page, saved);
    await queueBehindEdit(page, word, "Next", "Personal");
    const state = await readProgress(page);
    const id = word === "学习" ? word : customId;
    expect(state.myWords).toEqual([id]);
    expect(state.history).toEqual({});
    expect(state.credited).toEqual([]);
    if (word === "学习") {
      expect(state.custom[customId]).toBeUndefined();
      await expect(page.locator(`[data-word="${customId}"]`)).toHaveCount(0);
    }
    const row = page.locator(`[data-word="${id}"]`);
    await expect(row).toContainText(word);
    await row.click();
    await expect(page.locator(".headword h1")).toHaveText(word);
    await expect(page.locator(".headword em")).toHaveText(word === "学习" ? "xuéxí" : "kāfēidòu");
  });
}

test("Personal keeps the focused row when another tab earns a credit or removes a different word", async ({ page, context }) => {
  const saved = fresh();
  saved.myWords = ["学习", "地图"];
  await seedProgress(page, saved);
  await expect(page.locator(".target")).toHaveText("学习");
  const other = await context.newPage();
  await other.goto("/");
  await expect(other.locator(".target")).toHaveText("学习");
  await btn(page, "Word Bank").click();
  const row = await page.locator('[data-word="地图"]').elementHandle();
  await row!.focus();
  const synced = await observeProgress(page);
  await btn(other, "Next").click();
  await synced();
  expect((await readProgress(page)).credited).toEqual(["学习"]);
  expect(await row!.evaluate(el => el.isConnected && el === document.activeElement)).toBe(true);
  await btn(other, "Word Bank").click();
  await other.locator('[data-word="学习"]').click();
  await btn(other, "Remove from Personal").click();
  await expect(page.locator('[data-word="学习"]')).toHaveCount(0);
  await expect(page.locator('[data-word="地图"]')).toBeFocused();
});

async function delayedAdd<T>(page: Page, whileQueued: (input: Locator) => Promise<T>) {
  await btn(page, "Word Bank").click();
  await btn(page, "Add word").click();
  const input = page.getByLabel("Search by pinyin");
  await input.fill("xuexi");
  return delayedAction(page, "Add 学习 xuéxí", () => whileQueued(input));
}

async function delayedAction<T>(page: Page, action: string, whileQueued: () => Promise<T>) {
  const blocker = await page.context().newPage();
  await blocker.goto("/favicon.png");
  await holdWriter(blocker);
  try {
    await btn(page, action).click();
    await waitForWriters(page, 1);
    return await whileQueued();
  } finally {
    await releaseWriter(blocker);
    await page.evaluate(key => navigator.locks.request(key, () => {}), progressKey);
  }
}

test("delayed Add followed by Done updates Personal and keeps focus on Add word", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".target")).toBeVisible();
  await delayedAdd(page, () => btn(page, "Done").click());
  expect((await readProgress(page)).myWords).toEqual(["学习"]);
  await expect(page.locator('[data-word="学习"]')).toBeVisible();
  await expect(btn(page, "Review personal words")).toBeVisible();
  await expect(btn(page, "Add word")).toBeFocused();
});

test("delayed Add preserves the original reveal button and reading after Home", async ({ page }) => {
  await seedProgress(page, customProgress());
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  const reveal = await delayedAdd(page, async () => {
    await page.locator("#home").click();
    const button = await btn(page, "Show pinyin").elementHandle();
    await button!.click();
    await waitForWriters(page, 2);
    return button!;
  });
  expect(await readProgress(page)).toMatchObject({ myWords: [customId, "学习"], prompt: { word: customId, looked: true } });
  await expect(page.locator("#pronunciation")).toBeVisible();
  await expect(page.locator("#pronunciation")).toHaveText("kāfēiyīn");
  expect(await reveal.evaluate(el => el.isConnected && el === document.activeElement)).toBe(true);
});

test("Review reflects a remote credit, its corrected label and new words after catching up", async ({ page, context }) => {
  const saved = customProgress();
  saved.myWords.push("custom-milk");
  saved.custom["custom-milk"] = { hanzi: "牛奶茶", pinyin: "niúnǎichá" };
  await seedProgress(page, saved);
  await expect(page.locator(".custom-head")).toHaveText("咖啡因");
  const other = await context.newPage();
  await other.goto("/");
  await btn(other, "Next").click();
  await expect(page.locator(".custom-head")).toHaveText("牛奶茶");
  await btn(page, "Show pinyin").click();
  await expect(page.locator(".word-slice")).toHaveAttribute("title", "咖啡因");
  await correctWord(other, "咖啡豆");
  await expect(page.locator(".word-slice")).toHaveAttribute("title", "咖啡豆");
  await expect(page.locator("#pronunciation")).toBeVisible();
  await expect(btn(page, "Hide pinyin")).toBeFocused();
  await btn(page, "Next").click();
  await expect(btn(page, "Keep practising HSK")).toBeVisible();
  await btn(other, "Add word").click();
  await other.getByLabel("Search by pinyin").fill("ditu");
  await btn(other, "Add 地图 dìtú").click();
  await expect(page.locator(".target")).toHaveText("地图");
});

test("delayed Add leaves the new search results, status and caret alone", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".target")).toBeVisible();
  const input = await delayedAdd(page, async query => {
    await query.fill("ditu");
    await query.press("End");
    return query;
  });
  expect((await readProgress(page)).myWords).toEqual(["学习"]);
  await expect(btn(page, "Add 地图 dìtú")).toBeEnabled();
  await expect(page.locator(".capture [role=status]")).toBeEmpty();
  await expect(input).toBeFocused();
  expect(await selection(input)).toEqual([4, 4]);
  await page.keyboard.type("a");
  await expect(input).toHaveValue("ditua");
});

test("delayed Add preserves Chinese composition and ignores Add until composition ends", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".target")).toBeVisible();
  const input = await delayedAdd(page, async query => {
    await query.focus();
    await query.evaluate((el: HTMLInputElement) => {
      el.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      el.value = "地图";
      el.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
    });
    await btn(page, "Add 学校 xuéxiào").dispatchEvent("click");
    return query;
  });
  expect((await readProgress(page)).myWords).toEqual(["学习"]);
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("地图");
  expect(await selection(input)).toEqual([2, 2]);
  await expect(page.locator(".capture [role=status]")).toBeEmpty();
  await expect(btn(page, "Added 学习 xuéxí")).toBeDisabled();
  await input.dispatchEvent("compositionend");
  await btn(page, "Add 地图 dìtú").click();
  await expect(btn(page, "Added 地图 dìtú")).toBeDisabled();
  expect((await readProgress(page)).myWords).toEqual(["学习", "地图"]);
});

test("Back finds the same Personal word after another tab moves it to the previous page", async ({ page, context }) => {
  const saved = fresh();
  saved.myWords = ["地图", "猫", "狗", "我", "你", "他", "她", "花", "花#357", "谁"];
  await seedProgress(page, saved);
  await btn(page, "Word Bank").click();
  await btn(page, "Page 2").click();
  const spend = page.locator('[data-word="花#357"]');
  await spend.press("Enter");
  await expect(page.locator(".headword p")).toContainText("to spend");
  await expect(page.locator(".other-meanings p")).toHaveText("huā flower");
  const other = await context.newPage();
  await other.goto("/");
  await btn(other, "Word Bank").click();
  await other.locator('[data-word="地图"]').click();
  const synced = await observeProgress(page);
  await btn(other, "Remove from Personal").click();
  await synced();
  await page.locator("#back").click();
  await expect(spend).toBeFocused();
  await expect(btn(page, "Page 1")).toHaveAttribute("aria-current", "page");

  const pager = btn(page, "Page 2");
  await pager.focus();
  await btn(other, "Add word").click();
  await other.locator("#query").fill("ditu");
  const added = await observeProgress(page);
  await btn(other, "Add 地图 dìtú").click();
  await added();
  await expect(pager).toBeFocused();
});

test("search replaces results and adds the chosen 花 sense once", async ({ page }) => {
  await page.goto("/");
  await btn(page, "Word Bank").click();
  await btn(page, "Add word").click();
  const query = page.getByLabel("Search by pinyin");
  await query.fill("hua");
  await query.fill("shui2");
  await expect(btn(page, "Add 谁 shéi/shuí")).toBeVisible();
  await query.fill("花");
  await expect(btn(page, "Add 花 huā flower")).toBeVisible();
  const add = btn(page, "Add 花 huā spend");
  await add.evaluate(button => { button.click(); button.click(); });
  await expect(btn(page, "Added 花 huā spend")).toBeDisabled();
  await expect(btn(page, "Add 花 huā flower")).toBeEnabled();
  await expect(query).toBeFocused();
  expect((await readProgress(page)).myWords).toEqual(["花#357"]);
  await btn(page, "Done").click();
  await page.locator('[data-word="花#357"]').press("Enter");
  await expect(page.locator(".headword p")).toContainText("to spend");
  await page.locator("#practise").click();
  await expect(page.locator(".target")).toHaveText("花");
  expect((await readProgress(page)).prompt.word).toBe("花#357");
});

for (const action of ["Review personal words", "Keep practising HSK"]) {
  test(`a delayed ${action} keeps the newer search open`, async ({ page }) => {
    const saved = fresh();
    saved.myWords = ["学习"];
    await seedProgress(page, saved);
    const fromBank = action === "Review personal words";
    if (fromBank) await btn(page, "Word Bank").click();
    else await btn(page, "Next").click();
    await delayedAction(page, action, async () => {
      if (!fromBank) await btn(page, "Word Bank").click();
      await btn(page, "Add word").click();
      await page.locator("#query").fill("ditu");
    });
    expect((await readProgress(page)).extraHSK).toBe(!fromBank);
    await expect(page.locator("#query")).toHaveValue("ditu");
    await expect(page.locator("#query")).toBeFocused();
  });
}

test("a delayed removal leaves a different word and guide open", async ({ page }) => {
  const saved = fresh();
  saved.myWords = ["学习", "地图"];
  await seedProgress(page, saved);
  await btn(page, "Word Bank").click();
  await page.locator('[data-word="学习"]').click();
  await delayedAction(page, "Remove from Personal", async () => {
    await page.locator("#back").click();
    await page.locator('[data-word="地图"]').click();
    await page.locator("summary").first().click();
  });
  expect((await readProgress(page)).myWords).toEqual(["地图"]);
  await expect(page.locator(".headword h1")).toHaveText("地图");
  await expect(page.locator("details[open] .strokes")).toBeVisible();
});
