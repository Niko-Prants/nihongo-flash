// The password page. The service worker (sw.js) checks the password and unpacks the app; this page only asks.
'use strict';
(() => {
  if (window.top !== window.self) { document.documentElement.hidden = true; window.stop(); return; }
  const $ = s => document.querySelector(s), msg = $('#msg'), pw = $('#pw'), go = $('#go');
  try { const t = localStorage.getItem('nihongo-flash-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) { /* follows the device */ }
  const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : ''; };
  const busy = on => { go.disabled = on; pw.readOnly = on; };
  const post = (sw, m) => new Promise(yes => { const c = new MessageChannel(); c.port1.onmessage = e => yes(e.data); sw.postMessage(m, [c.port2]); });
  const wait = ms => new Promise(yes => setTimeout(yes, ms));
  // Right after an update the service worker of the version before can still be in charge. It knows no password and doesn't
  // answer, so ask for the new one until it does.
  async function ask(m) {
    const end = Date.now() + 30000;
    for (let i = 0; Date.now() < end; i++) {
      const reg = await Promise.race([navigator.serviceWorker.ready, wait(3000)]);
      const sw = reg && reg.active, state = sw && await Promise.race([post(sw, { ask: 'state' }), wait(1500)]);
      if (state) return m.ask === 'state' ? state : post(sw, m);
      if (i % 4 === 0) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
      await wait(400);
    }
    throw new Error('no answer');
  }
  $('#eye').onclick = () => { const on = pw.type === 'password'; pw.type = on ? 'text' : 'password'; $('#eye').textContent = on ? 'Hide' : 'Show'; $('#eye').setAttribute('aria-pressed', on); pw.focus(); };
  $('#f').onsubmit = async e => {
    e.preventDefault();
    if (go.disabled) return;
    if (!pw.value.trim()) { say('Type the password first.', true); pw.focus(); return; }
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return say("This browser can't open the app. Try Chrome, Edge or Safari, and not a private window.", true);
    busy(true); say('Opening. The first time takes a few seconds…');
    const slow = setTimeout(() => say('Still downloading. Check your connection if this takes long.'), 15000);
    const r = await ask({ ask: 'open', password: pw.value }).catch(() => ({ error: 'other' }));
    clearTimeout(slow);
    if (r.ok) { pw.value = ''; location.reload(); return; }
    busy(false);
    say({ password: "That's not the password. Check the spelling and the spaces between the words.", old: 'This browser is too old for the app. Please update it.' }[r.error] || "The app couldn't be downloaded. Check your connection and try again.", true);
    if (r.error === 'password') { pw.focus(); pw.select(); }
  };
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => reg.update().catch(() => {}))
    .catch(() => say("The app couldn't be prepared. Check your connection and open it again.", true));
  // This page came straight from the server although the app is open here (a forced reload): go in, but try only once.
  ask({ ask: 'state' }).then(r => {
    let tried = true;
    try { tried = !!sessionStorage.getItem('tanumoji-in'); sessionStorage.setItem('tanumoji-in', '1'); } catch (e) { /* then stay */ }
    if (r.open && !tried) location.reload();
  });
})();
