// Study modes besides flashcards: pack page, Listening, Speed round, Matching, Writing, Sentence builder,
// Conjugation, and the Stats screen. app.js passes in the helpers it owns (state, speech, answer checking).
'use strict';

function createModes(api) {
  const { $, esc } = api;
  const S = () => api.state();
  const app = api.app;

  const MODES = [
    { id: 'listen', title: 'Listening', icon: '🎧', color: '#5aa9ff', desc: 'Hear it, type what it is' },
    { id: 'speed', title: 'Speed round', icon: '⚡', color: '#f0a03c', desc: '60 seconds of multiple choice' },
    { id: 'match', title: 'Matching', icon: '🧩', color: '#46b96f', desc: 'Pair Japanese with meanings' },
    { id: 'write', title: 'Writing', icon: '✍️', color: '#c678dd', desc: 'Trace and draw the characters' },
    { id: 'build', title: 'Sentence builder', icon: '🧱', color: '#e8506a', desc: 'Put the tiles in order' },
    { id: 'conj', title: 'Conjugation', icon: '🔁', color: '#4fc1c4', desc: 'Verb and adjective forms' },
  ];
  const modeTitle = (m, deck) => m.id === 'build' && deck.type === 'kana' ? 'Word builder' : m.title;
  const modeDesc = (m, deck) => {
    if (m.id === 'build' && deck.type === 'kana') return 'Spell words with kana tiles';
    if (m.id === 'conj' && deck.type === 'kana') return `Common verbs in ${deck.title.toLowerCase()}`;
    if (m.id === 'conj' && deck.type === 'kanji') return 'Verbs and adjectives with these kanji';
    if (m.id === 'listen' && deck.type === 'kana') return 'Hear it, type the romaji';
    return m.desc;
  };

  // ------------------------------------------------------------ helpers
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const sample = (a, n) => shuffle(a).slice(0, n);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const firstMeaning = m => m.split(';')[0].trim();
  const hasKanji = s => /[一-鿿]/.test(s);

  function info(deck, item) {
    if (deck.type === 'kana') return { jp: item.jp, kana: item.jp, romaji: item.romaji, meaning: item.romaji, say: item.jp };
    if (deck.type === 'kanji') return { jp: item.kanji, kana: '', romaji: '', meaning: item.meaning, say: api.speakText(deck, item) };
    const s = S().settings;
    const jp = !item.kanji || s.script === 'kana' ? item.kana : item.kanji;
    return { jp, kana: item.kana, romaji: item.romaji, meaning: item.meaning, say: item.kana };
  }
  // Japanese as shown on a card: furigana over kanji unless "Kanji only", romaji line if romaji is on.
  function jpBlock(deck, item, big = true) {
    if (deck.type === 'kana') return `<div class="jp ${big ? 'huge' : 'big'}">${esc(item.jp)}</div>`;
    if (deck.type === 'kanji') return `<div class="jp ${big ? 'huge' : 'big'}">${esc(item.kanji)}</div>`;
    return api.wordJapanese(item, true) + (S().settings.romaji ? `<div class="romaji">${esc(item.romaji)}</div>` : '');
  }
  function answerBlock(deck, item) {
    if (deck.type === 'kana') return `<div class="jp big">${esc(item.jp)}</div><div class="romaji show">${esc(item.romaji)}</div>`;
    if (deck.type === 'kanji') {
      const ex = item.ex ? `<div class="muted">e.g. ${esc(item.ex.word)} (${esc(item.ex.kana)}) – ${esc(item.ex.meaning)}</div>` : '';
      return `<div class="jp big">${esc(item.kanji)}</div>${api.meaningHtml(item.meaning)}<div class="muted jp">${esc(item.on.join('、'))} ・ ${esc(item.kun.join('、'))}</div>${ex}`;
    }
    return `${api.wordJapanese(item, true, true)}<div class="romaji">${esc(item.romaji)}</div>${api.meaningHtml(item.meaning)}`;
  }

  function studiedItems(deck) {
    const st = S();
    return deck.items.filter(i => api.dirsFor(deck).some(d => st.cards[api.cardId(i, d)]));
  }
  function pool(deck) {
    if (S().settings.pool !== 'seen') return deck.items;
    const seen = studiedItems(deck);
    return seen.length >= 4 ? seen : deck.items;
  }
  const bestKey = (deck, mode) => deck.id + ':' + mode;
  function setBest(deck, mode, value, lowerIsBetter) {
    const st = S();
    st.best = st.best || {};
    const k = bestKey(deck, mode), old = st.best[k];
    const better = old == null || (lowerIsBetter ? value < old : value > old);
    if (better) { st.best[k] = value; api.save(); }
    return { best: better ? value : old, isNew: better && old != null };
  }
  const getBest = (deck, mode) => (S().best || {})[bestKey(deck, mode)];
  const fmtTime = s => s >= 60 ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : s.toFixed(1) + 's';

  // One key handler and timer per screen; cleared on every route change.
  let keyHandler = null, timers = [];
  document.addEventListener('keydown', e => { if (keyHandler && /^#\/play\//.test(location.hash)) keyHandler(e); });
  function stop() { keyHandler = null; timers.forEach(t => { clearInterval(t); clearTimeout(t); }); timers = []; }
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.push(t); return t; };

  function header(deck, mode, right = '') {
    return `<header class="top"><a href="#/deck/${deck.id}" class="icon" title="Back">←</a>
      <div class="study-title">${mode.icon} ${esc(modeTitle(mode, deck))}<div class="muted small">${esc(deck.title)}</div></div>
      <div class="round-count" id="rc">${right}</div></header>`;
  }
  function summary(deck, mode, { big, lines = [], missed = [] }, again) {
    app.innerHTML = header(deck, mode) + `<div class="card done">
      <div class="summary-big">${big}</div>
      ${lines.map(l => `<p>${l}</p>`).join('')}
      ${missed.length ? `<h2>To review</h2><div class="missed">${missed.map(m => `<button class="miss" data-say="${esc(m.say || '')}"><span class="jp">${esc(m.jp)}</span><span>${esc(m.meaning)}</span></button>`).join('')}</div>` : ''}
      <div class="btns center"><button class="btn" id="again">Play again</button><a class="btn ghost" href="#/deck/${deck.id}">Other modes</a></div></div>`;
    $('#again').onclick = again;
    app.querySelectorAll('.miss[data-say]').forEach(b => b.onclick = () => api.speak(b.dataset.say));
    keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); again(); } };
  }
  const verdictHtml = v => `<div class="your ${v}"><span>${{ right: '✓ Correct', close: '≈ Almost', wrong: '✗ Not quite' }[v]}</span></div>`;
  const better = (a, b) => ({ wrong: 0, close: 1, right: 2 }[b] > { wrong: 0, close: 1, right: 2 }[a] ? b : a);

  // ------------------------------------------------------------ pack page
  function viewDeck(id) {
    const deck = api.deckById(id);
    if (!deck || !deck.items.length) return api.go('');
    const st = api.deckStats(deck);
    const pct = st.total ? Math.round(100 * st.learned / st.total) : 0;
    const seen = studiedItems(deck).length;
    const usePool = S().settings.pool === 'seen' ? 'seen' : 'all';
    const bestText = m => {
      const b = getBest(deck, m.id);
      if (b == null) return '';
      return m.id === 'match' ? `Best ${fmtTime(b)}` : m.id === 'speed' ? `Best ${b}` : `Best ${b}%`;
    };
    app.innerHTML = `<header class="top"><a href="#/" class="icon" title="Back">←</a><div class="study-title">${esc(deck.title)}</div>
        <a href="#/browse/${deck.id}" class="icon" title="Browse all">☰</a></header>
      <div class="deck-hero">
        <div class="hero-jp">${esc(deck.jp)}</div>
        <div class="deck-main"><div class="deck-sub">${esc(deck.sub)}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="deck-sub">${st.learned}/${st.total} flashcards learned · ${seen} of ${deck.items.length} items studied</div></div>
      </div>
      <a class="mode-main" href="#/study/${deck.id}">
        <span class="mode-icon" style="--c:#e8506a">🃏</span>
        <div class="mode-text"><b>Flashcards</b><small>Spaced repetition: type, check, grade</small></div>
        <div class="counts"><span class="c-new">${st.nNew}</span><span class="c-learn">${st.nLearn}</span><span class="c-due">${st.nReview}</span></div>
      </a>
      <h2>Practice</h2>
      <div class="mode-grid">${MODES.map(m => `<a class="mode-tile" href="#/play/${deck.id}/${m.id}" style="--c:${m.color}">
          <span class="mode-icon">${m.icon}</span><b>${esc(modeTitle(m, deck))}</b><small>${esc(modeDesc(m, deck))}</small>
          ${bestText(m) ? `<span class="best">${bestText(m)}</span>` : ''}</a>`).join('')}</div>
      <div class="pool-row"><span class="muted small">Practice with</span>
        <div class="seg"><button data-pool="all" class="${usePool === 'all' ? 'on' : ''}">Whole pack (${deck.items.length})</button><button data-pool="seen" class="${usePool === 'seen' ? 'on' : ''}">Studied only (${seen})</button></div></div>
      ${usePool === 'seen' && seen < 4 ? '<p class="muted small center">Study at least 4 flashcards first; until then practice uses the whole pack.</p>' : ''}
      <p class="muted small center">Practice doesn't change your flashcard schedule. Mistakes show up in Stats → Hardest words.</p>`;
    app.querySelectorAll('[data-pool]').forEach(b => b.onclick = () => { S().settings.pool = b.dataset.pool; api.save(); viewDeck(id); });
  }

  function viewPlay(deckId, modeId) {
    const deck = api.deckById(deckId);
    const mode = MODES.find(m => m.id === modeId);
    if (!deck || !mode || !deck.items.length) return api.go('');
    ({ listen: playListen, speed: playSpeed, match: playMatch, write: playWrite, build: playBuild, conj: playConj })[modeId](deck, mode);
  }

  // ------------------------------------------------------------ Listening
  function listenCheck(deck, item, input) {
    if (deck.type === 'kana') return api.checkReading(input, [item.romaji, item.jp]);
    let v = api.checkAnswer(deck, item, 'ej', input);
    v = better(v, api.checkEnglish(input, item.meaning));
    if (deck.type === 'kanji' && item.ex) {
      v = better(v, api.checkReading(input, [item.ex.kana]));
      v = better(v, api.checkEnglish(input, item.ex.meaning));
    }
    return v;
  }
  function playListen(deck, mode) {
    const items = sample(pool(deck), 10);
    let i = 0, score = 0;
    const missed = [];
    const noVoice = api.voicesChecked() && !api.hasJaVoice();
    const ask = () => {
      const item = items[i], inf = info(deck, item);
      app.innerHTML = header(deck, mode, `${i + 1}/${items.length}`) + `<div class="card">
        ${noVoice ? '<p class="warn">No Japanese voice on this device, so you may hear nothing. See Settings → Voice.</p>' : ''}
        <div class="prompt">${deck.type === 'kana' ? 'Type the romaji of what you hear' : 'Type what you hear (romaji or kana) or what it means (English)'}</div>
        <div class="listen-btns"><button class="big-play" id="play" title="Play">🔊</button><button class="icon" id="slow" title="Play slowly">🐢</button></div>
        <form id="answer" autocomplete="off"><input id="inp" type="text" placeholder="romaji, kana or English…" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn" type="submit">Check</button></form>
        <button class="linkish" id="dunno">I don't know</button></div>`;
      const play = slow => api.speak(inf.say, slow ? 0.55 : null);
      $('#play').onclick = () => { play(); $('#inp').focus(); };
      $('#slow').onclick = () => { play(true); $('#inp').focus(); };
      later(() => play(), 250);
      $('#inp').focus();
      $('#answer').onsubmit = e => { e.preventDefault(); const v = $('#inp').value.trim(); if (!v) return shake($('#inp')); reveal(v); };
      $('#dunno').onclick = () => reveal('');
    };
    const reveal = input => {
      const item = items[i], inf = info(deck, item);
      const v = input ? listenCheck(deck, item, input) : 'wrong';
      if (v === 'right') score++; else missed.push({ jp: inf.jp, meaning: firstMeaning(inf.meaning), say: inf.say });
      api.logActivity(v === 'right', item);
      app.innerHTML = header(deck, mode, `${i + 1}/${items.length}`) + `<div class="card revealed">
        ${verdictHtml(v)}${input ? `<p class="muted">You typed <b>${esc(input)}</b></p>` : ''}
        <div class="back">${answerBlock(deck, item)}<button class="icon speak" id="replay">🔊</button></div>
        <button class="btn wide" id="next">Next →</button></div>`;
      $('#replay').onclick = () => api.speak(inf.say);
      $('#next').onclick = next;
      $('#next').focus();
      keyHandler = e => { if (e.key === 'Enter' && e.target.tagName !== 'INPUT') { e.preventDefault(); next(); } };
    };
    const next = () => {
      keyHandler = null;
      if (++i < items.length) return ask();
      const pct = Math.round(100 * score / items.length);
      const b = setBest(deck, 'listen', pct);
      summary(deck, mode, { big: `${score}/${items.length}`, lines: [`${pct}% correct${b.isNew ? ' · <b>new best!</b>' : ''}`], missed }, () => playListen(deck, mode));
    };
    ask();
  }
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); el.placeholder = 'Type something first…'; }

  // ------------------------------------------------------------ Speed round
  function speedQuestion(deck, items) {
    const item = pick(items);
    const je = Math.random() < 0.5;
    const label = (it) => {
      if (deck.type === 'kana') return je ? it.romaji : it.jp;
      if (deck.type === 'kanji') return je ? firstMeaning(it.meaning) : it.kanji;
      return je ? firstMeaning(it.meaning) : info(deck, it).jp;
    };
    const correct = label(item);
    const others = shuffle(deck.items.filter(x => x !== item && label(x) !== correct));
    const opts = [correct];
    for (const o of others) { const l = label(o); if (!opts.includes(l)) opts.push(l); if (opts.length === 4) break; }
    let prompt;
    if (deck.type === 'kana') prompt = je ? `<div class="jp huge">${esc(item.jp)}</div>` : `<div class="speed-en">${esc(item.romaji)}</div>`;
    else if (deck.type === 'kanji') prompt = je ? `<div class="jp huge">${esc(item.kanji)}</div>` : `<div class="speed-en">${esc(firstMeaning(item.meaning))}</div>`;
    else prompt = je ? jpBlock(deck, item) : `<div class="speed-en">${esc(firstMeaning(item.meaning))}</div>`;
    return { item, prompt, options: shuffle(opts), correct, jpOpts: !je };
  }
  function playSpeed(deck, mode) {
    const best = getBest(deck, 'speed');
    app.innerHTML = header(deck, mode) + `<div class="card done">
      <div class="summary-big">⚡</div><p>Answer as many as you can in <b>60 seconds</b>.</p>
      <p class="muted">Tap an answer, or press 1–4.${best != null ? ` Your best: <b>${best}</b>.` : ''}</p>
      <button class="btn wide" id="go">Start</button></div>`;
    $('#go').onclick = () => run();
    keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); run(); } };
    const run = () => {
      const items = pool(deck);
      const END = Date.now() + 60000;
      let score = 0, total = 0, busy = false, q;
      const missed = [];
      app.innerHTML = header(deck, mode, '<span id="score">0</span>') + `<div class="timer"><i id="tbar"></i></div><div class="card speed"><div id="q"></div><div class="options" id="opts"></div></div>`;
      const tbar = $('#tbar');
      every(() => {
        const left = Math.max(0, END - Date.now());
        tbar.style.width = (left / 600) + '%';
        if (left <= 0) finish();
      }, 100);
      const show = () => {
        q = speedQuestion(deck, items);
        $('#q').innerHTML = q.prompt;
        $('#opts').innerHTML = q.options.map((o, n) => `<button class="opt ${q.jpOpts ? 'jp' : ''}" data-n="${n}"><span class="key">${n + 1}</span>${esc(o)}</button>`).join('');
        app.querySelectorAll('.opt').forEach(b => b.onclick = () => answer(+b.dataset.n));
        busy = false;
      };
      const answer = n => {
        if (busy) return;
        busy = true; total++;
        const ok = q.options[n] === q.correct;
        const btns = app.querySelectorAll('.opt');
        btns[n].classList.add(ok ? 'ok' : 'bad');
        if (!ok) { btns[q.options.indexOf(q.correct)].classList.add('ok'); const inf = info(deck, q.item); missed.push({ jp: inf.jp, meaning: firstMeaning(inf.meaning), say: inf.say }); }
        else { score++; $('#score').textContent = score; }
        api.logActivity(ok, q.item);
        later(show, ok ? 250 : 900);
      };
      let done = false;
      const finish = () => {
        if (done) return;
        done = true; stop();
        const b = setBest(deck, 'speed', score);
        summary(deck, mode, {
          big: String(score),
          lines: [`${total ? Math.round(100 * score / total) : 0}% accuracy · ${total} answered`, b.isNew ? '<b>New best!</b>' : b.best != null ? `Best: ${b.best}` : ''],
          missed: missed.filter((m, k) => missed.findIndex(x => x.jp === m.jp) === k),
        }, () => playSpeed(deck, mode));
      };
      keyHandler = e => { if (['1', '2', '3', '4'].includes(e.key)) { e.preventDefault(); answer(+e.key - 1); } };
      show();
    };
  }

  // ------------------------------------------------------------ Matching
  function playMatch(deck, mode) {
    const pairsN = 6;
    const label = it => deck.type === 'kana' ? it.romaji : firstMeaning(it.meaning);
    const chosen = [];
    for (const it of shuffle(pool(deck))) {
      if (chosen.some(c => label(c) === label(it) || info(deck, c).jp === info(deck, it).jp)) continue;
      chosen.push(it);
      if (chosen.length === pairsN) break;
    }
    const left = shuffle(chosen), right = shuffle(chosen);
    const start = Date.now();
    let mistakes = 0, matched = 0, sel = null;
    app.innerHTML = header(deck, mode, '<span id="clock">0.0s</span>') + `<p class="muted center small">Tap a Japanese card, then its meaning.</p>
      <div class="match">
        <div class="col">${left.map((it, n) => `<button class="mcard jp" data-side="l" data-i="${chosen.indexOf(it)}">${esc(info(deck, it).jp)}</button>`).join('')}</div>
        <div class="col">${right.map(it => `<button class="mcard" data-side="r" data-i="${chosen.indexOf(it)}">${esc(label(it))}</button>`).join('')}</div>
      </div>`;
    every(() => { const c = $('#clock'); if (c) c.textContent = fmtTime((Date.now() - start) / 1000); }, 100);
    app.querySelectorAll('.mcard').forEach(b => b.onclick = () => {
      if (b.classList.contains('gone')) return;
      if (b.dataset.side === 'l') api.speak(info(deck, chosen[+b.dataset.i]).say);
      if (!sel || sel.dataset.side === b.dataset.side) {
        if (sel) sel.classList.remove('sel');
        sel = b; b.classList.add('sel');
        return;
      }
      const ok = sel.dataset.i === b.dataset.i;
      const a = sel; sel = null; a.classList.remove('sel');
      api.logActivity(ok, chosen[+(a.dataset.side === 'l' ? a : b).dataset.i]);
      if (ok) {
        a.classList.add('gone'); b.classList.add('gone');
        if (++matched === chosen.length) {
          const secs = (Date.now() - start) / 1000;
          stop();
          const res = setBest(deck, 'match', Math.round(secs * 10) / 10, true);
          later(() => summary(deck, mode, {
            big: fmtTime(secs),
            lines: [`${mistakes} mistake${mistakes === 1 ? '' : 's'}`, res.isNew ? '<b>New best time!</b>' : res.best != null ? `Best: ${fmtTime(res.best)}` : ''],
          }, () => playMatch(deck, mode)), 400);
        }
      } else {
        mistakes++;
        [a, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 500); });
      }
    });
  }

  // ------------------------------------------------------------ Writing
  const FONT = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Meiryo", "MS Gothic", sans-serif';
  function writeTargets(deck, item) {
    if (deck.type === 'kana') return [...item.jp];
    if (deck.type === 'kanji') return [item.kanji];
    const s = S().settings;
    const word = !item.kanji || s.script === 'kana' ? item.kana : item.kanji;
    return [...word].filter(c => !/[？?ー〜]/.test(c));
  }
  // Ink mask of a canvas, cropped to its ink and scaled into an n × n grid (aspect kept, centred).
  function normMask(canvas, n) {
    const w = canvas.width, h = canvas.height;
    const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const out = new Uint8Array(n * n);
    if (x1 < 0) return out;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1, sc = (n - 2) / Math.max(bw, bh);
    const ox = (n - bw * sc) / 2, oy = (n - bh * sc) / 2;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (data[(y * w + x) * 4 + 3] > 40) out[Math.min(n - 1, Math.floor(oy + (y - y0) * sc)) * n + Math.min(n - 1, Math.floor(ox + (x - x0) * sc))] = 1;
    }
    return out;
  }
  function dilate(m, n, r) {
    const out = new Uint8Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (m[y * n + x]) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < n && xx >= 0 && xx < n) out[yy * n + xx] = 1; }
    }
    return out;
  }
  // Compares a drawing with the font's glyph: how much of the glyph is covered and how much ink is on it.
  // Tuned in the browser: same shape ≈ 0.98, a similar but wrong character ≈ 0.72, a scribble ≈ 0.48.
  function scoreDrawing(canvas, ch) {
    const n = 40;
    const g = document.createElement('canvas'); g.width = g.height = 256;
    const gx = g.getContext('2d'); gx.fillStyle = '#000'; gx.font = `210px ${FONT}`; gx.textAlign = 'center'; gx.textBaseline = 'middle';
    gx.fillText(ch, 128, 140);
    const G = normMask(g, n), U = normMask(canvas, n);
    const G2 = dilate(G, n, 1), U2 = dilate(U, n, 1);
    let gN = 0, uN = 0, gHit = 0, uHit = 0;
    for (let k = 0; k < n * n; k++) { if (G[k]) { gN++; if (U2[k]) gHit++; } if (U[k]) { uN++; if (G2[k]) uHit++; } }
    if (!uN) return 0;
    const recall = gHit / gN, precision = uHit / uN;
    return recall + precision ? 2 * recall * precision / (recall + precision) : 0;
  }
  function playWrite(deck, mode) {
    const items = sample(pool(deck).filter(it => { const t = writeTargets(deck, it); return t.length && t.length <= 5; }), 5);
    let i = 0, c = 0, sum = 0, count = 0;
    const scores = [];
    const ask = () => {
      const item = items[i], inf = info(deck, item), chars = writeTargets(deck, item);
      const ch = chars[c];
      const guide = S().settings.writeGuide !== false;
      let prompt;
      if (deck.type === 'kana') prompt = `<div class="speed-en">${esc(item.romaji)}</div>`;
      else if (deck.type === 'kanji') prompt = `${api.meaningHtml(item.meaning)}<div class="muted jp">${esc(item.kun.concat(item.on).join('、'))}</div>`;
      else prompt = `${api.meaningHtml(item.meaning)}${S().settings.romaji ? `<div class="romaji">${esc(item.romaji)}</div>` : ''}`;
      app.innerHTML = header(deck, mode, `${i + 1}/${items.length}`) + `<div class="card write">
        <div class="prompt">Write${chars.length > 1 ? ` character ${c + 1} of ${chars.length}` : ''}</div>${prompt}
        ${chars.length > 1 ? `<div class="jp progress-chars">${chars.map((x, k) => `<span class="${k < c ? 'done' : k === c ? 'now' : ''}">${k < c ? esc(x) : '＿'}</span>`).join('')}</div>` : ''}
        <div class="pad-wrap"><canvas id="pad"></canvas></div>
        <div class="btns center"><button class="chip ${guide ? 'on' : ''}" id="guide">Guide ${guide ? 'on' : 'off'}</button><button class="chip" id="undo">↶ Undo</button><button class="chip" id="clear">Clear</button><button class="chip" id="hear">🔊</button></div>
        <div id="result"></div>
        <button class="btn wide" id="check">Check</button></div>`;
      const cv = $('#pad');
      const size = Math.min(320, cv.parentElement.clientWidth);
      const dpr = window.devicePixelRatio || 1;
      cv.style.width = cv.style.height = size + 'px';
      cv.width = cv.height = Math.round(size * dpr);
      const ctx = cv.getContext('2d');
      const strokes = [];
      let current = null, showAnswer = false;
      // Ink goes on a separate canvas so the score sees only the drawing.
      const ink = document.createElement('canvas'); ink.width = cv.width; ink.height = cv.height;
      const ictx = ink.getContext('2d');
      const glyph = (x, alpha, color) => {
        x.save(); x.globalAlpha = alpha; x.fillStyle = color; x.font = `${Math.round(cv.width * 0.8)}px ${FONT}`;
        x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, cv.width / 2, cv.height * 0.54); x.restore();
      };
      const redraw = () => {
        ictx.clearRect(0, 0, ink.width, ink.height);
        ictx.lineCap = ictx.lineJoin = 'round'; ictx.strokeStyle = '#eceef5'; ictx.lineWidth = cv.width * 0.055;
        for (const s of strokes) { ictx.beginPath(); s.forEach((p, k) => k ? ictx.lineTo(p[0], p[1]) : ictx.moveTo(p[0], p[1])); if (s.length === 1) ictx.lineTo(s[0][0] + 0.1, s[0][1]); ictx.stroke(); }
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = '#3a3f53'; ctx.setLineDash([6 * dpr, 6 * dpr]); ctx.lineWidth = dpr;
        ctx.beginPath(); ctx.moveTo(cv.width / 2, 0); ctx.lineTo(cv.width / 2, cv.height); ctx.moveTo(0, cv.height / 2); ctx.lineTo(cv.width, cv.height / 2); ctx.stroke(); ctx.setLineDash([]);
        if (guide || showAnswer) glyph(ctx, showAnswer ? 0.35 : 0.13, showAnswer ? '#e5484d' : '#ffffff');
        ctx.drawImage(ink, 0, 0);
      };
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); current = [pos(e)]; strokes.push(current); redraw(); };
      cv.onpointermove = e => { if (!current) return; current.push(pos(e)); redraw(); };
      cv.onpointerup = cv.onpointercancel = () => { current = null; };
      $('#guide').onclick = () => { S().settings.writeGuide = !guide; api.save(); ask(); };
      $('#undo').onclick = () => { strokes.pop(); redraw(); };
      $('#clear').onclick = () => { strokes.length = 0; showAnswer = false; $('#result').innerHTML = ''; setCheck(); redraw(); };
      $('#hear').onclick = () => api.speak(deck.type === 'words' ? item.kana : inf.say);
      const setCheck = () => { $('#check').textContent = 'Check'; $('#check').onclick = check; };
      const check = () => {
        if (!strokes.length) return;
        const sc = scoreDrawing(ink, ch);
        const pct = Math.round(Math.max(0, Math.min(1, (sc - 0.55) / 0.4)) * 100);
        const stars = pct >= 80 ? 3 : pct >= 55 ? 2 : pct >= 30 ? 1 : 0;
        showAnswer = true; redraw();
        $('#result').innerHTML = `<div class="stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><div class="muted">${pct}% match · ${['Try again', 'Getting there', 'Good', 'Great!'][stars]}. The red shows the shape to match.</div>`;
        scores.push(pct); sum += pct; count++;
        api.logActivity(stars >= 2, item);
        $('#check').textContent = c + 1 < chars.length ? 'Next character →' : i + 1 < items.length ? 'Next →' : 'Finish';
        $('#check').onclick = next;
      };
      setCheck();
      redraw();
      keyHandler = e => { if (e.key === 'Enter') { e.preventDefault(); $('#check').click(); } else if (e.key === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $('#undo').click(); } };
    };
    const next = () => {
      if (++c < writeTargets(deck, items[i]).length) return ask();
      c = 0;
      if (++i < items.length) return ask();
      const avg = count ? Math.round(sum / count) : 0;
      const b = setBest(deck, 'write', avg);
      summary(deck, mode, { big: `${avg}%`, lines: ['average match', b.isNew ? '<b>New best!</b>' : '', '<span class="muted small">The score compares your shape with the font. Stroke order is not checked.</span>'] }, () => playWrite(deck, mode));
    };
    if (!items.length) return emptyMode(deck, mode, 'No short enough items to write in this pack.');
    ask();
  }
  function emptyMode(deck, mode, msg) {
    app.innerHTML = header(deck, mode) + `<div class="card done"><p>${esc(msg)}</p><a class="btn" href="#/deck/${deck.id}">Back</a></div>`;
  }

  // ------------------------------------------------------------ Sentence / word builder
  function stemKey(item) {
    let spell = item.kanji || item.kana;
    if (/^to /.test(item.meaning) && spell.length >= 2) spell = spell.slice(0, -1);
    if (!hasKanji(spell) && spell.length < 2) return null;
    return spell;
  }
  function sentencesFor(deck, items) {
    if (deck.type === 'kanji') return SENTENCES.filter(s => items.some(k => s.text.includes(k.kanji)));
    if (deck.type !== 'words') return [];
    const keys = items.map(stemKey).filter(Boolean);
    return SENTENCES.filter(s => keys.some(k => s.text.includes(k)));
  }
  function wordBuilderItems(deck, items) {
    const all = DECKS_WORDS();
    if (deck.type === 'kana') {
      const re = deck.id === 'hira' ? /^[ぁ-ゖー]{2,5}$/ : /^[ァ-ヺー]{2,6}$/;
      return all.filter(w => re.test(w.kana));
    }
    return items.filter(w => w.kana && [...w.kana].length >= 2 && [...w.kana].length <= 7 && !/[？?]/.test(w.kana));
  }
  const DECKS_WORDS = (() => { let cache; return () => cache || (cache = [...new Map(api.DECKS.filter(d => d.type === 'words').flatMap(d => d.items).map(w => [w.id, w])).values()]); })();

  function playBuild(deck, mode) {
    const items = pool(deck);
    const sents = sentencesFor(deck, items);
    let rounds;
    if (sents.length >= 5) {
      rounds = sample(sents, 8).map(s => ({ kind: 'sentence', s }));
    } else {
      const words = wordBuilderItems(deck, items);
      if (!words.length) return emptyMode(deck, mode, 'Nothing to build in this pack yet.');
      rounds = sample(words, 8).map(w => ({ kind: 'word', w }));
    }
    let i = 0, score = 0;
    const missed = [];
    const ask = () => {
      const r = rounds[i];
      const showRuby = S().settings.script !== 'kanji', showRom = S().settings.romaji;
      let tiles, prompt, target;
      if (r.kind === 'sentence') {
        tiles = r.s.tiles.map(t => ({ ...t }));
        const used = new Set(tiles.map(t => t.text));
        const extra = shuffle(['は', 'が', 'を', 'に', 'で', 'の', 'も', 'と']).find(p => !used.has(p));
        if (extra) tiles.push({ text: extra, kana: extra, extra: true });
        target = r.s.tiles.map(t => t.text);
        prompt = `<div class="prompt">Build this sentence</div><div class="speed-en">${esc(r.s.en)}</div>`;
      } else {
        const chars = [...r.w.kana];
        const pool = deck.type === 'kana' ? deck.items.filter(k => k.jp.length === 1).map(k => k.jp) : [...new Set(rounds.flatMap(x => [...x.w.kana]))];
        const extras = shuffle(pool.filter(x => !chars.includes(x))).slice(0, 2);
        tiles = chars.map(c => ({ text: c, kana: c })).concat(extras.map(c => ({ text: c, kana: c, extra: true })));
        target = chars;
        prompt = `<div class="prompt">Spell the word${deck.type === 'kana' ? ` in ${deck.title.toLowerCase()}` : ''}</div><div class="speed-en">${esc(firstMeaning(r.w.meaning))}</div><div class="romaji">${esc(r.w.romaji)}</div>`;
      }
      const bank = shuffle(tiles.map((t, k) => ({ ...t, k })));
      const answer = [];
      const tileHtml = t => {
        const rt = showRuby && hasKanji(t.text) ? `<ruby>${esc(t.text)}<rt>${esc(t.kana)}</rt></ruby>` : esc(t.text);
        return `${rt}${showRom && r.kind === 'sentence' ? `<small>${esc(Romaji.toRomaji(t.kana))}</small>` : ''}`;
      };
      const draw = () => {
        $('#ans').innerHTML = answer.length ? answer.map((t, n) => `<button class="tile jp" data-a="${n}">${tileHtml(t)}</button>`).join('') : '<span class="muted small">Tap tiles below</span>';
        $('#bank').innerHTML = bank.map((t, n) => `<button class="tile jp ${t.used ? 'used' : ''}" data-b="${n}" ${t.used ? 'disabled' : ''}>${tileHtml(t)}</button>`).join('');
        app.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const t = bank[+b.dataset.b]; t.used = true; answer.push(t); draw(); });
        app.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { const t = answer.splice(+b.dataset.a, 1)[0]; t.used = false; draw(); });
        $('#check').disabled = !answer.length;
      };
      app.innerHTML = header(deck, mode, `${i + 1}/${rounds.length}`) + `<div class="card build">${prompt}
        <div class="answer-row" id="ans"></div><div class="bank" id="bank"></div>
        <div class="muted small">One extra tile doesn't belong.</div>
        <div id="result"></div><button class="btn wide" id="check">Check</button></div>`;
      draw();
      const check = () => {
        const ok = answer.map(t => t.text).join('') === target.join('');
        const say = r.kind === 'sentence' ? r.s.kana : r.w.kana;
        if (ok) score++; else missed.push({ jp: r.kind === 'sentence' ? r.s.text : r.w.kana, meaning: r.kind === 'sentence' ? r.s.en : firstMeaning(r.w.meaning), say });
        api.logActivity(ok, r.kind === 'word' ? r.w : null);
        const right = r.kind === 'sentence' ? r.s : null;
        $('#result').innerHTML = verdictHtml(ok ? 'right' : 'wrong') + `<div class="jp big-sentence">${right ? right.tiles.map(t => hasKanji(t.text) ? `<ruby>${esc(t.text)}<rt>${esc(t.kana)}</rt></ruby>` : esc(t.text)).join('') : esc(r.w.kanji || r.w.kana)}</div>
          <div class="romaji">${esc(right ? right.tiles.map(t => Romaji.toRomaji(t.kana)).join(' ') : r.w.romaji)}</div>`;
        api.speak(say);
        app.querySelectorAll('.tile').forEach(b => b.disabled = true);
        $('#check').textContent = i + 1 < rounds.length ? 'Next →' : 'Finish';
        $('#check').disabled = false;
        $('#check').onclick = next;
      };
      $('#check').onclick = check;
      keyHandler = e => { if (e.key === 'Enter' && !$('#check').disabled) { e.preventDefault(); $('#check').click(); } else if (e.key === 'Backspace' && answer.length && $('#check').textContent === 'Check') { e.preventDefault(); answer.pop().used = false; draw(); } };
    };
    const next = () => {
      if (++i < rounds.length) return ask();
      const pct = Math.round(100 * score / rounds.length);
      const b = setBest(deck, 'build', pct);
      summary(deck, mode, { big: `${score}/${rounds.length}`, lines: [`${pct}% correct${b.isNew ? ' · <b>new best!</b>' : ''}`], missed }, () => playBuild(deck, mode));
    };
    ask();
  }

  // ------------------------------------------------------------ Conjugation
  function conjItems(deck, items) {
    const ok = w => Conjugate.formsFor(w).length > 0;
    if (deck.type === 'kana') return { list: api.deckById('t1').items.filter(ok), note: '' };
    if (deck.type === 'kanji') {
      const ks = items.map(k => k.kanji);
      return { list: DECKS_WORDS().filter(w => w.kanji && ok(w) && ks.some(k => w.kanji.includes(k))), note: '' };
    }
    const own = items.filter(ok);
    if (own.length >= 4) return { list: own, note: '' };
    return { list: api.deckById('t1').items.filter(ok), note: 'This pack has few verbs or adjectives, so you are practising common Tier 1 ones.' };
  }
  function playConj(deck, mode) {
    const { list, note } = conjItems(deck, pool(deck));
    if (!list.length) return emptyMode(deck, mode, 'No verbs or adjectives to conjugate here.');
    const asKana = deck.type === 'kana';
    const script = s => deck.id === 'kata' ? Romaji.toKatakana(s) : s;
    const qs = sample(list, 10).map(w => { const f = pick(Conjugate.formsFor(w)); return { w, f, a: Conjugate.conjugate(w, f.id) }; });
    let i = 0, score = 0;
    const missed = [];
    const word = w => asKana ? `<div class="jp big">${esc(script(w.kana))}</div>${S().settings.romaji ? `<div class="romaji">${esc(w.romaji)}</div>` : ''}` : api.wordJapanese(w, true) + (S().settings.romaji ? `<div class="romaji">${esc(w.romaji)}</div>` : '');
    const ask = () => {
      const { w, f } = qs[i];
      app.innerHTML = header(deck, mode, `${i + 1}/${qs.length}`) + `<div class="card">
        ${i === 0 && note ? `<p class="warn">${esc(note)}</p>` : ''}
        <div class="prompt">${esc(Conjugate.kindLabel(w))} · ${esc(firstMeaning(w.meaning))}</div>
        <div class="front">${word(w)}</div>
        <div class="form-chip">→ <b>${esc(f.label)}</b> <span class="jp">${esc(f.hint)}</span></div>
        <form id="answer" autocomplete="off"><input id="inp" type="text" placeholder="romaji or kana…" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done"><button class="btn" type="submit">Check</button></form>
        <button class="linkish" id="dunno">Show me</button></div>`;
      $('#inp').focus();
      $('#answer').onsubmit = e => { e.preventDefault(); const v = $('#inp').value.trim(); if (!v) return shake($('#inp')); reveal(v); };
      $('#dunno').onclick = () => reveal('');
    };
    const reveal = input => {
      const { w, f, a } = qs[i];
      let v = 'wrong';
      if (input) {
        if (a.kanji && input === a.kanji) v = 'right';
        else v = api.checkReading(input, [a.kana]);
      }
      if (v === 'right') score++; else missed.push({ jp: (a.kanji || a.kana), meaning: `${firstMeaning(w.meaning)} – ${f.label}`, say: a.kana });
      api.logActivity(v === 'right', w);
      app.innerHTML = header(deck, mode, `${i + 1}/${qs.length}`) + `<div class="card revealed">
        ${verdictHtml(v)}${input ? `<p class="muted">You typed <b>${esc(input)}</b></p>` : ''}
        <div class="muted">${esc(w.kanji || w.kana)} → ${esc(f.label)}</div>
        <div class="back"><div class="jp big">${asKana ? esc(script(a.kana)) : a.kanji ? `<ruby>${esc(a.kanji)}<rt>${esc(a.kana)}</rt></ruby>` : esc(a.kana)}</div>
          <div class="romaji show">${esc(Romaji.toRomaji(a.kana))}</div><button class="icon speak" id="replay">🔊</button></div>
        <button class="btn wide" id="next">Next →</button></div>`;
      api.speak(a.kana);
      $('#replay').onclick = () => api.speak(a.kana);
      $('#next').onclick = next;
      keyHandler = e => { if (e.key === 'Enter' && e.target.tagName !== 'INPUT') { e.preventDefault(); next(); } };
    };
    const next = () => {
      keyHandler = null;
      if (++i < qs.length) return ask();
      const pct = Math.round(100 * score / qs.length);
      const b = setBest(deck, 'conj', pct);
      summary(deck, mode, { big: `${score}/${qs.length}`, lines: [`${pct}% correct${b.isNew ? ' · <b>new best!</b>' : ''}`], missed }, () => playConj(deck, mode));
    };
    ask();
  }

  // ------------------------------------------------------------ Stats
  function viewStats() {
    const st = S();
    const log = st.log || {};
    const now = Date.now(), DAY = 86400000;
    const keyAt = t => SRS.dayKey(t);
    // Streak: consecutive study days ending today (or yesterday, if today isn't done yet).
    let streak = 0, t = now;
    if (!log[keyAt(t)]) t -= DAY;
    while (log[keyAt(t)] && log[keyAt(t)].n) { streak++; t -= DAY; }
    let longest = 0, run = 0;
    const keys = Object.keys(log);
    const firstDay = keys.length ? Math.min(...keys.map(k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12).getTime(); })) : now;
    for (let d = firstDay; d <= now + DAY / 2; d += DAY) { if (log[keyAt(d)] && log[keyAt(d)].n) { run++; longest = Math.max(longest, run); } else run = 0; }
    const today = log[keyAt(now)] || { n: 0, ok: 0 };
    let wN = 0, wOk = 0;
    for (let k = 0; k < 7; k++) { const d = log[keyAt(now - k * DAY)]; if (d) { wN += d.n; wOk += d.ok; } }
    // Heatmap: 16 weeks, columns are weeks (Monday first).
    const weeks = 16;
    const todayDate = new Date(now);
    const dow = (todayDate.getDay() + 6) % 7;
    const start = now - (weeks * 7 - 1 - (6 - dow)) * DAY;
    let cells = '';
    for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
      const time = start + (w * 7 + d) * DAY;
      if (time > now + DAY / 2) { cells += '<i class="lv-x"></i>'; continue; }
      const n = (log[keyAt(time)] || { n: 0 }).n;
      const lv = n === 0 ? 0 : n < 10 ? 1 : n < 30 ? 2 : n < 60 ? 3 : 4;
      cells += `<i class="lv-${lv}" title="${new Date(time).toDateString()}: ${n}"></i>`;
    }
    // Learned per tab.
    const learned = group => api.DECKS.filter(d => group.includes(d.group)).reduce((n, d) => n + api.deckStats(d).learned, 0);
    // Hardest items: practice mistakes + 2 × flashcard lapses.
    const byId = new Map();
    api.DECKS.forEach(d => d.items.forEach(it => { if (!byId.has(it.id)) byId.set(it.id, { it, d }); }));
    const score = new Map();
    Object.entries(st.miss || {}).forEach(([id, n]) => score.set(id, (score.get(id) || 0) + n));
    Object.entries(st.cards).forEach(([cid, c]) => { if (c.lapses) { const id = cid.slice(0, cid.lastIndexOf(':')); score.set(id, (score.get(id) || 0) + 2 * c.lapses); } });
    const hardest = [...score.entries()].filter(([id]) => byId.has(id)).sort((a, b) => b[1] - a[1]).slice(0, 12);
    app.innerHTML = `<header class="top"><a href="#/" class="icon">←</a><div class="study-title">Stats</div><div></div></header>
      <div class="stat-row">
        <div class="stat"><b>🔥 ${streak}</b><small>day streak</small></div>
        <div class="stat"><b>${longest}</b><small>longest streak</small></div>
        <div class="stat"><b>${today.n}</b><small>answers today</small></div>
        <div class="stat"><b>${wN ? Math.round(100 * wOk / wN) + '%' : '–'}</b><small>accuracy, 7 days</small></div>
      </div>
      <h2>Last 16 weeks</h2>
      <div class="heat">${cells}</div>
      <div class="heat-legend muted small">less <i class="lv-0"></i><i class="lv-1"></i><i class="lv-2"></i><i class="lv-3"></i><i class="lv-4"></i> more</div>
      <h2>Flashcards learned</h2>
      <div class="stat-row">
        <div class="stat"><b>${learned(['Kana', 'Kanji'])}</b><small>Characters</small></div>
        <div class="stat"><b>${learned(['Vocabulary'])}</b><small>Vocabulary</small></div>
        <div class="stat"><b>${learned(['Categories'])}</b><small>Categories</small></div>
      </div>
      <h2>Hardest words</h2>
      ${hardest.length ? `<div class="list">${hardest.map(([id, n]) => {
        const { it, d } = byId.get(id), inf = info(d, it);
        return `<div class="row" data-say="${esc(inf.say)}"><div class="jp small">${esc(inf.jp)}</div><div class="row-main">${esc(firstMeaning(inf.meaning))}<div class="muted">${esc(d.title)}</div></div><span class="st learn">${n} miss${n === 1 ? '' : 'es'}</span></div>`;
      }).join('')}</div>` : '<p class="muted">Nothing yet. Words you get wrong in any mode show up here.</p>'}`;
    app.querySelectorAll('.row[data-say]').forEach(r => r.onclick = () => api.speak(r.dataset.say));
  }

  return { viewDeck, viewPlay, viewStats, stop, MODES, scoreDrawing };
}
