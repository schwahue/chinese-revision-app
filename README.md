<h1 align="center">
  <img src="docs/assets/panda.png" width="76" height="76" alt=""><br>
  复习 Chinese&nbsp;Revision
</h1>

<p align="center">
  <a href="https://github.com/schwahue/chinese-revision-app/actions/workflows/ci.yml"><img src="https://github.com/schwahue/chinese-revision-app/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI on main"></a>
  <a href="docs/product/specification.md#level-practice"><img src="https://img.shields.io/badge/HSK-1%E2%80%933-2d5943" alt="HSK levels 1 to 3"></a>
  <a href="#licence-and-credits"><img src="https://img.shields.io/badge/code-zlib-2d5943" alt="Application code licensed under zlib"></a>
</p>

<p align="center">Practise Mandarin with short sentences and spaced review.</p>

<p align="center">
  <a href="https://schwahue.github.io/chinese-revision-app/"><strong>Try the app</strong></a> ·
  <a href="#run-locally">Setup</a> ·
  <a href="docs/README.md">Docs</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

![Looking up 借 in a sentence, following its stroke order in dark mode, and browsing the HSK 1 Word Bank](docs/assets/preview.png)

*Screenshots show the current source. The [live demo](https://schwahue.github.io/chinese-revision-app/) updates when a maintainer [publishes to GitHub Pages](CONTRIBUTING.md#github-pages).*

## How it works

**我想借一本书。** &nbsp; *I want to borrow a book.*

Open **借** (*jiè*) to hear the pronunciation, see how it’s used in **借书** (“borrow a book”) and follow the ten strokes. Choose **Save to Personal** to keep it in your list.

- **Daily Review** brings back words when they’re due. If you look up the highlighted word and press **Next**, it’s due tomorrow. The bamboo counter tracks distinct words completed today.
- **Word Bank** lets you search by Chinese or pinyin. The two entries for 还 (*hái* and *huán*) have separate definitions, recordings and review histories.
- **Level practice** uses sentences with words at or below your chosen level. In Word Bank, choose **HSK 1** and select **Practise HSK 1**. **End practice** returns you to your usual review.

The [catalogue](src/words.json) covers **1,000 HSK 3.0 entries** across levels 1–3, with [human recordings](docs/architecture/pronunciation.md) for 930 entries and [writing guides](data/characters.json) for 655 characters.

**Progress stays in this browser.** No account is required. Clearing site data resets your progress. The app displays a notice if it can only save for the current visit.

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
