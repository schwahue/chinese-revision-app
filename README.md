# 复习 · Chinese Revision

Practise Mandarin by reading short sentences. Open a word to check its meaning, follow the stroke order and save it for spaced review.

**[Try the live demo](https://schwahue.github.io/chinese-revision-app/)** · [Run locally](#run-locally) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md)

![Reviewing 借 in 我想借一本书, its pronunciation and ten strokes in dark mode, and the HSK 1 Word Bank](docs/assets/preview.png)

*The screenshots show the current source. The demo follows the latest [Pages deployment](CONTRIBUTING.md#github-pages).*

## How it works

In **我想借一本书。** (“I want to borrow a book”), open **借** to see *jiè*, hear the recording and follow the stroke order. Choose **Save to Personal** to keep it in your list.

- **Daily Review** brings back words when they are due. If you look up the highlighted word and press **Next**, it’s due tomorrow. The bamboo counter tracks distinct words reviewed today.
- **Word Bank** lets you search by Chinese or pinyin. The two entries for 还 (*hái* and *huán*) have separate definitions, recordings and review histories.
- **Level practice** uses sentences from one HSK level. For example, choose **HSK 1** in Word Bank and select **Practise HSK 1**. **End practice** returns to your usual review.

The [catalogue](src/words.json) covers **1,000 HSK 3.0 entries** across levels 1–3, with [human recordings](docs/architecture/pronunciation.md) for 930 entries and [writing guides](data/characters.json) for 655 characters.

**Your progress stays in this browser.** No account is required. Clearing site data resets your progress. The app displays a notice if it can only save for the current visit.

## Run locally

Use Node.js 24 or later and npm.

```sh
git clone https://github.com/schwahue/chinese-revision-app.git
cd chinese-revision-app
npm ci
npm run dev
```

Open the local URL printed by Vite. The app runs entirely in the browser with TypeScript, CSS and bundled study data.

## Development

| Task | Start here |
| --- | --- |
| Understand the two entry points and how progress is saved | [Architecture](docs/architecture/overview.md) · [Source guide](src/README.md) |
| Change a study flow or the interface | [Product specification](docs/product/specification.md) · [Design guide](docs/product/design.md) |
| Run checks or publish a build | [Contributing](CONTRIBUTING.md) · [CI](.github/workflows/ci.yml) |
| See what changed | [Changelog](CHANGELOG.md) |

## Licence and credits

The [zlib licence](LICENSE) covers the original application code only. The vocabulary, sentences, quiz questions, recordings, character data, fonts and artwork are outside that grant. See [credits and licences](docs/credits.md) for sources and notices.
