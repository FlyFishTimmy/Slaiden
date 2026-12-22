// Two players per world. The first two names to join a world become its
// players; after that, joining means choosing which of the two you are (you
// can't pick someone who's playing right now). Each player's look and
// "seen the welcome tour" live in the shared save, so whichever phone or
// computer you play on, you look the same and the tour plays only once.
//
// Save: 'players' → id = { name, look, at, introSeen?, giftPaid? }.

const $ = (id) => document.getElementById(id);
export const MAX_PLAYERS = 2;
const LOOK = ['hair', 'shirt', 'style', 'top', 'hat', 'acc'];
const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The world's players (at most two), first to join first. */
export const worldPlayers = (store) => store.list('players').filter((p) => p && p.name).sort((a, b) => (a.at || 0) - (b.at || 0)).slice(0, MAX_PLAYERS);
const lookOf = (profile) => Object.fromEntries(LOOK.map((k) => [k, profile[k] ?? null]));

/**
 * Works out who you are in this world before it starts, asking if needed.
 * `ready` resolves once the world has loaded (from the cloud). `art(look)` draws a little picture of a player.
 */
export async function choosePlayer(session, { ready, art, saveProfile }) {
  const { store, profile } = session;
  // Let the world arrive (from the cloud, or from your partner if they're on) before deciding.
  await Promise.race([Promise.resolve(ready).catch(() => {}), sleep(6000)]);
  await sleep(1200); // your partner's presence (who's playing right now) comes in a moment after connecting

  const onlineNames = () => new Set([...session.remotes.values()].map((r) => String(r.name || '').toLowerCase()));
  let myId = null;
  const become = (p) => {
    myId = p.id;
    profile.name = p.name;
    for (const k of LOOK) if (p.look && p.look[k] !== undefined && p.look[k] !== null) profile[k] = p.look[k];
    saveProfile?.();
  };
  const join = (name) => {
    myId = `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    profile.name = name;
    store.put('players', myId, { name, look: lookOf(profile), at: Date.now() });
    saveProfile?.();
  };

  const players = worldPlayers(store), mine = players.find((p) => same(p.name, profile.name));
  if (mine && !onlineNames().has(mine.name.toLowerCase())) become(mine);
  else if (!mine && players.length < MAX_PLAYERS && profile.name) join(profile.name);
  else await pick();

  // You, from now on: your look follows you to any device; the tour is remembered for you.
  session.player = {
    get: () => store.get('players', myId) || null,
    set: (fields) => { const p = store.get('players', myId); if (p) store.put('players', myId, { ...p, ...fields }); },
    saveLook: () => { const p = store.get('players', myId); if (p) store.put('players', myId, { ...p, look: lookOf(profile) }); },
  };

  // Safety net: if your partner's presence arrived late and you picked the player who's already
  // on, the one who came in later goes back to choose again.
  setInterval(() => {
    for (const [id, r] of session.remotes) {
      if (!same(r.name, profile.name)) continue;
      // How long each copy has been here, without trusting two devices' clocks to agree:
      // their time in the world when they last told us, plus how long ago that was (by our clock).
      const theirs = (r.age || 0) + (Date.now() - (r._rx || Date.now())), mine = Date.now() - session.joinedAt;
      const theyWereFirst = Math.abs(theirs - mine) < 1500 ? String(id) < String(session.selfId) : theirs > mine;
      if (!theyWereFirst) continue;
      session.ui.toast?.(`${profile.name} is already playing in this world. Choose who you are…`);
      sessionStorage.setItem('slaiden.repick', session.code);
      try { const pr = JSON.parse(localStorage.getItem('slaiden.profile') || '{}'); delete pr.name; localStorage.setItem('slaiden.profile', JSON.stringify(pr)); } catch { /* ignore */ }
      setTimeout(() => location.reload(), 1500);
      return;
    }
  }, 1000);

  // "Who are you?": the world's players (the one playing now can't be picked), or a new name if there's room.
  function pick() {
    return new Promise((resolve) => {
      const panel = $('who-panel'), list = $('who-list'), note = $('who-note');
      panel.hidden = false;
      let timer = null, sig = '';
      const done = () => { clearInterval(timer); panel.hidden = true; resolve(); };
      const render = () => {
        const ps = worldPlayers(store), on = onlineNames();
        const next = ps.map((p) => `${p.id}:${on.has(p.name.toLowerCase())}`).join();
        if (next === sig) return; // nothing changed: leave it be (you may be typing)
        sig = next;
        list.innerHTML = '';
        for (const p of ps) {
          const busy = on.has(p.name.toLowerCase());
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'who-btn';
          b.disabled = busy;
          const pic = art(p.look || {});
          pic.className = 'who-art';
          const label = document.createElement('span');
          label.className = 'who-name';
          label.textContent = p.name;
          const sub = document.createElement('span');
          sub.className = 'who-sub';
          sub.textContent = busy ? 'Playing right now' : 'This is me';
          b.append(pic, label, sub);
          b.onclick = () => { if (!onlineNames().has(p.name.toLowerCase())) { become(p); done(); } };
          list.append(b);
        }
        if (ps.length < MAX_PLAYERS) {
          // Room for one more: join as someone new.
          const row = document.createElement('form');
          row.className = 'who-new';
          const input = document.createElement('input');
          input.maxLength = 14;
          input.placeholder = 'Your name';
          input.value = profile.name || '';
          input.autocomplete = 'off';
          const go = document.createElement('button');
          go.type = 'submit';
          go.className = 'btn primary small';
          go.textContent = 'Join as new player';
          row.append(input, go);
          row.onsubmit = (e) => {
            e.preventDefault();
            const name = input.value.trim();
            if (!name) return input.focus();
            if (worldPlayers(store).some((p) => same(p.name, name))) { note.textContent = `${name} is already a player here: pick them above.`; return; }
            join(name);
            done();
          };
          list.append(row);
        }
        const all = ps.length >= MAX_PLAYERS && ps.every((p) => on.has(p.name.toLowerCase()));
        note.textContent = all ? 'Both players are here right now. A world is for two: come back when one of them has left.' : ps.length >= MAX_PLAYERS ? 'This world already has its two players. Which one are you?' : '';
      };
      render();
      timer = setInterval(render, 1000);
      store.onChange(() => { if (!panel.hidden) render(); });
      $('who-back').onclick = () => { location.href = location.pathname + (new URLSearchParams(location.search).has('test') ? '?test' : ''); };
    });
  }
}
