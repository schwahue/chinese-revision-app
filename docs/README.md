# Chinese Revision documentation

[Open the app](https://schwahue.github.io/chinese-revision-app/) · [Run locally](../README.md#run-locally) · [Contribute](../CONTRIBUTING.md)

## Start with a diagram

| Question | Diagram |
| --- | --- |
| Which data do the app and quiz share? | [Runtime boundaries](architecture/overview.md#runtime-boundaries) |
| Why can two 还 entries share a guide but have different due dates? | [Word identity](architecture/overview.md#from-a-sentence-to-a-word) |
| Which word comes next? | [Prompt selection](product/specification.md#daily-review-pool) |
| Where does Back return after a lookup? | [Screen navigation](product/design.md#looking-up-a-word) |
| What if two tabs complete the same prompt? | [Save sequence](architecture/overview.md#saving-a-review) |
| Which questions come back on a retry? | [Quiz states](product/revision-pilot.md#pass-and-retry) |

## Current app

| I want to… | Read |
| --- | --- |
| Understand review scheduling, lookups and daily credits | [Product specification](product/specification.md) |
| Start practice for one HSK level | [Level practice](product/specification.md#level-practice) |
| Check screen layout, typography and interactions | [Design guide](product/design.md) |
| Try the separate ten-question exercise at `/revision/` | [HSK 2 quiz pilot](product/revision-pilot.md) |

## Development

| I want to… | Read |
| --- | --- |
| Find the module responsible for a feature | [Source guide](../src/README.md) |
| Correct a sense, example or sentence without losing progress | [Editing study content](architecture/catalogue.md) |
| Investigate a stale screen or missing progress | [Late saves](architecture/overview.md#what-a-late-save-may-change) · [Recovery rules](../.ai/wiki/platform/browser-persistence.md#updates-and-recovery) |
| Correct a pronunciation or add a recording | [Recording guide](architecture/pronunciation.md) |
| Check where content and assets came from | [Credits and licences](credits.md) |
| Run the test suite or publish to GitHub Pages | [Contributor guide](../CONTRIBUTING.md#verify-locally) |

The [product specification](product/specification.md) defines expected behaviour. The [architecture guide](architecture/overview.md) traces the implementation. The [project wiki](../.ai/wiki/index.md) connects study concepts to code and exceptions. When changing behaviour, update the affected rule, diagram and acceptance scenario together.

## Proposals and history

These proposals describe possible additions. Progress currently stays in the learner’s browser.

- [Manual backup and restore](proposals/supabase-integration.md)
- [Automatic sync across devices](proposals/offline-sync.md)
- [Full-list revision exercises](proposals/revision-mode.md)

The [changelog](../CHANGELOG.md) summarises current changes. The [archive](archive/README.md) preserves earlier designs, content reviews and audit findings from the versions they examined.
