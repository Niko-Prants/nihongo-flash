// Progress sync through a private GitHub repository: no server, just the GitHub API from the browser.
// The repository holds one file (progress.json). Every sync downloads it, merges it into this device's progress
// (newest review of each card wins, see mergeProgress in app.js), and uploads the result if this device added anything.
// The token and repository name live in their own localStorage key, so they never end up in an exported backup.
'use strict';

function createSync(api) {
  const KEY = 'nihongo-flash-sync';
  const FILE = 'progress.json';
  const AUTO_DELAY = 20000;      // upload this long after the last change...
  const AUTO_MAX_WAIT = 120000;  // ...but at least this often while studying
  const RESUME_GAP = 30000;      // when coming back to the app, sync if the last one is older than this

  let cfg = readCfg();
  let status = cfg.repo && cfg.token ? 'idle' : 'off';
  let lastError = '';
  let running = null, again = false;
  let dirty = false, timer = null, firstChange = 0;
  const listeners = [];

  function readCfg() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function writeCfg() { localStorage.setItem(KEY, JSON.stringify(cfg)); }
  const configured = () => !!(cfg.repo && cfg.token);
  function setStatus(s, err = '') { status = s; lastError = err; listeners.forEach(f => f()); }

  // ------------------------------------------------------------ encoding
  function toBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function fromBase64(b64) {
    const bin = atob(b64.replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  // Same data, same string, whatever order the keys were added in.
  const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
    : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
    : JSON.stringify(v);
  const fingerprint = d => canon({ cards: d.cards || {}, log: d.log || {}, miss: d.miss || {}, best: d.best || {}, myWords: d.myWords || {}, resetAt: d.resetAt || 0 });

  // ------------------------------------------------------------ GitHub API
  class SyncError extends Error {}
  async function gh(path, opts = {}, token = cfg.token) {
    let res;
    try {
      res = await fetch('https://api.github.com' + path, {
        ...opts,
        cache: 'no-store',
        headers: {
          Accept: opts.accept || 'application/vnd.github+json',
          Authorization: 'Bearer ' + token,
          'X-GitHub-Api-Version': '2022-11-28',
          ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        },
      });
    } catch (e) { throw new SyncError(navigator.onLine === false ? 'You are offline' : 'Could not reach GitHub'); }
    return res;
  }
  async function explain(res) {
    if (res.status === 401) return new SyncError('GitHub rejected the token (expired or wrong). Paste a new one in Settings.');
    if (res.status === 403) {
      const left = res.headers.get('x-ratelimit-remaining');
      return new SyncError(left === '0' ? 'GitHub rate limit reached; try again later' : 'The token is not allowed to write to this repository (needs Contents: Read and write)');
    }
    if (res.status === 404) return new SyncError('Repository not found, or the token has no access to it');
    let msg = '';
    try { msg = (await res.json()).message || ''; } catch (e) { /* not JSON */ }
    return new SyncError(`GitHub error ${res.status}${msg ? ': ' + msg : ''}`);
  }
  const contentsPath = () => `/repos/${cfg.repo}/contents/${FILE}`;

  async function download() {
    const res = await gh(contentsPath());
    if (res.status === 404) {
      // Either the file doesn't exist yet (fine) or the repository is not reachable (not fine).
      const repo = await gh(`/repos/${cfg.repo}`);
      if (!repo.ok) throw await explain(repo);
      return { data: null, sha: null };
    }
    if (!res.ok) throw await explain(res);
    const meta = await res.json();
    let text;
    if (meta.content) text = fromBase64(meta.content);
    else { // files over 1 MB come without inline content
      const raw = await gh(contentsPath(), { accept: 'application/vnd.github.raw+json' });
      if (!raw.ok) throw await explain(raw);
      text = await raw.text();
    }
    let data;
    try { data = JSON.parse(text); } catch (e) { throw new SyncError(`${FILE} in the repository is not valid JSON`); }
    if (data.app !== 'nihongo-flash') throw new SyncError(`${FILE} in the repository is not Nihongo Flash progress`);
    return { data, sha: meta.sha };
  }
  async function upload(payload, sha) {
    const device = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) ? 'phone' : 'PC';
    const res = await gh(contentsPath(), {
      method: 'PUT',
      body: JSON.stringify({ message: `Sync from ${device}`, content: toBase64(JSON.stringify(payload)), ...(sha ? { sha } : {}) }),
    });
    if (res.status === 409 || res.status === 422) return false; // someone else uploaded in between: start over
    if (!res.ok) throw await explain(res);
    return true;
  }

  // ------------------------------------------------------------ sync
  async function runOnce() {
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, sha } = await download();
      const result = data ? api.merge(data) : { added: 0, updated: 0, changed: false };
      const payload = api.payload();
      if (data && fingerprint(data) === fingerprint(payload)) return result; // already the same
      if (await upload(payload, sha)) return result;
    }
    throw new SyncError('Another device kept syncing at the same time; try again');
  }
  function sync({ quiet = true } = {}) {
    if (!configured()) return Promise.resolve(null);
    if (running) { again = true; return running; }
    clearTimeout(timer); timer = null;
    dirty = false; firstChange = 0;
    setStatus('syncing');
    running = runOnce().then(result => {
      cfg.lastSync = Date.now(); writeCfg();
      setStatus('ok');
      if (result.changed) api.onMerged(result);
      if (!quiet) api.toast(result.added || result.updated ? `Synced: ${result.added} new, ${result.updated} updated cards` : 'Synced, everything is up to date');
      return result;
    }, e => {
      if (!(e instanceof SyncError)) console.error(e);
      setStatus('error', e.message);
      if (!quiet) api.toast('Sync failed: ' + e.message);
      return null;
    }).finally(() => {
      running = null;
      if (again || dirty) { again = false; schedule(); }
    });
    return running;
  }

  // Called by app.js on every save of real progress.
  function changed() {
    if (!configured()) return;
    dirty = true;
    if (!firstChange) firstChange = Date.now();
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    const wait = Math.max(0, Math.min(AUTO_DELAY, firstChange ? firstChange + AUTO_MAX_WAIT - Date.now() : AUTO_DELAY));
    timer = setTimeout(() => sync(), wait);
  }

  document.addEventListener('visibilitychange', () => {
    if (!configured()) return;
    if (document.visibilityState === 'hidden') { if (dirty) sync(); }
    else if (Date.now() - (cfg.lastSync || 0) > RESUME_GAP || dirty) sync();
  });
  window.addEventListener('online', () => { if (configured() && (dirty || status === 'error')) sync(); });

  // ------------------------------------------------------------ setup
  async function connect(repo, token) {
    repo = repo.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    token = token.trim();
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new SyncError('Repository should look like your-name/nihongo-progress');
    if (!token) throw new SyncError('Paste the token first');
    const res = await gh(`/repos/${repo}`, {}, token);
    if (!res.ok) throw await explain(res);
    const info = await res.json();
    if (info.permissions && !info.permissions.push) throw new SyncError('The token can read this repository but not write to it (needs Contents: Read and write)');
    return { repo: info.full_name, isPrivate: !!info.private, save: () => { cfg = { repo: info.full_name, token, lastSync: 0 }; writeCfg(); setStatus('idle'); } };
  }
  function disconnect() { cfg = {}; localStorage.removeItem(KEY); clearTimeout(timer); dirty = false; setStatus('off'); }

  return {
    sync, changed, connect, disconnect, configured,
    get repo() { return cfg.repo || ''; },
    get lastSync() { return cfg.lastSync || 0; },
    get status() { return status; },
    get error() { return lastError; },
    onStatus(fn) { listeners.push(fn); },
    _internals: { toBase64, fromBase64, fingerprint },
  };
}
