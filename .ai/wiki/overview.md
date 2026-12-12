# Chinese Revision

Updated 2026-12-12

## Purpose

Chinese Revision helps a learner practise vocabulary in a browser using HSK sentence prompts and a personal list. The [product specification](../../docs/product/specification.md) defines the expected behaviour. The [design guide](../../docs/product/design.md#looking-up-a-word) shows how learners move between screens. The [offline sync proposal](../../docs/proposals/offline-sync.md) describes possible cross-device study. Earlier designs and reviews are in the [archive](../../docs/archive/README.md).

## How the parts fit

- The [Word Bank](learning/word-bank.md) defines the entries available to practise and lets the learner maintain a personal list. Catalogue data and tokenised practice sentences ship with the app.
- [Review and daily progress](learning/review-and-daily-progress.md) explains which entry appears next, how help affects its due date and when the learner earns a bamboo segment.
- [Browser persistence](platform/browser-persistence.md) explains how the current prompt, personal list and daily count survive a reload and how the app handles unavailable storage.

The main app starts in `src/main.ts`. The separate [HSK 2 quiz](../../docs/product/revision-pilot.md) starts in `src/pilot/revisionPilot.ts` and shares appearance preferences only. See the [runtime diagram](../../docs/architecture/overview.md#runtime-boundaries) for the boundary and the [module guide](../../src/README.md) for ownership. Content and scheduling checks live under `tests/unit/`. Interaction scenarios live under `tests/browser/`.
