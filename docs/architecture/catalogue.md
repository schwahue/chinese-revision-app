# Editing study content

Start with the full sentence and the intended meaning. Two entries can share both their printed word and their pronunciation. A change to a label, a token or a recording can therefore affect different learners.

[How a token opens a word](overview.md#from-a-sentence-to-a-word) · [Recording guide](pronunciation.md) · [Sources and licences](../credits.md#vocabulary)

## Trace a correction

**记得明天把书还给我。**  *Remember to return the book to me tomorrow.*

If the learner sees “still” for 还 here, check the stored token before editing the dictionary.

| Check | Expected value for this sentence |
| --- | --- |
| [Sentence tokens](../../src/practice-sentences.json) | `记得 明天 把 书 还#678 给 我 。` |
| [Catalogue entry](../../src/words.json) | Key `还#678`, syllabus number 678, HSK 3, pinyin *huán*. The usage phrase is 还书. |
| [Word page](../../src/word-bank/wordDetailScreen.ts) | *Huán* comes first. The speaker uses `678-huán`. The other meaning shows *hái*. |
| [Study history](../../src/review/review.ts) | The completed target gets the visit. Looking up a different token leaves the target’s help flag unchanged. |
| [Writing guide](../../src/word-bank/writingGuide.ts) | Both entries use the same 还 guide. |

The key `还` is also valid. It means *hái* in 还有五分钟下课。 A test can prove that a token resolves to an entry. A reader must still check that the meaning fits the sentence.

## Choose the smallest change

- **Wrong sense in one sentence.** Replace the token with the intended existing key. Keep complete words together and separate punctuation with spaces. A learner sees 学习 as one word and can inspect 学 and 习 separately.
- **Wrong gloss or example phrase.** Edit the selected entry’s `meaning`, `usage` or optional `measure`. Both phrase fields use the order `[Chinese, English, pinyin]`, as in `["还书", "return a book", "huán shū"]`. Keep a short `sense` label when entries share a spelling and reading, as 花 and `花#357` do.
- **Wrong spelling or pinyin.** Verify the numbered entry in the [syllabus](../credits.md#vocabulary) and check the [audio key](pronunciation.md#adding-a-recording). The [catalogue test](../../tests/unit/review.test.ts) fingerprints syllabus number, displayed headword and pinyin. Investigate a mismatch against the source before changing the expected fingerprint.
- **Wrong stroke or radical.** Inspect the shared [character record](../../data/characters.json) and its [source terms](../credits.md#writing-guides-and-fonts). Check every affected character in a single-character word and a longer word where available. The build regenerates the individual guide files.

## Preserve existing study sessions

[The sentence index](../../src/vocabulary.ts) reads inline `examples` from the catalogue, then additional practice sentences. The 44 entries with authored pairs use those pairs for their own practice. Other entries draw from lines containing their exact key. Punctuation adds no difficulty. The highest token level determines a sentence’s level.

Keep at least two distinct, in-level examples per entry. The whole collection must also be unique after tokens are converted to display text. Two differently keyed lines can render identically. Keep source order stable for [legacy saves](../../.ai/wiki/platform/browser-persistence.md#restoring-an-unfinished-sentence). Renaming a key affects Personal membership, history, credits and unfinished prompts. Such a change needs a migration.

The first two visits in normal review use in-level sentences. Later visits can introduce harder words. Level practice always enforces the ceiling. [Rotation](../../src/review/review.ts) avoids the sentence just shown, then prefers a different example from the last one completed for that entry. When only two examples fit and another word just used one, the same entry can repeat its earlier example to avoid a back-to-back duplicate.

## Verify the change

Run these from the repository root after [setup](../../CONTRIBUTING.md#local-development).

```sh
npm test
npm run build
npm run test:browser -- tests/browser/study-navigation.spec.ts tests/browser/writing-guide.spec.ts tests/browser/pronunciation.spec.ts
```

Open the corrected word from its sentence, Word Bank and Personal. Compare the primary reading, other meanings, pronunciation and writing guide. Press **Back** and confirm the original selection. For a token change, reload a previously saved sentence and check the [restoration rules](../product/specification.md#storage-and-delivery).
