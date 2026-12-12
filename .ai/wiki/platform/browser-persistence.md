# Browser persistence

Updated 2026-12-12

## Purpose

The app keeps the [personal list](../learning/word-bank.md), selected review levels, active prompt, [daily credits and scheduling history](../learning/review-and-daily-progress.md) in the browser profile for this site. Clearing its site data resets that progress.

## Updates and recovery

`src/progressStore.ts` serialises progress edits across tabs with a Web Lock named after the local storage key, `chinese-revision.v5`. Each edit reads and validates the latest save before writing. `src/main.ts` reacts to storage events, and completing a prompt checks its ID so a stale tab cannot complete its replacement. Editing the active custom word’s Hanzi or pinyin renews the prompt ID. A queued Next or reveal on the prior text cannot change its replacement. Level practice stores its level and current prompt separately from the normal prompt within the same record. The theme uses a separate key, `chinese-revision.theme`.

On first use, the store can import an earlier v1–v4 save. A migration marker prevents reimport after a later reset. The reader recovers valid fields and, under the lock, attempts to preserve the first damaged input in a separate local backup. If locking or durable storage is unavailable, the app warns the learner and keeps changes in memory for that visit. See `src/progressStore.ts` and `src/main.ts`.

When an older save refers to 份, 支, 篇 or 北京, restoration maps that reference to a stable custom ID. A saved personal word stays in Personal. An entry used only in review history or daily credit keeps that record without being added to Personal. [Restore logic](../../../src/progressStore.ts) · [Migration regression](../../../tests/browser/catalogue-migration.spec.ts)

The [revision pilot](../../../src/pilot/revisionPilot.ts) uses its own lock and `chinese-revision.hsk2-pilot.v1`. Each durable transition receives a fresh write ID so a restarted pass with identical answers still rejects a stale submission. The pilot imports only [shared settings](../../../src/storage.ts) and its questions.

Settings saves the Chinese typeface under `chinese-revision.han-font`. 黑体 is the default and 宋体 is the alternative. Changes to font and theme in another tab update the open view. If a preference cannot be saved, Settings applies it for the visit and shows a dismissible notice. [Settings](../../../src/ui/settings.ts)
