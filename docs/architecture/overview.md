# Chinese Revision · Technical and functional specification

The browser app should open the intended word, show all its meanings together and preserve the learner’s place while saves finish. Keep the two existing entry points, the local study model, the current visual language and zero runtime npm dependencies.

## 1. Word identity and character information

| Identity | Contract |
| --- | --- |
| Written word | Group catalogue entries by their exact displayed headword. Use the complete word, so 学习 remains one target and 过 stays separate from 过去. |
| Catalogue entry | The existing word key identifies a specific sense. A sentence token, definition, HSK row or Personal row must pass that key to the same detail view. Never infer the destination from visible text, list position, pinyin or a partial character match. |
| Character | One Unicode character maps to one shared [guide asset](../../src/characterAssetPath.ts). Every occurrence uses the same radical, structure, stroke paths and stroke starts. Show one expandable row per distinct character, in reading order. |
| Personal entry | A catalogue member references its existing key. Preserve unlinked custom words, their own readings and edit history. Only a confirmed link may merge histories. |
| Prompt | A prompt ID identifies what was displayed. Changing the active custom word’s characters or pinyin replaces that ID while preserving the word’s identity, history, prior lookup and daily credit. |

Open the selected definition first with its own pinyin, recording when available, meaning, examples and practice action. Show the other definitions of the same spelling underneath with their own pinyin and meaning. Keep one headword and one writing guide. A custom word can show guides for known characters without acquiring a catalogue recording or a new study identity. For 还 show both hái and huán. For 花 show both meanings despite identical pronunciation. For 得 show all three. Single-entry words keep the existing layout. The secondary definitions are informational. They do not change selection, score, or history.

A click, tap or keyboard activation must open the same selected entry. Back restores the source sentence or bank position and focus if still valid. If a removal in another tab moves the word to another page, find it by its ID. A newer Review prompt takes precedence. Hover and focus alone do not count as a lookup. Explicit selection of the target counts once. Test all catalogue keys, homographs, shared guides, keyboard and narrow-screen interaction.

## 2. Save boundaries

[Daily Review](../../src/review/review.ts) and Personal share one locked update under `chinese-revision.v5`. Apply Next and lookups only to the displayed prompt ID. A stale edit or navigation must never give credit for unseen text. Preserve old saves, damaged-data recovery, visit-only mode, date at button press, separate browsing filters and bamboo at 10, 15 and 30 distinct words.

[Revision](../../src/pilot/revisionPilot.ts) keeps its own lock and `chinese-revision.hsk2-pilot.v1` key. Read the chosen answer once and freeze the form before waiting. Compare the last seen raw save under the lock. Give each durable write a fresh `writeId`, including restarts and retries. Allow old answer arrays to resume unchanged. On conflict show current progress. If locks or storage are denied, keep practice usable in memory and announce it. A failed write must leave the previous saved pass intact. No pilot action writes Daily Review.

## 3. Refresh and presentation

After a save, update the screen currently visible. Personal reacts to membership and custom data. Review reacts to its prompt, visible credits and completion. Keep unrelated open guides, input composition, selection, focus and pinyin intact. A delayed Add followed by Done must appear in the list. If another query is already active, do not select its text or overwrite its feedback. If Next is waiting when the learner opens Personal, reflect intervening edits there. Finishing an earlier action must leave a newer search or guide open, including a second visit to the same word. When only the credit labels change, update the bamboo display in place.

Keep the common [browser settings](../../src/storage.ts) independent of the catalogue. Only the main entry point loads the Daily Review store and its validation. The ten-question pilot must open and reload directly with the same appearance settings and no catalogue dependency. Keep native animation and search simplifications only when they reduce hand-written code and preserve existing interaction tests.

## 4. Implementation

