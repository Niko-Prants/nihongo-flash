# Dictionary data

`jmdict-2.txt` is built from [JMdict](https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project)
(English, release 2026-12-15) via [jmdict-simplified](https://github.com/scriptin/jmdict-simplified) 3.6.2.
JMdict is the property of the Electronic Dictionary Research and Development Group and is used under the
[Creative Commons Attribution-ShareAlike 4.0](https://creativecommons.org/licenses/by-sa/4.0/) licence; this file is
a derived work under the same licence.

Format: one entry per line, tab-separated: kanji forms, kana forms (`;`-separated, `*` = common), then one field per
sense: `parts of speech § notes § gloss¦gloss`. At most 6 senses and 4 English glosses per sense.
Extra notes added by the build: `lang-xxx` when a sense comes from another language (ISO 639-2 code, e.g. `lang-kor`),
and `dial-xxx` for dialect words. The build script is `tools/build-dict.py`.
