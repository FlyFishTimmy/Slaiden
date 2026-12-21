// Letters to each other: write one any time (the 💌 in the top bar, or the
// desk in the cottage). It's kept in the shared save, so if your partner isn't
// on, they find it waiting next time they come by, with a little chime and a
// badge until it's read. Every letter stays in your letter box.

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export const MAX_LETTER = 800;
export const PAPERS = { cream: '#fff8ec', pink: '#ffe6ee', mint: '#e3f7ee', lilac: '#efe8ff', sky: '#e4f2ff' };
export const STAMPS = ['💌', '🌸', '🐟', '⭐', '🍓', '🐰', '🌙', '🧸', '☕', '🌈'];

/** Every letter, newest first. */
export const allLetters = (store) => store.list('letters').filter((l) => l && typeof l.text === 'string').sort((a, b) => (b.at || 0) - (a.at || 0));
/** Letters to you that you haven't opened. */
export const unreadFor = (store, me) => allLetters(store).filter((l) => l.from !== me && !l.read?.[me]);

/** Writes a letter. Returns { id } or { error }. */
export function sendLetter(session, { text, paper, stamp, to }) {
  const body = String(text || '').trim().slice(0, MAX_LETTER);
  if (!body) return { error: 'Write a little something first 💕' };
  const at = Date.now();
  const id = `l${at.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  session.store.put('letters', id, {
    from: session.profile.name || 'Someone', to: to || null, text: body,
    paper: PAPERS[paper] ? paper : 'cream', stamp: STAMPS.includes(stamp) ? stamp : '💌', at, read: {},
  });
  return { id };
}

export function markRead(session, id) {
  const { store } = session, me = session.profile.name || 'Someone', l = store.get('letters', id);
  if (!l || l.from === me || l.read?.[me]) return;
  store.put('letters', id, { ...l, read: { ...(l.read || {}), [me]: Date.now() } });
}

const when = (at) => new Date(at).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export function setupLetters(session) {
  const { store } = session;
  const panel = $('letters-panel'), body = $('letters-body'), badge = $('letters-badge'), btn = $('letters-open');
  const me = () => session.profile.name || 'Someone';
  // your partner's name: whoever is here, or whoever wrote to you last
  const partner = () => session.remotes.values().next().value?.name || allLetters(store).find((l) => l.from !== me())?.from || allLetters(store).find((l) => l.to)?.to || null;
  let view = { name: 'box' }, draft = { text: '', paper: 'pink', stamp: '💌' };

  function renderBox() {
    body.innerHTML = '';
    const list = allLetters(store);
    const write = el('button', 'btn primary letters-write', `✏️ Write ${partner() ? `to ${partner()}` : 'a letter'}`);
    write.type = 'button';
    write.onclick = () => show({ name: 'write' });
    body.append(write);
    if (!list.length) {
      body.append(el('p', 'letters-empty', partner()
        ? `No letters yet. Leave one for ${partner()} to find next time they visit!`
        : 'No letters yet. Leave one here for your partner to find next time they visit!'));
      return;
    }
    const grid = el('div', 'letters-list');
    for (const l of list) {
      const mine = l.from === me(), unread = !mine && !l.read?.[me()];
      const card = el('button', `letter-chip${unread ? ' unread' : ''}`);
      card.type = 'button';
      card.style.background = PAPERS[l.paper] || PAPERS.cream;
      const top = el('div', 'letter-chip-top');
      top.append(el('span', 'letter-chip-stamp', l.stamp || '💌'), el('span', 'letter-chip-who', mine ? `To ${l.to || 'your partner'}` : `From ${l.from}`));
      if (unread) top.append(el('span', 'letter-new', 'new'));
      else if (mine) top.append(el('span', 'letter-seen', l.to && l.read?.[l.to] ? 'read ♥' : 'not read yet'));
      card.append(top, el('div', 'letter-chip-text', l.text.split('\n')[0].slice(0, 90)), el('div', 'letter-chip-date', when(l.at)));
      card.onclick = () => show({ name: 'read', id: l.id });
      grid.append(card);
    }
    body.append(grid);
  }

  function renderRead(id) {
    const l = store.get('letters', id);
    if (!l) return show({ name: 'box' });
    markRead(session, id);
    body.innerHTML = '';
    const paper = el('div', 'letter-paper');
    paper.style.background = PAPERS[l.paper] || PAPERS.cream;
    paper.append(el('div', 'letter-stamp', l.stamp || '💌'), el('div', 'letter-text', l.text), el('div', 'letter-sign', `${l.from} · ${when(l.at)}`));
    const row = el('div', 'letters-row');
    const back = el('button', 'btn', '← Letter box');
    back.type = 'button';
    back.onclick = () => show({ name: 'box' });
    row.append(back);
    if (l.from !== me()) {
      const reply = el('button', 'btn primary', `Write back to ${l.from}`);
      reply.type = 'button';
      reply.onclick = () => show({ name: 'write' });
      row.append(reply);
    }
    body.append(paper, row);
  }

  function renderWrite() {
    body.innerHTML = '';
    const to = partner();
    const paper = el('div', 'letter-paper writing');
    paper.style.background = PAPERS[draft.paper];
    const stamp = el('div', 'letter-stamp', draft.stamp);
    const ta = el('textarea', 'letter-input');
    ta.maxLength = MAX_LETTER;
    ta.rows = 9;
    ta.placeholder = to ? `Dear ${to},\n\n` : 'Dear you,\n\n';
    ta.value = draft.text;
    const count = el('div', 'letter-count', `${draft.text.length} / ${MAX_LETTER}`);
    ta.oninput = () => { draft.text = ta.value; count.textContent = `${ta.value.length} / ${MAX_LETTER}`; };
    paper.append(stamp, ta, count);
    const pick = el('div', 'letter-pick');
    const papers = el('div', 'letter-swatches');
    for (const [k, c] of Object.entries(PAPERS)) {
      const b = el('button', `letter-swatch${k === draft.paper ? ' on' : ''}`);
      b.type = 'button'; b.style.background = c; b.title = `${k} paper`;
      b.onclick = () => { draft.paper = k; paper.style.background = c; papers.querySelectorAll('.letter-swatch').forEach((x) => x.classList.toggle('on', x === b)); };
      papers.append(b);
    }
    const stamps = el('div', 'letter-stamps');
    for (const s of STAMPS) {
      const b = el('button', `letter-stamp-pick${s === draft.stamp ? ' on' : ''}`, s);
      b.type = 'button';
      b.onclick = () => { draft.stamp = s; stamp.textContent = s; stamps.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); };
      stamps.append(b);
    }
    pick.append(el('span', 'bag-sub', 'Paper'), papers, el('span', 'bag-sub', 'Stamp'), stamps);
    const row = el('div', 'letters-row');
    const back = el('button', 'btn', '← Letter box');
    back.type = 'button';
    back.onclick = () => show({ name: 'box' });
    const send = el('button', 'btn primary', '💌 Send');
    send.type = 'button';
    send.onclick = () => {
      const res = sendLetter(session, { ...draft, to });
      if (res.error) return session.ui.toast?.(res.error);
      session.sfx?.('send');
      const here = session.remotes.size > 0;
      session.ui.toast?.(here ? `Sent! ${to || 'Your partner'} has it now 💌` : `Sent! ${to || 'Your partner'} will find it next time they visit 💌`);
      draft = { text: '', paper: draft.paper, stamp: draft.stamp };
      show({ name: 'box' });
    };
    row.append(back, send);
    body.append(paper, pick, row);
    setTimeout(() => ta.focus(), 30);
  }

  function show(v) {
    view = v;
    $('letters-title').textContent = v.name === 'write' ? 'Write a letter' : v.name === 'read' ? 'A letter' : 'Letters';
    if (v.name === 'box') renderBox();
    else if (v.name === 'read') renderRead(v.id);
    else renderWrite();
  }
  function open(v = { name: 'box' }) {
    if (!panel.hidden) return show(v);
    panel.hidden = false;
    session.typing = true;
    show(v);
  }
  function close() { panel.hidden = true; session.typing = false; }
  $('letters-close').onclick = close;
  btn.onclick = () => (panel.hidden ? open() : close());
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) close(); });

  // the badge, and a chime for letters that arrive
  const told = new Set(unreadFor(store, me()).map((l) => l.id));
  const refreshBadge = () => {
    const n = unreadFor(store, me()).length;
    badge.hidden = !n;
    badge.textContent = n;
    btn.classList.toggle('has-mail', n > 0);
  };
  store.onChange(() => {
    refreshBadge();
    for (const l of unreadFor(store, me())) {
      if (told.has(l.id)) continue;
      told.add(l.id);
      session.sfx?.('mail');
      session.ui.toast?.(`💌 A letter from ${l.from}!`);
    }
    if (!panel.hidden && view.name === 'box') renderBox();
  });
  if (told.size) setTimeout(() => { session.sfx?.('mail'); session.ui.toast?.(`💌 ${told.size === 1 ? `A letter from ${unreadFor(store, me())[0]?.from} is` : `${told.size} letters are`} waiting for you!`); }, 3500);

  session.letters = { open, close };
}
