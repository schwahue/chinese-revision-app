# Contributing to Chinese Revision

For a word correction, include the **Chinese spelling, pinyin and intended meaning**. A headword alone can be ambiguous. For example, 还 can mean “still” (*hái*) or “to return” (*huán*). Include the sentence or HSK level and a source for the proposed correction.

For a bug, give the starting screen, steps, device, browser and expected result. Use example words and remove personal study data from screenshots.

## Local development

Use Node.js 24 or later and npm. From the root of your checkout, run `npm ci` and `npm run dev`. Vite prints the local address.

| Path | Purpose |
| --- | --- |
| `/` | Daily Review, Word Bank and Settings |
| `/revision/` | Independent ten-question HSK 2 pilot |
| `/?preview=10` | Replay a milestone. Try 15 or 30 for the other celebrations. |

Development, preview and GitHub Pages use separate browser origins. Use a fresh profile for tests that change site storage.

## Make a change

- Start with the [source guide](src/README.md) and [documentation index](docs/README.md). Keep changes focused on one behaviour.
- Keep existing vocabulary keys, syllabus IDs and sentence tokens stable. Trace a [worked example](docs/architecture/catalogue.md) and check the [syllabus and credits](docs/credits.md#vocabulary) before changing a reading. For audio, follow the [recording guide](docs/architecture/pronunciation.md#adding-a-recording).
- Cover a bug with a regression test. Put scheduling and catalogue checks in [unit tests](tests/unit/) and user interactions in [browser tests](tests/browser/).
- Update the relevant [product rule](docs/product/specification.md) and its acceptance scenario when behaviour changes. Keep the design guide and wiki links in sync with the affected flow. For a [diagram](docs/README.md#start-with-a-diagram), edit the Mermaid block beside the rule. Preview the changed diagram in light and dark themes, then check the labels and arrows against the same scenario.

## Verify locally

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

The build runs the TypeScript check and writes both entry points to `dist/`. Playwright serves that build on port 5198 with isolated browser profiles. Install Chromium once and repeat the installation when Playwright changes its browser version. On Linux, use `npx playwright install --with-deps chromium` if system dependencies are missing.

Run `npm run preview` for a manual check. For an interface change, test a narrow screen, keyboard navigation and both themes. For a progress change, reload an unfinished sentence and open the same session in a second tab.

## Pull requests

Explain the learner-visible change and the checks you ran. Include a screenshot for a visual change. [CI](.github/workflows/ci.yml) runs on pull requests and pushes to `main`. The [shared check steps](.github/actions/checks/action.yml) also run before publication.

## GitHub Pages

Publishing is manual. The repository’s Pages source should be **GitHub Actions**. A maintainer selects **Actions → Publish Chinese Revision → Run workflow** on the intended branch. The [workflow](.github/workflows/pages.yml) checks the build, uploads `dist/` and deploys the artifact.

After publishing, check the site root and `revision/` under the repository path. Open a character guide and play an audio clip to verify the generated assets. For other static hosts, serve the contents of `dist/` together and preserve the relative paths.
