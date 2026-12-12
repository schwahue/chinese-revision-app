# Chinese Revision documentation

[Open the app](https://schwahue.github.io/chinese-revision-app/) · [Run locally](../README.md#run-locally) · [Contribute](../CONTRIBUTING.md)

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
| Trace a word, prompt or saved change across screens | [Architecture and data flow](architecture/overview.md) |
| Correct a pronunciation or add a recording | [Recording guide](architecture/pronunciation.md) |
| Check where content and assets came from | [Credits and licences](credits.md) |
| Run the test suite or publish to GitHub Pages | [Contributor guide](../CONTRIBUTING.md#verify-locally) |

The [project wiki](../.ai/wiki/index.md) connects study concepts to the implementation. When changing behaviour, update the relevant product rule and test it against the app.

## Proposals and history

These proposals describe possible additions. Progress currently stays in the learner’s browser.

- [Manual backup and restore](proposals/supabase-integration.md)
- [Automatic sync across devices](proposals/offline-sync.md)
- [Full-list revision exercises](proposals/revision-mode.md)

The [changelog](../CHANGELOG.md) summarises current changes. The [archive](archive/README.md) preserves earlier designs, content reviews and audit findings from the versions they examined.
