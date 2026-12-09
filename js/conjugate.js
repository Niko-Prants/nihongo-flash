// Verb and i-adjective conjugation for the Conjugation drill.
// Works on a word's kana and kanji forms together; phrases ending in a verb ("歯を磨く") conjugate their last verb.
'use strict';

const Conjugate = (() => {
  const VERB_FORMS = [
    { id: 'masu', label: 'polite', hint: '〜ます' },
    { id: 'masen', label: 'polite negative', hint: '〜ません' },
    { id: 'mashita', label: 'polite past', hint: '〜ました' },
    { id: 'nai', label: 'plain negative', hint: '〜ない' },
    { id: 'ta', label: 'plain past', hint: '〜た' },
    { id: 'nakatta', label: 'plain past negative', hint: '〜なかった' },
    { id: 'te', label: 'te-form', hint: '〜て' },
    { id: 'tai', label: 'want to', hint: '〜たい' },
  ];
  const ADJ_FORMS = [
    { id: 'desu', label: 'polite', hint: '〜いです' },
    { id: 'nai', label: 'negative', hint: '〜くない' },
    { id: 'ta', label: 'past', hint: '〜かった' },
    { id: 'nakatta', label: 'past negative', hint: '〜くなかった' },
    { id: 'te', label: 'te-form', hint: '〜くて' },
  ];

  // Verbs ending in -iru/-eru that are godan anyway (checked on the kanji spelling).
  const GODAN_RU = ['帰る', '入る', '知る', '走る', '切る', '要る', '減る', '参る', '喋る', '滑る', '握る', '蹴る', '焦る', '限る', '散る', '茂る'];
  // Honorific verbs with irregular forms, and polite set phrases: left out of the drill.
  const SKIP = ['いらっしゃる', 'おっしゃる', 'くださる', 'なさる', 'ござる', 'ございます', 'おります'];
  const NOT_ADJ = ['嫌い', '間違い', '知り合い', 'お腹いっぱい', 'はい', 'いいえ'];
  const KANA_ADJ = ['いい', 'すごい', 'うるさい', 'ひどい', 'うまい', 'まずい', 'おかしい', 'つまらない', 'しょっぱい', 'やばい', 'かっこいい'];

  const GODAN = { 'う': 'わい', 'く': 'かき', 'ぐ': 'がぎ', 'す': 'さし', 'つ': 'たち', 'ぬ': 'なに', 'ぶ': 'ばび', 'む': 'まみ', 'る': 'らり' };
  const TE = { 'う': 'って', 'つ': 'って', 'る': 'って', 'く': 'いて', 'ぐ': 'いで', 'す': 'して', 'ぬ': 'んで', 'ぶ': 'んで', 'む': 'んで' };
  const I_ROW = 'いきぎしじちぢにひびぴみりえけげせぜてでねへべぺめれ';

  const isVerbMeaning = m => /^to /i.test(m.trim()) || /;\s*to /i.test(m);

  function kindOf(w) {
    const k = w.kana, spell = w.kanji || w.kana;
    if (SKIP.some(s => k.endsWith(s) || spell.endsWith(s)) || /ます$|ました$|ません$|ください$|なさい$/.test(k)) return null;
    if (isVerbMeaning(w.meaning) && /[うくぐすつぬぶむる]$/.test(k)) {
      if (k.endsWith('する')) return 'suru';
      if (k === 'くる' || spell.endsWith('来る')) return 'kuru';
      if (k.endsWith('る') && I_ROW.includes(k[k.length - 2]) && !GODAN_RU.some(g => spell.endsWith(g))) return 'ichidan';
      return 'godan';
    }
    if (isVerbMeaning(w.meaning) || NOT_ADJ.includes(spell) || /[？?]/.test(k)) return null;
    if (!k.endsWith('い')) return null;
    if (w.kanji ? /[一-鿿々][ぁ-ん]*い$/.test(w.kanji) : KANA_ADJ.includes(k)) return 'adj';
    return null;
  }

  // Returns [cut, tailKana] for kana: drop `cut` chars and append the tail. Kanji form uses the same cut/tail
  // except for 来る, whose kanji stays while its reading changes.
  function tail(kind, kana, form) {
    const last = kana[kana.length - 1];
    if (kind === 'suru') {
      return [2, { masu: 'します', masen: 'しません', mashita: 'しました', nai: 'しない', ta: 'した', nakatta: 'しなかった', te: 'して', tai: 'したい' }[form]];
    }
    if (kind === 'kuru') {
      return [2, { masu: 'きます', masen: 'きません', mashita: 'きました', nai: 'こない', ta: 'きた', nakatta: 'こなかった', te: 'きて', tai: 'きたい' }[form]];
    }
    if (kind === 'ichidan') {
      return [1, { masu: 'ます', masen: 'ません', mashita: 'ました', nai: 'ない', ta: 'た', nakatta: 'なかった', te: 'て', tai: 'たい' }[form]];
    }
    if (kind === 'godan') {
      const [a, i] = GODAN[last];
      const iku = kana.endsWith('いく') || kana === 'いく';
      const te = iku ? 'って' : TE[last];
      const ta = te.replace('て', 'た').replace('で', 'だ');
      const aru = kana === 'ある' || kana.endsWith('がある') || kana.endsWith('もある');
      const map = {
        masu: i + 'ます', masen: i + 'ません', mashita: i + 'ました',
        nai: aru ? null : a + 'ない', ta, nakatta: aru ? null : a + 'なかった', te, tai: aru ? null : i + 'たい',
      };
      if (aru && (form === 'nai' || form === 'nakatta')) return [2, form === 'nai' ? 'ない' : 'なかった'];
      return [1, map[form]];
    }
    // i-adjective; いい and かっこいい use the stem よ
    const yoi = kana === 'いい' || kana.endsWith('っこいい');
    const cut = yoi ? 2 : 1;
    const stem = yoi ? 'よ' : '';
    return [cut, { desu: (yoi ? 'い' + 'い' : 'い') + 'です', nai: stem + 'くない', ta: stem + 'かった', nakatta: stem + 'くなかった', te: stem + 'くて' }[form]];
  }

  function conjugate(w, formId) {
    const kind = kindOf(w);
    if (!kind) return null;
    let [cut, t] = tail(kind, w.kana, formId);
    if (t == null) return null;
    if (kind === 'adj' && formId === 'desu') return { kana: w.kana + 'です', kanji: w.kanji ? w.kanji + 'です' : '' };
    const kana = w.kana.slice(0, -cut) + t;
    let kanji = '';
    if (w.kanji) {
      if (kind === 'kuru' && w.kanji.endsWith('来る')) kanji = w.kanji.slice(0, -1) + t.slice(1);
      else if (kind === 'adj' && (w.kana === 'いい' || w.kana.endsWith('っこいい'))) kanji = w.kanji.slice(0, -cut) + t;
      else kanji = w.kanji.slice(0, -cut) + t;
    }
    return { kana, kanji };
  }

  const formsFor = w => { const k = kindOf(w); return !k ? [] : (k === 'adj' ? ADJ_FORMS : VERB_FORMS).filter(f => conjugate(w, f.id)); };
  const kindLabel = w => ({ ichidan: 'ru-verb', godan: 'u-verb', suru: 'する verb', kuru: 'irregular verb', adj: 'い-adjective' }[kindOf(w)] || '');

  return { conjugate, kindOf, formsFor, kindLabel, VERB_FORMS, ADJ_FORMS };
})();
