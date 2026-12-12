import { createBankScreen } from "./word-bank/bankScreen.ts";
import { addPersonal } from "./word-bank/personalWords.ts";
import { renderWordDetail, updateSaveButton } from "./word-bank/wordDetailScreen.ts";
import { renderMilestone, renderMilestonePreview } from "./review/milestoneScreen.ts";
import { progressStack } from "./review/progressStack.ts";
import { renderReview, type ReviewView } from "./review/reviewScreen.ts";
import { bank, examples, label, reviewPool } from "./vocabulary.ts";
import { progressKey } from "./storage.ts";
import { progressStore } from "./progressStore.ts";
import { initSettings } from "./ui/settings.ts";
import {
  activePrompt,
  advance,
  practiseLevel,
  endPractice,
  choose,
  nextPersonal,
  eligiblePersonalWords,
  personalSession,
  removePersonal,
  fresh,
  localDay,
  milestones,
  rollover,
  start,
  type Progress,
  type Prompt,
} from "./review/review.ts";

const preview = Number(new URLSearchParams(location.search).get("preview"));
const isPreview = milestones.includes(preview);
const el = (id: string) => document.getElementById(id)!;
const main = el("content");
const studyScene = el("study-scene");
let reviewView: ReviewView | undefined;
window.addEventListener("resize", () => reviewView?.align());
document.fonts.addEventListener("loadingdone", () => reviewView?.align());
const updateProgress = progressStore(
  () => {
    el("notice").hidden = false;
    el("notice").textContent = "Personal words and study progress are saved for this visit only.";
  },
);
let state = fresh();
type Screen = "capture" | "review" | "bank" | "detail" | "milestone";
let screen: Screen = "review",
  origin: "review" | "bank" = "review";
let editing: string | undefined;
let detail = "",
  listScroll = 0;
let milestone: ReturnType<typeof advance> = null;
let returnControl = "";
let lookupId = 0;

const bankScreen = createBankScreen(main, {
  getState: () => state,
  update: syncProgress,
  showList() { screen = "bank"; bankScreen.render(false, undefined, 0); },
  toggleCapture() { if (screen === "capture") go("bank", false); else capture(); },
  done() { go("bank", false); el("add-word").focus(); },
  review: () => reviewCollection(),
  practiseLevel: level => reviewCollection(level),
  openWord: (word, control) => openDetail(word, "bank", control),
});

