# HSK 2 quiz pilot

[Run the app locally](../../README.md#run-locally) and open `/revision/` on the same server. This [separate entry point](../../revision/index.html) has its own progress and sits outside the main navigation. [Practising a level in Word Bank](specification.md#level-practice) uses the regular sentence review flow.

## Current behaviour

Choose **Start pilot** to answer ten HSK 2 multiple-choice questions. **Check answer** shows the correct answer and a short explanation. After the last question, the learner can retry missed words or start a new pass. The first-try score stays separate from the retry score.

## Save and resume

After four answers, refresh the page. The fifth question should be ready and the first pass should still cover exactly ten entries. Daily Review keeps its own schedule and progress.

Open `/revision/` directly with the saved theme and typeface. **Check answer** freezes the selected option while the app saves. Each saved answer, retry and restart gets a unique `writeId` alongside `first` and `retry` under `chinese-revision.hsk2-pilot.v1`. Older answer arrays still resume. Keep the question and option order fixed until a migration can identify both by stable IDs.

If another tab restarts and answers the first question identically, submitting the old second answer must restore the current question without changing the new pass. Repeat for a retry. Denied locks or storage show a visit-only notice and allow practice. If a save fails, reload with storage available to resume the last durable answer. [Pilot checks](../../tests/browser/revision-pilot.spec.ts)

## Further work

The [full-list proposal](../proposals/revision-mode.md) describes additional levels and exercises beyond this pilot.
