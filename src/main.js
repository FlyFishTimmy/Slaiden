import { ValleyScene, VALLEY_W, VALLEY_H, VALLEY_ZOOM } from './scenes/ValleyScene.js';
import { PetHouseScene } from './scenes/PetHouseScene.js';
import { CottageScene } from './scenes/CottageScene.js';
import { TownScene } from './scenes/TownScene.js';
import { CoastScene } from './scenes/CoastScene.js';
import { AquaHouseScene, IceHouseScene } from './scenes/AquaHouseScene.js';
import { WinterScene } from './scenes/WinterScene.js';
import { setupGifts } from './winter/gifts.js';
import { FarmScene } from './scenes/FarmScene.js';
import { setupFarm } from './farm/farm.js';
import { setupVersus } from './versus/corner.js';
import { ShelterScene } from './scenes/ShelterScene.js';
import { setupShelter } from './pets/shelter.js';
import { setupRequests } from './town/quests.js';
import { setupBackup } from './ui/backup.js';
import { setupCloud } from './core/cloud.js';
import { setupTree } from './home/ourtree.js';
import { setupIntro } from './ui/intro.js';
import { setupGoals } from './ui/goals.js';
import { choosePlayer } from './ui/players.js';
import { setupSounds } from './ui/sounds.js';
import { setupLetters } from './ui/letters.js';
import { setupHatchShow } from './pets/hatchshow.js';
import { eggCanvas } from './pets/hatching.js';
import { setupWaters } from './fishing/waters.js';
import { setupClothes } from './town/clothes.js';
import { setupDecorate } from './home/decorate.js';
import { setupDailyGames } from './town/daily/daily.js';
import { HAIR, SHIRT, STYLES, TOPS, drawToCanvas, playerPalette, playerRows, petCanvas, fishCanvas } from './art/sprites.js';
import { connect, newRoomCode, normalizeCode, isRoomCode } from './core/net.js';
import { createSession } from './core/session.js';
import { createStore } from './core/save.js';
import { setupBag } from './ui/bag.js';
import { setupBuddies, setupPetsPanel } from './pets/buddies.js';
import { setupShrine, shrineEgg, eggTimes } from './pets/hatching.js';
import { clockLabel } from './core/lighting.js';
import { setupProgress } from './ui/progress.js';
import { createMusic, TUNES } from './art/music.js';
import { isNight } from './fishing/fishing.js';
import { setupShop } from './home/shop.js';
import { RoomScene } from './scenes/RoomScene.js';
import { ROOMS } from './home/rooms.js';
import { ROOM } from './maps/room.js';
import { setupRoomsPanel } from './ui/roomsui.js';
import { setupGarden, cropCanvas } from './home/garden.js';
import { setupAdventures } from './pets/adventures.js';
import { setupBook } from './pets/book.js';

const $ = (id) => document.getElementById(id);
const PROFILE_KEY = 'slaiden.profile';

// ---------- profile ----------
const profile = {
  name: '', hair: HAIR[0], shirt: SHIRT[0], style: 'boy', top: null, hat: null, acc: null,
  ...(() => { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}'); } catch { return {}; } })(),
};
// Starting clothes: the tee for your character (or the outfit colour you'd already picked).
if (!TOPS[profile.top]) profile.top = Object.keys(TOPS).find((k) => TOPS[k].color === profile.shirt && k.startsWith('tee_')) || (profile.style === 'girl' ? 'tee_pink' : 'tee_blue');
const saveProfile = (p = profile) => localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: p.name, hair: p.hair, shirt: p.shirt, style: p.style, top: p.top, hat: p.hat, acc: p.acc }));

function drawPreview() {
  const canvas = $('preview');
  const art = drawToCanvas(playerRows(profile), playerPalette(profile), 8);
  canvas.width = art.width; canvas.height = art.height;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(art, 0, 0);
  // Little previews on the Boy / Girl buttons.
  document.querySelectorAll('#style-picker button').forEach((btn) => {
    const look = { ...profile, style: btn.dataset.style };
    btn.setAttribute('aria-pressed', String((profile.style || 'boy') === btn.dataset.style));
    const c = btn.querySelector('canvas');
    const a = drawToCanvas(playerRows(look), playerPalette(look), 3);
    c.width = a.width; c.height = a.height;
    c.getContext('2d').drawImage(a, 0, 0);
  });
}