| Operation | Function and result |
| --- | --- |
| Open a word | `openDetail(key, origin, control)` keeps the source and exact key. [renderWordDetail](../../src/word-bank/wordDetailScreen.ts) uses that key for the primary entry. [otherMeanings](../../src/vocabulary.ts) returns the remaining entries with the same complete spelling in catalogue order. |
| Find and add | [searchCatalogue](../../src/word-bank/personalWords.ts) accepts Hanzi or pinyin, including either reading of 谁. One click handler on the results list captures the chosen key. Adding it twice leaves one membership. |
| Show strokes | [writingGuide](../../src/word-bank/writingGuide.ts) lists the distinct known characters in order. Reuse loaded and in-flight requests. Closing and reopening a failed panel retries the request. |
| Save study progress | [progressStore](../../src/progressStore.ts) validates and updates the latest save under a lock. [syncProgress](../../src/main.ts) rolls over the date, applies the edit and fills a missing prompt. Review actions run their completion step only while Review is open. |
| Restore the list | [locatePersonal](../../src/word-bank/bankScreen.ts) finds the selected ID in the current list. The shared page size is eight. Row entrances use CSS. The moving word highlight keeps its own measured position. |
| Submit a pilot answer | [commit](../../src/pilot/revisionPilot.ts) compares the exact saved pass under its own lock before persisting the next answer, retry or restart. |

## 5. Acceptance

- Reproduce delayed saves, stale two-tab actions, denied access and interrupted input in isolated browser profiles. Verify both on-screen behavior and persisted state.
- Verify all 1,000 catalogue entries and 655 distinct guide characters. The same word opened from multiple places must show the same definitions. Practice and audio must follow the selected sense.
- Run the unit suite, type check and production build, then the browser suite. Check both themes, touch, keyboard, reduced motion and the built module graph. Re-run after corrections.
- Keep the pilot’s current question and option order. Before expanding it, define stable question and answer IDs and migrate existing passes. Cross-device sync and new exercises are outside this change.

## 6. Review and Word Bank refinements

- The first two examples for each of the 1,000 catalogue keys must display distinct sentences with no vocabulary above the target level. Keep the first two visits within level even when skipping a shared sentence. Later visits may include higher levels. Rotate from the last sentence completed for that word, falling back to the visit count for older saves. When choices conflict, stay within the allowed level, avoid the sentence just displayed and then prefer an example different from the last completed one. Retain saved text and lookup state across rotation changes. The dictionary must cover the sense a learner meets in the sentence.
- The main **Review** tab and the home link resume the current prompt. **Review personal words** explicitly starts the Personal list, independent of a search. Only this explicit switch may replace an unrelated unfinished HSK prompt when returning from the bank. Keep the existing schedule and show credit against the next bamboo goal. After 30, show the total.
- Only numbered HSK collections offer a level practice button. Store the level and its active sentence separately from the daily prompt in the same locked save. Next uses the full chosen level, excludes today’s credits and skips harder sentences on every visit. Retain a matching lookup when switching to Personal. End practice restores an unrelated unfinished prompt, including its lookup state. Browsing, searching and practising leave saved Daily Review levels unchanged.
- Handle **End practice** once per displayed button. Return keyboard focus to the restored prompt if the button still holds focus when the save finishes. Test **Next** followed by **End practice** in separate tabs behind the same lock. The credit and visit should survive a reload. Where available, the writer yields after saving to allow the browser to propagate the change. This reduces the risk of stale reads across tabs without guaranteeing delivery.
- Filter the current Word Bank collection by pinyin or Chinese, including older personal words. A collection change resets the filter. A search does not change the review pool. Keep the query, page, scroll and focus when returning from a word. Preserve Chinese input composition. Empty search results must offer a clear way to recover.
- **Save to Personal** adds the selected entry from Review or the HSK catalogue, using the same locked, idempotent membership update as Add. Keep the page, reading and guide open. Announce the saved state and reflect changes from other tabs. Removal remains in Personal.
- Browser Back from a word returns to its source. Forward restores that entry when still available. Closing Settings returns to the current screen. A history jump across Settings and a word must restore the source list or sentence and its focus. History navigation must never replay a lookup, save, visit or credit or restore an obsolete prompt.
