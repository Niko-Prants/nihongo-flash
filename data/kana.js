// Hiragana and katakana, laid out as the classic chart. Romaji comes from Romaji.toRomaji.
'use strict';

const KANA = (() => {
  const GOJUON = [
    ['あ', 'い', 'う', 'え', 'お'], ['か', 'き', 'く', 'け', 'こ'], ['さ', 'し', 'す', 'せ', 'そ'],
    ['た', 'ち', 'つ', 'て', 'と'], ['な', 'に', 'ぬ', 'ね', 'の'], ['は', 'ひ', 'ふ', 'へ', 'ほ'],
    ['ま', 'み', 'む', 'め', 'も'], ['や', '', 'ゆ', '', 'よ'], ['ら', 'り', 'る', 'れ', 'ろ'],
    ['わ', '', '', '', 'を'], ['ん', '', '', '', ''],
  ];
  const DAKUTEN = [
    ['が', 'ぎ', 'ぐ', 'げ', 'ご'], ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], ['だ', 'ぢ', 'づ', 'で', 'ど'],
    ['ば', 'び', 'ぶ', 'べ', 'ぼ'], ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
  ];
  const YOON = ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'び', 'ぴ']
    .map(k => [k + 'ゃ', k + 'ゅ', k + 'ょ']);
  // Katakana-only sounds used in loanwords.
  const EXTENDED = [
    ['ファ', 'フィ', 'フェ', 'フォ'], ['ティ', 'ディ', 'トゥ', 'ドゥ'], ['ウィ', 'ウェ', 'ウォ', 'ヴ'],
    ['シェ', 'ジェ', 'チェ', ''],
  ];

  const toKata = rows => rows.map(r => r.map(c => Romaji.toKatakana(c)));

  function items(sections, prefix) {
    const out = [];
    sections.forEach(([group, rows]) => rows.forEach(r => r.forEach(c => {
      if (c) out.push({ id: prefix + c, jp: c, romaji: Romaji.toRomaji(c), group });
    })));
    return out;
  }

  const hiraSections = [['Basic', GOJUON], ['Dakuten ゛゜', DAKUTEN], ['Combinations', YOON]];
  const kataSections = [['Basic', toKata(GOJUON)], ['Dakuten ゛゜', toKata(DAKUTEN)], ['Combinations', toKata(YOON)], ['Loanword sounds', EXTENDED]];

  return {
    hiraSections, kataSections,
    hiragana: items(hiraSections, 'h:'),
    katakana: items(kataSections, 'k:'),
  };
})();
