import { questions } from "./pilotQuestions.ts";
import { readHanFont, readTheme } from "../storage.ts";

type Pass = { first: number[]; retry: number[] | null };
const key = "chinese-revision.hsk2-pilot.v1";
const fresh = (): Pass => ({ first: [], retry: null });
const missed = (pass: Pass) => questions.filter((q, i) => pass.first[i] !== q.correct);
const choices = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every(n => Number.isInteger(n) && n >= 0 && n < 3);

function restore(raw: string | null): Pass {
  if (!raw) return fresh();
  try {
    const p = JSON.parse(raw);
    if (choices(p.first) && p.first.length <= questions.length &&
      (p.retry === null || (p.first.length === questions.length && choices(p.retry) &&
        p.retry.length <= missed(p).length))) return { first: p.first, retry: p.retry };
  } catch { /* Ignore an unreadable pilot save. */ }
  return fresh();
}

const panel = document.querySelector<HTMLElement>("#pilot")!;
const notice = document.querySelector<HTMLElement>("#notice")!;
let pass = fresh();
let saved: string | null = null;
let durable = false;
let started = false;
function visitOnly() {
  durable = false;
  notice.textContent = "Visit-only practice. Leaving this page will lose this visit’s progress.";
}
try {
  durable = Boolean(navigator.locks);
  if (durable) {
    saved = localStorage.getItem(key);
    pass = restore(saved);
    const probe = key + ".probe";
    localStorage.setItem(probe, "1");
    localStorage.removeItem(probe);
  } else visitOnly();
} catch { visitOnly(); }
document.documentElement.dataset.hanFont = readHanFont();
document.documentElement.dataset.theme = readTheme() ??
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

// Commit one transition against the exact pass the learner saw, even across tabs.
async function commit(next: Pass, show: () => void) {
  const expected = saved;
  if (durable) {
    try {
      const applied = await navigator.locks.request(key, () => {
        const current = localStorage.getItem(key);
        if (current !== expected) {
          saved = current;
          pass = restore(current);
          return false;
        }
        const writeId = crypto.getRandomValues(new Uint32Array(4)).join("-");
        const raw = JSON.stringify({ ...next, writeId });
        localStorage.setItem(key, raw);
        saved = raw;
        return true;
      });
      if (!applied) { render(); return; }
    } catch { visitOnly(); }
  }
  pass = next;
  show();
}

function action(label: string, run: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "primary";
  button.textContent = label;
  button.onclick = () => { button.disabled = true; run(); };
  panel.append(button);
}

function render(focus = true) {
  const retry = pass.retry !== null;
  const pool = retry ? missed(pass) : questions;
  const answers = pass.retry ?? pass.first;
  const index = answers.length;
  const q = pool[index];
  if (!started && !pass.first.length) {
    panel.innerHTML = "<h2>10-word pilot</h2><p>Practise ten HSK 2 entries, then retry any you miss.</p>";
    action("Start pilot", () => { started = true; render(); });
  } else if (!q) {
    const misses = missed(pass);
    panel.innerHTML = `<h2 tabindex="-1">Pilot results</h2>
      <p>First try: <strong>${questions.length - misses.length} of ${questions.length} correct</strong>.</p>`;
    if (pass.retry) {
      const correct = misses.filter((word, i) => word.correct === pass.retry![i]).length;
      panel.insertAdjacentHTML("beforeend", `<p>Retry: ${correct} of ${misses.length} correct.</p>`);
    }
    if (misses.length) action("Retry missed words", () => void commit({ ...pass, retry: [] }, render));
    action("Start a new pass", () => void commit(fresh(), () => { started = true; render(); }));
  } else {
    panel.innerHTML = `<p class="progress" tabindex="-1">${retry ? "Retry" : "Question"} ${index + 1} of ${pool.length}</p>
      ${q.sentence ? `<p class="sentence-text" lang="zh-Hans">${q.sentence}</p>` : ""}
      <form><fieldset><legend>${q.prompt}</legend>${q.options.map((option, i) =>
        `<label><input type="radio" name="answer" value="${i}" required>
        <span>${"ABC"[i]}.</span><span${/\p{Script=Han}/u.test(option) ? ' lang="zh-Hans"' : ""}>${option}</span></label>`).join("")}
      </fieldset><button class="primary" type="submit">Check answer</button></form>`;
    const form = panel.querySelector("form")!;
    form.onsubmit = event => {
      event.preventDefault();
      const answer = Number(new FormData(form).get("answer"));
      form.onsubmit = e => e.preventDefault();
      form.querySelector("fieldset")!.disabled = true;
      const button = form.querySelector("button")!;
      button.disabled = true;
      const results = [...answers, answer];
      void commit(retry ? { ...pass, retry: results } : { ...pass, first: results }, () => {
        button.remove();
        panel.insertAdjacentHTML("beforeend", `<h2 tabindex="-1">${answer === q.correct ? "Correct" : "Incorrect"}</h2>
          <p>Answer: <strong>${q.options[q.correct]}</strong></p><p>${q.reason}</p>`);
        action(results.length === pool.length ? "View results" : "Next question", render);
        panel.querySelector("h2")!.focus();
      });
    };
  }
  if (focus) panel.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
}

function sync() {
  if (!durable) return;
  try {
    const current = localStorage.getItem(key);
    if (current !== saved) { saved = current; pass = restore(current); render(); }
  } catch { visitOnly(); }
}
window.addEventListener("storage", event => { if (!event.key || event.key === key) sync(); });
window.addEventListener("pageshow", sync);
render(false);
