# Word Bank

Updated 2026-12-12

## Purpose

The Word Bank lets learners browse the bundled vocabulary and collect words for [personal review](review-and-daily-progress.md). The collection picker opens on Personal. Catalogue browsing offers All HSK and individual levels, with eight entries per page. Browsing leaves the saved review levels unchanged. A numbered collection offers [level practice](review-and-daily-progress.md#level-practice) beside the picker. [Collection controls](../../../src/word-bank/bankScreen.ts) · [Pagination](../../../src/word-bank/wordList.ts)

## Catalogue identity

All HSK lists 1,000 numbered entries across 125 pages. Levels 1, 2 and 3 contain 300, 200 and 500 entries respectively. Automatic HSK review draws from the saved levels. Entries can display the same Chinese characters while retaining different readings or senses and separate histories. A sentence token such as `还#678` selects a specific entry and displays as 还. [Catalogue and sentence lookup](../../../src/vocabulary.ts) · [Trace the two readings of 还](../../../docs/architecture/overview.md#from-a-sentence-to-a-word)

The selected entry supplies the main meaning, examples and practice action. Other meanings share the page and appear with their pinyin below it. Group by exact written word, so 过 and 过去 stay separate. One character uses the same writing data wherever it occurs, including in older custom entries. Use the [content guide](../../../docs/architecture/catalogue.md) when changing a token, a gloss or a shared character. [Word page](../../../src/word-bank/wordDetailScreen.ts)

## Pronunciation

Review sentence words open the same detail screen as Word Bank rows. Both resolve pronunciation from the selected HSK entry. The speaker appears for entries with a matched human recording. The listener-tested recordings cover both 还 entries and 谁. Saved catalogue entries use the same clips in Personal. [Audio preparation](../../../docs/architecture/pronunciation.md)

## Personal words

Search filters the current collection, including custom Personal entries. **Add word** searches the whole catalogue and adds existing entries only. Both accept Chinese or pinyin and put exact matches ahead of prefixes. Review lookups and HSK entries offer **Save to Personal**. Saving a catalogue entry adds its existing ID to Personal, which keeps sentence practice and history shared across collections. Previously saved custom entries can still be edited and reviewed as word-only prompts. When the learner confirms a link to the catalogue, `linkCustom` combines visits, deduplicates membership and credits, and keeps the schedule with the most recent visit. For a same-day tie the earlier due date wins. The catalogue entry retains its last completed sentence. Removing personal membership preserves review history. See `src/word-bank/personalBank.ts`, `src/word-bank/personalWords.ts` and `src/review/review.ts`.

Both *shéi* and *shuí* find 谁. The selected key distinguishes the two 还 entries and both senses of 花. A late Add updates membership even after Done. A new query or active Chinese composition keeps its text and selection. If another tab removes a word, Back and keyboard focus follow any surviving selection to its current page.

The [browser save](../platform/browser-persistence.md) holds both personal membership and custom entries. Editing a custom spelling or reading changes the active prompt ID while preserving the word ID. This prevents a stale **Next** from completing unseen text. [Edit and link cases](../../../tests/unit/personalWords.test.ts)
