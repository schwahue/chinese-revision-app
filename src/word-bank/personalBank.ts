import { bank, label } from "../vocabulary.ts";
import { addPersonal, catalogueMatches, linkCustom, reading, saveCustom, searchCatalogue, validCustom } from "./personalWords.ts";
import type { Progress } from "../review/review.ts";
import { escapeText } from "../ui/text.ts";
import { learningText } from "../ui/learningText.ts";

type Update = (edit: (s: Progress) => void) => Promise<void>;

export function refreshSearchMembership(root: HTMLElement, myWords: readonly string[]) {
  const saved = new Set(myWords);
  root.querySelectorAll<HTMLButtonElement>("button[data-add-word]").forEach(button => {
    const id = button.dataset.addWord!;
    const added = saved.has(id);
    button.textContent = added ? "Added" : "Add";
    button.setAttribute("aria-disabled", String(added));
    button.setAttribute("aria-label", [button.textContent, label(id), bank[id].pinyin, bank[id].sense].filter(Boolean).join(" "));
  });
}

export function bindSearch(input: HTMLInputElement, onChange: (query: string) => void) {
  let composing = false;
  function update() {
    const query = input.value.trim();
    input.lang = /\p{Script=Han}/u.test(query) ? "zh-Hans" : "zh-Latn";
    onChange(query);
  }
  input.addEventListener("input", event => {
    if (!composing && !(event as InputEvent).isComposing) update();
  });
  input.addEventListener("compositionstart", () => { composing = true; });
  input.addEventListener("compositionend", () => { composing = false; update(); });
  return () => composing;
}

export function wordCapture(main: HTMLElement, getState: () => Progress, update: Update,
  done: () => void, editing?: string) {
  function search() {
    main.innerHTML = `<section class="capture"><div class="bank-tools"><label for="query">Search by pinyin or Chinese</label>
      <button class="plain" id="done">Done</button></div>
      <input type="search" id="query" lang="zh-Latn" autocomplete="off" spellcheck="false">
      <ul class="matches"></ul><p role="status"></p></section>`;
    const input = main.querySelector<HTMLInputElement>("#query")!;
    const results = main.querySelector<HTMLElement>(".matches")!;
    const status = main.querySelector<HTMLElement>('[role="status"]')!;
    const composing = bindSearch(input, query => {
      const ids = searchCatalogue(query);
      const message = query && !ids.length ? "No HSK matches." : "";
      if (status.textContent !== message) status.textContent = message;
      results.innerHTML = ids.map(id => `<li>${matchText(id)}
        <button type="button" class="plain" data-add-word="${escapeText(id)}"></button></li>`).join("");
      refreshSearchMembership(results, getState().myWords);
    });
    results.onclick = async event => {
      const add = (event.target as Element).closest<HTMLButtonElement>("button[data-add-word]");
      if (!add || composing() || add.getAttribute("aria-disabled") === "true") return;
      const id = add.dataset.addWord!;
      if (!Object.hasOwn(bank, id)) return;
      await update(s => addPersonal(s, id));
      if (!add.isConnected || composing()) return;
      status.innerHTML = learningText(label(id) + " added to Personal.");
      input.focus(); input.select();
    };
    main.querySelector<HTMLButtonElement>("#done")!.onclick = done;
    input.focus();
  }
  function editWord(id: string) {
    const original = getState().custom[id];
    if (!original || !getState().myWords.includes(id)) return done();
    main.innerHTML = `<section class="capture"><div class="bank-tools">
      <h1>Edit word</h1><button class="plain" id="cancel">Cancel</button></div>
      <form><label for="hanzi">Chinese characters</label><input id="hanzi" lang="zh-Hans" required maxlength="100" autocomplete="off">
      <label for="pinyin">Pinyin</label><input id="pinyin" lang="zh-Latn" required maxlength="200" autocomplete="off" spellcheck="false">
      <button class="primary" type="submit">Save word</button></form>
      <p role="status"></p><ul class="matches"></ul></section>`;
    const form = main.querySelector("form")!;
    const hanzi = main.querySelector<HTMLInputElement>("#hanzi")!;
    const pinyin = main.querySelector<HTMLInputElement>("#pinyin")!;
    const message = main.querySelector<HTMLElement>('[role="status"]')!;
    const matches = main.querySelector<HTMLElement>(".matches")!;
    hanzi.value = original.hanzi;
    pinyin.value = original.pinyin;
    main.querySelector<HTMLButtonElement>("#cancel")!.onclick = done;
    form.oninput = () => { matches.replaceChildren(); message.textContent = ""; };
    let composing = false;
    form.addEventListener("compositionstart", () => { composing = true; });
    form.addEventListener("compositionend", () => { composing = false; });
    form.onsubmit = async event => {
      event.preventDefault();
      if (composing) return;
      const entry = { hanzi: hanzi.value.trim().normalize("NFC"), pinyin: pinyin.value.trim().normalize("NFC") };
      if (!validCustom(entry)) {
        message.textContent = "Enter Chinese characters and a pinyin reading using Latin letters.";
        return;
      }
      matches.replaceChildren();
      function stillCurrent(s: Progress) {
        const now = s.custom[id];
        return s.myWords.includes(id) && now?.hanzi === original.hanzi && now.pinyin === original.pinyin;
      }
      async function save(catalogueId?: string) {
        let saved = false;
        await update(s => {
          if (!stillCurrent(s)) return;
          saved = catalogueId ? linkCustom(s, id, catalogueId) : saveCustom(s, entry, id);
        });
        if (!form.isConnected) return;
        if (saved) done();
        else message.textContent = "This word already exists or was changed in another tab. Reopen it from Personal.";
      }
      const ids = catalogueMatches(entry);
      if (ids.length) {
        message.textContent = "Choose the catalogue entry you mean.";
        for (const id of ids) {
          const row = document.createElement("li");
          const button = document.createElement("button");
          button.type = "button";
          button.innerHTML = matchText(id);
          button.onclick = () => void save(id);
          row.append(button);
          matches.append(row);
        }
        const typedReading = reading(entry.pinyin);
        const hasTone = /[\u0300\u0301\u0304\u030c]/u.test(typedReading.normalize("NFD")) || /[1-5]/u.test(entry.pinyin);
        if (hasTone && !ids.some(id => reading(bank[id].pinyin).split("/").includes(typedReading))) {
          const row = document.createElement("li");
          const own = document.createElement("button");
          own.type = "button";
          own.className = "plain";
          own.innerHTML = `Save my reading: <span lang="zh-Latn">${escapeText(entry.pinyin)}</span>`;
          own.onclick = () => void save();
          row.append(own);
          matches.append(row);
        }
        matches.querySelector("button")?.focus();
      } else await save();
    };
    hanzi.focus();
  }
  if (editing) editWord(editing); else search();
}

function matchText(id: string) {
  const e = bank[id];
  return `<span class="match-text"><strong lang="zh-Hans">${escapeText(label(id))}</strong>
    <span lang="zh-Latn">${escapeText(e.pinyin)}</span>
    <small>${escapeText(e.sense ? e.sense + " · " + e.meaning : e.meaning)}</small></span>`;
}
