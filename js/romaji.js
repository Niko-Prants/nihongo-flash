// Kana -> romaji (Hepburn-style, typing friendly) and lenient answer normalisation.
'use strict';

const Romaji = (() => {
  const BASE = {};
  ('あa いi うu えe おo かka きki くku けke こko さsa しshi すsu せse そso たta ちchi つtsu てte とto ' +
   'なna にni ぬnu ねne のno はha ひhi ふfu へhe ほho まma みmi むmu めme もmo やya ゆyu よyo ' +
   'らra りri るru れre ろro わwa ゐwi ゑwe をwo んn がga ぎgi ぐgu げge ごgo ざza じji ずzu ぜze ぞzo ' +
   'だda ぢji づzu でde どdo ばba びbi ぶbu べbe ぼbo ぱpa ぴpi ぷpu ぺpe ぽpo ' +
   'ぁa ぃi ぅu ぇe ぉo ゃya ゅyu ょyo ゎwa ゔvu')
    .split(' ').forEach(t => { BASE[t[0]] = t.slice(1); });

  const SMALL_Y = { 'ゃ': 'a', 'ゅ': 'u', 'ょ': 'o' };
  const SMALL_V = { 'ぁ': 'a', 'ぃ': 'i', 'ぅ': 'u', 'ぇ': 'e', 'ぉ': 'o' };
  // Consonant used when a kana is followed by a small vowel (ファ, ティ, ウェ, シェ ...).
  const EXT = { 'ふ': 'f', 'て': 't', 'で': 'd', 'う': 'w', 'し': 'sh', 'ち': 'ch', 'じ': 'j', 'ゔ': 'v', 'つ': 'ts', 'と': 't', 'ど': 'd', 'く': 'kw', 'ぐ': 'gw' };

  function toHiragana(s) {
    let out = '';
    for (const ch of s) {
      const c = ch.charCodeAt(0);
      out += (c >= 0x30a1 && c <= 0x30f6) ? String.fromCharCode(c - 0x60) : ch;
    }
    return out;
  }

  function toKatakana(s) {
    let out = '';
    for (const ch of s) {
      const c = ch.charCodeAt(0);
      out += (c >= 0x3041 && c <= 0x3096) ? String.fromCharCode(c + 0x60) : ch;
    }
    return out;
  }

  // Splits kana into syllables with their romaji.
  function syllables(text) {
    const s = toHiragana(text);
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i], nx = s[i + 1];
      if (nx && SMALL_Y[nx] && BASE[ch] && BASE[ch].endsWith('i') && ch !== 'い') {
        const r = BASE[ch];
        const head = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) : r.slice(0, -1) + 'y';
        out.push(head + SMALL_Y[nx]); i++; continue;
      }
      if (nx && SMALL_V[nx] && EXT[ch]) { out.push(EXT[ch] + SMALL_V[nx]); i++; continue; }
      if (ch === 'っ' || ch === 'ッ') { out.push('#'); continue; }
      if (ch === 'ー') { out.push('-'); continue; }
      if (BASE[ch] !== undefined) { out.push(ch === 'ん' ? '~' : BASE[ch]); continue; }
      out.push(ch);
    }
    return out;
  }

  function toRomaji(text) {
    const parts = syllables(text);
    let out = '';
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i], next = parts[i + 1] || '';
      if (p === '#') { // small tsu doubles the next consonant
        if (next.startsWith('ch')) out += 't';
        else if (/^[a-z]/.test(next) && !/^[aeiou]/.test(next)) out += next[0];
        continue;
      }
      if (p === '-') { const m = out.match(/[aeiou](?=[^aeiou]*$)/); out += m ? m[0] : ''; continue; }
      if (p === '~') { out += /^[aeiouy]/.test(next) ? "n'" : 'n'; continue; }
      out += p;
    }
    return out;
  }

  const hasKana = s => /[぀-ヿ]/.test(s);
  const hasKanji = s => /[一-鿿々]/.test(s);

  // Lenient canonical form so "konnichiwa", "kon'nichiwa" and "こんにちわ" style variants compare equal.
  function canon(input) {
    let s = String(input || '').normalize('NFKC').toLowerCase().trim();
    if (hasKana(s)) s = toRomaji(s);
    s = s.replace(/[āâ]/g, 'a').replace(/[īî]/g, 'i').replace(/[ūû]/g, 'u').replace(/[ēê]/g, 'e').replace(/[ōô]/g, 'o');
    s = s.replace(/[^a-z]/g, '');
    s = s.replace(/jy/g, 'j').replace(/si/g, 'shi').replace(/(s?)tu/g, (m, a) => a ? m : 'tsu')
         .replace(/([sc]?)hu/g, (m, a) => a ? m : 'fu').replace(/zi/g, 'ji').replace(/di/g, 'ji').replace(/du/g, 'zu')
         .replace(/sy/g, 'sh').replace(/ty/g, 'ch').replace(/zy/g, 'j').replace(/dy/g, 'j')
         .replace(/cch/g, 'tch').replace(/ti/g, 'chi')
         .replace(/m(?=[bpm])/g, 'n').replace(/nn/g, 'n').replace(/wo/g, 'o');
    s = s.replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/ee/g, 'e');
    return s;
  }

  return { toRomaji, toHiragana, toKatakana, canon, hasKana, hasKanji };
})();
