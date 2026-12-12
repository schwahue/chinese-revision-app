import { searchCatalogue } from "./personalWords.ts";
import { bindSearch, refreshSearchMembership, wordCapture } from "./personalBank.ts";
import { pageSize, renderWordList } from "./wordList.ts";
import { bank, label } from "../vocabulary.ts";
import type { Progress } from "../review/review.ts";

type BankActions = {
  getState: () => Progress;
  update: (edit: (s: Progress) => void) => Promise<void>;
  showList: () => void;
  toggleCapture: () => void;
  done: () => void;
  review: () => void;
  practiseLevel: (level: number) => void;
  openWord: (word: string, control: string) => void;
};

export function createBankScreen(main: HTMLElement, actions: BankActions) {
  const el = (id: string) => main.querySelector<HTMLElement>("#" + id)!;
  let collection: "my" | "hsk" = "my";
  let level = "3";
  let bankPage = 0;
  let query = "";
  const filter = document.createElement("input");
  filter.type = "search";
  filter.id = "bank-search";
  filter.autocomplete = "off";
  filter.spellcheck = false;
  filter.placeholder = "Search by pinyin or Chinese";
  filter.setAttribute("aria-label", filter.placeholder);
  bindSearch(filter, value => {
    if (query === value) return;
    query = value;
    bankPage = 0;
    render(false);
  });

  function resetFilter() {
    query = filter.value = "";
    filter.lang = "zh-Latn";
    bankPage = 0;
  }

  function visibleWords() {
    const state = actions.getState();
    const words = collection === "my" ? state.myWords :
      Object.keys(bank).filter(w => level === "all" || bank[w].level === Number(level));
    return query ? searchCatalogue(query, words, state.custom) : words;
  }

  function locatePersonal(word: string) {
    const index = visibleWords().indexOf(word);
    if (index >= 0) bankPage = Math.floor(index / pageSize);
  }

  function render(capturing: boolean, editing?: string, direction?: number) {
    const state = actions.getState();
    if (!main.querySelector("#collection-entries")) {
      const levels = [...new Set(Object.values(bank).map((e) => e.level))]
        .filter(Boolean)
        .sort();
      const options = levels
        .map((l) => '<option value="' + l + '">HSK ' + l + "</option>")
        .join("");
      main.innerHTML = '<section class="bank-body"><h1 class="sr">Word Bank</h1><div class="bank-tools collection-header">' +
        '<select id="collection" aria-label="Word collection"><option value="my">Personal</option>' +
        '<option value="all">All HSK</option>' + options + '</select>' +
        '<div class="collection-actions"><button class="plain" id="practise-level"></button>' +
        '<button class="plain" id="mine-review">Review personal words</button>' +
        '<button class="plain" id="add-word" aria-controls="collection-entries">Add word</button></div></div>' +
        '<div id="collection-entries"></div></section>';
      const picker = el("collection") as HTMLSelectElement;
      picker.onchange = () => {
        collection = picker.value === "my" ? "my" : "hsk";
        if (collection === "hsk") level = picker.value;
        resetFilter();
        actions.showList();
      };
      el("practise-level").onclick = () => actions.practiseLevel(Number(level));
      el("mine-review").onclick = actions.review;
      el("add-word").onclick = actions.toggleCapture;
    }
    (el("collection") as HTMLSelectElement).value = collection === "my" ? "my" : level;
    el("mine-review").hidden = capturing || collection !== "my" || !state.myWords.length;
    const practise = el("practise-level");
    practise.hidden = collection === "my" || level === "all";
    if (!practise.hidden) practise.textContent = "Practise HSK " + level;
    el("add-word").hidden = collection !== "my";
    el("add-word").setAttribute("aria-expanded", String(capturing));
    const entries = el("collection-entries");
    if (capturing || (collection === "my" && !state.myWords.length)) {
      filter.remove();
      if (query) resetFilter();
    } else if (!filter.isConnected) entries.before(filter);
    if (capturing) {
      wordCapture(entries, actions.getState, actions.update, actions.done, editing);
    } else {
      const words = visibleWords();
      if (query && !words.length) {
        const name = (el("collection") as HTMLSelectElement).selectedOptions[0].text;
        entries.innerHTML = '<div class="bank-empty"><p role="status"></p><button class="plain">Clear search</button></div>';
        entries.querySelector("p")!.textContent = "No matches in " + name + ".";
        entries.querySelector("button")!.onclick = () => {
          resetFilter();
          filter.focus();
          render(false);
        };
        return;
      }
      const focused = direction === undefined && collection === "my" ? entries.querySelector<HTMLButtonElement>("button:focus") : null;
      if (focused?.dataset.word) locatePersonal(focused.dataset.word);
      bankPage = renderWordList(entries, {
        words,
        page: bankPage,
        direction: direction ?? (entries.querySelector(".list") ? undefined : 0),
        readWord: id => state.custom[id] ?? { hanzi: label(id), pinyin: bank[id].pinyin, sense: bank[id].sense },
        openWord: actions.openWord,
        changePage: next => {
          const direction = Math.sign(next - bankPage);
          bankPage = next;
          render(false, undefined, direction);
        },
      });
      if (focused?.dataset.page) entries.querySelector<HTMLButtonElement>(`[data-page="${focused.dataset.page}"]`)?.focus();
      else if (focused) document.getElementById(focused.id)?.focus();
      if (document.activeElement === document.body) el("collection").focus();
    }
  }

  return {
    render,
    locatePersonal,
    get personal() { return collection === "my"; },
    selectPersonal() { collection = "my"; resetFilter(); },
    selectHSK() { collection = "hsk"; resetFilter(); },
    refreshMembership() { refreshSearchMembership(main, actions.getState().myWords); },
  };
}
