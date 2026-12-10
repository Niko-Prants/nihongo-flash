# Nihongo Flash

Flashcards for Japanese with spaced repetition: hiragana, katakana, 117 common kanji and
1,092 common words split into tiers (1: top 250, 2: 251–500, 3: 501–1000, 4: 1001+, growing).

Each card: read the front, **type an answer** (English meaning, or romaji / kana / kanji), check it,
then grade yourself Again / Hard / Good / Easy. The app marks your answer ✓ / ≈ typo / ✗ and highlights
the suggested grade; you decide. Keys on PC: Enter checks, 1–4 grade, Enter takes the highlighted grade.

- Romaji on/off and "Kanji + kana / Kanji only / Kana only" toggles on the home and study screens.
- Vocabulary is studied both ways (JP→EN and EN→JP); an EN→JP card starts once you've learned the word JP→EN.
- 🔊 plays the word with the device's Japanese text-to-speech voice.
- Progress is stored on each device and can sync between phone and PC through a private GitHub repository
  (Settings → Sync between devices; the ⟳ button on the home screen syncs right away). Export / Import still works as a backup file.
- Works offline once installed.

## Study modes

Tap any pack (Characters, Vocabulary or Categories tab) to choose how to study it. Every mode works in every pack:

- **Flashcards**: the spaced-repetition cards above. Only this mode changes the review schedule.
- **Listening**: hear a word, type what it is (romaji, kana) or what it means. 🐢 replays slowly.
- **Speed round**: 60 seconds of four-option multiple choice, keys 1–4.
- **Matching**: pair 6 Japanese cards with their meanings against the clock.
- **Writing**: trace or draw each character; the shape is compared with the font (stroke order is not checked).
- **Sentence builder**: order word tiles into a sentence (150 sentences in `data/sentences.js`). Kana packs build words from kana tiles.
- **Conjugation**: verbs and い-adjectives in 8 forms (〜ます, 〜ない, 〜た, 〜て, 〜たい …). Kana packs use common
  Tier 1 verbs written in that script; the kanji pack uses words containing its kanji.

"Practice with: Studied only" limits the practice modes to items you've already met in flashcards.
📈 Stats shows your streak, a 16-week calendar, accuracy and your hardest words.

## Run locally

```
python -m http.server 8765
```
then open http://localhost:8765. Opening `index.html` directly also works, but without offline install.

## Install on Android and Windows

An installable web app must be served over HTTPS. Easiest: push this folder to a GitHub repository and turn
on GitHub Pages (Settings → Pages → deploy from branch `main`, folder `/`). Then:

- **Android (Chrome):** open the Pages URL → menu ⋮ → *Add to Home screen* / *Install app*.
- **Windows (Edge or Chrome):** open the Pages URL → install icon in the address bar (or ⋯ → Apps → Install).

## Adding words

Edit `data/words.js`: one word per line, `kanji|kana|meaning` or `kana|meaning`, meanings separated by `;`.
Order is frequency: line 1–250 is Tier 1, and so on. Words after 1000 go to Tier 4. Progress is keyed
by the word itself, so reordering never loses progress. After changing files, bump `VERSION` in `sw.js`
so installed copies update.

If your phone has no Japanese voice: Android Settings → System → Languages → Text-to-speech → install Japanese.
On Windows: Settings → Time & language → Speech → add Japanese (Edge also has online voices built in).

## Reader (the Reader tab on the home screen)

Paste Japanese text and it is split into words with furigana and romaji. Tap a word for its meanings, its dictionary
form and the grammar of the form used (食べませんでした ← 食べる · polite past negative). ☆ adds a word to **My words**,
a flashcard pack in Categories that works with every study mode and syncs like the rest of your progress.
Type an English word instead to find the Japanese for it. Words you've learned are underlined green, ones you're
studying yellow, My words gold.

The first time, the Reader asks to download its dictionary (about 18 MB stored, about 7 MB to download). After that it
works offline. In Chrome and Edge on a PC, a 🌐 Translate button also gives a machine translation of the whole text,
made on the device.

Dictionary: [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project) © the Electronic Dictionary
Research and Development Group, used under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
(see `data/dict/README.md`).

## Sync between phone and PC

Sync keeps one file, `progress.json`, in a **private** GitHub repository you own. No server: the app talks to GitHub directly.

1. Create a private repository, e.g. `nihongo-progress`.
2. Create a fine-grained personal access token: Repository access → only that repository; Permissions → Contents: Read and write.
3. In the app on each device: Settings → Sync between devices → repository name and token → Connect and sync.

It syncs when the app opens, when you come back to it, and about 20 seconds after you stop studying (at least every 2 minutes
while you keep going). Merging keeps the most recent review of each card; Reset all progress resets every synced device.
The token is kept only in that device's browser storage, never in backups.
