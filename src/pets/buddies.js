// Walking buddies: each of you picks one of your pets to walk with. Your pick
// is part of your player state, so your partner sees it. A pet can only walk
// with one person: if you both pick the same pet, the newest pick wins.
// Pets nobody is walking with stay home in the Pet House.

import { PETS, petCanvas } from '../art/sprites.js';
import { RARITY_COLOR } from '../fishing/fishing.js';
import { openAnimalCard } from './cards.js';

const $ = (id) => document.getElementById(id);
const keyFor = (code) => `slaiden.buddy.${code}`;

/** Pets you own (in the shared save) that the game knows how to draw. */
export function ownedPets(store, { includeAway = false } = {}) {
  // Pets out on an adventure aren't home (see adventures.js).
  return store.list('pets').filter((p) => PETS[p.species] && (includeAway || !store.get('trips', p.id))).sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Adds buddy state to the session: session.buddy = { id, since } or null. */
export function setupBuddies(session, code) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(keyFor(code)) || 'null'); } catch { /* ignore */ }
  // First visit: Mochi walks with you. since 0 means "default", so a real pick always beats it.
  session.buddy = saved === null ? { id: 'mochi', since: 0 } : saved;
  session.setBuddy = (id) => {
    session.buddy = id ? { id, since: Date.now() } : { id: null, since: Date.now() };
    try { localStorage.setItem(keyFor(code), JSON.stringify(session.buddy)); } catch { /* ignore */ }
    session.republish();
    session.emit({ type: 'buddy' });
  };
}

/**
 * Who each pet is walking with right now: Map petId -> userId ('me' for you).
 * Also notices when your partner took your buddy, and lets you know.
 */
export function resolveBuddies(session) {
  const { store } = session;
  const claims = [];
  const mine = session.buddy;
  if (mine?.id) claims.push({ pet: mine.id, user: 'me', rank: session.selfId || '', since: mine.since || 0 });
  for (const [uid, st] of session.remotes) {
    const b = st.buddy;
    if (b && typeof b.id === 'string' && Number.isFinite(b.since)) claims.push({ pet: b.id, user: uid, rank: uid, since: b.since });
  }
  const walking = new Map();
  const best = new Map();
  for (const c of claims) {
    if (!store.get('pets', c.pet)) continue; // not (or no longer) one of your pets
    const cur = best.get(c.pet);
    if (!cur || c.since > cur.since || (c.since === cur.since && c.rank < cur.rank)) best.set(c.pet, c);
  }
  for (const [pet, c] of best) walking.set(pet, c.user);

  // Lost your buddy to your partner's newer pick: drop the claim so it doesn't flip back later.
  if (mine?.id && walking.has(mine.id) && walking.get(mine.id) !== 'me') {
    const other = session.remotes.get(walking.get(mine.id));
    const name = store.get('pets', mine.id)?.name || 'Your buddy';
    session.buddy = { id: null, since: mine.since };
    if (mine.since) session.ui.toast?.(`${name} went for a walk with ${other?.name || 'your partner'}.`);
    session.republish();
    session.emit({ type: 'buddy' });
  }
  return walking;
}

/** "Walking with you" / "Walking with Ana" / "At home" */
export function buddyStatus(session, petId, walking = resolveBuddies(session)) {
  const who = walking.get(petId);
  if (!who) return { text: 'At home in the Pet House', mine: false };
  if (who === 'me') return { text: 'Walking with you', mine: true };
  return { text: `Walking with ${session.remotes.get(who)?.name || 'your partner'}`, mine: false, theirs: true };
}


/** The Pets panel: all your pets, who they're walking with, and a button to pick your buddy. */
export function setupPetsPanel(session) {
  const panel = $('pets-panel'), list = $('pets-list');

  function render() {
    if (panel.hidden) return;
    list.innerHTML = '';
    const walking = resolveBuddies(session);
    const pets = ownedPets(session.store);
    for (const pet of pets) {
      const status = buddyStatus(session, pet.id, walking);
      const row = document.createElement('div');
      row.className = `pet-row rarity-${pet.rarity || 'Common'}${status.mine ? ' is-buddy' : ''}`;
      const artBtn = document.createElement('button');
      artBtn.type = 'button';
      artBtn.className = 'pet-open';
      artBtn.setAttribute('aria-label', `Open ${pet.name}'s card`);
      artBtn.append(petCanvas(pet.species, 4, !!pet.shiny, pet.look));
      artBtn.onclick = () => openAnimalCard(session, 'pets', pet.id);
      const info = document.createElement('div');
      info.className = 'bag-info';
      const name = document.createElement('div');
      name.className = 'bag-name';
      name.textContent = pet.name || PETS[pet.species].name;
      const sub = document.createElement('div');
      sub.className = 'bag-sub';
      const tag = document.createElement('span');
      tag.className = 'rarity';
      tag.style.color = RARITY_COLOR[pet.rarity] || RARITY_COLOR.Common;
      tag.textContent = `${pet.shiny ? '✨ ' : ''}${pet.rarity || 'Common'}`;
      sub.append(tag, ` · ${status.text}`);
      info.append(name, sub);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = status.mine ? 'btn small' : 'btn small primary';
      btn.textContent = status.mine ? 'Send home' : 'Walk with me';
      btn.onclick = () => session.setBuddy(status.mine ? null : pet.id);
      row.append(artBtn, info, btn);
      list.append(row);
    }
    const note = $('pets-note');
    note.textContent = pets.length < 2
      ? 'Hatch more pets at the Egg Shrine to choose between them!'
      : 'Your buddy follows you everywhere. The others hang out in the Pet House.';
    const away = session.store.list('trips').length;
    if (away) note.textContent += ` ${away} ${away === 1 ? 'pet is' : 'pets are'} off on an adventure.`;
  }

  session.store.onChange(render);
  session.on((evt) => { if (evt.type === 'buddy') render(); });
  // Your partner's pick can change who's walking with whom.
  setInterval(render, 1500);

  const open = () => { panel.hidden = false; session.typing = true; render(); $('pets-close').focus(); };
  const close = () => { if (!$('animal-panel').hidden) return; panel.hidden = true; session.typing = false; };
  $('pets-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden && $('animal-panel').hidden) close(); });
  return { open, close, toggle: () => (panel.hidden ? open() : close()) };
}
