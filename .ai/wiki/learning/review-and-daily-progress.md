# Review and daily progress

Updated 2026-12-12

## Purpose

Review schedules the next encounter with each vocabulary entry. The bamboo display counts distinct entries completed on the learner’s local calendar day.

## Which word comes next

The [active prompt](../../../docs/product/specification.md#daily-review-pool) takes precedence over selecting another word. A level session uses its own prompt. Otherwise Review resumes the normal prompt even if the learner just changed the [personal list](word-bank.md). A fresh save uses HSK 3. The saved Daily Review levels have no visible picker. See `src/main.ts`, `src/review/review.ts` and `src/vocabulary.ts`.

All automatic pools exclude entries already credited today. Personal stops after due and unseen entries. Both HSK pools also allow early practice. **Keep practising HSK** opts into the saved HSK pool for the day. **Practise** on a word selects one target without enabling that option. See the [three completion views](../../../docs/product/specification.md#daily-review-pool).

## Level practice

Choosing **Practise HSK 1**, **2** or **3** starts a separate session for that level. It covers the entire collection regardless of search or page. Every sentence stays at or below the chosen level, including on later visits. **End practice** returns to the usual review with the earlier lookup state when the unfinished target is still available. Completing the same target clears the normal prompt too. Both sessions share history and daily credits. A switch to Personal can carry over help for the same eligible entry. [Session rules](../../../docs/product/specification.md#level-practice) · [Browser checks](../../../tests/browser/review-levels.spec.ts)

## What counts as help

Activating the target word in a sentence records a lookup. Hovering or focusing to preview a gloss, or looking up a different word, leaves the target’s lookup flag alone. For a custom word, selecting **Show pinyin** records a lookup. **Next** completes the encounter. Help schedules the entry for tomorrow. An unassisted due or first encounter advances through intervals of 3, 7, 14 and 30 days, while early unassisted practice preserves the existing step and due date. See `src/main.ts` and `src/review/review.ts`.

## Reading the bamboo

The first completion of an entry each day earns one segment, including when the learner used help. Personal and HSK practice share the count. Each stalk fills upward from its base in groups of five, two stalks per row. New rows appear above earlier rows. Shadows show the remaining segments to the next milestone. The next goal rises from 10 to 15 to 30. At 30 and beyond, only the total appears. Two senses with separate catalogue keys can earn separate credits. See `src/review/progressStack.ts`, `src/styles/components.css` and `src/review/review.ts`.

The local date at **Next** determines the visit date. A queued press can produce a dated milestone after midnight without adding to the new day’s count. Rollover clears daily credits and the extra HSK choice. [Browser storage](../platform/browser-persistence.md) retains history, unfinished prompts and an active level session. [Save sequence](../../../docs/architecture/overview.md#saving-a-review) · [Midnight scenarios](../../../tests/browser/progress.spec.ts)
