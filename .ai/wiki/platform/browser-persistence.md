# Browser persistence

Updated 2026-12-12

## Purpose

A learner can resume a [review](../learning/review-and-daily-progress.md) and keep a [personal list](../learning/word-bank.md) in the same browser profile and origin. Clearing site data removes saved progress. The [runtime diagram](../../../docs/architecture/overview.md#runtime-boundaries) separates the main study record, quiz pass and appearance preferences.

## Updates and recovery

The main app saves membership, custom readings, schedules, daily credits, review levels, the normal prompt and an optional level session together under `chinese-revision.v5`. The [save sequence](../../../docs/architecture/overview.md#saving-a-review) shows how `src/main.ts` checks the active prompt ID under the writer lock. A queued reveal or completion cannot apply to a replacement prompt.

| Condition | What happens |
| --- | --- |
| A v5 record exists | It takes precedence even when damaged. The store recovers valid fields and attempts to save the first damaged input at `chinese-revision.v5.damaged` under the lock. |
| Both v5 and its migration marker are absent | Check v4, v3, v2 and v1 in order. A reset marker on a missing intermediate version stops the search. A successful initial migration sets `chinese-revision.v5.migrated`. |
| v5 was removed but its marker remains | Start fresh. An older tab writing a previous version cannot resurrect the prior session. |
| Web Locks or persistence are unavailable | The main app can still use a readable snapshot. It warns the learner and keeps subsequent changes in memory for this visit. Reloading can lose those changes. |

See `src/progressStore.ts` and `src/storage.ts` for restoration and [storage scenarios](../../../tests/browser/progress.spec.ts) for reset, damaged dates and concurrent edits.

## Restoring an unfinished sentence

- **Normal prompt.** Match the exact token string in the current examples. Retain its ID and lookup when it moves. If the saved string disappears, the same word starts a fresh encounter without help. Earlier visits and credits remain.
- **Index-only save.** Read the index in [original source order](../../../docs/architecture/catalogue.md#preserve-existing-study-sessions) before matching the text in the graded list. For 出, legacy index 0 restores 每人出五元，一共一千元。 with its lookup. [Legacy index scenario](../../../tests/browser/study-navigation.spec.ts)
- **Level practice.** Restore the normal prompt first. Validate the practice prompt independently against its level, key and sentence. An invalid practice prompt leaves a valid level active so the scheduler can choose again. [Level restoration](../../../tests/browser/review-levels.spec.ts)
- **Retired entries.** 份, 支, 篇 and 北京 map to stable custom IDs. A former Personal member can resume as a word-only prompt. History or credit alone does not create membership. [Migration scenarios](../../../tests/browser/catalogue-migration.spec.ts)

## Shared settings and separate quiz

`src/ui/settings.ts` writes `chinese-revision.theme` and `chinese-revision.han-font`. Main tabs apply changes from other tabs. 黑体 is the default and 宋体 is the alternative. An unsaved preference applies for the visit with a dismissible notice.

The [quiz](../../../docs/product/revision-pilot.md#save-and-resume) reads appearance on load. In `src/pilot/revisionPilot.ts`, cross-tab updates concern the quiz pass. It uses its own lock and `chinese-revision.hsk2-pilot.v1`. A fresh write ID distinguishes restarts even when answers repeat.
