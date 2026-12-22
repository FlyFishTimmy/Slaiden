// The cloud save (server/worker.js): keeps your place safe on a server, and
// makes spending take turns so you can't both spend the same coins at once.
//
// - Every change is sent up a moment later; the server merges it (same merge
//   as between your browsers) and sends back anything from your partner.
// - Buying, selling, adopting etc. run through session.atomic(fn): take the
//   room's lock, pull the newest save, run fn, send the result, release.
//   If your partner buys at the same instant, theirs waits a beat and then
//   sees the coins you left.
// - If the server can't be reached, everything works as before (your two
//   browsers still sync directly), and it catches up when it's back.

/** Where the cloud save lives (the Cloudflare Worker). Empty = no cloud. Can be overridden with ?cloud=URL; ?test mode uses none. */
export const CLOUD_URL = 'https://slaiden.slaiden-cloud.workers.dev';

export function setupCloud(session) {
  const params = new URLSearchParams(location.search);
  // ?test sessions never touch the real cloud (they'd leave test worlds behind); pass ?cloud=URL to test against a server on purpose.
  const url = (params.get('cloud') ?? (params.has('test') ? '' : CLOUD_URL)).replace(/\/$/, '');
  const note = document.getElementById('cloud-note');
  if (!url) { if (note) note.textContent = params.has('test') ? '☁️ Cloud off in test mode: nothing here is saved to the cloud.' : 'Not set up: your place lives in your two browsers.'; return; }
  const { store, code } = session;
  const base = `${url}/room/${encodeURIComponent(code)}`;
  let online = false, lastOk = 0, timer = null, inside = 0, waiting = false, absorbing = false;

  const absorb = (raw) => { absorbing = true; try { store.absorb(raw); } finally { absorbing = false; } };

  async function call(op, body, ms = 8000) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    try {
      // text/plain keeps it a "simple" request: no CORS preflight round trip
      const res = await fetch(`${base}/${op}`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: ctl.signal });
      if (!res.ok) throw new Error(`cloud ${op}: ${res.status}`);
      const out = await res.json();
      online = true; lastOk = Date.now(); show();
      return out;
    } catch (err) {
      online = false; show();
      throw err;
    } finally { clearTimeout(t); }
  }

  // Kept frugal on purpose (the server runs on Cloudflare's free plan): changes go up in
  // batches, a look for news once a minute while the game is on screen, and after a
  // failure it waits a minute before trying again.
  let lastTry = 0;
  const sync = () => {
    if (!online && Date.now() - lastTry < 60000 && lastTry) return Promise.resolve();
    lastTry = Date.now();
    return call('save', { save: store.save }).then((r) => absorb(r.save)).catch(() => {});
  };

  // send changes up shortly after they happen (a burst of changes goes as one)
  store.onChange(() => {
    if (absorbing || inside) return;
    clearTimeout(timer);
    timer = setTimeout(sync, 3000);
  });
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60000); // look for your partner's changes now and then
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') navigator.sendBeacon?.(`${base}/save`, new Blob([JSON.stringify({ save: store.save })], { type: 'text/plain' }));
    else sync();
  });

  session.atomic = async (fn) => {
    if (inside) return fn();       // already inside one: just run
    if (waiting) return;           // a double-click while the first is still waiting its turn
    if (!online) { sync(); return fn(); } // no server right now: as before
    waiting = true;
    let lock;
    try { lock = await call('lock', { save: store.save }, 10000); }
    catch { waiting = false; return fn(); }
    waiting = false;
    if (lock.busy) { session.ui.toast?.('Your partner is busy at the till. Try again in a moment!'); return; }
    absorb(lock.save);
    inside++;
    try { return fn(); }
    finally {
      inside--;
      call('unlock', { token: lock.token, save: store.save }).then((r) => absorb(r.save)).catch(() => {});
    }
  };

  function show() {
    if (!note) return;
    note.textContent = online ? '☁️ Saved in the cloud. Safe even if a browser is wiped.' : '☁️ Cloud not reachable right now: playing on this device, it will catch up.';
  }
  session.cloud = { get online() { return online; }, get lastOk() { return lastOk; }, sync, first: sync() };
}