function buildSwatches(containerId, colors, field) {
  const box = $(containerId);
  box.innerHTML = '';
  for (const color of colors) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swatch';
    btn.style.background = color;
    btn.setAttribute('aria-label', `${field} ${color}`);
    btn.setAttribute('aria-pressed', String(profile[field] === color));
    btn.addEventListener('click', () => {
      profile[field] = color;
      saveProfile();
      buildSwatches(containerId, colors, field);
      drawPreview();
    });
    box.appendChild(btn);
  }
}

// ---------- lobby ----------
const params = new URLSearchParams(location.search);
$('name').value = profile.name;
$('name').addEventListener('input', (e) => { profile.name = e.target.value.trim(); saveProfile(); });
if (params.get('room')) $('code').value = normalizeCode(params.get('room'));
// Sent back to choose who you are (that player was already on): go straight to the choice.
if (params.get('room') && sessionStorage.getItem('slaiden.repick') === normalizeCode(params.get('room'))) {
  sessionStorage.removeItem('slaiden.repick');
  profile.name = '';
  setTimeout(() => start(normalizeCode(params.get('room'))), 0);
}
document.querySelectorAll('#style-picker button').forEach((btn) => btn.addEventListener('click', () => {
  profile.style = STYLES.includes(btn.dataset.style) ? btn.dataset.style : 'boy';
  if (profile.top === 'tee_blue' || profile.top === 'tee_pink') profile.top = profile.style === 'girl' ? 'tee_pink' : 'tee_blue';
  saveProfile();
  drawPreview();
}));
buildSwatches('hair-swatches', HAIR, 'hair');
drawPreview();

// Rooms you've played in, newest first, so coming back never means starting over by mistake.
const ROOMS_KEY = 'slaiden.rooms';
const knownRooms = () => { try { return (JSON.parse(localStorage.getItem(ROOMS_KEY) || '[]') || []).filter((r) => isRoomCode(r?.code)); } catch { return []; } };
const rememberRoom = (code) => { try { localStorage.setItem(ROOMS_KEY, JSON.stringify([{ code, at: Date.now() }, ...knownRooms().filter((r) => r.code !== code)].slice(0, 5))); } catch { /* full */ } };
const lastRoom = knownRooms()[0]?.code;
if (lastRoom && !params.get('room')) {
  $('continue-box').hidden = false;
  $('continue').textContent = `Continue in ${lastRoom}`;
  $('continue-note').textContent = 'Your world is waiting. (Keep this code somewhere safe: it’s the key to your world on any device.)';
  $('continue').onclick = () => start(lastRoom);
  $('code').value = lastRoom;
  $('create').className = 'btn';
}
let confirmNew = false;
$('create').addEventListener('click', () => {
  if (!profile.name) { $('name').focus(); return showError('Pick a name first.'); }
  // Already have a world? Starting a new room is a fresh, empty world, so make sure that's what you want.
  if (lastRoom && !confirmNew) {
    confirmNew = true;
    $('create').textContent = 'Yes, start a brand-new world';
    return showError(`A new room starts from scratch. Your world is in ${lastRoom}: use Continue to go back to it.`);
  }
  start(newRoomCode(), { fresh: true });
});
$('join').addEventListener('click', () => {
  const code = normalizeCode($('code').value);
  if (!isRoomCode(code)) return showError('Codes look like PEACH-MOCHI-482193.');
  start(code);
});
$('code').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('join').click(); });

function showError(msg) { $('lobby-error').textContent = msg; }

// ---------- HUD ----------
const ui = {
  setPartner(name, where) {
    const el = $('status');
    el.classList.toggle('online', !!name);
    el.textContent = !name ? 'Waiting for your partner…' : where ? `${name} is in ${where}` : `${name} is here`;
    // Still alone after a while: a tap on the pill says what to try, with a code that tells us what went wrong.
    clearTimeout(ui.waitTimer);
    el.onclick = null;
    if (!name) ui.waitTimer = setTimeout(() => {
      el.textContent = 'Waiting for your partner… (tap)';
      el.onclick = () => toast(ui.netTrouble === 'peer-connect-failed'
        ? 'Found your partner, but your two networks blocked the direct link (code: blocked). Try a phone hotspot on one side, or turn off a VPN.'
        : `Both in the world but can\u2019t see each other? Close any other Slaiden tabs, then both reload the page (Cmd+Shift+R, or close and reopen it on a phone). (code: ${ui.netTrouble || 'not found'})`);
    }, 45000);
  },
};

