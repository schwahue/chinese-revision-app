# HSK 2 quiz pilot

[Run the app locally](../../README.md#run-locally) and open `/revision/` on the same server. This [separate entry point](../../revision/index.html) has its own progress and sits outside the main navigation. [Practising a level in Word Bank](specification.md#level-practice) uses the regular sentence review flow.

## Current behaviour

Choose **Start pilot** to answer ten HSK 2 multiple-choice questions. **Check answer** shows the correct answer and a short explanation. After the last question, the learner can retry missed words or start a new pass. The first-try score stays separate from the retry score.

## Pass and retry

The first pass fixes the set of missed questions. This diagram shows why repeating a retry leaves the first score intact.

```mermaid
stateDiagram-v2
    state "First pass" as FirstPass
    [*] --> Ready
    Ready --> FirstPass: Start pilot
    FirstPass --> Results: View results
    Results --> Retry: Retry missed words
    Retry --> Results: View results
    Results --> FirstPass: Start a new pass
```

Each retry starts with **all misses from the first pass** in their original order, even if the learner got some right on a previous retry. A perfect first pass offers only a new pass. Choosing **Start a new pass** clears both scores.

## Save and resume

After four answers, refresh the page. The fifth question should be ready and the first pass should still cover exactly ten entries. Daily Review keeps its own schedule and progress.

The [quiz controller](../../src/pilot/revisionPilot.ts) reads the saved theme and typeface on load. It keeps the pass under `chinese-revision.hsk2-pilot.v1`. The next question follows from the answer count, so reloading after **Check answer** skips the feedback screen.

| Field | Meaning |
| --- | --- |
| `first` | Zero-based option indices in [question order](../../src/pilot/pilotQuestions.ts). |
| `retry` | `null` before a retry, then the chosen indices in first-pass miss order. An empty array means a retry has started. |
| `writeId` | A fresh value for every durable answer, retry or restart. Older records without it can resume. |

**Check answer** freezes the selected option before waiting for the quiz lock. Inside the lock, the controller compares the entire saved string with the pass the learner saw. A changed string reloads the current pass and discards the stale action. The write ID distinguishes identical answer sequences from different passes.

Keep question and option order fixed until a migration can identify both by stable IDs. An unreadable or invalid pass starts fresh.

If another tab restarts and answers the first question identically, submitting the old second answer must restore the current question without changing the new pass. Repeat for a retry. Denied locks or storage show a visit-only notice and allow practice. If a save fails, reload with storage available to resume the last durable answer. [Pilot checks](../../tests/browser/revision-pilot.spec.ts)

## Further work

The [full-list proposal](../proposals/revision-mode.md) describes additional levels and exercises beyond this pilot.
