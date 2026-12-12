# Chinese revision browser client

## Overview

The main page assembles Daily Review, Word Bank and milestone screens. A separate entry point runs the HSK 2 quiz. See [runtime boundaries](../docs/architecture/overview.md#runtime-boundaries) and [editing study content](../docs/architecture/catalogue.md). The scheduler works with word IDs. The vocabulary and presentation modules resolve those IDs into the Hanzi, pinyin and sentences a learner sees.

## Where to make a change

| Area | Files |
| --- | --- |
| Daily Review and level practice | [review/](review/) owns prompt selection, sentence display, progress and milestones. |
| Word Bank | [word-bank/](word-bank/) owns search, personal membership, word details and writing guides. |
| HSK 2 quiz | [pilot/](pilot/) owns the question set and the independent quiz session. It shares appearance settings with the main app. |
| Presentation | [ui/](ui/) contains text rendering, motion, highlighting and settings. [styles/](styles/) contains the shared and screen-specific CSS. |
| Study data | The [catalogue](words.json) and [sentence contexts](practice-sentences.json) stay beside [vocabulary.ts](vocabulary.ts). The build also reads [character data](../data/characters.json). |

## Module responsibilities

| Module | Contract |
| --- | --- |
| [main.ts](./main.ts) | Initializes the document. `syncProgress` applies an edit, chooses the next prompt when needed and refreshes the active screen. |
| [reviewScreen.ts](./review/reviewScreen.ts) | Shares the review frame and Next control between sentence and custom-word prompts. Returns alignment and cleanup hooks for sentence lookup. |
| [bankScreen.ts](./word-bank/bankScreen.ts) | Owns the current collection, filter, page and capture controls. Delegates rendering to the list or capture form. |
| [wordDetailScreen.ts](./word-bank/wordDetailScreen.ts), [milestoneScreen.ts](./review/milestoneScreen.ts) | Render word details and celebrations respectively. Earned milestones and preview use the same celebration markup. |
| [settings.ts](./ui/settings.ts), [circularPaint.ts](./ui/circularPaint.ts) | Manage settings navigation and preferences, and paint theme, scene and font transitions. |
| [wordHighlight.ts](./ui/wordHighlight.ts), [motion.ts](./ui/motion.ts) | Move the shared highlight from its displayed position and expose the live reduced-motion preference. Each screen owns its interaction and animation frames. |
| [characterAssetPath.ts](./characterAssetPath.ts) | Supplies the relative character JSON path to both Vite and the writing guide. |
| [style.css](./style.css) | Imports foundations, shell, shared components, feature styles and visibility utilities from [styles](./styles/). |
| [wordList.ts](./word-bank/wordList.ts) | Renders Personal and HSK collections with the same word rows, page controls, focus handling and motion. |
| [vocabulary.ts](./vocabulary.ts) | Exposes `bank`, `targets`, `reviewPool`, `label`, `otherMeanings`, `sentenceText`, `examples` and `originalExamples`. New prompts prefer contexts within the entry’s level. Older saves that contain only an index use source order to recover the original sentence. Uses [words.json](./words.json) for entries and [practice-sentences.json](./practice-sentences.json) for additional tokenized contexts. |
| [review.ts](./review/review.ts) | Defines `Progress`, `Prompt` and `CustomWord`. `fresh` initializes progress. `choose` and `nextPersonal` select a word. `start`, `advance`, `rollover` and `removePersonal` mutate the supplied state. |
| [personalWords.ts](./word-bank/personalWords.ts) | `searchCatalogue` and `catalogueMatches` locate entries. `addPersonal`, `saveCustom` and `linkCustom` manage membership and custom entries. [personalBank.ts](./word-bank/personalBank.ts) provides the capture form through `wordCapture` and updates its results through `refreshSearchMembership`. |
| [progressStore.ts](./progressStore.ts) | `progressStore(warn)` returns an asynchronous update function that accepts an edit callback and returns the resulting progress. |
| [revisionPilot.ts](./pilot/revisionPilot.ts) | Runs the independent ten-question pass and checks for stale answers under the pilot lock. |
| [storage.ts](./storage.ts) | Owns storage keys and legacy lookup. `readTheme` / `saveTheme` and `readHanFont` / `saveHanFont` handle appearance preferences. |
| [progressStack.ts](./review/progressStack.ts), [writingGuide.ts](./word-bank/writingGuide.ts) | `progressStack` renders daily credit and milestone markup. `writingGuide` creates expandable character panels, and `enableWritingGuides` attaches their load handlers. |
| [learningText.ts](./ui/learningText.ts), [text.ts](./ui/text.ts) | `learningText` escapes text and marks Hanzi and tone-marked pinyin with language tags. `escapeText` escapes text for HTML interpolation. |

## Invariants

- Level practice takes precedence while active. It uses one level for both target selection and the sentence ceiling. The saved daily prompt stays separate until the learner completes the same target or returns to Daily Review.
- `reviewPool` filters catalogue keys by level. `fresh` selects level 3. `syncProgress` fills an empty active prompt from the [current pool](../docs/product/specification.md#daily-review-pool). A filter in Word Bank never changes that pool.
- `advance` awards at most one credit per word per local day. A target lookup sets the next review to tomorrow. Unassisted reviews follow intervals of 3, 7, 14 and 30 days. An early unassisted review retains its existing due date and step. Milestones occur at 10, 15 and 30 distinct words.
- `saveCustom` renews the active prompt ID when its displayed characters or pinyin change. The word ID and prior lookup survive.
- `linkCustom` replaces the custom ID in membership and daily credit, deduplicates both, and combines the visit counts when both IDs have history. `completePrompt` checks the prompt ID before advancing, so a stale click cannot complete a newer prompt.

## Side effects

- `progressStore` serializes persistent edits with a Web Lock and writes to browser local storage under `chinese-revision.v5`. It can migrate older saves and preserve the first damaged payload. If locking or storage fails, it calls `warn` and continues in memory for the visit. `saveTheme` writes to `chinese-revision.theme`.
- [main.ts](./main.ts) updates the DOM, listens for storage, focus and visibility changes, and schedules a local midnight check. Opening a catalogue entry starts a request for each distinct character in that word. The guide reuses these requests when its panels open. Closing and reopening a panel retries a failed request.
- [wordDetailScreen.ts](./word-bank/wordDetailScreen.ts) selects audio for a catalogue entry opened from Review or Word Bank by its syllabus ID and displayed pinyin. Playback starts on activation. [Vite](../vite.config.ts) supplies the available MP3 keys from the source index and emits a JSON file per character from the licensed stroke dataset.

## Verification

From the project root, run `npm test` for the catalogue, recordings, scheduler, personal words and progress stack. Run `npm run build` to type-check and bundle the app before running `npm run test:browser` against that build.

For example, open the target, return to the sentence and press **Next**. Its due date should be tomorrow. The day’s count rises only if this is the first completion of that entry today.
