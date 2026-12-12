# Revision mode — product review

## Verdict

The draft can account for every selected catalogue entry. Its acceptance examples would also pass if all 200 HSK 2 questions asked the learner to copy characters from memory. That outcome would give no evidence that the learner understood a word in context. Keep the full-list design and specify what a completed pass promises before implementation.

## Content evidence

The catalogue contains 300, 200 and 500 entries in levels 1, 2 and 3 respectively. HSK 2 has 200 entry IDs, 198 displayed spellings, 200 usage phrases and 200 entries with a matching sentence. An independent reviewer found 111 entries with just one matching sentence. The 179 HSK 2 entries with a word recording still need a separate recorded exchange to support the proposed dialogue exercise. These counts describe source material. The review did not establish a count of questions with checked answer choices.

## Changes recommended for the spec

1. **Define the promise per pass.** For an HSK mixed pass, require at least one checked meaning-in-context question for every catalogue ID. A reading question is sufficient. Picture and dialogue questions can add variety. Count one targeted sense per ID and explain that coverage does not imply testing every usage in a dictionary. Keep writing and tones available as their own skills.
2. **Make question quality observable.** Record the target ID, intended skill, prompt, accepted answer and why alternatives fail. Check whether the learner could answer from a picture detail or unrelated sentence clue while misunderstanding the word. For example, 喜欢喝___ admits both 红茶 and 绿茶. Neither should be marked wrong if both are offered. Likewise, writing 花 from memory cannot distinguish “flower” from “spend.” Use contexts that distinguish these two catalogue IDs. A second prompt is desirable for retries, but a repeated question should remain labelled as a retry.
3. **Give My Words an honest fallback.** Use catalogue questions for saved catalogue entries. When a custom entry contains only characters and pinyin, offer an appropriate form exercise and label it as writing or pronunciation. Unmarked or ambiguous pinyin is insufficient for automatic tone grading. A pass can report “12 entries practised: 10 meaning, 2 writing” without making a claim about the meanings of those two words.
4. **Keep coverage and results separate.** A wrong committed answer counts as an attempt and adds the target to retry. Revealing or skipping alone earns no coverage. A self-check counts after the learner marks the result. Preserve first answers across retries, refresh and repeated taps. Let learners flag even a correct guess. Show first-try correctness separately from self-assessment.
5. **Keep the denominator stable.** Use the selected entries and necessary word details as they stood at the start of the pass. Apply later My Words edits to the next pass. Explain this on resume if the list has changed. Where browser storage is visit-only, explain the limit before starting.
6. **Clarify exercise availability.** A dedicated exercise needs a valid question for every entry. Explain when a format is available only inside Mixed. Where the HSK semantic question set is incomplete, show its actual coverage and offer full-list writing separately. A fallback must never silently complete a semantic pass.
7. **Check the whole flow.** On the deployed site, opening and refreshing the hidden app-relative route should load the picker. Revision should preserve the learner’s pending Daily Review question, schedule and daily credit, including when a pass crosses midnight.

## Decisive acceptance cases

- 199 HSK 2 IDs have checked meaning questions. The last has only a writing prompt. The app cannot offer a 200-word meaning pass until the last question is ready.
- A learner answers the flower question correctly and misses the spending question. Coverage advances by two distinct entries, first-try correctness by one, and the spending sense goes into retry.
- A learner opens the last question and leaves before answering. Coverage stays at 199. A committed incorrect answer returns 200 attempted and preserves the outstanding retry.
- My Words contains a catalogue entry and a custom entry with only hanzi and unmarked pinyin. Mixed can cover both and disclose the writing self-check. An automatic tone test is ineligible for that whole list.
- A paused list of ten changes in another tab. The current pass can still finish its original ten. A new pass reflects the saved list as it now stands.

## Release decision

Validate HSK 2 first with a table of its 200 IDs and at least one checked question per ID. Review each ambiguous completion, duplicate spelling and grammar particle. Apply the same coverage rule separately to HSK 1 and HSK 3. The content inventory establishes feasibility; prompt-by-prompt review establishes readiness.
