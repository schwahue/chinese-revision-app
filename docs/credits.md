# Credits and licences

The [zlib licence](../LICENSE) applies only to the original application code. Study content, datasets, audio, fonts and artwork are outside that grant. Keep the bundled source records and notices with their respective assets.

## Vocabulary

The [catalogue](../src/words.json) follows the [November 2025 HSK examination syllabus](https://download.chinesetest.cn/newhsk-site/Syllabus/H_DG_1110.pdf), vocabulary table on PDF pages 80–104. It includes 300 entries introduced at Level 1, 200 at Level 2 and 500 at Level 3.

English glosses for the expanded catalogue were adapted from [HearMandarin](https://hearmandarin.com/datasets/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [source record](../public/vocabulary-sources.txt) identifies the dataset, edits and syllabus checksum.

The [practice sentences](../src/practice-sentences.json) use spaces to separate tappable tokens. For example, `还#678` selects the *huán* entry while displaying 还. Preserve these identifiers so existing review history stays attached to the intended meaning. Sentences and [quiz questions](../src/pilot/pilotQuestions.ts) are study content.

## Recordings

[Pronunciation sources](../public/pronunciation-sources.json) map each of the 927 MP3s to its origin. [Recording credits](../public/vocabulary-sources.txt) identify speakers, collections, conversions and individual terms, including the [AISHELL-3 licence](../public/aishell3-license.txt).

Three [WAVs](../src/audio/) use recordings by Chen Wang (王琛) from [Audio-cmn](https://github.com/hugolpz/audio-cmn/tree/master/64k/syllabs), © 2013 Wang Chen, Hugo Lopez and Nicolas Vion, under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). The clips trim room tone and fade the edges. 谁 joins two readings with a short pause. See the [recording guide](architecture/pronunciation.md) for playback and contribution details.

## Writing guides and fonts

| Asset | Source and terms |
| --- | --- |
| [655 character guides](../data/characters.json) | [Make Me a Hanzi](https://github.com/skishore/makemeahanzi). See the [source notice](../public/hanzi/licenses/COPYING), [dictionary licence](../public/hanzi/licenses/LGPL) and [graphics licence](../public/hanzi/licenses/ARPHICPL.txt) ([Chinese](../public/hanzi/licenses/ARPHICPL-zh.txt)). |
| [Chinese typefaces and pinyin](../src/fonts/) | [Noto licence](../public/fonts/Noto-OFL.txt) and [Andika licence](../public/fonts/Andika-OFL.txt). |

The [app icon](../public/favicon.png), [screenshots](assets/preview.png) and [archived design studies](archive/README.md) are separate from the application code.
