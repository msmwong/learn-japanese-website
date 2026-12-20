# Learn Japanese — Anime & Japan Travel

A beginner Japanese learning website built for Wo, a Hong Kong Cantonese speaker who loves anime and travelling to Japan. Static snapshot of the Muse learning dashboard, updated on request.

## What's inside

- **6 short lessons** — greetings, stations, food & konbini, anime/gashapon shopping, hotel & help, and lines you'll hear in anime. Each phrase has Japanese, romaji (toggle to hide), English and Cantonese notes, plus a 🔊 button with pre-generated recordings of the same Japanese TTS voice as the voice warm-ups (879 recordings embedded as base64 MP3 data URIs in `data/audio.json` and `data/audio-2.json`–`audio-4.json`, so no separate audio files are needed; dictionary coverage 806 of 1,227 entries, the rest fall back to the browser voice).
- **Signs you can already read** — kanji signs whose meaning a Chinese reader can guess.
- **Hiragana / katakana charts** — tap to reveal the sound.
- **Flashcards** — mark “I know this” / “Still learning”; learning cards resurface more often.
- **Add Word 加生字** — add your own vocabulary in its own tab; saved words join the flashcard deck and can be listed or deleted there. **Export my words** downloads them as `learn-japanese-my-words.json` (`{version, exportedAt, words:[{japanese, romaji, meaning}]}`) and **Import words** merges such a file back in (deduplicated by Japanese + romaji), for backup or moving between devices since `localStorage` does not sync.
- **3 quizzes** — vocabulary, kana reading, phrase meanings, 10 questions each with feedback.
- **Phrasebook search** across all lesson phrases.
- **Dictionary 字典** — type romaji (eki, aka), kana （えき） or kanji （駅）, or search in Chinese/English, to get Chinese (Traditional) and English meanings with pronunciation. 1,227 entries in `data/dictionary.json`.
- Progress, card ratings, quiz best scores, custom words and study streak are saved in `localStorage`.

## Run locally

Data loads via `fetch`, so serve over HTTP rather than opening the file directly:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## GitHub Pages

Settings → Pages → Source: **Deploy from a branch**, branch **main**, folder **/ (root)**.

## Data format

`data/content.json`:

- `lessons[]`: `id`, `icon`, `title`, `subtitle`, `intro`, `phrases[]` (`jp`, `romaji`, `en`, `yue`)
- `signs[]`: `kanji`, `reading`, `en`, `yue`
- `vocab[]`: flashcard/quiz words (`jp`, `romaji`, `en`, `yue`)

`data/dictionary.json`: `entries[]` with `japanese`, `kana`, `romaji`, `chinese`, `english`, `category`.

## Notes

Unofficial personal learning material. Lesson phrases, signs, vocab, kana and 806 of 1,227 dictionary entries use the pre-generated voice; remaining dictionary words and your own added words fall back to your browser's Japanese voice. 頑張って！
