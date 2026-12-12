# How Chinese Revision works

Chinese Revision builds two static pages. The main app schedules vocabulary practice in the browser. The quiz keeps its own answers. Neither page needs an account or a study server. Keep both entry points and the local study model. The [package manifest](../../package.json) has no runtime dependencies.

[Study rules](../product/specification.md) · [Screen design](../product/design.md) · [Source guide](../../src/README.md) · [Local checks](../../CONTRIBUTING.md#verify-locally)

## Runtime boundaries

This map shows which page owns each record and where the two pages share settings.

```mermaid
flowchart TD
    main["Study · /"] --> study[("Study progress · v5")]
    main -->|Read and write| prefs["Theme and font"]
    quiz["Quiz · /revision/"] -->|Read on load| prefs
    quiz --> pass[("Quiz pass · v1")]
```

[Vite](../../vite.config.ts) builds [the main page](../../index.html) and [the quiz](../../revision/index.html) with relative asset paths. Both use [appearance preferences](../../src/storage.ts). Each page locks its own progress record. Clearing site data affects both pages on that origin.

| Change | Owner | Boundary |
| --- | --- | --- |
| Select a prompt, record a lookup or grant daily credit | [Main controller](../../src/main.ts) and [scheduler](../../src/review/review.ts) | Daily Review, Personal and level practice share history and credit. The Word Bank filter stays in the view. |
| Search, save or edit a word | [Word Bank](../../src/word-bank/bankScreen.ts) and [personal words](../../src/word-bank/personalWords.ts) | A saved catalogue word keeps its key. Only an explicit link merges a custom word with an entry. |
| Answer, retry or restart the quiz | [Pilot](../../src/pilot/revisionPilot.ts) and [questions](../../src/pilot/pilotQuestions.ts) | The pilot imports no study catalogue or main progress store. [Quiz answers](../product/revision-pilot.md#save-and-resume) never change the review schedule. |

The [milestone preview](../product/specification.md#debug-preview) is a mode of the main page. It renders sample progress and bypasses study synchronisation. Backup and cross-device sync remain [proposals](../README.md#proposals-and-history).

## From a sentence to a word

In “记得明天把书还给我。” the stored tokens are `记得 明天 把 书 还#678 给 我 。`. The token selects *huán* even though the button displays only 还. A Word Bank row carries the same key.

The two readings below show which data belongs to an entry and which belongs to the written character.

```mermaid
flowchart TD
    hai["还 · hái"] --> h1["Visits for 还"]
    hai --> glyph["Headword 还"]
    huan["还#678 · huán"] --> glyph
    huan --> h2["Visits for 还#678"]
    glyph --> guide["Shared strokes"]
```

| Identity | Used for | Failure to avoid |
| --- | --- | --- |
| Catalogue key, e.g. `还#678` | Primary meaning, usage, practice, membership and history | Resolving the visible text again can select *hái*. Even pinyin cannot distinguish the two senses of 花. |
| Complete headword, e.g. 还 | [Other meanings](../../src/vocabulary.ts) in catalogue order | Keep 过 separate from 过去. Show all three meanings of 得. Other meanings never change the selected entry. |
| Syllabus number and exact pinyin | [Recording lookup](pronunciation.md) | A reading change can invalidate the clip key. 谁 has one entry with both readings. |
| Individual character | [Guide data](../../src/characterAssetPath.ts) shared across words and senses | 学习 is one selectable word with two character panels. 爸爸 needs only one 爸 panel. |
| Prompt ID | One unfinished encounter, including whether the learner used help | A second encounter with the same word must reject actions queued against the first. |

[Sentence controls](../../src/review/reviewScreen.ts) and [list rows](../../src/word-bank/wordList.ts) pass the selected key to the [same detail view](../../src/word-bank/wordDetailScreen.ts). A legacy custom word keeps its own reading and can show guides for known characters without acquiring a catalogue recording. See [editing study content](catalogue.md) for the checks behind these rules.

The build emits one JSON file per character with its source notice. The [writing guide](../../src/word-bank/writingGuide.ts) starts loading distinct characters when the entry opens. Expanding a panel reuses its request. Failed requests leave the cache so opening the panel again can retry. Audio loads on activation.

## Saving a review

Two tabs can show the same sentence. A Web Lock lets one tab at a time update the study record. The prompt ID tells the second tab whether its **Next** still applies. Here both clicks refer to prompt P. The first save replaces P with Q before the second action runs.

```mermaid
sequenceDiagram
    participant A as Tab A
    participant S as Study store
    participant B as Tab B
    Note over A,B: Both tabs display prompt P
    A->>S: Next for P
    B->>S: Next for P (queued)
    S->>S: Count P once, prepare Q
    S-->>A: Save and return Q
    S->>S: Q is current, skip P
    S-->>B: Return Q, no new visit
```

1. [`completePrompt`](../../src/main.ts) captures the local time and daily credits **before** waiting. A press before midnight keeps that visit date even if the save completes tomorrow.
2. [`progressStore`](../../src/progressStore.ts) acquires the lock named `chinese-revision.v5`, reads the latest available record and validates it. `syncProgress` rolls over the local day, applies the edit and fills an empty [active prompt](../product/specification.md#daily-review-pool).
3. [`advance`](../../src/review/review.ts) updates history on a matching prompt. Only a new entry for that day adds credit. A delayed milestone uses the earned day's snapshot while the current day starts with its own credits.
4. The store writes changed progress and yields where supported before releasing the lock. This gives other tabs time to see the write. The yield cannot guarantee immediate visibility. On a storage event the main app reads again. If storage or locking fails, it warns and continues in memory. See [recovery and migration](../../.ai/wiki/platform/browser-persistence.md#updates-and-recovery).

### What a late save may change

Update the view that is open when the operation finishes. Leave newer navigation intact.

| While the save waits | Required result | Regression scenarios |
| --- | --- | --- |
| The learner finishes adding a word or starts another search | Reflect membership in the list. Preserve any newer query, composition, caret and feedback. | [Personal words](../../tests/browser/personal-words.spec.ts) |
| The learner opens another entry or reopens the same one | Keep the new guide open. Back and Forward restore navigation without replaying study actions. | [Study navigation](../../tests/browser/study-navigation.spec.ts) |
| Another tab changes only credit labels | Refresh bamboo in place. Preserve the current sentence, focus and reveal state. | [Progress](../../tests/browser/progress.spec.ts) |
| One tab presses **Next** before another ends level practice | Preserve the first visit and credit across reload. Restore focus only if the learner has not moved it. | [Level practice](../../tests/browser/review-levels.spec.ts) |

## Verification

Follow the [local check sequence](../../CONTRIBUTING.md#verify-locally). For changes to a shared boundary, exercise both sides. Verify [all catalogue entries](../../tests/browser/pronunciation.spec.ts) and their 655 distinct guide characters. Check the [lookup and writing scenarios](../product/specification.md#acceptance-checks) by touch and keyboard, both themes and reduced motion. Exercise delayed saves in two tabs, then reload and inspect the resulting visit count. For a build change, open and reload both pages directly. Inspect the built imports to confirm the quiz still loads without the catalogue or the main store.