function tickClock() {
  const c = clockLabel();
  $('clock-date').textContent = c.date;
  $('clock-time').textContent = c.time;
  $('clock-icon').className = `ico ${c.isNight ? 'moon' : 'sun'}`;
}

let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 1800);
}

ui.toast = toast;

let game, session;

async function start(code, { fresh = false } = {}) {
  // Joining needs no name: if the world already has its two players, you'll pick which one you are.
  if (fresh && !profile.name) { $('name').focus(); return showError('Pick a name first.'); }
  showError('');
  $('create').disabled = $('join').disabled = true;

  let net;
  try {
    net = connect(code, { name: profile.name, hair: profile.hair, shirt: profile.shirt, style: profile.style, top: profile.top, hat: profile.hat, acc: profile.acc || null, scene: 'valley', x: 148, y: 134, flip: false, moving: false });
  } catch (err) {
    console.error(err);
    $('create').disabled = $('join').disabled = false;
    return showError('Could not connect. Check your internet and try again.');
  }
  net.room.onError((err) => {
    console.warn('room error', err);
    ui.netTrouble = err.code || 'error';
    if (err.code === 'room-full') toast('That room already has two players.');
  });

  // Keep the code in the URL so a refresh rejoins the same room.
  const url = new URL(location.href);
  url.searchParams.set('room', code);
  history.replaceState(null, '', url);

  $('lobby').hidden = true;
  $('hud').hidden = false;
  $('room-code').textContent = code;
  rememberRoom(code);
  session = createSession(net, { ...profile, scene: 'valley' }, ui);
  session.code = code;
  session.saveProfile = () => { saveProfile(session.profile); session.player?.saveLook(); };
  session.music = createMusic();
  session.store = createStore(code, net);
  session.store.onFull = () => toast('This browser is out of storage space. Your world is still safe with your partner and in the cloud; a backup (⚙ Settings) is a good idea.');
  setupBuddies(session, code);
  session.store.onChange((store) => {
    $('coins').textContent = store.balance('coins').toLocaleString();
    $('tokens').textContent = store.balance('tokens').toLocaleString();
  });
  if (params.has('test')) {
    // Dev helpers: C / T add coins / tokens, so syncing can be checked by hand.
    window.slaiden = { session };
    window.addEventListener('keydown', (e) => {
      if (session.typing) return;
      if (e.key === 'c') session.store.add('coins', 10);
      if (e.key === 't') session.store.add('tokens', 1);
    });
    // Test-only: finish warming the egg on the shrine right away.
    const skip = document.createElement('button');
    skip.type = 'button';
    skip.className = 'dev-btn';
    skip.textContent = '⏩ Skip egg wait';
    skip.onclick = () => {
      const egg = shrineEgg(session.store);
      if (!egg) return toast('No egg on the shrine. Buy one at the Egg Shrine first.');
      session.store.put('eggs', 'shrine', { ...egg, boost: eggTimes(egg).total });
      toast('The egg is ready to hatch!');
    };
    $('hud').append(skip);
    // Test-only: watch every hatching reveal, Common to Legendary (nothing is hatched or saved).
    const show = document.createElement('button');
    show.type = 'button';
    show.className = 'dev-btn';
    show.textContent = '🥚 Preview hatches';
    show.style.top = 'calc(50% + 48px)';
    show.onclick = () => session.hatchShow?.preview();
    $('hud').append(show);
  }

  $('copy-link').addEventListener('click', async () => {
    const invite = new URL(location.href);
    invite.searchParams.delete('test');
    try {
      await navigator.clipboard.writeText(invite.toString());
      toast('Invite link copied!');
    } catch {
      prompt('Send this link to your partner:', invite.toString());
    }
  });
  const bag = setupBag(session);
  const pets = setupPetsPanel(session);
  const settings = setupSettings(session);
  setupShrine(session);
  setupProgress(session);
  setupGarden(session);
  setupBook(session);
  const shop = setupShop(session);
  setupClothes(session);
  const deco = setupDecorate(session);
  setupDailyGames(session);
  setupWaters(session);
  setupGifts(session);
  setupFarm(session);
  setupVersus(session);
  setupShelter(session);
  setupBackup(session);
  setupCloud(session);
  // Who are you in this world? (decided once it has loaded; asks if it needs to)
  await choosePlayer(session, {
    ready: session.cloud?.first,
    art: (look) => { const l = { ...session.profile, ...Object.fromEntries(Object.entries(look).filter(([, v]) => v != null)) }; return drawToCanvas(playerRows(l), playerPalette(l), 3); },
    saveProfile: () => saveProfile(session.profile),
  });
  setupTree(session);
  setupSounds(session);
  setupLetters(session);
  setupHatchShow(session, eggCanvas);
  setupRequests(session, { pet: petCanvas, fish: fishCanvas, crop: cropCanvas });
  const trips = setupAdventures(session);
  document.querySelectorAll('.toolbar button').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.textContent;
      if (name === 'Bag') bag.toggle();
      else if (name === 'Pets') pets.toggle();
      else if (name === 'Shop') shop.toggle();
      else if (name === 'Decorate') deco.toggle();
      else if (name === 'Adventure') trips.toggle();
    });
  });
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || !$('animal-panel').hidden) return;
    if (!$('chat-form').hidden) return;
    const k = e.key.toLowerCase();
    if (k === 'b' && $('pets-panel').hidden && (!session.typing || !$('bag-panel').hidden)) bag.toggle();
    if (k === 'p' && $('bag-panel').hidden && (!session.typing || !$('pets-panel').hidden)) pets.toggle();
    if (k === 'h' && (!session.typing || !$('settings-panel').hidden)) settings.toggle();
    if (k === 'g' && !session.typing) deco.toggle();
    if (k === 'm' && !session.typing) { session.music.setOn(!session.music.on); toast(session.music.on ? '🎵 Music on' : 'Music off'); settings.refresh(); }
  });
  tickClock();
  setInterval(tickClock, 1000);
  // Controls live in Settings → Help now; point first-timers at it once.
  if (!localStorage.getItem('slaiden.helpSeen')) {
    setTimeout(() => toast('Press H or ⚙ (top right) for help with the controls.'), 1500);
    try { localStorage.setItem('slaiden.helpSeen', '1'); } catch { /* ignore */ }
  }

  await document.fonts.load('16px "Pixelify Sans"').catch(() => {});

  game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: VALLEY_W * VALLEY_ZOOM,
    height: VALLEY_H * VALLEY_ZOOM,
    pixelArt: true,
    // only taps on the game itself count: a tap on a panel or button on top must not reach what's under it
    input: { windowEvents: false },
    backgroundColor: '#4a3a4f',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [],
  });
  // Start where you left off last time.
  let pos = null;
  try { pos = JSON.parse(localStorage.getItem(`slaiden.pos.${code}`) || 'null'); } catch { /* ignore */ }
  const roomId = ROOMS[pos?.scene] ? pos.scene : null; // you were in one of the extra rooms
  const startKey = roomId ? 'room' : ['valley', 'pethouse', 'cottage', 'town', 'coast', 'aquahouse', 'shelterhouse', 'winter', 'icehouse', 'farm'].includes(pos?.scene) ? pos.scene : 'valley';
  const spawn = pos && Number.isFinite(pos.x) && Number.isFinite(pos.y) ? { x: pos.x, y: pos.y } : undefined;
  game.scene.add('pethouse', PetHouseScene, startKey === 'pethouse', startKey === 'pethouse' ? { session, spawn } : undefined);
  game.scene.add('cottage', CottageScene, startKey === 'cottage', startKey === 'cottage' ? { session, spawn } : undefined);
  game.scene.add('town', TownScene, startKey === 'town', startKey === 'town' ? { session, spawn } : undefined);
  game.scene.add('coast', CoastScene, startKey === 'coast', startKey === 'coast' ? { session, spawn } : undefined);
  game.scene.add('shelterhouse', ShelterScene, startKey === 'shelterhouse', startKey === 'shelterhouse' ? { session, spawn } : undefined);
  game.scene.add('aquahouse', AquaHouseScene, startKey === 'aquahouse', startKey === 'aquahouse' ? { session, spawn } : undefined);
  game.scene.add('winter', WinterScene, startKey === 'winter', startKey === 'winter' ? { session, spawn } : undefined);
  game.scene.add('icehouse', IceHouseScene, startKey === 'icehouse', startKey === 'icehouse' ? { session, spawn } : undefined);
  game.scene.add('farm', FarmScene, startKey === 'farm', startKey === 'farm' ? { session, spawn } : undefined);
  game.scene.add('valley', ValleyScene, startKey === 'valley', startKey === 'valley' ? { session, spawn } : undefined);
  game.scene.add('room', RoomScene, startKey === 'room', startKey === 'room' ? { session, spawn, roomId } : undefined);
  setupRoomsPanel(session, (id) => game.scene.getScenes(true)[0]?.goTo('room', ROOM.SPAWN, null, { roomId: id }));
  // Pick the tune for where you are: valley by day or night, or cozy indoors.
  const pickTune = () => {
    const key = game.scene.getScenes(true)[0]?.scene.key;
    if (!key) return;
    session.music.setTune(key === 'winter' || key === 'icehouse' ? 'frost' : key === 'valley' || key === 'town' || key === 'coast' || key === 'farm' ? (isNight() ? 'night' : 'valley') : 'home');
    settings.refresh();
  };
  pickTune();
  setInterval(pickTune, 1000);

  setupIntro(session, game, settings);
  setupGoals(session);
  setupChat();
}

