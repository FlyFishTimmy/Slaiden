// Animal cards: tap a pet or an aquarium fish to see who they are and rename
// them. New animals open the card in naming mode, which only closes once they
// have a name. Names live in the shared save, so a rename shows up for both of you.

import { PETS, petCanvas, fishCanvas, lookText } from '../art/sprites.js';
import { FISH, RARITY_COLOR, WATERS } from '../fishing/fishing.js';
import { clockLabel } from '../core/lighting.js';
import { buddyStatus } from './buddies.js';
import { petHomes, petPlaces, placeName, movePet, homeCounts, ROOM_CAP } from './homes.js';
import { bondHearts } from '../core/catalog.js';
import { foods, feedPet, petPet, bondProgress } from './care.js';

const $ = (id) => document.getElementById(id);
const MAX_NAME = 16;
const NAME_IDEAS = [
  'Mochi', 'Bubbles', 'Peaches', 'Noodle', 'Biscuit', 'Pudding', 'Sprout', 'Clover', 'Dumpling', 'Pebble',
  'Marshmallow', 'Tofu', 'Sunny', 'Button', 'Jellybean', 'Waffles', 'Pickle', 'Muffin', 'Cocoa', 'Sesame',
  'Pistachio', 'Bean', 'Fizz', 'Hazel', 'Maple', 'Nori', 'Plum', 'Taro', 'Yuzu', 'Kiwi', 'Mango', 'Boba',
];

/** Pets you don't own yet: they get a read-only card. */
export const VISITORS = {
  pip: { species: 'pip', rarity: 'Uncommon', traits: ['Curious'], note: 'A visitor from the meadow. Maybe you\'ll hatch one of your own!' },
  bun: { species: 'bun', rarity: 'Uncommon', traits: ['Shy', 'Loves hearts'], note: 'A visitor from the meadow. Maybe you\'ll hatch one of your own!' },
  ember: { species: 'ember', rarity: 'Rare', traits: ['Warm'], note: 'A visitor from the meadow. Maybe you\'ll hatch one of your own!' },
};

const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
export const suggestName = () => NAME_IDEAS[Math.floor(Math.random() * NAME_IDEAS.length)];

function describe(type, data) {
  if (type === 'aquarium') {
    const f = FISH[data.species];
    return {
      art: fishCanvas(data.species, 7),
      species: f.name, rarity: f.rarity, traits: [],
      facts: [`Lives in the ${WATERS[f.water]?.tank || 'Pond tank'}`, `Kept by ${data.keptBy || 'someone'}`, `Moved in ${data.day || 'a while ago'}`],
      fallback: f.name,
    };
  }
  const p = PETS[data.species] || PETS.mochi;
  const facts = [];
  if (data.adoptedBy) facts.push(`Adopted from the shelter by ${data.adoptedBy}`);
  else if (data.by) facts.push(`${data.by === 'gift' ? 'A gift' : `Hatched by ${data.by}`}`);
  if (data.look && (data.look.coat || data.look.extra)) facts.push(lookText(data.species, data.look));
  facts.push(data.day ? `Arrived ${data.day}` : 'Your very first friend');
  return {
    art: petCanvas(data.species, 8, !!data.shiny, data.look),
    species: `${data.shiny ? 'Shiny ' : ''}${p.name}`, rarity: data.rarity || p.rarity, traits: [...(data.shiny ? ['✨ Shiny'] : []), ...(data.traits || [])],
    facts, bond: bondHearts(data),
    fallback: p.name,
  };
}

let current = null; // { close }

/**
 * Opens the card for an animal.
 *  type: 'pets' | 'aquarium' | 'visitor'
 *  opts.naming: a new animal; the card stays open until it has a name.
 */
