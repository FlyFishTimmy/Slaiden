// Sound effects for what happens in the game. Most come from watching the
// shared save (coins in or out, a harvest, something placed), so every feature
// gets sounds without each one asking for them; fishing, doors and letters call
// session.sfx(name) themselves. Only your own actions make sounds, plus a soft
// ding when your partner says something and a hello when they arrive.

export function setupSounds(session) {
  const music = session.music;
  const sfx = (name) => music?.sfx?.(name);
  session.sfx = sfx;
  const { store } = session;

  const add = store.add.bind(store), spend = store.spend.bind(store), put = store.put.bind(store);
  store.add = (name, n, ...rest) => {
    const r = add(name, n, ...rest);
    if (n > 0) {
      if (name === 'coins') sfx('coin');
      else if (name.startsWith('crop_')) sfx('pop');
    }
    return r;
  };
  store.spend = (name, n, ...rest) => {
    const ok = spend(name, n, ...rest);
    if (ok && n > 0 && name === 'coins') sfx('buy');
    return ok;
  };
  store.put = (type, id, data, ...rest) => {
    const r = put(type, id, data, ...rest);
    if (type === 'placed' && data) sfx('place');
    return r;
  };

  const emote = session.emote.bind(session);
  session.emote = (glyph) => { sfx('boop'); return emote(glyph); };
  session.on((evt) => { if (evt.type === 'bubble' && evt.userId !== 'me') sfx('ding'); });

  // a hello when your partner arrives
  let had = session.remotes.size;
  setInterval(() => {
    const n = session.remotes.size;
    if (n > had) sfx('hello');
    had = n;
  }, 700);

  // a soft tick on buttons
  document.addEventListener('click', (e) => { if (e.target.closest?.('button')) sfx('tick'); }, true);
}
