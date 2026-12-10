// Nihongo Flash: UI, decks, answer checking, storage.
'use strict';

(() => {
  const $ = sel => document.querySelector(sel);
  const app = $('#app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------------------------------------------------------- storage
  const KEY = 'nihongo-flash-v1';
  const DEFAULTS = {
    romaji: true,              // show romaji next to Japanese
    script: 'both',            // words: 'both' (kanji + kana), 'kanji', 'kana'
    dirs: { words: { je: true, ej: true }, kanji: { je: true, ej: false } },
    newPerDay: { kana: 15, kanji: 10, words: 15 },
    autoSpeak: true,
    voiceGender: 'female',     // 'female' | 'male'
    voiceName: '',             // a specific device voice, '' = automatic
    voiceRate: 0.85,
    homeTab: 'chars',
    pool: 'all',               // practice modes: 'all' items or only 'seen' ones
    writeGuide: true,
  };
  let state = load();
  let syncer = null; // set up after the views (js/sync.js)

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return {
        settings: deepMerge(structuredClone(DEFAULTS), s.settings || {}),
        cards: s.cards || {},
        log: s.log || {},          // per study day: { n: answers, ok: correct }
        miss: s.miss || {},        // practice mistakes per item
        best: s.best || {},        // best score per pack and mode
        myWords: s.myWords || {},  // words added from the Reader: id → { item, t, del? }
        daily: s.daily || { day: '', newSeen: {} },
        updated: s.updated || 0,
        resetAt: s.resetAt || 0,   // last "Reset all progress"; older progress from other devices is ignored
      };
    } catch (e) {
      console.error(e);
      return { settings: structuredClone(DEFAULTS), cards: {}, log: {}, miss: {}, best: {}, myWords: {}, daily: { day: '', newSeen: {} }, updated: 0 };
    }
  }
  // quiet: a save that came from syncing itself, so it doesn't start another sync.
  function save(quiet) {
    state.updated = Date.now();
    localStorage.setItem(KEY, JSON.stringify(state));
    if (!quiet && syncer) syncer.changed();
  }
  function deepMerge(a, b) {
    for (const k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]);
      else a[k] = b[k];
    }
    return a;
  }
  function daily() {
    const key = SRS.dayKey(Date.now());
    if (state.daily.day !== key) state.daily = { day: key, newSeen: {} };
    return state.daily;
  }

  // ---------------------------------------------------------------- decks
  const TIERS = [
    { id: 't1', title: 'Tier 1', sub: 'Top 250 words', from: 0, to: 250 },
    { id: 't2', title: 'Tier 2', sub: 'Words 251–500', from: 250, to: 500 },
    { id: 't3', title: 'Tier 3', sub: 'Words 501–1000', from: 500, to: 1000 },
    { id: 't4', title: 'Tier 4', sub: 'Words 1001+ (growing towards 10,000)', from: 1000, to: 10000 },
  ];
  let myCache = null, myCacheKey = ''; // My words list, rebuilt when progress changes
  const DECKS = [
    { id: 'hira', group: 'Kana', title: 'Hiragana', jp: 'ひらがな', type: 'kana', items: KANA.hiragana },
    { id: 'kata', group: 'Kana', title: 'Katakana', jp: 'カタカナ', type: 'kana', items: KANA.katakana },
    { id: 'kanji', group: 'Kanji', title: 'Common kanji', jp: '漢字', type: 'kanji', items: KANJI },
    ...TIERS.map(t => ({ id: t.id, group: 'Vocabulary', title: t.title, sub: t.sub, jp: '単語', type: 'words', items: WORDS.slice(t.from, t.to) })),
    { id: 'mine', group: 'Categories', title: 'My words', jp: 'マイ単語', type: 'words',
      get items() { return myWordItems(); }, get sub() { return this.items.length + ' words from the Reader'; } },
    ...CATEGORIES.slice().sort((a, b) => a.title.localeCompare(b.title)).map(c => ({ id: c.id, group: 'Categories', title: c.title, jp: c.jp, type: 'words', items: c.items,
      sub: c.items.length + ' words & phrases' })),
  ];
  DECKS.forEach(d => { if (!d.sub) d.sub = d.items.length + ' ' + (d.type === 'kanji' ? 'kanji' : 'characters'); });
  const deckById = id => DECKS.find(d => d.id === id);

  // My words: added from the Reader, newest last. Removing keeps a marker so sync removes it on other devices too.
  function myWordItems() {
    const key = state.updated + ':' + Object.keys(state.myWords).length;
    if (myCache && key === myCacheKey) return myCache;
    myCacheKey = key;
    return (myCache = Object.values(state.myWords).filter(x => !x.del).sort((a, b) => a.t - b.t).map(x => x.item));
  }
  function addMyWord(item) { state.myWords[item.id] = { item, t: Date.now() }; myCache = null; save(); }
  function removeMyWord(item) { state.myWords[item.id] = { item, t: Date.now(), del: true }; myCache = null; save(); }

  function dirsFor(deck) {
    if (deck.type === 'kana') return ['r'];
    const d = state.settings.dirs[deck.type];
    const list = [];
    if (d.je) list.push('je');
    if (d.ej) list.push('ej');
    return list.length ? list : ['je'];
  }
  const cardId = (item, dir) => item.id + ':' + dir;

  // Picks the next card: due learning cards, then reviews, then new cards, then learning cards due soon.
  function pickNext(deck, now, skipId) {
    const dirs = dirsFor(deck);
    const dayEnd = SRS.nextDayStart(now);
    let learn = null, review = null, ahead = null, fresh = null;
    let nLearn = 0, nReview = 0, nNew = 0;
    const newLeft = Math.max(0, state.settings.newPerDay[deck.type] - (daily().newSeen[deck.id] || 0));
    for (const item of deck.items) {
      for (const dir of dirs) {
        const id = cardId(item, dir);
        const c = state.cards[id];
        if (!c) {
          // Production (EN→JP) only after recognition has graduated.
          if (dir === 'ej' && dirs.includes('je')) {
            const je = state.cards[cardId(item, 'je')];
            if (!je || je.s === 'learn') continue;
          }
          if (nNew < newLeft) { nNew++; if (!fresh && id !== skipId) fresh = { item, dir, id }; }
          continue;
        }
        if (c.s === 'review') {
          if (c.due < dayEnd) { nReview++; if (id !== skipId && (!review || c.due < review.c.due)) review = { item, dir, id, c }; }
        } else {
          if (c.due <= now) { nLearn++; if (id !== skipId && (!learn || c.due < learn.c.due)) learn = { item, dir, id, c }; }
          else if (c.due <= now + 20 * SRS.MIN) { nLearn++; if (id !== skipId && (!ahead || c.due < ahead.c.due)) ahead = { item, dir, id, c }; }
        }
      }
    }
    return { next: learn || review || fresh || ahead || null, counts: { nNew, nLearn, nReview } };
  }

  function deckStats(deck) {
    const now = Date.now();
    const { counts } = pickNext(deck, now);
    let learned = 0, total = 0;
    for (const item of deck.items) for (const dir of dirsFor(deck)) {
      total++;
      const c = state.cards[cardId(item, dir)];
      if (c && c.s === 'review') learned++;
    }
    return { ...counts, learned, total };
  }

  // ---------------------------------------------------------------- answer checking
  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m || !n) return m || n;
    let prev = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const cur = [i];
      for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  const RANK = { wrong: 0, close: 1, right: 2 };
  const better = (a, b) => (RANK[b] > RANK[a] ? b : a);

  function normEn(s) {
    return String(s).toLowerCase().normalize('NFKC')
      .replace(/\(.*?\)/g, ' ').replace(/[’`]/g, "'").replace(/[^a-z0-9' ]/g, ' ')
      .replace(/\b(to|a|an|the|my|one's|someone's)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function checkEnglish(input, meaning) {
    const ni = normEn(input);
    if (!ni) return 'wrong';
    let best = 'wrong';
    for (const m of meaning.split(';')) {
      const nm = normEn(m);
      if (!nm) continue;
      if (nm === ni || nm.replace(/s$/, '') === ni.replace(/s$/, '')) return 'right';
      const tol = nm.length >= 8 ? 2 : nm.length >= 4 ? 1 : 0;
      const wi = new Set(ni.split(' ')), wm = nm.split(' ').filter(Boolean);
      const hits = wm.filter(x => wi.has(x)).length;
      if (wm.length >= 2 && hits === wm.length && wi.size === new Set(wm).size) return 'right';
      if (lev(ni, nm) <= tol) best = better(best, 'close');
      else if (wm.length >= 3 && hits / wm.length >= 0.75) best = better(best, 'close');
      else if (ni.length >= 3 && (` ${nm} `.includes(` ${ni} `) || ` ${ni} `.includes(` ${nm} `))) best = better(best, 'close');
    }
    return best;
  }
  function checkReading(input, targets) {
    const raw = String(input).trim();
    if (!raw) return 'wrong';
    const ci = Romaji.canon(raw);
    if (!ci) return 'wrong';
    let best = 'wrong';
    for (const t of targets) {
      if (!t) continue;
      const ct = Romaji.canon(t);
      if (ct === ci) return 'right';
      const tol = ct.length >= 14 ? 3 : ct.length >= 9 ? 2 : ct.length >= 5 ? 1 : 0;
      if (tol && lev(ci, ct) <= tol) best = better(best, 'close');
    }
    return best;
  }
  function checkAnswer(deck, item, dir, input) {
    const raw = String(input).trim();
    if (deck.type === 'kana') return checkReading(raw, [item.romaji]);
    if (dir === 'je') return checkEnglish(raw, item.meaning);
    if (deck.type === 'kanji') {
      if (raw.includes(item.kanji)) return 'right';
      const t = [];
      item.on.forEach(r => t.push(r));
      item.kun.forEach(r => { t.push(r.replace('.', '')); t.push(r.split('.')[0]); });
      return checkReading(raw, t);
    }
    if (item.kanji && Romaji.hasKanji(raw)) return raw === item.kanji ? 'right' : (lev(raw, item.kanji) <= 1 && item.kanji.length > 2 ? 'close' : 'wrong');
    return checkReading(raw, [item.romaji, Romaji.toRomaji(item.kana), item.kana]);
  }

  // ---------------------------------------------------------------- speech
  // Browsers don't report a voice's gender, so it is guessed from known Japanese voice names:
  // Edge online (Nanami, Aoi, Mayu, Shiori / Keita, Daichi, Naoki), Windows (Haruka, Ayumi, Sayaka / Ichiro),
  // Apple (Kyoko, O-ren / Otoya, Hattori), Chrome desktop "Google 日本語" (female),
  // Android Google TTS ids (ja-jp-x-htm, -jab female / -jac, -jad male).
  const FEMALE_RE = /nanami|aoi|mayu|shiori|haruka|ayumi|sayaka|kyoko|o-?ren|google\s*日本語|female|女性|x-htm|x-jab/i;
  const MALE_RE = /keita|daichi|naoki|ichiro|otoya|hattori|\bmale\b|男性|x-jac|x-jad/i;
  const voiceGender = v => FEMALE_RE.test(v.name + ' ' + v.voiceURI) ? 'female' : MALE_RE.test(v.name + ' ' + v.voiceURI) ? 'male' : '';
  const voiceQuality = v => (/natural|online|neural|premium|enhanced|google/i.test(v.name) ? 2 : 0) + (v.localService ? 0 : 1);
  let jaVoices = [], voicesChecked = false, voiceWarned = false;

  function loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const v = speechSynthesis.getVoices();
    if (v.length) voicesChecked = true;
    jaVoices = v.filter(x => /^ja/i.test(x.lang) || /japanese|日本語/i.test(x.name));
    if (location.hash.startsWith('#/settings')) renderVoiceOptions();
    applyGenderUi();
  }
  // The female / male switch only makes sense when this device has a real male Japanese voice and another one.
  // (Faking a male voice by lowering the pitch sounded broken, or did nothing on Android.)
  const hasGenderChoice = () => jaVoices.some(v => voiceGender(v) === 'male') && jaVoices.some(v => voiceGender(v) !== 'male');
  function applyGenderUi() {
    const show = hasGenderChoice();
    document.querySelectorAll('[data-act="gender"], #gender-row').forEach(el => { el.hidden = !show; });
  }
  if ('speechSynthesis' in window) {
    loadVoices();
    speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', loadVoices) : (speechSynthesis.onvoiceschanged = loadVoices);
  }

  // The voice to speak with: the one picked in Settings, else the best voice of the chosen gender, else the best one.
  function chooseVoice() {
    const s = state.settings;
    if (s.voiceName) {
      const v = jaVoices.find(x => x.name === s.voiceName);
      if (v) return v;
    }
    const offline = navigator.onLine === false;
    const usable = jaVoices.filter(v => !offline || v.localService);
    const pool = usable.length ? usable : jaVoices;
    const best = list => list.slice().sort((a, b) => voiceQuality(b) - voiceQuality(a))[0] || null;
    const gender = hasGenderChoice() ? s.voiceGender : 'female';
    const match = best(pool.filter(v => voiceGender(v) === gender));
    // Unknown-gender voices (e.g. Android's single Japanese voice) are usually female.
    return match || best(pool.filter(v => !voiceGender(v))) || best(pool);
  }

  function speak(text, rateOverride) {
    if (!text) return;
    if (!('speechSynthesis' in window)) { toast('Audio is not supported in this browser'); return; }
    if (voicesChecked && !jaVoices.length && !voiceWarned) voiceWarned = true, toast('No Japanese voice found. Add Japanese text-to-speech in your device settings.');
    speechSynthesis.cancel();
    const voice = chooseVoice();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ja-JP';
    u.rate = rateOverride || state.settings.voiceRate;
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }

  function toggleGender() {
    state.settings.voiceGender = state.settings.voiceGender === 'female' ? 'male' : 'female';
    state.settings.voiceName = '';
    save();
    speak('こんにちは');
  }
  const genderLabel = () => state.settings.voiceGender === 'female' ? 'Voice ♀' : 'Voice ♂';

  function renderVoiceOptions() {
    const sel = $('#s-voice'), info = $('#voice-info');
    if (!sel) return;
    const s = state.settings;
    const g = v => ({ female: ' (female)', male: ' (male)' }[voiceGender(v)] || '');
    sel.innerHTML = `<option value="">Automatic${hasGenderChoice() ? ` (${s.voiceGender})` : ''}</option>` +
      jaVoices.map(v => `<option value="${esc(v.name)}">${esc(v.name)}${g(v)}${v.localService ? '' : ' · online'}</option>`).join('');
    sel.value = jaVoices.some(v => v.name === s.voiceName) ? s.voiceName : '';
    const voice = chooseVoice();
    const hasF = jaVoices.some(v => voiceGender(v) === 'female'), hasM = jaVoices.some(v => voiceGender(v) === 'male');
    info.innerHTML = !jaVoices.length
      ? (voicesChecked ? 'No Japanese voice on this device. See the tips below.' : 'Loading voices…')
      : `Using <b>${esc(voice ? voice.name : 'default')}</b>.` +
        (!hasGenderChoice() ? ` This device has ${jaVoices.length} Japanese voice${jaVoices.length > 1 ? 's' : ''}${hasM ? ' (male only)' : hasF ? ' (female only)' : ''}, so there is no female / male switch.` : '');
  }
  // What the 🔊 button says: the kana, a kanji's readings, or the word.
  const speakText = (deck, item) => deck.type === 'kana' ? item.jp
    : deck.type === 'kanji' ? [...item.on.map(r => Romaji.toHiragana(r)), ...item.kun.map(r => r.replace('.', ''))].join('、')
    : item.kana;
  // The front shows Japanese (so audio gives nothing away) unless it is an English → Japanese card.
  const frontIsJapanese = (deck, dir) => deck.type === 'kana' || dir === 'je';

  // In-app confirmation pop-up (the browser's confirm() is blocked in some installed apps and previews).
  function confirmDialog({ title, body, ok = 'OK', cancel = 'Cancel', danger = false }) {
    return new Promise(resolve => {
      const wrap = document.createElement('div');
      wrap.className = 'modal-back';
      wrap.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="m-title">
        <h3 id="m-title">${esc(title)}</h3><div class="modal-body">${body}</div>
        <div class="modal-btns"><button class="btn ghost" data-r="0">${esc(cancel)}</button><button class="btn ${danger ? 'danger-fill' : ''}" data-r="1">${esc(ok)}</button></div></div>`;
      const close = r => { document.removeEventListener('keydown', onKey, true); wrap.remove(); resolve(r); };
      const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } };
      wrap.onclick = e => { if (e.target === wrap) close(false); const b = e.target.closest('[data-r]'); if (b) close(b.dataset.r === '1'); };
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(wrap);
      wrap.querySelector('[data-r="0"]').focus(); // the safe choice has focus
    });
  }

  let toastTimer;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
  }

  // ---------------------------------------------------------------- rendering helpers
  const rom = kana => state.settings.romaji ? `<div class="romaji">${esc(Romaji.toRomaji(kana))}</div>` : '';
  const wordRomaji = item => state.settings.romaji ? `<div class="romaji">${esc(item.romaji)}</div>` : '';

  function wordJapanese(item, big, forceAll) {
    const mode = forceAll ? 'both' : state.settings.script;
    const len = (mode === 'kana' || !item.kanji ? item.kana : item.kanji).length;
    const cls = (big ? 'jp big' : 'jp') + (big && len > 7 ? ' long' : '');
    if (!item.kanji || mode === 'kana') return `<div class="${cls}">${esc(item.kana)}</div>`;
    if (mode === 'kanji') return `<div class="${cls}">${esc(item.kanji)}</div>`;
    return `<div class="${cls}"><ruby>${esc(item.kanji)}<rt>${esc(item.kana)}</rt></ruby></div>`;
  }
  function kanjiReadings(item) {
    const fmt = r => esc(r.includes('.') ? r.replace('.', '(') + ')' : r);
    const romj = list => state.settings.romaji ? ` <span class="muted">(${list.map(r => esc(Romaji.toRomaji(r.replace('.', '')))).join(', ')})</span>` : '';
    return `<div class="readings">
      ${item.on.length ? `<div><span class="tag">On</span> ${item.on.map(fmt).join('、')}${romj(item.on)}</div>` : ''}
      ${item.kun.length ? `<div><span class="tag">Kun</span> ${item.kun.map(fmt).join('、')}${romj(item.kun)}</div>` : ''}
      ${item.ex ? `<div class="example"><button class="mini-speak" data-say="${esc(item.ex.kana)}" title="Listen to the example">🔊</button><span class="tag">e.g.</span> <ruby>${esc(item.ex.word)}<rt>${esc(item.ex.kana)}</rt></ruby> ${state.settings.romaji ? `<span class="muted">${esc(Romaji.toRomaji(item.ex.kana))}</span>` : ''} – ${esc(item.ex.meaning)}</div>` : ''}
    </div>`;
  }
  const meaningHtml = m => `<div class="meaning">${m.split(';').map(s => esc(s.trim())).join('<span class="sep"> · </span>')}</div>`;

  function front(deck, item, dir) {
    if (deck.type === 'kana') return { prompt: 'Type the romaji', html: `<div class="jp huge">${esc(item.jp)}</div>`, placeholder: 'romaji…' };
    if (deck.type === 'kanji') {
      if (dir === 'je') return { prompt: 'What does this kanji mean?', html: `<div class="jp huge">${esc(item.kanji)}</div>`, placeholder: 'English meaning…' };
      return { prompt: 'Which kanji? Type one of its readings (romaji or kana)', html: meaningHtml(item.meaning), placeholder: 'reading…' };
    }
    if (dir === 'je') return { prompt: 'What does this mean?', html: wordJapanese(item, true) + wordRomaji(item), placeholder: 'English meaning…' };
    return { prompt: 'Say it in Japanese (romaji or Japanese)', html: meaningHtml(item.meaning), placeholder: 'romaji or 日本語…' };
  }
  function back(deck, item) {
    if (deck.type === 'kana') return `<div class="jp big">${esc(item.jp)}</div><div class="romaji show">${esc(item.romaji)}</div><div class="muted">${esc(item.group)} · ${deck.title}</div>`;
    if (deck.type === 'kanji') return `<div class="jp big">${esc(item.kanji)}</div>${meaningHtml(item.meaning)}${kanjiReadings(item)}`;
    return `${wordJapanese(item, true, true)}${wordRomaji(item)}${meaningHtml(item.meaning)}`;
  }

  // ---------------------------------------------------------------- views
  function viewHome() {
    let html = `<header class="top"><h1>日本語 <span>Flash</span></h1>
      <nav>${syncButton()}<a href="#/stats" class="icon" title="Stats and streak">📈</a><a href="#/chart" class="icon" title="Kana chart">あ</a><a href="#/settings" class="icon" title="Settings">⚙</a></nav></header>
      <div class="quick">
        <button class="chip ${state.settings.romaji ? 'on' : ''}" data-act="romaji">Romaji ${state.settings.romaji ? 'on' : 'off'}</button>
        <button class="chip" data-act="script">${scriptLabel()}</button>
        <button class="chip" data-act="gender" title="Switch female / male voice" ${hasGenderChoice() ? '' : 'hidden'}>${genderLabel()}</button>
      </div>`;
    const tab = HOME_TABS.some(t => t.id === state.settings.homeTab) ? state.settings.homeTab : 'chars';
    // Tab badges: cards waiting now (learning + due) in each tab.
    html += '<div class="tabs" role="tablist">' + HOME_TABS.map(t => {
      const waiting = DECKS.filter(d => t.groups.includes(d.group) && d.items.length)
        .reduce((n, d) => { const c = pickNext(d, Date.now()).counts; return n + c.nLearn + c.nReview; }, 0);
      return `<button role="tab" class="tab ${t.id === tab ? 'on' : ''}" data-tab="${t.id}" aria-selected="${t.id === tab}">${t.title}${waiting ? `<span class="tab-badge">${waiting}</span>` : ''}</button>`;
    }).join('') + '</div>';
    if (tab === 'reader') {
      app.innerHTML = html + '<div id="reader-mount"></div>';
      bindQuick();
      app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.settings.homeTab = b.dataset.tab; save(); viewHome(); });
      reader.view($('#reader-mount'));
      return;
    }
    const groups = HOME_TABS.find(t => t.id === tab).groups;
    let group = '';
    for (const d of DECKS.filter(x => groups.includes(x.group))) {
      if (d.group !== group) {
        group = d.group;
        html += `<h2>${group}</h2>`;
        if (group === 'Categories') html += '<p class="muted small group-note">Words here share progress with the tiers: learn one once, it counts in both.</p>';
      }
      if (!d.items.length && d.id === 'mine') {
        html += `<a class="deck locked deck-hint" href="#/reader"><div class="deck-jp">${d.jp}</div><div class="deck-main"><div class="deck-title">${d.title}</div><div class="deck-sub">Empty for now: tap ☆ on words in the Reader tab to collect them here.</div></div></a>`;
        continue;
      }
      if (!d.items.length) {
        html += `<div class="deck locked"><div class="deck-jp">${d.jp}</div><div class="deck-main"><div class="deck-title">${d.title}</div><div class="deck-sub">${d.sub} · coming later</div></div></div>`;
        continue;
      }
      const s = deckStats(d);
      const pct = s.total ? Math.round(100 * s.learned / s.total) : 0;
      html += `<div class="deck">
        <a class="deck-link" href="#/deck/${d.id}">
          <div class="deck-jp">${d.jp}</div>
          <div class="deck-main">
            <div class="deck-title">${d.title}</div>
            <div class="deck-sub">${esc(d.sub)}</div>
            <div class="bar"><i style="width:${pct}%"></i></div>
            <div class="deck-sub">${s.learned}/${s.total} cards learned</div>
          </div>
          <div class="counts"><span class="c-new" title="New today">${s.nNew}</span><span class="c-learn" title="Learning">${s.nLearn}</span><span class="c-due" title="Due">${s.nReview}</span></div>
        </a>
        <a class="browse" href="#/browse/${d.id}" title="Browse">☰</a>
      </div>`;
    }
    html += `<p class="legend"><span class="c-new">new</span> <span class="c-learn">learning</span> <span class="c-due">due</span> · Tap a deck to study.</p>`;
    app.innerHTML = html;
    bindQuick();
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.settings.homeTab = b.dataset.tab; save(); viewHome(); });
  }
  const HOME_TABS = [
    { id: 'chars', title: 'Characters', groups: ['Kana', 'Kanji'] },
    { id: 'vocab', title: 'Vocabulary', groups: ['Vocabulary'] },
    { id: 'cats', title: 'Categories', groups: ['Categories'] },
    { id: 'reader', title: 'Reader', groups: [] },
  ];

  const scriptLabel = () => ({ both: 'Kanji + kana', kanji: 'Kanji only', kana: 'Kana only' }[state.settings.script]);
  function bindQuick(rerender = viewHome) {
    app.querySelectorAll('[data-act="gender"]').forEach(b => b.onclick = () => { toggleGender(); rerender(); });
    app.querySelectorAll('[data-act="romaji"]').forEach(b => b.onclick = () => { state.settings.romaji = !state.settings.romaji; save(); rerender(); });
    app.querySelectorAll('[data-act="script"]').forEach(b => b.onclick = () => {
      const order = ['both', 'kanji', 'kana'];
      state.settings.script = order[(order.indexOf(state.settings.script) + 1) % 3]; save(); rerender();
    });
  }

  // ---- study
  let session = null;
  function viewStudy(deckId) {
    const deck = deckById(deckId);
    if (!deck) return go('');
    if (!session || session.deck !== deck) session = { deck, cur: null, revealed: false, verdict: null, input: '', undo: null, done: 0 };
    if (!session.cur) nextCard();
    renderStudy();
  }

  function nextCard(skipId) {
    const { next } = pickNext(session.deck, Date.now(), skipId);
    session.cur = next; session.revealed = false; session.verdict = null; session.input = ''; session.hinted = false;
  }

  function renderStudy() {
    const { deck, cur } = session;
    const { counts } = pickNext(deck, Date.now());
    const head = `<header class="top study-top">
      <a href="#/deck/${deck.id}" class="icon" title="Back">←</a>
      <div class="study-title">${deck.title}<div class="counts inline"><span class="c-new">${counts.nNew}</span><span class="c-learn">${counts.nLearn}</span><span class="c-due">${counts.nReview}</span></div></div>
      <div class="quick">
        ${deck.type !== 'kana' ? `<button class="chip small ${state.settings.romaji ? 'on' : ''}" data-act="romaji">Romaji</button>` : ''}
        ${deck.type === 'words' ? `<button class="chip small" data-act="script">${scriptLabel()}</button>` : ''}
        <button class="chip small" data-act="gender" title="Switch female / male voice" ${hasGenderChoice() ? '' : 'hidden'}>${genderLabel()}</button>
      </div></header>`;

    if (!cur) {
      app.innerHTML = head + `<div class="card done"><div class="jp big">お疲れ様！</div><p>All done for now in <b>${deck.title}</b>.</p>
        <p class="muted">${session.done} cards reviewed this session. Come back later for cards that are due, or raise "new cards per day" in settings.</p>
        ${session.undo ? '<button class="btn ghost" id="undo">Undo last answer</button>' : ''}
        <a class="btn" href="#/deck/${deck.id}">Try another mode</a></div>`;
      bindQuick(renderStudy);
      const u = $('#undo'); if (u) u.onclick = undo;
      return;
    }

    const f = front(deck, cur.item, cur.dir);
    const isNew = !cur.c;
    let html = head + `<div class="card ${session.revealed ? 'revealed' : ''}">
      <div class="prompt">${isNew ? '<span class="badge">NEW</span> ' : ''}${esc(f.prompt)}</div>
      <div class="front">${f.html}
        ${!session.revealed ? (frontIsJapanese(deck, cur.dir)
          ? '<button class="icon speak" id="speak-front" title="Listen">🔊</button>'
          : `<button class="icon speak hint-btn" id="speak-front" title="Hear the answer (counts as a hint)">🔊<small>hint</small></button>`) : ''}
      </div>`;

    if (!session.revealed) {
      html += `<form id="answer" autocomplete="off">
          <input id="inp" type="text" placeholder="${esc(f.placeholder)}" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(session.input)}">
          <button class="btn" type="submit">Check</button>
        </form>
        <button class="linkish" id="dunno">I don't know</button>`;
    } else {
      const v = session.verdict;
      const vText = { right: '✓ Correct', close: '≈ Almost (typo?)', wrong: '✗ Not quite' }[v];
      // Listening to the answer on an English → Japanese card caps the suggestion at Hard.
      const suggest = Math.min({ right: 3, close: 2, wrong: 1 }[v], session.hinted ? 2 : 4);
      session.suggest = suggest;
      const pv = SRS.preview(cur.c, Date.now());
      html += `<div class="your ${v}"><span>${vText}</span>${session.input ? ` – you typed <b>${esc(session.input)}</b>` : ''}${session.hinted ? ' <span class="muted">(audio hint used)</span>' : ''}</div>
        <div class="back">${back(deck, cur.item)}
          ${speakText(deck, cur.item) ? '<button class="icon speak" id="speak" title="Listen (R)">🔊</button>' : ''}
        </div>
        <div class="grades">
          ${['Again', 'Hard', 'Good', 'Easy'].map((g, i) => `<button class="grade g${i + 1} ${suggest === i + 1 ? 'suggest' : ''}" data-g="${i + 1}"><b>${g}</b><small>${pv[i]}</small></button>`).join('')}
        </div>
        <div class="hint">Keys: 1–4 to grade, Enter = highlighted, R = play audio</div>`;
    }
    html += `</div>${session.undo ? '<button class="linkish undo" id="undo">↶ Undo last answer</button>' : ''}`;
    app.innerHTML = html;
    bindQuick(renderStudy);

    if (!session.revealed) {
      const inp = $('#inp');
      inp.focus();
      inp.oninput = () => { session.input = inp.value; };
      $('#answer').onsubmit = e => {
        e.preventDefault();
        if (!inp.value.trim()) { inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); inp.placeholder = 'Type something first…'; return; }
        reveal(inp.value.trim());
      };
      $('#dunno').onclick = () => reveal('');
      $('#speak-front').onclick = () => {
        if (!frontIsJapanese(deck, cur.dir)) session.hinted = true;
        speak(speakText(deck, cur.item));
        inp.focus();
      };
    } else {
      app.querySelectorAll('.grade').forEach(b => b.onclick = () => grade(+b.dataset.g));
      const sp = $('#speak'); if (sp) sp.onclick = () => speak(speakText(deck, cur.item));
      app.querySelectorAll('.mini-speak').forEach(b => b.onclick = () => speak(b.dataset.say));
    }
    const u = $('#undo'); if (u) u.onclick = undo;
  }

  function reveal(input) {
    const { deck, cur } = session;
    session.input = input;
    session.verdict = input ? checkAnswer(deck, cur.item, cur.dir, input) : 'wrong';
    session.revealed = true;
    renderStudy();
    if (state.settings.autoSpeak) speak(speakText(deck, cur.item));
  }

  function grade(g) {
    const { deck, cur } = session;
    const now = Date.now();
    const d = daily();
    session.undo = { id: cur.id, prev: state.cards[cur.id] ? { ...state.cards[cur.id] } : null, wasNew: !cur.c, deckId: deck.id };
    if (!cur.c) d.newSeen[deck.id] = (d.newSeen[deck.id] || 0) + 1;
    state.cards[cur.id] = SRS.schedule(cur.c, g, now);
    logActivity(session.verdict === 'right', session.verdict === 'right' ? null : cur.item, false);
    save();
    session.done++;
    nextCard(cur.id);
    if (!session.cur) nextCard(); // only the same card is left
    renderStudy();
  }

  function undo() {
    const u = session.undo;
    if (!u) return;
    if (u.prev) state.cards[u.id] = u.prev; else delete state.cards[u.id];
    if (u.wasNew) { const d = daily(); d.newSeen[u.deckId] = Math.max(0, (d.newSeen[u.deckId] || 1) - 1); }
    save();
    session.undo = null;
    session.done = Math.max(0, session.done - 1);
    const deck = session.deck;
    const dir = u.id.slice(u.id.lastIndexOf(':') + 1);
    const itemId = u.id.slice(0, u.id.lastIndexOf(':'));
    const item = deck.items.find(i => i.id === itemId);
    session.cur = { item, dir, id: u.id, c: state.cards[u.id] };
    session.revealed = false; session.verdict = null; session.input = ''; session.hinted = false;
    renderStudy();
  }

  document.addEventListener('keydown', e => {
    if (!session || !location.hash.startsWith('#/study') || !session.cur || !session.revealed) return;
    if (e.target.tagName === 'INPUT') return;
    if (['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); grade(+e.key); }
    else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); speak(speakText(session.deck, session.cur.item)); }
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      grade(session.suggest);
    }
  });

  // ---- browse
  function viewBrowse(deckId) {
    const deck = deckById(deckId);
    if (!deck) return go('');
    app.innerHTML = `<header class="top"><a href="#/" class="icon">←</a><div class="study-title">${deck.title} <span class="muted">(${deck.items.length})</span></div><div></div></header>
      <input id="search" class="search" type="search" placeholder="Search Japanese, romaji or English…">
      <div id="list" class="list"></div>`;
    const list = $('#list');
    const now = Date.now();
    const status = item => dirsFor(deck).map(dir => {
      const c = state.cards[cardId(item, dir)];
      const label = dir === 'r' ? '' : dir === 'je' ? 'JP→EN ' : 'EN→JP ';
      if (!c) return `<span class="st new">${label}new</span>`;
      if (c.s !== 'review') return `<span class="st learn">${label}learning</span>`;
      const days = Math.max(0, Math.ceil((c.due - now) / SRS.DAY));
      return `<span class="st rev">${label}${days ? 'in ' + days + 'd' : 'due'}</span>`;
    }).join(' ');
    const row = item => {
      if (deck.type === 'kana') return `<div class="row" data-say="${esc(item.jp)}"><div class="jp">${esc(item.jp)}</div><div class="row-main">${esc(item.romaji)}<div class="muted">${esc(item.group)}</div></div><div>${status(item)}</div></div>`;
      if (deck.type === 'kanji') return `<div class="row" data-say="${esc(item.ex ? item.ex.kana : '')}"><div class="jp">${esc(item.kanji)}</div><div class="row-main">${esc(item.meaning)}<div class="muted">${esc(item.on.join('、'))} ${esc(item.kun.join('、'))}</div></div><div>${status(item)}</div></div>`;
      return `<div class="row" data-say="${esc(item.kana)}"><div class="jp small">${esc(item.kanji || item.kana)}${item.kanji ? `<div class="muted">${esc(item.kana)}</div>` : ''}</div><div class="row-main">${esc(item.meaning)}<div class="muted">${esc(item.romaji)}</div></div><div>${status(item)}</div></div>`;
    };
    const draw = q => {
      q = q.trim().toLowerCase();
      const items = !q ? deck.items : deck.items.filter(i => JSON.stringify(i).toLowerCase().includes(q) || (i.kana && Romaji.toRomaji(i.kana).includes(q)));
      list.innerHTML = items.map(row).join('') || '<p class="muted">Nothing found.</p>';
    };
    draw('');
    $('#search').oninput = e => draw(e.target.value);
    list.onclick = e => { const r = e.target.closest('.row'); if (r && r.dataset.say) speak(r.dataset.say); };
  }

  // ---- kana chart
  let chartKind = 'hira';
  function viewChart() {
    const sections = chartKind === 'hira' ? KANA.hiraSections : KANA.kataSections;
    let html = `<header class="top"><a href="#/" class="icon">←</a><div class="study-title">Kana chart</div><div></div></header>
      <div class="quick center"><button class="chip ${chartKind === 'hira' ? 'on' : ''}" data-k="hira">ひらがな</button><button class="chip ${chartKind === 'kata' ? 'on' : ''}" data-k="kata">カタカナ</button></div>
      <p class="muted center">Tap a character to hear it.</p>`;
    for (const [title, rows] of sections) {
      const cols = Math.max(...rows.map(r => r.length));
      html += `<h2>${esc(title)}</h2><div class="chart" style="grid-template-columns:repeat(${cols},1fr)">`;
      rows.forEach(r => { for (let i = 0; i < cols; i++) { const c = r[i]; html += c ? `<button class="cell" data-say="${esc(c)}"><span class="jp">${esc(c)}</span><small>${esc(Romaji.toRomaji(c))}</small></button>` : '<div class="cell empty"></div>'; } });
      html += '</div>';
    }
    app.innerHTML = html;
    app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { chartKind = b.dataset.k; viewChart(); });
    app.querySelectorAll('.cell[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
  }

  // ---- settings
  function viewSettings() {
    const s = state.settings;
    const n = Object.keys(state.cards).length;
    app.innerHTML = `<header class="top"><a href="#/" class="icon">←</a><div class="study-title">Settings</div><div></div></header>
      <section class="settings">
        <h2>Display</h2>
        <label class="row-set"><span>Show romaji with Japanese</span><input type="checkbox" id="s-romaji" ${s.romaji ? 'checked' : ''}></label>
        <label class="row-set"><span>Vocabulary shows</span>
          <select id="s-script"><option value="both">Kanji + kana</option><option value="kanji">Kanji only</option><option value="kana">Kana only</option></select></label>
        <h2>Voice</h2>
        <div class="row-set" id="gender-row" ${hasGenderChoice() ? '' : 'hidden'}><span>Voice</span><div class="seg"><button data-g="female" class="${s.voiceGender === 'female' ? 'on' : ''}">♀ Female</button><button data-g="male" class="${s.voiceGender === 'male' ? 'on' : ''}">♂ Male</button></div></div>
        <label class="row-set"><span>Device voice</span><select id="s-voice"></select></label>
        <label class="row-set"><span>Speed <b id="rate-val">${s.voiceRate.toFixed(2)}×</b></span><input type="range" id="s-rate" min="0.5" max="1.3" step="0.05" value="${s.voiceRate}"></label>
        <label class="row-set"><span>Play audio when the answer is shown</span><input type="checkbox" id="s-speak" ${s.autoSpeak ? 'checked' : ''}></label>
        <div class="btns"><button class="btn ghost" id="voice-test">🔊 Test voice</button></div>
        <p class="muted small" id="voice-info"></p>
        <details class="muted small"><summary>No Japanese voice, or only one?</summary>
          <p><b>Windows:</b> Microsoft Edge has natural online Japanese voices built in (Nanami ♀, Keita ♂ and more); open the app in Edge. For offline voices: Settings → Time &amp; language → Language &amp; region → Add a language → Japanese (tick Text-to-speech), then restart the browser. Chrome on Windows offers "Google 日本語" (female, online).</p>
          <p><b>Android:</b> Settings → System → Languages → Text-to-speech output → Speech Services by Google → ⚙ → Install voice data → Japanese. Chrome on Android usually offers only one (female) Japanese voice, so the female / male switch doesn't appear there.</p>
        </details>
        <h2>Card directions</h2>
        <p class="muted">"EN→JP" cards for a word start once you know it Japanese→English.</p>
        <label class="row-set"><span>Vocabulary: Japanese → English</span><input type="checkbox" id="d-w-je" ${s.dirs.words.je ? 'checked' : ''}></label>
        <label class="row-set"><span>Vocabulary: English → Japanese</span><input type="checkbox" id="d-w-ej" ${s.dirs.words.ej ? 'checked' : ''}></label>
        <label class="row-set"><span>Kanji: kanji → meaning</span><input type="checkbox" id="d-k-je" ${s.dirs.kanji.je ? 'checked' : ''}></label>
        <label class="row-set"><span>Kanji: meaning → reading</span><input type="checkbox" id="d-k-ej" ${s.dirs.kanji.ej ? 'checked' : ''}></label>
        <h2>New cards per day (per deck)</h2>
        <label class="row-set"><span>Kana</span><input type="number" min="0" max="200" id="n-kana" value="${s.newPerDay.kana}"></label>
        <label class="row-set"><span>Kanji</span><input type="number" min="0" max="200" id="n-kanji" value="${s.newPerDay.kanji}"></label>
        <label class="row-set"><span>Vocabulary</span><input type="number" min="0" max="200" id="n-words" value="${s.newPerDay.words}"></label>
        <h2 id="sync">Sync between devices</h2>
        <div id="sync-box"></div>
        <h2>Backup file</h2>
        <p class="muted">${n} cards studied. Export a backup file to keep a copy, or import one; importing merges, keeping the most recent review of every card.</p>
        <div class="btns"><button class="btn" id="export">Export progress</button><label class="btn ghost">Import progress<input type="file" id="import" accept=".json,application/json" hidden></label></div>
        <h2>Danger zone</h2>
        <button class="btn danger" id="reset">Reset all progress</button>
        <p class="muted small">Nihongo Flash · ${WORDS.length} words, ${KANJI.length} kanji, ${KANA.hiragana.length + KANA.katakana.length} kana</p>
      </section>`;
    $('#s-script').value = s.script;
    const bind = (id, fn) => { $(id).onchange = e => { fn(e.target); save(); }; };
    bind('#s-romaji', t => s.romaji = t.checked);
    bind('#s-script', t => s.script = t.value);
    bind('#s-speak', t => s.autoSpeak = t.checked);
    app.querySelectorAll('.seg [data-g]').forEach(b => b.onclick = () => {
      s.voiceGender = b.dataset.g; s.voiceName = ''; save();
      app.querySelectorAll('.seg [data-g]').forEach(x => x.classList.toggle('on', x === b));
      renderVoiceOptions(); speak('こんにちは');
    });
    bind('#s-voice', t => { s.voiceName = t.value; const v = jaVoices.find(x => x.name === t.value); if (v && voiceGender(v)) { s.voiceGender = voiceGender(v); app.querySelectorAll('.seg [data-g]').forEach(x => x.classList.toggle('on', x.dataset.g === s.voiceGender)); } renderVoiceOptions(); });
    $('#s-rate').oninput = e => { s.voiceRate = +e.target.value; $('#rate-val').textContent = s.voiceRate.toFixed(2) + '×'; };
    $('#s-rate').onchange = () => save();
    $('#voice-test').onclick = () => speak('こんにちは。日本語を勉強しましょう。');
    renderVoiceOptions();
    bind('#d-w-je', t => s.dirs.words.je = t.checked);
    bind('#d-w-ej', t => s.dirs.words.ej = t.checked);
    bind('#d-k-je', t => s.dirs.kanji.je = t.checked);
    bind('#d-k-ej', t => s.dirs.kanji.ej = t.checked);
    ['kana', 'kanji', 'words'].forEach(k => bind('#n-' + k, t => s.newPerDay[k] = Math.max(0, Math.min(200, parseInt(t.value, 10) || 0))));
    renderSyncBox();
    if (location.hash.endsWith('#sync') || wantSyncFocus) { wantSyncFocus = false; $('#sync').scrollIntoView(); }
    $('#export').onclick = exportProgress;
    $('#import').onchange = e => { if (e.target.files[0]) importProgress(e.target.files[0]); };
    $('#reset').onclick = async () => {
      const ok = await confirmDialog({
        title: 'Reset all progress?',
        body: `This deletes everything you've studied ${syncer && syncer.configured() ? 'on <b>all your synced devices</b>' : 'on this device'}:<ul><li>all flashcard progress (${Object.keys(state.cards).length} cards)</li><li>your streak, calendar and stats</li><li>hardest words and practice best scores</li></ul>Your settings and your My words list are kept. This can't be undone, so export a backup first if you might want it back.`,
        ok: 'Delete everything', cancel: 'Keep my progress', danger: true,
      });
      if (!ok) return;
      state.cards = {}; state.daily = { day: '', newSeen: {} };
      state.log = {}; state.miss = {}; state.best = {};
      state.resetAt = Date.now();
      save(); session = null; toast('Progress reset'); viewSettings();
      if (syncer) syncer.sync();
    };
  }

  function exportProgress() {
    const d = new Date();
    const name = `nihongo-flash-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
    const blob = new Blob([JSON.stringify({ app: 'nihongo-flash', version: 1, exported: Date.now(), ...state }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast('Saved ' + name);
  }

  // Merges progress from a backup file or the sync repository into this device's progress.
  // Cards: the most recent review wins. Calendar, mistakes and bests: the larger value of each.
  // A reset on either side wins over everything that came before it.
  function mergeProgress(data) {
    const before = state.updated;
    let added = 0, updated = 0, changed = false;
    const R = Math.max(state.resetAt || 0, data.resetAt || 0);
    if ((state.resetAt || 0) < R) { // another device reset after this one's progress
      for (const id of Object.keys(state.cards)) if ((state.cards[id].last || 0) <= R) delete state.cards[id];
      state.log = {}; state.miss = {}; state.best = {};
      state.resetAt = R; changed = true;
    }
    const theirsOld = (data.resetAt || 0) < R;
    for (const [id, c] of Object.entries(data.cards || {})) {
      if (theirsOld && (c.last || 0) <= R) continue;
      const mine = state.cards[id];
      if (!mine) { state.cards[id] = c; added++; }
      else if ((c.last || 0) > (mine.last || 0)) { state.cards[id] = c; updated++; }
    }
    // My words: the latest add or remove of each word wins (kept across resets: it's a word list, not progress).
    for (const [id, v] of Object.entries(data.myWords || {})) {
      const m = state.myWords[id];
      if (!m || (v.t || 0) > (m.t || 0)) { state.myWords[id] = v; changed = true; myCache = null; }
    }
    if (!theirsOld) {
      for (const [k, v] of Object.entries(data.log || {})) { const m = state.log[k]; if (!m || v.n > m.n) { state.log[k] = v; changed = true; } }
      for (const [k, v] of Object.entries(data.miss || {})) if (v > (state.miss[k] || 0)) { state.miss[k] = v; changed = true; }
      for (const [k, v] of Object.entries(data.best || {})) {
        const m = state.best[k], b = m == null ? v : k.endsWith(':match') ? Math.min(m, v) : Math.max(m, v);
        if (b !== m) { state.best[k] = b; changed = true; }
      }
    }
    state.updated = before;
    return { added, updated, changed: changed || added > 0 || updated > 0 };
  }

  function importProgress(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (data.app !== 'nihongo-flash' || typeof data.cards !== 'object') throw new Error('Not a Nihongo Flash backup');
        const newerSettings = (data.updated || 0) > (state.updated || 0) && data.settings;
        const { added, updated } = mergeProgress(data);
        if (newerSettings) state.settings = deepMerge(structuredClone(DEFAULTS), data.settings);
        save(); session = null;
        toast(`Imported: ${added} new cards, ${updated} updated`);
        viewSettings();
      } catch (e) { toast('Import failed: ' + e.message); }
    };
    r.readAsText(file);
  }

  // ---------------------------------------------------------------- sync
  let wantSyncFocus = false;
  function agoText(t) {
    if (!t) return 'never';
    const s = Math.round((Date.now() - t) / 1000);
    return s < 60 ? 'just now' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : new Date(t).toLocaleDateString();
  }
  function syncTitle() {
    if (!syncer.configured()) return 'Set up sync between your phone and PC';
    if (syncer.status === 'syncing') return 'Syncing…';
    if (syncer.status === 'error') return 'Sync failed: ' + syncer.error + ' (tap to retry)';
    return 'Synced ' + agoText(syncer.lastSync) + ' (tap to sync now)';
  }
  function syncButton() {
    return `<button class="icon sync-btn st-${syncer.status}" id="sync-btn" title="${esc(syncTitle())}" aria-label="${esc(syncTitle())}"><span>⟳</span></button>`;
  }
  function refreshSyncUi() {
    const b = $('#sync-btn');
    if (b) { b.className = `icon sync-btn st-${syncer.status}`; b.title = syncTitle(); b.setAttribute('aria-label', syncTitle()); }
    if ($('#sync-box')) renderSyncBox();
  }
  document.addEventListener('click', e => {
    if (!e.target.closest('#sync-btn')) return;
    if (!syncer.configured()) { wantSyncFocus = true; return go('settings'); }
    syncer.sync({ quiet: false });
  });

  function renderSyncBox() {
    const box = $('#sync-box');
    if (!box) return;
    if (syncer.configured()) {
      const st = syncer.status;
      box.innerHTML = `<p class="sync-state st-${st}"><b>${st === 'syncing' ? 'Syncing…' : st === 'error' ? 'Sync failed' : 'Connected'}</b> to <span class="mono">${esc(syncer.repo)}</span>
          <br><span class="muted small">${st === 'error' ? esc(syncer.error) : 'Last synced ' + agoText(syncer.lastSync)}</span></p>
        <p class="muted small">Syncs by itself when you open the app, when you come back to it, and shortly after you study. The ⟳ button on the home screen syncs right away.</p>
        <div class="btns"><button class="btn" id="sync-now">⟳ Sync now</button><button class="btn ghost" id="sync-off">Disconnect this device</button></div>`;
      $('#sync-now').onclick = () => syncer.sync({ quiet: false });
      $('#sync-off').onclick = async () => {
        const ok = await confirmDialog({ title: 'Disconnect this device?', body: 'This device stops syncing and forgets the token. Your progress stays here and in the repository.', ok: 'Disconnect', cancel: 'Cancel' });
        if (ok) { syncer.disconnect(); toast('Sync turned off on this device'); }
      };
      return;
    }
    box.innerHTML = `<p class="muted">Keep your phone and PC in step through a <b>private</b> GitHub repository. No server needed; each device needs the repository name and a token once.</p>
      <label class="row-set"><span>Repository</span><input type="text" id="sync-repo" placeholder="your-name/nihongo-progress" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
      <label class="row-set"><span>Token</span><input type="password" id="sync-token" placeholder="github_pat_…" autocomplete="off"></label>
      <div class="btns"><button class="btn" id="sync-connect">Connect and sync</button></div>
      <details class="muted small"><summary>How do I get a token?</summary>
        <ol>
          <li>On GitHub, create a <b>private</b> repository, e.g. <span class="mono">nihongo-progress</span> (it can be empty).</li>
          <li>GitHub → your picture → Settings → Developer settings → Personal access tokens → <b>Fine-grained tokens</b> → Generate new token.</li>
          <li>Repository access: <b>Only select repositories</b> → your progress repository.</li>
          <li>Permissions → Repository permissions → <b>Contents: Read and write</b>. Nothing else.</li>
          <li>Pick an expiry, generate, and paste the token here. Do the same on your other device (or reuse the same token).</li>
        </ol>
        <p>The token stays on this device, is never put in backup files, and can only touch that one repository. You can revoke it on GitHub any time.</p>
      </details>`;
    $('#sync-connect').onclick = async () => {
      const btn = $('#sync-connect');
      btn.disabled = true; btn.textContent = 'Checking…';
      try {
        const c = await syncer.connect($('#sync-repo').value, $('#sync-token').value);
        if (!c.isPrivate) {
          const ok = await confirmDialog({ title: 'This repository is public', body: `Anyone can see <span class="mono">${esc(c.repo)}</span>, so anyone could read your progress. Make it private on GitHub first (Settings → Danger zone → Change visibility), or continue anyway.`, ok: 'Use it anyway', cancel: 'Cancel', danger: true });
          if (!ok) { btn.disabled = false; btn.textContent = 'Connect and sync'; return; }
        }
        c.save();
        const r = await syncer.sync({ quiet: false });
        if (r) renderSyncBox();
      } catch (e) {
        toast(e.message);
        btn.disabled = false; btn.textContent = 'Connect and sync';
      }
    };
  }

  syncer = createSync({
    merge: data => { const r = mergeProgress(data); if (r.changed) save(true); return r; },
    payload: () => ({ app: 'nihongo-flash', version: 1, updated: Date.now(), resetAt: state.resetAt || 0, cards: state.cards, log: state.log, miss: state.miss, best: state.best, myWords: state.myWords }),
    onMerged: () => {
      // Show the new numbers, but never pull the screen out from under a study session or game.
      const view = location.hash.replace(/^#\/?/, '').split('/')[0];
      // (not the Reader tab: it would clear what is being typed)
      if (['', 'deck', 'stats', 'browse'].includes(view) && !(view === '' && state.settings.homeTab === 'reader')) route();
    },
    toast,
  });
  syncer.onStatus(refreshSyncUi);

  const reader = createReader({
    app, $, esc, state: () => state, save, speak, toast, go, DECKS, deckById, addMyWord, removeMyWord,
  });

  // ---------------------------------------------------------------- router
  function go(path) { location.hash = '#/' + path; }

  // Records one answer for the streak calendar and accuracy; a wrong one also counts towards "hardest words".
  function logActivity(ok, item, persist = true) {
    const k = SRS.dayKey(Date.now());
    const d = state.log[k] || (state.log[k] = { n: 0, ok: 0 });
    d.n++;
    if (ok) d.ok++;
    else if (item) state.miss[item.id] = (state.miss[item.id] || 0) + 1;
    if (persist) save();
  }

  const modes = createModes({
    app, $, esc, state: () => state, save, speak, toast, go, logActivity,
    checkAnswer, checkEnglish, checkReading, DECKS, deckById, dirsFor, cardId, deckStats, pickNext,
    wordJapanese, meaningHtml, speakText,
    hasJaVoice: () => jaVoices.length > 0, voicesChecked: () => voicesChecked,
  });

  function route() {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    modes.stop();
    const [view, arg, arg2] = location.hash.replace(/^#\/?/, '').split('/');
    if (view !== 'study') session = null;
    window.scrollTo(0, 0);
    if (view === 'deck') modes.viewDeck(arg);
    else if (view === 'play') modes.viewPlay(arg, arg2);
    else if (view === 'stats') modes.viewStats();
    else if (view === 'reader') { state.settings.homeTab = 'reader'; save(); go(''); }
    else if (view === 'study') viewStudy(arg);
    else if (view === 'browse') viewBrowse(arg);
    else if (view === 'chart') viewChart();
    else if (view === 'settings') viewSettings();
    else viewHome();
  }
  window.addEventListener('hashchange', route);
  route();
  syncer.sync(); // pick up what the other device studied

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service worker failed', e));
  }

  // Exposed for tests in the browser console.
  window.NF = { checkAnswer, checkEnglish, DECKS, state: () => state, modes, sync: () => syncer, mergeProgress, reader: () => reader };
})();