export function openAnimalCard(session, type, id, opts = {}) {
  current?.close(true);
  const { store } = session;
  const panel = $('animal-panel'), card = $('animal-card');
  const visitor = type === 'visitor';
  const data = visitor ? VISITORS[id] : store.get(type, id);
  if (!data) return;
  const info = describe(visitor ? 'pets' : type, data);
  const naming = !!opts.naming && !visitor;
  const wasTyping = session._typing;
  session.typing = true;

  card.className = `card animal-card rarity-${info.rarity}`;
  card.innerHTML = '';
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  const head = el('div', 'ac-head');
  head.append(el('div', 'ac-kicker', naming ? (type === 'aquarium' ? 'Welcome to the aquarium!' : 'A new friend!') : visitor ? 'Visitor' : 'Animal card'));
  const tag = el('span', 'rarity ac-rarity', info.rarity);
  tag.style.background = RARITY_COLOR[info.rarity];
  head.append(tag);

  const stage = el('div', 'ac-stage');
  info.art.className = 'ac-art';
  stage.append(info.art);
  if (info.rarity === 'Epic' || info.rarity === 'Legendary' || data.shiny) for (let i = 0; i < 5; i++) stage.append(el('span', 'ac-spark', '✦'));

  const body = el('div', 'ac-body');
  let input = null;
  if (visitor) {
    body.append(el('h2', 'ac-name', info.species));
  } else {
    const label = el('label', 'ac-label', naming ? 'Give them a name' : 'Name');
    label.htmlFor = 'ac-name-input';
    const row = el('div', 'ac-name-row');
    input = el('input', 'ac-input');
    input.id = 'ac-name-input';
    input.maxLength = MAX_NAME;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.value = naming ? (data.name || suggestName()) : (data.name || info.fallback);
    const dice = el('button', 'ac-dice', '🎲');
    dice.type = 'button';
    dice.title = 'Suggest a name';
    dice.setAttribute('aria-label', 'Suggest a name');
    dice.onclick = () => { input.value = suggestName(); input.focus(); refresh(); };
    row.append(input, dice);
    body.append(label, row);
  }
  body.append(el('div', 'ac-species', info.species));
  if (info.traits.length) {
    const chips = el('div', 'ac-traits');
    for (const t of info.traits) chips.append(el('span', 'ac-trait', t));
    body.append(chips);
  }
  if (info.bond != null && !visitor) {
    const hearts = el('div', 'ac-bond');
    hearts.append('Bond ');
    for (let i = 0; i < 5; i++) hearts.append(el('span', i < info.bond ? 'heart on' : 'heart', '♥'));
    body.append(hearts);
  }
  // Pets: pet them and feed them to grow your bond.
  if (type === 'pets' && !naming) {
    body.append(el('div', 'ac-fact', bondProgress(data)));
    if (store.get('trips', id)) body.append(el('div', 'ac-fact ac-status', '🧭 Off on an adventure right now.'));
    const care = el('div', 'ac-care');
    const pat = el('button', 'btn small', '🤲 Pet');
    pat.type = 'button';
    pat.onclick = () => {
      const res = petPet(session, id);
      session.ui.toast?.(res.pts ? `${data.name} loves that! +${res.pts} bond` : `${data.name} leans into your hand ♥`);
      reopen();
      $('animal-card').querySelector('.ac-stage')?.classList.add('squish');
    };
    care.append(pat);
    const have = foods(store);
    if (!have.length) care.append(el('span', 'ac-hint', 'Buy kibble in the Shop or grow crops to feed them.'));
    for (const f of have.slice(0, 4)) {
      const b = el('button', 'btn small', `🍽 ${f.name} ×${f.amount}`);
      b.type = 'button';
      b.onclick = () => session.atomic(() => {
        const res = feedPet(session, id, f.id);
        if (res.error) return session.ui.toast?.(res.error);
        session.ui.toast?.(`${data.name} munched the ${res.name.toLowerCase()}! +${res.pts} bond`);
        reopen();
      });
      care.append(b);
    }
    body.append(care);
  }
  // Re-render with the new bond (the card restores typing state when it closes).
  const reopen = () => { close(true); openAnimalCard(session, type, id, opts); };
  const facts = visitor ? [data.note] : info.facts;
  for (const f of facts) body.append(el('div', 'ac-fact', f));
  // Pets: walk together, or send home.
  if (type === 'pets' && !naming && session.walkWith) {
    const status = buddyStatus(session, id);
    const walk = el('button', status.mine ? 'btn small ac-walk' : 'btn small primary ac-walk', status.mine ? '🏠 Send home' : '🐾 Walk with me');
    walk.type = 'button';
    const home = petHomes(session.store).get(id) || 'pethouse';
    walk.onclick = () => { if (!session.walkWith(id, !status.mine)) return; close(); session.ui.toast?.(status.mine ? `${data.name || 'Your pet'} went home to ${placeName(home)}.` : `${data.name || 'Your pet'} is walking with you!`); };
    body.append(el('div', 'ac-fact ac-status', status.text), walk);
    // Where it lives, once there's more than one place to choose from.
    const places = petPlaces(session.store);
    if (places.length > 1) {
      const row = el('label', 'ac-fact ac-home', '🏠 Lives in ');
      const pick = el('select', 'ac-home-pick');
      const counts = homeCounts(session.store);
      for (const p of places) {
        const o = el('option', null, `${p === 'pethouse' ? 'the Pet House' : placeName(p).replace('the ', '')}${p === 'pethouse' ? '' : ` (${counts.get(p) || 0}/${ROOM_CAP})`}`);
        o.value = p;
        o.selected = p === home;
        pick.append(o);
      }
      pick.onchange = () => session.atomic(() => {
        const r = movePet(session.store, id, pick.value);
        if (r.error) { pick.value = home; return session.ui.toast?.(r.error); }
        session.ui.toast?.(`${data.name || 'Your pet'} moved to ${placeName(pick.value)}! 🏠`);
      });
      row.append(pick);
      body.append(row);
    }
  }

  const btns = el('div', 'ac-btns');
  const primary = el('button', 'btn primary', naming ? 'Welcome home!' : 'Save');
  primary.type = 'button';
  const closeBtn = el('button', 'btn', visitor ? 'Bye bye!' : 'Close');
  closeBtn.type = 'button';
  if (!naming) btns.append(closeBtn);
  if (!visitor) btns.append(primary);
  const err = el('div', 'ac-error');
  card.append(head, stage, body, err, btns);

  function refresh() {
    if (!input) return;
    const name = cleanName(input.value);
    const changed = name !== (data.name || '');
    primary.disabled = !name || (!naming && !changed);
    err.textContent = name ? '' : 'Every friend needs a name!';
  }

  function save() {
    const name = cleanName(input.value);
    if (!name) { refresh(); input.focus(); return; }
    const latest = store.get(type, id);
    if (latest) store.put(type, id, { ...latest, name, ...(naming && !latest.day ? { day: clockLabel().date } : {}) });
    close();
    session.ui.toast?.(naming ? `Say hi to ${name}!` : `Renamed to ${name}.`);
    opts.onDone?.(name);
  }

  function close(force) {
    if (naming && !force && !cleanName(store.get(type, id)?.name)) return; // a new friend must be named first
    panel.hidden = true;
    session.typing = wasTyping;
    window.removeEventListener('keydown', onKey, true);
    current = null;
  }

  function onKey(e) {
    if (e.key === 'Escape') { e.stopImmediatePropagation(); if (!naming) close(); }
    else if (e.key === 'Enter' && input && document.activeElement === input) { e.preventDefault(); if (!primary.disabled) save(); }
  }

  input?.addEventListener('input', refresh);
  primary.onclick = save;
  closeBtn.onclick = () => close();
  panel.onclick = (e) => { if (e.target === panel && !naming) close(); };
  window.addEventListener('keydown', onKey, true);
  refresh();
  panel.hidden = false;
  (input || closeBtn).focus();
  if (input && naming) input.select();
  current = { close };
}

export const cardOpen = () => !!current;