function setupChat() {
  const form = $('chat-form');
  const input = $('chat-input');

  const open = () => { form.hidden = false; session.typing = true; input.focus(); };
  const close = () => { input.value = ''; form.hidden = true; input.blur(); session.typing = false; };

  // Phones have no keys: a 💬 button with the four emotes and a way to write.
  const menu = $('say-menu'), btn = $('say-open');
  const toggleMenu = (on = menu.hidden) => { menu.hidden = !on; btn.setAttribute('aria-expanded', String(on)); };
  btn.onclick = () => toggleMenu();
  menu.querySelectorAll('[data-emote]').forEach((b) => { b.onclick = () => { session.emote(b.dataset.emote); toggleMenu(false); }; });
  menu.querySelector('[data-write]').onclick = () => { toggleMenu(false); open(); };
  // Portrait phones: the world is tiny upright, so suggest turning it (once per visit, and you can say no).
  const portrait = matchMedia('(orientation: portrait) and (max-width: 700px)');
  let rotateOk = sessionStorage.getItem('slaiden.rotateOk') === '1';
  const checkRotate = () => { $('rotate-hint').hidden = rotateOk || !portrait.matches; };
  $('rotate-ok').onclick = () => { rotateOk = true; sessionStorage.setItem('slaiden.rotateOk', '1'); checkRotate(); };
  portrait.addEventListener?.('change', checkRotate);
  checkRotate();

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && form.hidden) { e.preventDefault(); open(); }
    else if (e.key === 'Escape' && !form.hidden) close();
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (text) session.say(text);
    close();
  });
}

