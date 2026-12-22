// "Next up": a short list of first things to do together, shown after the
// welcome tour so you always know what to try next. Each one pays a little the
// first time either of you does it (shared, like everything else), and the
// whole list pays a bonus. The card tucks away into a small pill; once every
// goal is done it says goodbye and stays gone.

import { gainXp } from '../core/catalog.js';

const $ = (id) => document.getElementById(id);
export const GOAL_REWARD = 25, ALL_GOALS_BONUS = { coins: 100, tokens: 1 };

/** Has anything of this type ever been saved (even if it's gone since, like a harvested crop)? */
const ever = (store, type, skip = []) => Object.keys(store.save.entities[type] || {}).some((id) => !skip.includes(id));

export const GOALS = [
  { id: 'fish', icon: '🐟', title: 'Keep a fish in the Pond tank', how: 'Catch a fish off the dock, then choose “Keep in the Pond tank”. The tank is in the Pet House.', done: (s) => ever(s, 'aquarium') },
  { id: 'plant', icon: '🌱', title: 'Plant something in the garden', how: 'Take the path west from the valley to Meadow Farm: 3 carrot seeds are waiting in your Bag (more from Posy in town or the seed cart at the farm). Tap a plot in the field.', done: (s) => ever(s, 'plots') },
  { id: 'town', icon: '🏘️', title: 'Visit the town', how: 'Take the stairs at the top of the valley.', done: (s) => !!s.get('goals', 'town') },
  { id: 'decor', icon: '🪴', title: 'Place a decoration', how: 'Buy something in the Shop, then put it anywhere with Decorate.', done: (s) => ever(s, 'placed') },
  { id: 'pet', icon: '🥚', title: 'Welcome a new pet', how: 'Buy an egg at the Egg Shrine in the Pet House (and warm it together), or adopt one at the shelter in town.', done: (s) => ever(s, 'pets', ['mochi']) },
  { id: 'chop', icon: '🪓', title: 'Clear a tree in the woods', how: 'Walk east past the Pet House into the Whispering Woods and tap a tree. Wood builds new rooms.', done: (s) => ever(s, 'felled') },
  { id: 'daily', icon: '🎲', title: 'Win a Daily Game together', how: 'The noticeboard in town has five games for two. Pick the same one!', done: (s) => ever(s, 'dailygames') },
  { id: 'letter', icon: '💌', title: 'Write each other a letter', how: 'Tap 💌 at the top. It waits for them even if they’re away.', done: (s) => ever(s, 'letters') },
];

export function setupGoals(session) {
  const { store, code } = session;
  const box = $('goals');
  const openKey = `slaiden.goals.open.${code}`;
  const saved = localStorage.getItem(openKey);
  let open = saved ? saved !== '0' : innerWidth > 700 && innerHeight > 600, sig = ''; // folded at first on small screens

  /** Pays each newly done goal once (whoever's browser notices first; the record stops a second payout). */
  function pay() {
    // with both of you here, one browser does the paying (so it can't happen twice at once)
    const partner = session.remotes.keys().next().value;
    if (partner && [session.selfId, partner].sort()[0] !== session.selfId) return false;
    const paid = [];
    for (const g of GOALS) {
      if (!g.done(store) || store.get('goals', `paid_${g.id}`)) continue;
      store.put('goals', `paid_${g.id}`, { at: Date.now(), by: session.profile.name });
      store.add('coins', GOAL_REWARD);
      gainXp(store, 10);
      paid.push(g);
    }
    if (paid.length === 1) session.ui.toast?.(`${paid[0].icon} ${paid[0].title}: done! +${GOAL_REWARD} coins`);
    else if (paid.length) session.ui.toast?.(`✓ ${paid.length} first steps already done: +${paid.length * GOAL_REWARD} coins`);
    if (GOALS.every((g) => store.get('goals', `paid_${g.id}`)) && !store.get('goals', 'all')) {
      store.put('goals', 'all', { at: Date.now() });
      store.add('coins', ALL_GOALS_BONUS.coins);
      store.add('tokens', ALL_GOALS_BONUS.tokens);
      session.ui.toast?.(`🎉 Every first step done! +${ALL_GOALS_BONUS.coins} coins and a token. The valley is yours now.`);
      session.sfx?.('fanfare');
    }
    return paid.length > 0;
  }

  function render() {
    const left = GOALS.filter((g) => !g.done(store));
    const ready = (!!localStorage.getItem(`slaiden.intro.${code}`) || !!session.player?.get()?.introSeen) && $('intro-card').hidden && $('intro').hidden;
    const show = ready && left.length && !store.get('goals', 'all');
    const nextSig = `${show}|${open}|${left.map((g) => g.id).join()}`;
    if (nextSig === sig) return;
    sig = nextSig;
    box.hidden = !show;
    if (!show) return;
    box.innerHTML = '';
    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'goals-head';
    head.textContent = `${open ? '▾' : '▸'} Next up · ${GOALS.length - left.length} / ${GOALS.length}`;
    head.onclick = () => { open = !open; localStorage.setItem(openKey, open ? '1' : '0'); sig = ''; render(); };
    box.append(head);
    if (!open) {
      const peek = document.createElement('div');
      peek.className = 'goals-peek';
      peek.textContent = `${left[0].icon} ${left[0].title}`;
      box.append(peek);
      return;
    }
    // just the next few, so the card stays small (the count says how many are done)
    for (const g of left.slice(0, 3)) {
      const row = document.createElement('div');
      const done = false;
      row.className = `goal${done ? ' done' : ''}`;
      row.innerHTML = '<div class="goal-title"></div><div class="goal-how"></div>';
      row.firstChild.textContent = `${done ? '✓' : g.icon} ${g.title}`;
      if (!done && g === left[0]) row.lastChild.textContent = g.how; // only the next one explains itself
      else row.lastChild.remove();
      box.append(row);
    }
    const foot = document.createElement('div');
    foot.className = 'goals-foot';
    foot.textContent = `+${GOAL_REWARD} coins each · all of them: +${ALL_GOALS_BONUS.coins} and a token`;
    box.append(foot);
  }

  // Going to town is noticed from where you are, and remembered in the shared save.
  setInterval(() => {
    if (session.profile.scene === 'town' && !store.get('goals', 'town')) store.put('goals', 'town', { at: Date.now(), by: session.profile.name });
    pay();
    render();
  }, 1000);
  store.onChange(() => render());
  session.goals = { render };
}