async function syncProgress(edit?: (s: Progress) => void, afterReviewEdit?: () => void) {
  const updated = await updateProgress(s => {
    rollover(s, localDay());
    edit?.(s);
    if (!activePrompt(s)) {
      const personal = personalSession(s);
      const levels = s.practice ? [s.practice.level] : s.reviewLevels;
      const word = personal ? nextPersonal(s) : choose(s, reviewPool(levels));
      if (word) start(s, word, s.custom[word] ? null : examples(word), personal);
    }
  });
  const previous = state;
  state = updated;
  const prompt = activePrompt(state);
  const changed = activePrompt(previous)?.id !== prompt?.id || previous.practice?.level !== state.practice?.level;
  if (origin === "review" && changed) returnControl = "";
  if (screen === "review") {
    if (afterReviewEdit) return afterReviewEdit();
    if (!main.querySelector(".page") || changed ||
        (!prompt && personalSession(previous) !== personalSession(state))) {
      resumeReview(false);
    } else if (prompt && (previous.credited.length !== state.credited.length ||
        state.credited.some((id, i) => previous.credited[i] !== id || previous.custom[id]?.hanzi !== state.custom[id]?.hanzi))) {
      main.querySelector(".progress-sidebar")!.innerHTML = progressStack(state.credited.map(displayWord));
      positionStack(previous.credited.length);
      reviewView?.align();
    }
    return;
  }
  const bankChanged = JSON.stringify(previous.myWords) !== JSON.stringify(state.myWords) ||
    JSON.stringify(previous.custom) !== JSON.stringify(state.custom);
  if (screen === "capture" && bankChanged) bankScreen.refreshMembership();
  if (screen === "bank" && bankScreen.personal && bankChanged) render();
  if (screen === "detail" && bankChanged) updateSaveButton(el("page-tools"), state.myWords.includes(detail));
  if (screen === "detail" && bankChanged && origin === "bank" && bankScreen.personal) {
    if (!state.myWords.includes(detail)) go("bank");
    else if (previous.custom[detail]?.hanzi !== state.custom[detail]?.hanzi ||
             previous.custom[detail]?.pinyin !== state.custom[detail]?.pinyin) render();
  }
  if (screen === "milestone" && milestone) {
    if (!state.history[milestone.words[milestone.words.length - 1]]) resumeReview();
    else if (previous.day !== state.day) render();
  }
}
function go(view: Screen, focus = true) {
  if (screen === "detail" && history.state?.lookup) {
    // Practise, Home, Edit and removal exit the lookup without returning to its source.
    returnControl = "";
    history.back();
  }
  screen = view;
  render(focus);
}
function resumeReview(focus = true) {
  if (state.practice || state.prompt || personalSession(state)) go("review", focus);
  else {
    bankScreen.selectHSK();
    go("bank", focus);
  }
}
el("home").onclick = event => {
  if (isPreview || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  go("review");
};
el("review").onclick = () => go("review");
async function reviewCollection(level?: number) {
  const source = el("collection-entries").firstElementChild!;
  let stillHere = false;
  await syncProgress(s => {
    // A concurrent save can rebuild the list as this update finishes.
    stillHere = source.isConnected;
    if (level !== undefined) return practiseLevel(s, level);
    const eligible = eligiblePersonalWords(s);
    const word = s.practice?.prompt?.word;
    endPractice(s, word && eligible.includes(word) ? word : undefined);
    s.extraHSK = false;
    if (s.prompt && eligible.includes(s.prompt.word)) s.prompt.personal = true;
    else s.prompt = null;
  });
  if (stillHere && !studyScene.hidden) go("review");
}
el("bank").onclick = () => { bankScreen.selectPersonal(); go("bank"); };
function displayWord(word: string) { return state.custom[word]?.hanzi ?? label(word); }
function capture(word?: string) {
  editing = word;
  go("capture");
}
function openDetail(w: string, from: "bank" | "review", control: string) {
  origin = from;
  returnControl = control;
  if (from === "bank") listScroll = window.scrollY;
  detail = w;
  history.scrollRestoration = "manual";
  history.pushState({ lookup: ++lookupId }, "");
  screen = "detail";
  render(true);
}

function closeDetail() {
  if (origin === "bank" && bankScreen.personal) bankScreen.locatePersonal(detail);
  screen = origin;
  render();
  if (origin === "bank") window.scrollTo(0, listScroll);
  (document.getElementById(returnControl) ?? main.querySelector<HTMLElement>('[tabindex="-1"], #collection'))?.focus();
}

// Keep vocabulary and prompts out of history. Forward can reopen only a still-live source.
function restoreLookup() {
  if (isPreview || location.hash === "#settings" || studyScene.hidden) return;
  const lookup = history.state?.lookup;
  if (screen === "detail") {
    if (lookup !== lookupId) closeDetail();
    return;
  }
  if (!lookup) return;
  if (lookup !== lookupId || screen !== origin || !document.getElementById(returnControl)) {
    history.replaceState(null, "");
    return;
  }
  screen = "detail";
  render(true);
}
window.addEventListener("popstate", restoreLookup);

function render(focus = false) {
  stopPronunciation();
  const previousCount = main.querySelector<HTMLElement>(".progress-stack")?.dataset.count;
  el("page-tools").replaceChildren();
  reviewView?.dispose();
  reviewView = undefined;
  const bankActive =
    screen === "bank" || screen === "capture" || (screen === "detail" && origin === "bank");
  for (const id of ["review", "bank"]) {
    if ((id === "bank") === bankActive)
      el(id).setAttribute("aria-current", "page");
    else el(id).removeAttribute("aria-current");
  }
  document
    .querySelector("nav")!
    .toggleAttribute("hidden", screen === "detail" || screen === "milestone");
  if (screen === "review") {
    const prompt = activePrompt(state);
    if (state.practice) {
      const level = state.practice.level;
      el("page-tools").innerHTML = '<div class="practice-bar"><span>HSK ' + level + ' practice</span>' +
        '<button class="plain" id="end-practice">End practice</button></div>';
      const end = el("end-practice");
      end.addEventListener("click", () => {
        void syncProgress(s => {
          if (s.practice?.level === level) endPractice(s);
        }, () => resumeReview(document.activeElement === end));
      }, { once: true });
    }
    reviewView = renderReview(main, {
      prompt,
      level: state.practice?.level,
      custom: prompt ? state.custom[prompt.word] : undefined,
      creditedWords: state.credited.map(displayWord),
      personal: personalSession(state),
      onLookup(prompt) {
        if (prompt.looked) return;
        void syncProgress(s => {
          const current = activePrompt(s);
          if (current?.id !== prompt.id) return;
          current.looked = true;
          if (s.prompt?.id === prompt.id) s.prompt.looked = true;
        });
      },
      onOpenWord(word, index) { openDetail(word, "review", "token-" + index); },
      onNext: completePrompt,
      onExtra: () => syncProgress(s => { if (!nextPersonal(s)) s.extraHSK = true; }, resumeReview),
    });
  }
  if (screen === "bank" || screen === "capture") bankScreen.render(screen === "capture", editing);
  if (screen === "detail") showDetail();
  if (screen === "milestone" && milestone)
    renderMilestone(main, milestone.words.map(displayWord), milestone.day, state.day, () => resumeReview());
  positionStack(previousCount);
  if (focus && !studyScene.hidden) {
    window.scrollTo(0, 0);
    if (screen !== "capture") main.querySelector<HTMLElement>('[tabindex="-1"], #collection')?.focus();
  }
}

function positionStack(previousCount: string | number | undefined) {
  const stack = main.querySelector<HTMLElement>(".progress-stack");
  if (stack) {
    // Wrapped rows grow upward, so the newest row is at the negative scroll limit.
    stack.scrollTop = -stack.scrollHeight;
    if (previousCount !== undefined && Number(stack.dataset.count) > Number(previousCount))
      stack.classList.add("growing");
  }
}

async function completePrompt(p: Prompt) {
  const pressedAt = new Date();
  const creditsAtPress = state.day === localDay(pressedAt) ? state.credited : [];
  let reached: ReturnType<typeof advance> = null;
  await syncProgress(s => {
    if (activePrompt(s)?.id === p.id) reached = advance(s, pressedAt, s.day, creditsAtPress);
  }, () => {
    milestone = reached;
    if (reached) go("milestone");
    else resumeReview();
    main.querySelector(".reader")?.classList.add("arriving");
  });
}

function showDetail() {
  const word = detail;
  const custom = state.custom[word];
  const personal = origin === "bank" && bankScreen.personal;
  renderWordDetail(main, el("page-tools"), {
    word, custom, personal, origin,
    onEdit: () => capture(word),
    onRemove: () => syncProgress(s => removePersonal(s, word)),
    saved: state.myWords.includes(word),
    onSave: () => syncProgress(s => addPersonal(s, word)),
    onBack() {
      if (history.state?.lookup === lookupId) history.back();
      else closeDetail();
    },
    async onPractise() {
      const source = el("practise");
      await syncProgress(s => {
        if (custom && !s.myWords.includes(word)) return;
        if (s.practice && (personal || bank[word]?.level !== s.practice.level)) endPractice(s, word);
        start(s, word, custom ? null : examples(word), personal);
      });
      if (source.isConnected && !studyScene.hidden) go("review");
    },
  });
}

function checkDay() {
  if (state.day !== localDay()) void syncProgress();
}
function midnight() {
  const next = new Date();
  next.setHours(24, 0, 0, 0);
  setTimeout(
    () => {
      checkDay();
      midnight();
    },
    next.getTime() - Date.now() + 50,
  );
}
window.addEventListener("storage", (e) => {
  if (!isPreview && (e.key === null || e.key === progressKey)) void syncProgress();
});
function stopPronunciation() {
  main.querySelector<HTMLAudioElement>(".word-pronunciation audio")?.pause();
}
initSettings(() => {
  // A history jump can skip over the lookup while Settings hides the study scene.
  restoreLookup();
  reviewView?.align();
}, stopPronunciation);
if (isPreview) {
  renderMilestonePreview(main, el("page-tools"), preview, state.day);
} else {
  void syncProgress();
  window.addEventListener("focus", checkDay);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) checkDay();
  });
  midnight();
}