// Settings, with the help sheet of controls.
function setupSettings(session) {
  const panel = $('settings-panel');
  $('help-test').hidden = !params.has('test');
  const open = () => {
    if (session.typing) return; // another menu or the chat is open
    panel.hidden = false;
    session.typing = true;
    $('settings-close').focus();
  };
  const close = () => { if (panel.hidden) return; panel.hidden = true; session.typing = false; };
  const music = session.music;
  const refresh = () => {
    $('music-toggle').textContent = music.on ? '🎵 Music on' : '🔇 Music off';
    $('music-toggle').setAttribute('aria-pressed', String(music.on));
    $('music-toggle').classList.toggle('primary', music.on);
    if (document.activeElement !== $('music-volume')) $('music-volume').value = Math.round(music.volume * 100);
    $('fx-toggle').textContent = music.fx ? '🔔 Sounds on' : '🔕 Sounds off';
    $('fx-toggle').setAttribute('aria-pressed', String(music.fx));
    $('fx-toggle').classList.toggle('primary', music.fx);
    $('music-now').textContent = music.on && music.tune ? `Now playing: ${TUNES[music.tune].name}` : '';
  };
  $('music-toggle').onclick = () => { music.setOn(!music.on); refresh(); };
  $('fx-toggle').onclick = () => { music.setFx(!music.fx); refresh(); music.sfx('ding'); };
  $('music-volume').oninput = (e) => { music.setVolume(Number(e.target.value) / 100); if (!music.on) music.setOn(true); refresh(); };
  refresh();
  $('settings-open').onclick = () => (panel.hidden ? open() : close());
  $('settings-close').onclick = close;
  panel.addEventListener('click', (e) => { if (e.target === panel) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { open, close, refresh, toggle: () => (panel.hidden ? open() : close()) };
}

