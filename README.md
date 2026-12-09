# Nihongo Flash

Flashcards for Japanese with spaced repetition (Anki-style): hiragana, katakana, 117 common kanji and
1,092 common words split into tiers (1: top 250, 2: 251–500, 3: 501–1000, 4: 1001+, growing).

Each card: read the front, **type an answer** (English meaning, or romaji / kana / kanji), check it,
then grade yourself Again / Hard / Good / Easy. The app marks your answer ✓ / ≈ typo / ✗ and highlights
the suggested grade; you decide. Keys on PC: Enter checks, 1–4 grade, Enter takes the highlighted grade.

- Romaji on/off and "Kanji + kana / Kanji only / Kana only" toggles on the home and study screens.
- Vocabulary is studied both ways (JP→EN and EN→JP); an EN→JP card starts once you've learned the word JP→EN.
- 🔊 plays the word with the device's Japanese text-to-speech voice.
- Progress is stored on each device. Settings → Export / Import moves it between phone and PC (merges, newest review wins).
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
