// Japanese reader: paste Japanese and see it split into words with readings, meanings and the grammar of each form;
// or type an English word to find Japanese ones. Words can be added to the "My words" pack. Works offline once the
// dictionary (JMdict, data/dict/jmdict.txt) has been downloaded into the app's cache.
'use strict';

function createReader(api) {
  const { $, esc } = api;
  const S = () => api.state();
  const app = api.app;

  const DICT_URL = 'data/dict/jmdict.txt';
  const DICT_CACHE = 'nihongo-dict-v1';
  const DICT_BYTES = 17859876;     // size of the file, for the download progress bar
  const TEXT_KEY = 'nihongo-flash-reader-text';
  const MAX_WORD = 14;              // longest word looked up, in characters
  const JP = /[぀-ヿ㐀-鿿々〆ヵヶー]/;
  const KANJI = /[㐀-鿿々〆ヵヶ]/;
  const isKana = ch => /[぀-ヿー]/.test(ch);

  // ------------------------------------------------------------ dictionary
  const dict = { lines: null, index: null, state: 'unknown', loading: null };
  const appIndex = new Map(); // written form → items from the app's own packs (adds slang JMdict lacks)

  async function cacheHas() {
    if (!('caches' in window)) return false;
    try { return !!(await caches.match(DICT_URL)); } catch (e) { return false; }
  }
  async function download(onProgress) {
    const res = await fetch(DICT_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error('Download failed (' + res.status + ')');
    let text;
    if (res.body && res.body.getReader) {
      const reader = res.body.getReader(), parts = [];
      let got = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); got += value.length;
        onProgress(Math.min(0.99, got / DICT_BYTES));
      }
      text = await new Blob(parts).text();
    } else text = await res.text();
    if (!text.includes('\t')) throw new Error('The dictionary file looks wrong');
    if ('caches' in window) {
      const c = await caches.open(DICT_CACHE);
      await c.put(DICT_URL, new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    }
    onProgress(1);
    return text;
  }
  async function removeDownload() {
    if ('caches' in window) await caches.delete(DICT_CACHE);
    dict.lines = dict.index = null; dict.state = 'missing';
  }
  function build(text) {
    const lines = text.split('\n');
    if (!lines[lines.length - 1]) lines.pop();
    const index = new Map();
    const put = (form, i) => { const a = index.get(form); if (a) a.push(i); else index.set(form, [i]); };
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i], t1 = l.indexOf('\t'), t2 = l.indexOf('\t', t1 + 1);
      for (const f of l.slice(0, t1).split(';')) if (f) put(f.replace(/\*$/, ''), i);
      for (const f of l.slice(t1 + 1, t2).split(';')) if (f) put(f.replace(/\*$/, ''), i);
    }
    dict.lines = lines; dict.index = index; dict.state = 'ready';
  }
  // Loads the dictionary from the cache (or the network when there is no cache, e.g. opened as a file).
  function ensureDict() {
    if (dict.state === 'ready') return Promise.resolve(true);
    if (dict.loading) return dict.loading;
    dict.loading = (async () => {
      let res = null;
      if ('caches' in window) res = await caches.match(DICT_URL);
      else res = await fetch(DICT_URL).catch(() => null);
      if (!res) { dict.state = 'missing'; return false; }
      dict.state = 'loading';
      build(await res.text());
      return true;
    })().finally(() => { dict.loading = null; });
    return dict.loading;
  }
  function buildAppIndex() {
    if (appIndex.size) return;
    for (const d of api.DECKS) {
      if (d.type !== 'words' || d.id === 'mine') continue;
      for (const it of d.items) {
        for (const f of [it.kanji, it.kana]) {
          if (!f) continue;
          const key = f.replace(/[？?！!。、]/g, '');
          const a = appIndex.get(key) || [];
          if (!a.some(x => x.item.id === it.id)) a.push({ item: it, decks: [] });
          const x = a.find(y => y.item.id === it.id);
          if (!x.decks.includes(d.title)) x.decks.push(d.title);
          appIndex.set(key, a);
        }
      }
    }
  }

  const entryCache = new Map();
  function entry(i) {
    let e = entryCache.get(i);
    if (e) return e;
    const f = dict.lines[i].split('\t');
    const forms = s => s ? s.split(';').map(x => ({ t: x.replace(/\*$/, ''), c: x.endsWith('*') })) : [];
    e = { i, k: forms(f[0]), r: forms(f[1]), s: f.slice(2).map(x => { const [pos, misc, g] = x.split('§'); return { pos: pos ? pos.split(',') : [], misc: misc ? misc.split(',') : [], g: g.split('¦') }; }) };
    e.common = e.k.some(x => x.c) || e.r.some(x => x.c);
    e.types = new Set(e.s.flatMap(s => s.pos.map(Deinflect.typeOfPos)).filter(Boolean));
    e.uk = e.s.length && e.s[0].misc.includes('uk');
    e.old = e.s.every(s => s.misc.some(m => m === 'arch' || m === 'obs' || m === 'rare'));
    if (entryCache.size > 3000) entryCache.clear();
    entryCache.set(i, e);
    return e;
  }

  // ------------------------------------------------------------ splitting text into words
  // Every way the text starting at p can be read as a word, longest first.
  function matchAt(text, p) {
    if (!JP.test(text[p])) return null;
    for (let len = Math.min(MAX_WORD, text.length - p); len >= 1; len--) {
      const s = text.substr(p, len);
      if (!JP.test(s[len - 1])) continue;
      const cands = isKana(s[len - 1]) ? Deinflect.candidates(s) : [{ text: s, types: null, reasons: [] }];
      const found = [];
      for (const c of cands) {
        for (const i of dict.index.get(c.text) || []) {
          const e = entry(i);
          if (c.types && !c.types.some(t => e.types.has(t))) continue;
          found.push({ e, base: c.text, reasons: c.reasons });
        }
        // する-verbs: 勉強しました → 勉強する → 勉強 (a noun that takes する)
        if (c.types && c.types.includes('vs') && c.text.endsWith('する') && c.text.length > 2) {
          const stem = c.text.slice(0, -2);
          for (const i of dict.index.get(stem) || []) {
            const e = entry(i);
            if (e.s.some(x => x.pos.includes('vs'))) found.push({ e, base: stem, reasons: [...c.reasons, 'する-verb'], suru: true });
          }
        }
      }
      // Words only the app's packs know (mostly slang), when the dictionary has nothing this long.
      // Whole phrases from the packs are skipped, so a sentence is still split into its words.
      if (!found.length) for (const x of appIndex.get(s) || []) if (!/\s/.test(x.item.romaji)) found.push({ app: x, base: s, reasons: [] });
      if (found.length) {
        const seen = new Set();
        const list = found.filter(m => { const k = m.e ? 'e' + m.e.i : 'a' + m.app.item.id; if (seen.has(k)) return false; seen.add(k); return true; });
        list.sort((a, b) => score(b, s) - score(a, s));
        return { len, surface: s, matches: list };
      }
    }
    return null;
  }
  const PREFER = new Set(['行く', '言う', '来る', 'する', 'いる', 'ある', '見る']);
  function score(m, surface) {
    if (m.app) return m.reasons.length ? 0 : 40;
    const e = m.e;
    let sc = e.common ? 50 : 0;
    if (!m.reasons.length) sc += 10;
    if (e.old) sc -= 30;
    if (PREFER.has(m.base)) sc += 4; // 行った is usually 行く (went), not 行う (performed)
    const written = e.k.some(k => k.t === m.base);
    if (KANJI.test(surface) && written) sc += 15;
    if (!KANJI.test(surface) && (e.uk || !e.k.length)) sc += 8;
    if (e.s[0].pos.includes('prt') && surface.length <= 2) sc += surface.length === 1 ? 14 : 6;
    return sc;
  }
  function tokenize(text) {
    const out = [];
    let p = 0, plain = '';
    const flush = () => { if (plain) { out.push({ plain }); plain = ''; } };
    while (p < text.length) {
      const m = matchAt(text, p);
      if (m) { flush(); out.push(m); p += m.len; }
      else { plain += text[p]; p++; }
    }
    flush();
    return out;
  }

  // Reading of the word as written in the text (食べました → たべました).
  function readingOf(tok) {
    const s = tok.surface;
    if (!KANJI.test(s)) return s;
    const m = tok.matches[0];
    let base, kana;
    if (m.app) { base = m.app.item.kanji || m.app.item.kana; kana = m.app.item.kana; }
    else {
      const e = m.e;
      base = m.base;
      if (!e.k.some(k => k.t === base)) return s; // matched a kana form
      kana = (e.r.find(r => r.c) || e.r[0]).t;
      if (m.suru) { base += 'する'; kana += 'する'; }
    }
    let cp = 0;
    while (cp < s.length && cp < base.length && s[cp] === base[cp]) cp++;
    const tail = base.slice(cp);
    if (!kana.endsWith(tail)) return kana;
    let r = kana.slice(0, kana.length - tail.length) + s.slice(cp);
    // 来る changes its reading by form: 来ます (き), 来ない / 来られる (こ), 来れば (く).
    if (/^来/.test(s) && m.e && m.e.types.has('vk') && s.length > 1) r = (/[ますただてち]/.test(s[1]) ? 'き' : /[なよらさいず]/.test(s[1]) ? 'こ' : 'く') + r.slice(1);
    return r;
  }
  // Furigana only over the kanji part: 食べました → 食(た)べました.
  function ruby(word, reading) {
    if (!KANJI.test(word) || !reading || reading === word) return esc(word);
    let a = 0, b = 0;
    while (a < word.length - 1 && isKana(word[a]) && word[a] === reading[a]) a++;
    while (b < word.length - a - 1 && isKana(word[word.length - 1 - b]) && word[word.length - 1 - b] === reading[reading.length - 1 - b]) b++;
    const core = word.slice(a, word.length - b), rc = reading.slice(a, reading.length - b);
    return esc(word.slice(0, a)) + `<ruby>${esc(core)}<rt>${esc(rc)}</rt></ruby>` + esc(word.slice(word.length - b));
  }

  // ------------------------------------------------------------ app words and My words
  const POS = { n: 'noun', v1: 'ichidan verb', 'v1-s': 'ichidan verb', vs: 'suru verb', 'vs-i': 'suru verb', 'vs-s': 'suru verb', vk: 'kuru verb',
    vi: 'intransitive', vt: 'transitive', 'adj-i': 'い-adjective', 'adj-ix': 'い-adjective', 'adj-na': 'な-adjective', 'adj-no': 'の-adjective',
    'adj-pn': 'pre-noun adjective', 'adj-t': 'たる-adjective', 'adj-f': 'noun modifier', adv: 'adverb', 'adv-to': 'adverb (と)', prt: 'particle',
    exp: 'expression', int: 'interjection', conj: 'conjunction', pn: 'pronoun', ctr: 'counter', suf: 'suffix', 'n-suf': 'suffix', pref: 'prefix',
    'n-pref': 'prefix', 'aux-v': 'auxiliary verb', aux: 'auxiliary', 'aux-adj': 'auxiliary adjective', cop: 'copula', num: 'number', unc: '' };
  const MISC = { uk: 'usually kana', sl: 'slang', col: 'colloquial', hon: 'honorific', hum: 'humble', pol: 'polite', abbr: 'abbreviation',
    arch: 'archaic', vulg: 'vulgar', derog: 'derogatory', sens: 'sensitive', X: 'rude', fam: 'familiar', male: 'male speech', fem: 'female speech',
    joc: 'jokey', 'net-sl': 'internet slang', obs: 'obsolete', rare: 'rare', 'on-mim': 'onomatopoeia', id: 'idiom', yoji: 'four-kanji idiom',
    proverb: 'proverb', exp: 'expression' };
  const posLabel = p => p.startsWith('v5') ? 'godan verb' : POS[p] != null ? POS[p] : '';

  // The flashcard item for a dictionary entry: the app's own word if it has one, else a new one.
  function itemFor(m) {
    if (m.app) return m.app.item;
    const e = m.e;
    const kana = (e.r.find(r => r.c) || e.r[0]).t;
    let kanji = e.uk ? '' : ((e.k.find(k => k.c) || e.k[0] || {}).t || '');
    if (m.suru) { if (kanji) kanji += 'する'; }
    const kanaFull = m.suru ? kana + 'する' : kana;
    for (const x of appIndex.get(kanji || kanaFull) || []) if (x.item.kana === kanaFull) return x.item;
    const glosses = [];
    for (const s of e.s.slice(0, 2)) for (const g of s.g.slice(0, 3)) if (glosses.length < 5) glosses.push(g);
    const isVerb = e.s[0].pos.some(p => /^v[15ks]/.test(p)) || m.suru;
    const meaning = glosses.map(g => isVerb && !/^to /.test(g) ? 'to ' + g : g).join('; ');
    return { id: 'w:' + (kanji || kanaFull) + '|' + kanaFull, kanji, kana: kanaFull, meaning, romaji: Romaji.toRomaji(kanaFull) };
  }
  // learned / learning / null, from the flashcards of the word in any direction.
  function status(item) {
    const cards = S().cards;
    let st = null;
    for (const d of ['je', 'ej']) {
      const c = cards[item.id + ':' + d];
      if (!c) continue;
      if (c.s === 'review') return 'learned';
      st = 'learning';
    }
    return st;
  }
  const isMine = id => { const m = (S().myWords || {})[id]; return !!m && !m.del; };

  // ------------------------------------------------------------ English → Japanese
  function searchEnglish(q) {
    const word = q.toLowerCase().trim().replace(/^to\s+/, '');
    if (word.length < 2) return [];
    const re = new RegExp('(^|[^a-z])' + word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i');
    const hits = [];
    const lines = dict.lines;
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      if (!re.test(l.slice(l.indexOf('\t', l.indexOf('\t') + 1)))) continue;
      const e = entry(i);
      let sc = e.common ? 40 : 0;
      if (e.old) sc -= 40;
      if (e.s[0].misc.some(m => m === 'hon' || m === 'hum')) sc -= 12; // 召し上がる after 食べる
      e.s.forEach((s, n) => s.g.forEach((g, gi) => {
        const gl = g.toLowerCase().replace(/^to /, '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
        if (gl === word) sc = Math.max(sc, (e.common ? 40 : 0) + (n === 0 ? 60 : 40) - gi * 3);
        else if (re.test(gl) && gl.split(' ').length <= 3) sc = Math.max(sc, (e.common ? 40 : 0) + 15 - n);
      }));
      // Words from the app's packs are the everyday ones: 食べる before 喫する for "to eat".
      if (e.k.some(k => appIndex.has(k.t)) || (!e.k.length && e.r.some(r => appIndex.has(r.t)))) sc += 25;
      hits.push({ e, sc });
    }
    return hits.sort((a, b) => b.sc - a.sc).slice(0, 25).map(h => ({ e: h.e, base: (h.e.k[0] || h.e.r[0]).t, reasons: [] }));
  }

  // ------------------------------------------------------------ views
  let tokens = [], sheetFor = -1, inputTimer = null;

  function view() {
    buildAppIndex();
    const text = localStorage.getItem(TEXT_KEY) || '';
    app.innerHTML = `<header class="top"><a href="#/" class="icon" title="Back">←</a><div class="study-title">Reader<div class="muted small">読む</div></div>
        <button class="icon" id="r-speak" title="Read the text aloud">🔊</button></header>
      <div id="r-dict"></div>
      <div class="reader-in">
        <textarea id="r-text" rows="4" placeholder="Paste Japanese text to read it word by word, or type an English word to find it in Japanese…" spellcheck="false">${esc(text)}</textarea>
        <div class="btns"><button class="chip" id="r-paste">📋 Paste</button><button class="chip" id="r-clear">Clear</button><button class="chip" id="r-slow">🐢 Read slowly</button><button class="chip" id="r-tr" hidden>🌐 Translate</button></div>
      </div>
      <div id="r-trans"></div>
      <div id="r-out"></div>
      <p class="muted small center reader-credit">Dictionary: <a href="https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project" target="_blank" rel="noopener">JMdict</a> © EDRDG, CC BY-SA 4.0</p>`;
    const ta = $('#r-text');
    ta.oninput = () => { localStorage.setItem(TEXT_KEY, ta.value); $('#r-trans').innerHTML = ''; clearTimeout(inputTimer); inputTimer = setTimeout(render, 300); };
    $('#r-clear').onclick = () => { ta.value = ''; localStorage.removeItem(TEXT_KEY); $('#r-trans').innerHTML = ''; render(); ta.focus(); };
    $('#r-paste').onclick = async () => {
      try { const t = await navigator.clipboard.readText(); if (t) { ta.value = t; ta.oninput(); render(); } }
      catch (e) { api.toast('Paste blocked: long-press the box and choose Paste'); ta.focus(); }
    };
    $('#r-speak').onclick = () => api.speak(ta.value.trim());
    $('#r-slow').onclick = () => api.speak(ta.value.trim(), 0.55);
    setupTranslate();
    showDict();
  }

  async function showDict() {
    const box = $('#r-dict');
    if (dict.state !== 'ready') {
      box.innerHTML = '<p class="muted center">Opening the dictionary…</p>';
      const ok = await ensureDict().catch(e => { console.error(e); return false; });
      if (!$('#r-dict')) return; // left the screen meanwhile
      if (!ok) return showDownload();
    }
    box.innerHTML = '';
    render();
  }
  function showDownload() {
    const box = $('#r-dict');
    box.innerHTML = `<div class="card dict-card">
        <div class="summary-big">📖</div>
        <p><b>Download the dictionary to use the reader.</b></p>
        <p class="muted">About ${Math.round(DICT_BYTES / 1e6)} MB on this device (roughly 7 MB to download). After that the reader works offline.
          It covers about 219,000 Japanese words, with readings, meanings and example forms.</p>
        <div class="bar big-bar" hidden><i id="r-prog"></i></div>
        <button class="btn wide" id="r-dl">Download dictionary</button>
      </div>`;
    $('#r-dl').onclick = async () => {
      const btn = $('#r-dl'), bar = box.querySelector('.bar');
      btn.disabled = true; btn.textContent = 'Downloading…'; bar.hidden = false;
      try {
        const text = await download(f => { const p = $('#r-prog'); if (p) p.style.width = Math.round(f * 100) + '%'; });
        btn.textContent = 'Preparing…';
        await new Promise(r => setTimeout(r, 30));
        build(text);
        api.toast('Dictionary ready, works offline now');
        showDict();
      } catch (e) {
        api.toast(navigator.onLine === false ? 'You are offline: connect once to download the dictionary' : e.message);
        btn.disabled = false; btn.textContent = 'Try again';
      }
    };
  }

  function render() {
    const out = $('#r-out');
    if (!out || dict.state !== 'ready') return;
    const text = $('#r-text').value.slice(0, 4000);
    closeSheet();
    if (!text.trim()) {
      out.innerHTML = `<div class="reader-help muted">
        <p><b>Japanese:</b> paste a message, a menu, song lyrics… Each word gets its reading; tap one for its meaning, its dictionary form and grammar, and ★ to add it to <b>My words</b> (a flashcard pack in Categories).</p>
        <p><b>English:</b> type a word like <i>delicious</i> to find how to say it.</p>
        <p class="legend-row"><span class="tk known">learned</span><span class="tk learning">studying</span><span class="tk mine">★ My words</span></p>
        <p>Try: <button class="linkish" data-try="昨日は友達と新しいラーメン屋に行きました。すごく美味しかったです！">昨日は友達と…</button> · <button class="linkish" data-try="明日、映画を見に行かない？">明日、映画を…</button> · <button class="linkish" data-try="delicious">delicious</button></p>
        </div>`;
      out.querySelectorAll('[data-try]').forEach(b => b.onclick = () => { const ta = $('#r-text'); ta.value = b.dataset.try; ta.oninput(); render(); });
      return;
    }
    if (!JP.test(text)) return renderEnglish(text);
    tokens = tokenize(text);
    const romaji = S().settings.romaji, kanaOnly = S().settings.script === 'kana';
    const words = [];
    let html = '<div class="reader-text jp">';
    tokens.forEach((t, n) => {
      if (t.plain) { html += t.plain.split('\n').map(esc).join('<br>'); return; }
      const reading = readingOf(t);
      t.reading = reading;
      const m = t.matches[0], item = itemFor(m);
      const st = isMine(item.id) ? 'mine' : status(item);
      const prt = m.e && m.e.s[0].pos.some(p => p === 'prt' || p === 'cop' || p === 'aux-v') && t.surface.length <= 3;
      const shown = kanaOnly ? esc(reading) : ruby(t.surface, reading);
      html += `<button class="tk ${st || ''} ${prt ? 'prt' : ''}" data-t="${n}"><span class="w">${shown}</span>${romaji ? `<small>${esc(Romaji.toRomaji(reading))}</small>` : ''}</button>`;
      if (!prt && !words.some(w => w.item.id === item.id)) words.push({ n, item, st });
    });
    html += '</div>';
    if (words.length) {
      html += `<h2>Words in this text (${words.length})</h2><div class="list reader-words">` + words.map(w => {
        const t = tokens[w.n], m = t.matches[0];
        const dictForm = m.base + (m.suru ? 'する' : '');
        return `<div class="row" data-t="${w.n}">
          <div class="jp small">${esc(w.item.kanji || w.item.kana)}${w.item.kanji ? `<div class="muted tiny">${esc(w.item.kana)}</div>` : ''}</div>
          <div class="row-main">${esc(w.item.meaning.split(';').slice(0, 3).join(';'))}${dictForm !== t.surface ? `<div class="muted tiny">${esc(t.surface)} → ${esc(dictForm)}</div>` : ''}</div>
          <button class="star ${isMine(w.item.id) ? 'on' : ''}" data-star="${w.n}" title="Add to My words">${isMine(w.item.id) ? '★' : '☆'}</button></div>`;
      }).join('') + '</div>';
    }
    out.innerHTML = html;
    out.querySelectorAll('.tk[data-t]').forEach(b => b.onclick = () => openSheet(+b.dataset.t));
    out.querySelectorAll('.row[data-t]').forEach(r => r.onclick = e => { if (!e.target.closest('[data-star]')) openSheet(+r.dataset.t); });
    out.querySelectorAll('[data-star]').forEach(b => b.onclick = () => { toggleMine(itemFor(tokens[+b.dataset.star].matches[0])); render(); });
  }

  function renderEnglish(q) {
    const out = $('#r-out');
    const res = searchEnglish(q);
    if (!res.length) { out.innerHTML = `<p class="muted center">No Japanese word found for "${esc(q.trim())}". Try a single word, like <i>happy</i> or <i>to eat</i>.</p>`; return; }
    tokens = res.map(m => ({ surface: m.base, matches: [m], reading: (m.e.r.find(r => r.c) || m.e.r[0]).t }));
    out.innerHTML = `<h2>Japanese for "${esc(q.trim())}"</h2><div class="entries">${tokens.map((t, n) => entryHtml(t.matches[0], n, true)).join('')}</div>`;
    bindEntries(out, () => renderEnglish(q));
  }

  function entryHtml(m, n, compact) {
    if (m.app) {
      const it = m.app.item;
      return `<div class="entry">
        <div class="entry-head"><span class="jp entry-word">${ruby(it.kanji || it.kana, it.kana)}</span>${it.kanji ? `<span class="jp muted">【${esc(it.kana)}】</span>` : ''}
          <button class="icon mini" data-say="${esc(it.kana)}">🔊</button><button class="star ${isMine(it.id) ? 'on' : ''}" data-add="${n}" data-app="1">${isMine(it.id) ? '★' : '☆'}</button></div>
        <div class="tags"><span class="tag pack">In your packs: ${esc(m.app.decks.join(', '))}</span>${statusTag(it)}</div>
        <ol class="senses"><li>${esc(it.meaning)}</li></ol></div>`;
    }
    const e = m.e, it = itemFor(m);
    const kana = (e.r.find(r => r.c) || e.r[0]).t + (m.suru ? 'する' : '');
    const word = (e.uk || !e.k.length) ? kana : (e.k.find(k => k.c) || e.k[0]).t + (m.suru ? 'する' : '');
    const other = [...e.k.filter(k => k.t + (m.suru ? 'する' : '') !== word), ...e.r.filter(r => r.t + (m.suru ? 'する' : '') !== kana && r.t + (m.suru ? 'する' : '') !== word)].slice(0, 4).map(x => x.t);
    const senses = (compact ? e.s.slice(0, 3) : e.s).map(s => {
      const tags = [...new Set(s.pos.map(posLabel).filter(Boolean))].concat(s.misc.map(x => MISC[x]).filter(Boolean));
      return `<li>${tags.length ? `<span class="pos">${esc(tags.join(', '))}</span> ` : ''}${esc(s.g.join('; '))}</li>`;
    }).join('');
    return `<div class="entry">
      <div class="entry-head"><span class="jp entry-word">${ruby(word, kana)}</span>${word !== kana ? `<span class="jp muted">【${esc(kana)}】</span>` : ''}
        <span class="muted small">${esc(Romaji.toRomaji(kana))}</span>
        <button class="icon mini" data-say="${esc(kana)}">🔊</button><button class="star ${isMine(it.id) ? 'on' : ''}" data-add="${n}">${isMine(it.id) ? '★' : '☆'}</button></div>
      <div class="tags">${e.common ? '<span class="tag common">common</span>' : ''}${statusTag(it)}${other.length ? `<span class="muted small jp">also ${esc(other.join('、'))}</span>` : ''}</div>
      <ol class="senses">${senses}</ol></div>`;
  }
  const statusTag = it => { const st = isMine(it.id) ? 'mine' : status(it); return st ? `<span class="tag ${st}">${{ learned: 'learned', learning: 'studying', mine: '★ My words' }[st]}</span>` : ''; };
  function bindEntries(root, rerender) {
    root.querySelectorAll('[data-say]').forEach(b => b.onclick = e => { e.stopPropagation(); api.speak(b.dataset.say); });
    root.querySelectorAll('[data-add]').forEach(b => b.onclick = e => {
      e.stopPropagation();
      const [tn, mn] = b.dataset.add.split('.').map(Number);
      const tok = tokens[tn];
      toggleMine(itemFor(tok.matches[mn || 0]));
      rerender();
    });
  }
  function toggleMine(item) {
    if (isMine(item.id)) { api.removeMyWord(item); api.toast('Removed from My words'); }
    else { api.addMyWord(item); api.toast('Added to My words'); }
  }

  // Bottom sheet with everything about one word of the text.
  function openSheet(n) {
    closeSheet();
    const t = tokens[n];
    if (!t || !t.matches) return;
    sheetFor = n;
    const m = t.matches[0];
    const dictForm = m.base + (m.suru ? 'する' : '');
    const grammar = m.reasons.length ? `<div class="grammar"><span class="jp">${esc(t.surface)}</span> ← <span class="jp">${esc(dictForm)}</span> · ${esc(m.reasons.filter(r => r !== 'する-verb').join(' → ') || 'する-verb')}</div>` : '';
    const wrap = document.createElement('div');
    wrap.className = 'sheet-back';
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-label="Word details">
      <div class="sheet-top"><div><div class="jp sheet-word">${ruby(t.surface, t.reading)}</div><div class="muted">${esc(Romaji.toRomaji(t.reading || t.surface))}</div></div>
        <button class="icon" data-say="${esc(t.surface)}">🔊</button><button class="icon" id="sheet-x" title="Close">✕</button></div>
      ${grammar}
      <div class="entries">${t.matches.slice(0, 5).map((mm, k) => entryHtml(mm, n + '.' + k, false)).join('')}</div></div>`;
    document.body.appendChild(wrap);
    wrap.onclick = e => { if (e.target === wrap) closeSheet(); };
    wrap.querySelector('#sheet-x').onclick = closeSheet;
    bindEntries(wrap, () => { const keep = sheetFor; render(); openSheet(keep); });
    api.speak(t.surface);
  }
  function closeSheet() { const s = document.querySelector('.sheet-back'); if (s) s.remove(); sheetFor = -1; }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.sheet-back')) closeSheet(); });
  window.addEventListener('hashchange', closeSheet);

  // Whole-sentence translation, only where the browser has an on-device translator (Chrome / Edge on PC).
  async function setupTranslate() {
    const btn = $('#r-tr');
    if (!btn || !('Translator' in self)) return;
    try {
      const a = await self.Translator.availability({ sourceLanguage: 'ja', targetLanguage: 'en' });
      if (a === 'unavailable' || !$('#r-tr')) return;
      btn.hidden = false;
      btn.onclick = async () => {
        const text = $('#r-text').value.trim(), box = $('#r-trans');
        if (!text || !JP.test(text)) return api.toast('Translate works on Japanese text');
        box.innerHTML = '<p class="muted">Translating…</p>';
        try {
          const tr = await self.Translator.create({ sourceLanguage: 'ja', targetLanguage: 'en',
            monitor(m) { m.addEventListener('downloadprogress', e => { box.innerHTML = `<p class="muted">Downloading the translator once (${Math.round(e.loaded * 100)}%)…</p>`; }); } });
          const en = await tr.translate(text);
          box.innerHTML = `<div class="translation"><span class="muted small">Machine translation (on this device)</span><p>${esc(en)}</p></div>`;
        } catch (e) { box.innerHTML = `<p class="muted">Translation isn't available right now (${esc(e.message)}).</p>`; }
      };
    } catch (e) { /* no translator */ }
  }

  return { view, ensureDict, removeDownload, cacheHas, tokenize: t => tokenize(t), _dict: dict, readingOf, itemFor };
}
