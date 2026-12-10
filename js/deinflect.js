// Turns a conjugated Japanese word back into its dictionary form, naming the steps:
// 食べませんでした → 食べる (polite past negative). Rules work on endings, so they also produce forms that aren't words;
// the dictionary decides which candidates are real. Types: v1 (ichidan), v5 (godan), vs (する), vk (来る), adj-i.
'use strict';

const Deinflect = (() => {
  const RULES = [];
  // from: ending of the inflected word; to: ending of the result; inT: what the inflected word must be
  // ([] = only the word as written); outT: what the result is.
  const add = (from, to, reason, inT, outT) => RULES.push({ from, to, reason, inT, outT });

  // Endings and stems of every verb type.
  const ROWS = { u: 'うくぐすつぬぶむる', i: 'いきぎしちにびみり', a: 'わかがさたなばまら', e: 'えけげせてねべめれ', o: 'おこごそとのぼもろ' };
  const TE = ['って', 'いて', 'いで', 'して', 'って', 'んで', 'んで', 'んで', 'って'];
  const TA = TE.map(t => t.replace('て', 'た').replace('で', 'だ'));
  const VERBS = [];
  for (let k = 0; k < 9; k++) {
    VERBS.push({ t: 'v5', base: ROWS.u[k], masu: ROWS.i[k], nai: ROWS.a[k], te: TE[k], ta: TA[k], ba: ROWS.e[k] + 'ば',
      imp: [ROWS.e[k]], vol: ROWS.o[k] + 'う', pot: [ROWS.e[k] + 'る'], pass: ROWS.a[k] + 'れる', caus: ROWS.a[k] + 'せる' });
  }
  VERBS.push({ t: 'v5', base: 'く', te: 'って', ta: 'った' }); // 行く → 行って
  VERBS.push({ t: 'v1', base: 'る', masu: '', nai: '', te: 'て', ta: 'た', ba: 'れば', imp: ['ろ', 'よ'], vol: 'よう',
    pot: ['られる', 'れる'], pass: 'られる', caus: 'させる' });
  VERBS.push({ t: 'vs', base: 'する', masu: 'し', nai: 'し', te: 'して', ta: 'した', ba: 'すれば', imp: ['しろ', 'せよ'], vol: 'しよう',
    pot: [], pass: 'される', caus: 'させる' });
  for (const k of ['く', '来']) {
    const ki = k === '来' ? '来' : 'き', ko = k === '来' ? '来' : 'こ';
    VERBS.push({ t: 'vk', base: k + 'る', masu: ki, nai: ko, te: ki + 'て', ta: ki + 'た', ba: k + 'れば', imp: [ko + 'い'], vol: ko + 'よう',
      pot: [ko + 'られる', ko + 'れる'], pass: ko + 'られる', caus: ko + 'させる' });
  }

  const MASU = [['ます', 'polite'], ['ません', 'polite negative'], ['ました', 'polite past'], ['ませんでした', 'polite past negative'],
    ['ましょう', "polite \"let's\""], ['ましょうか', "polite \"shall we\""], ['まして', 'polite て-form'], ['ませんか', "\"won't you…?\""],
    ['ながら', 'while …ing'], ['なさい', 'command (polite)'], ['そう', 'looks like it will'], ['に', 'to (go and) do']];
  for (const v of VERBS) {
    const T = [v.t];
    if (v.masu != null) {
      for (const [s, r] of MASU) add(v.masu + s, v.base, r, [], T);
      add(v.masu + 'たい', v.base, 'want to', ['adj-i'], T);
      add(v.masu + 'すぎる', v.base, 'too much', ['v1'], T);
      add(v.masu + 'やすい', v.base, 'easy to', ['adj-i'], T);
      add(v.masu + 'にくい', v.base, 'hard to', ['adj-i'], T);
    }
    if (v.nai != null) {
      add(v.nai + 'ない', v.base, 'negative', ['adj-i'], T);
      add(v.nai + 'ず', v.base, 'negative (written)', [], T);
      add(v.nai + 'ずに', v.base, 'without …ing', [], T);
      add(v.nai + 'ないで', v.base, "without …ing / please don't", [], T);
      add(v.nai + 'なきゃ', v.base, 'have to (casual)', [], T);
      add(v.nai + 'なくちゃ', v.base, 'have to (casual)', [], T);
      add(v.nai + 'なければ', v.base, 'if not / have to', [], T);
    }
    add(v.te, v.base, 'て-form', ['te'], T);
    add(v.ta, v.base, 'past', [], T);
    add(v.ta + 'ら', v.base, 'if / when', [], T);
    add(v.ta + 'り', v.base, 'doing things like', [], T);
    if (v.ba) add(v.ba, v.base, 'if', [], T);
    (v.imp || []).forEach(s => add(s, v.base, 'command', [], T));
    if (v.vol) { add(v.vol, v.base, "volitional (let's)", [], T); add(v.vol.slice(0, -1) + 'っか', v.base, "\"shall we?\" (casual)", [], T); }
    (v.pot || []).forEach(s => add(s, v.base, 'can (potential)', ['v1'], T));
    if (v.pass) add(v.pass, v.base, 'passive', ['v1'], T);
    if (v.caus) add(v.caus, v.base, 'make / let do (causative)', ['v1'], T);
  }
  // Helpers after the て-form. Each turns "…て + helper" back into "…て".
  const TE_AUX = [['いる', '…ing / state', ['v1']], ['る', '…ing (casual)', ['v1']], ['しまう', 'completely / by accident', ['v5']],
    ['おく', 'in advance', ['v5']], ['ある', 'has been done', ['v5']], ['みる', 'try …ing', ['v1']], ['ください', 'please', []],
    ['くれる', 'for me', ['v1']], ['もらう', 'have someone do', ['v5']], ['あげる', 'for someone', ['v1']], ['いく', 'go on …ing', ['v5']],
    ['くる', 'come to', ['vk']], ['も', 'even if', []], ['もいい', "it's OK to", []], ['はいけない', 'must not', []], ['は', '(topic)', []]];
  for (const te of ['て', 'で']) {
    for (const [s, r, inT] of TE_AUX) add(te + s, te, r, inT, ['te']);
  }
  add('ちゃう', 'て', 'completely / by accident (casual)', ['v5'], ['te']);
  add('じゃう', 'で', 'completely / by accident (casual)', ['v5'], ['te']);
  add('とく', 'て', 'in advance (casual)', ['v5'], ['te']);
  add('どく', 'で', 'in advance (casual)', ['v5'], ['te']);

  // い-adjectives (also ない and たい, which conjugate like them).
  const A = ['adj-i'];
  add('くない', 'い', 'negative', A, A);
  add('かった', 'い', 'past', A, A);
  add('かったら', 'い', 'if / when', [], A);
  add('くて', 'い', 'て-form', [], A);
  add('ければ', 'い', 'if', [], A);
  add('く', 'い', 'adverb (…ly)', [], A);
  add('くなる', 'い', 'become', ['v5'], A);
  add('さ', 'い', 'noun (…ness)', [], A);
  add('そう', 'い', 'looks', [], A);
  add('すぎる', 'い', 'too', ['v1'], A);
  add('くありません', 'い', 'polite negative', [], A);
  add('くありませんでした', 'い', 'polite past negative', [], A);
  add('かったです', 'い', 'polite past', [], A);
  add('くないです', 'い', 'polite negative', [], A);
  add('くなかったです', 'い', 'polite past negative', [], A);

  // All candidate dictionary forms of a word, each with its type (null = as written) and the steps that led there.
  function candidates(word) {
    const out = [{ text: word, types: null, reasons: [] }];
    const seen = new Set([word + '|']);
    for (let i = 0; i < out.length && out.length < 200; i++) {
      const c = out[i];
      if (c.reasons.length >= 6) continue;
      for (const r of RULES) {
        if (!c.text.endsWith(r.from)) continue;
        if (c.types && !r.inT.some(t => c.types.includes(t))) continue;
        const stem = c.text.slice(0, c.text.length - r.from.length);
        if (!stem && r.to.length < 2) continue; // する and 来る may stand alone; a bare る or い may not
        const text = stem + r.to;
        const key = text + '|' + r.outT.join(',');
        if (seen.has(key)) continue;
        seen.add(key);
        out.push({ text, types: r.outT, reasons: [r.reason, ...c.reasons] });
      }
    }
    return out;
  }

  // Maps JMdict parts of speech to the types above.
  function typeOfPos(p) {
    if (p === 'v1' || p === 'v1-s') return 'v1';
    if (p.startsWith('v5')) return 'v5';
    if (p === 'vs-i' || p === 'vs-s') return 'vs';
    if (p === 'vk') return 'vk';
    if (p === 'adj-i' || p === 'adj-ix') return 'adj-i';
    return null;
  }

  return { candidates, typeOfPos, RULES };
})();
