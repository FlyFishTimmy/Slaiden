// Home Level: everything you do together earns shared XP. This shows the level
// in the HUD, celebrates level-ups with what just unlocked, and pays the daily
// together bonus the first time you're both online each day.

import { PETS } from '../art/sprites.js';
import { FURNITURE } from '../home/furniture.js';
import { CLOTHES } from '../town/clothes.js';
import { levelFromXp, homeXp, migrateXp, HABITATS, RODS, GARDEN, CROPS, TRIPS, XP, todayKey, gainXp, PADDOCK, WINTER_LEVELS, GREENHOUSE, RECIPES } from '../core/catalog.js';
import { EGGS } from '../pets/hatching.js';
import { BUILD } from '../home/observatory.js';

const $ = (id) => document.getElementById(id);

/** What becomes available at Home Level `level`. */
export function unlocksAt(level) {
  const out = [];
  for (const e of Object.values(EGGS)) if (e.level === level) out.push(`🥚 ${e.name}`);
  for (const h of Object.values(HABITATS)) if (h.level === level) out.push(`🏡 ${h.name} habitat`);
  for (const d of Object.values(FURNITURE)) if (d.level === level && !d.habitat) out.push(`🪴 ${d.name}`);
  for (const c of Object.values(CLOTHES)) if (c.level === level) out.push(`👕 ${c.name}`);
  for (const r of RODS) if (r.level === level) out.push(`🎣 ${r.name}`);
  for (const g of GARDEN) if (g.level === level) out.push('🌱 More garden plots');
  for (const c of Object.values(CROPS)) if (c.level === level && level > 1 && !c.wild) out.push(`🌾 ${c.name} seeds${c.season ? ` (${c.season})` : ''}`);
  if (GREENHOUSE.level === level) out.push('🌱 The greenhouse at Meadow Farm');
  const dishes = Object.values(RECIPES).filter((r) => r.level === level && level > 2).map((r) => r.name);
  if (dishes.length) out.push(`🍳 New recipes: ${dishes.join(', ')}`);
  for (const t of Object.values(TRIPS)) if (t.level === level && level > 1) out.push(`🧭 ${t.name} adventures`);
  if (level === 5 || level === 8) out.push('🧭 One more pet can go on adventures at once');
  for (const b of BUILD) if (b.level === level) out.push(`🔭 The Old Observatory: ${b.name} (in the Whispering Woods)`);
  if (PADDOCK.level === level) out.push('❄️ The Snowy Paddock in Frostfall (and winter friends in the eggs)');
  for (const [sp, l] of Object.entries(WINTER_LEVELS)) if (l === level && l > PADDOCK.level) out.push(`❄️ ${PETS[sp].name} can hatch (with the Snowy Paddock)`);
  return out;
}

export function setupProgress(session) {
  const { store } = session;
  migrateXp(store);
  const key = `slaiden.level.${session.code}`;
  let seen = Number(localStorage.getItem(key)) || 0;

  function renderPill() {
    const { level, into, need } = levelFromXp(homeXp(store));
    $('level-num').textContent = level;
    $('level-bar').style.width = `${Math.round((into / need) * 100)}%`;
    $('level-pill').title = `Home Level ${level} · ${into} / ${need} XP to the next level`;
    return level;
  }

  function show(level, celebrate) {
    const { into, need } = levelFromXp(homeXp(store));
    const card = $('level-card');
    card.innerHTML = '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    card.append(el('div', 'ac-kicker', celebrate ? 'Level up!' : 'Our home'));
    card.append(el('h2', 'level-title', `Home Level ${level}`));
    const bar = el('div', 'level-track');
    const fill = el('div', 'level-fill');
    fill.style.width = `${Math.round((into / need) * 100)}%`;
    bar.append(fill);
    card.append(bar, el('div', 'ac-fact', `${into} / ${need} XP to Level ${level + 1}`));
    const list = (title, items) => {
      if (!items.length) return;
      card.append(el('h3', 'help-title', title));
      const ul = el('div', 'unlock-list');
      for (const it of items) ul.append(el('span', 'unlock-chip', it));
      card.append(ul);
    };
    if (celebrate) list('Just unlocked', unlocksAt(level));
    list(`Coming at Level ${level + 1}`, unlocksAt(level + 1));
    card.append(el('p', 'ac-fact', 'Earn XP from the Daily Games, finding new fish for the tanks, gardening, hatching, adventures, bonding with pets and building. Playing together earns extra!'));
    const ok = el('button', 'btn primary', celebrate ? 'Yay!' : 'Close');
    ok.type = 'button';
    ok.onclick = close;
    card.append(ok);
    card.classList.toggle('celebrate', !!celebrate);
    if (celebrate) session.music?.jingle();
    $('level-panel').hidden = false;
    session.typing = true;
    ok.focus();
  }
  function close() { $('level-panel').hidden = true; session.typing = false; }
  $('level-panel').addEventListener('click', (e) => { if (e.target === $('level-panel')) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('level-panel').hidden) close(); });
  $('level-pill').onclick = () => { if (!session.typing) show(levelFromXp(homeXp(store)).level, false); };

  store.onChange(() => {
    const level = renderPill();
    if (!seen) { seen = level; localStorage.setItem(key, String(level)); return; }
    if (level > seen) {
      seen = level;
      localStorage.setItem(key, String(level));
      // Wait for any open menu (like a hatch or naming card) to close first.
      const tryShow = () => (session.typing ? setTimeout(tryShow, 800) : show(level, true));
      setTimeout(tryShow, 600);
    }
  });

  // ---------- daily together bonus ----------
  let toldToday = null;
  setInterval(() => {
    const day = todayKey();
    const claimed = store.get('daily', day);
    if (claimed && toldToday !== day) {
      toldToday = day;
      if (Date.now() - (claimed.at || 0) < 60000) session.ui.toast?.('Together bonus! +2 tokens, +50 coins for playing together today 💞');
      return;
    }
    if (claimed || !session.selfId || !session.remotes.size) return;
    // Only one of you claims it (the lower id), so it isn't paid twice.
    const ids = [session.selfId, ...session.remotes.keys()].sort();
    if (ids[0] !== session.selfId) return;
    store.put('daily', day, { at: Date.now(), names: [session.profile.name, ...[...session.remotes.values()].map((r) => r.name)] });
    store.add('tokens', 2);
    store.add('coins', 50);
    gainXp(store, XP.daily);
  }, 3000);
}
