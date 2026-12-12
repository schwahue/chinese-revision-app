# Revision mode — core spec

## Learner flow

Open the hidden, app-relative `/revision` URL → choose HSK 1, HSK 2, HSK 3, or My Words → choose an available exercise → practise the selected list. Show the list size before starting. Keep the page outside the main navigation.

## First release — HSK 2 pilot

Offer **HSK 2 · 10-word pilot** using the ten drafted multiple-choice questions. Show one question at a time. After submission, show the correct answer and a short explanation. Save progress locally so the learner can leave and resume. Finish with first-try results and an optional retry of missed entries.

**Done when:** a learner can open the direct URL, answer four questions, refresh, finish the remaining six, and retry a miss. The first-pass result still covers exactly ten distinct entries. Daily Review keeps its own schedule and progress.

Open `/revision/` directly with the saved theme and typeface. **Check answer** freezes the selected option while the app saves. Each saved answer, retry and restart gets a unique `writeId` alongside `first` and `retry` under `chinese-revision.hsk2-pilot.v1`. Older answer arrays still resume. Keep the question and option order fixed until a migration can identify both by stable IDs.

If another tab restarts and answers the first question identically, submitting the old second answer must restore the current question without changing the new pass. Repeat for a retry. Denied locks or storage show a visit-only notice and allow practice. If a save fails, reload with storage available to resume the last durable answer. [Pilot checks](tests/browser/revision-pilot.spec.ts)

## Full-list release rules

- **HSK levels:** Each level covers the entries introduced at that level. Full HSK 2 meaning practice requires a checked question for each of its 200 distinct catalogue IDs. The answer must depend on the target’s meaning or grammatical function in context. Distinct senses such as 花 “flower” and 花 “spend” count separately.
- **Exercises:** Mixed practice can use different formats across entries. Offer a dedicated exercise as full-list practice only when every entry has a suitable prompt.
- **My Words:** Use the learner’s saved list as it stood when the session began. Reuse checked catalogue questions where available. For a custom entry with only characters and pinyin, offer a labelled writing self-check or tone practice if the reading is verified. Show the skill breakdown before starting and in the results.
- **Progress:** Count each target once after a submitted answer or completed self-check. A miss counts as attempted and is eligible for retry. Revealing or skipping leaves the target outstanding. Report graded answers separately from self-checks.
