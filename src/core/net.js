// Peer-to-peer networking with Trystero. Peers find each other through public
// Nostr relays and then talk directly over WebRTC, so there is no server to host.
import { joinRoom } from 'https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm';

const APP_ID = 'slaiden-cozy-coop-v1';
// A room code is the only key to a world (the cloud save and the peer-to-peer room both
// go by it), so it must be impossible to guess: two words out of 40 and six digits make
// 1.6 billion codes, far too many to try one by one.
const WORDS = ['MOCHI', 'BOBA', 'TOFU', 'PEACH', 'CLOUD', 'HONEY', 'BEAN', 'MUFFIN', 'SPROUT', 'PUDDING',
  'MAPLE', 'COCOA', 'DAISY', 'PICKLE', 'BISCUIT', 'NOODLE', 'PEBBLE', 'WAFFLE', 'BUTTON', 'CLOVER',
  'POPPY', 'TULIP', 'MANGO', 'KIWI', 'PLUM', 'FIG', 'LATTE', 'SUGAR', 'CANDY', 'COOKIE',
  'BUNNY', 'OTTER', 'PANDA', 'FOX', 'ROBIN', 'WREN', 'SNOW', 'MOSS', 'FERN', 'STAR'];

export function newRoomCode() {
  const n = crypto.getRandomValues(new Uint32Array(3));
  return `${WORDS[n[0] % WORDS.length]}-${WORDS[n[1] % WORDS.length]}-${String(n[2] % 1000000).padStart(6, '0')}`;
}

/** WORD-WORD-123456 */
export const isRoomCode = (code) => /^[A-Z]+-[A-Z]+-\d{6}$/.test(code);

export function normalizeCode(raw) {
  return raw.trim().toUpperCase().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
}

/**
 * Joins the two-player room for `code`, and keeps you joined.
 *
 * - identity 'none': a fresh peer id each visit. Trystero's default ('local') makes a
 *   signing key and keeps it in IndexedDB, and where a browser can't do that (some phones,
 *   private windows) the player silently never joins, while the cloud save still syncs.
 *   Nothing in the game needs a lasting peer id (players go by name).
 * - maxUsers 3: room for a just-closed tab's copy that hasn't timed out yet, so a reload
 *   isn't turned away as "room full" (the who-picker sorts out a real third visitor).
 * - Your position and look go over a plain message, sent on every move, every 3 s and
 *   whenever someone joins. (Trystero's shared user state could get stuck after one of
 *   you reloaded: one side never saw the other, while plain messages still arrived.)
 * - Rejoins by itself when you've been alone a while, or come back to a hidden tab with
 *   nobody here: after a reload or a dropped connection the two of you could otherwise
 *   stay lost to each other until both reloaded.
 *
 * Every channel's onMessage adds a listener (Trystero's own keeps only the last one),
 * and the listeners carry over when the room is rejoined.
 */
export function connect(code, initialPlayer) {
  const config = { appId: APP_ID, password: `slaiden:${code}`, maxUsers: 3, identity: 'none' };
  const roomId = `home-${code.toLowerCase()}`;
  let room = null, me = initialPlayer, selfId = null;
  const chans = new Map(); // name -> { subs, real }
  const hooks = { join: [], leave: [], error: [], self: [] };
  const fire = (list, ...a) => { for (const fn of list) { try { fn(...a); } catch (err) { console.error(err); } } };

  const channel = (name) => {
    const c = { subs: [], real: null };
    chans.set(name, c);
    return { send: (...a) => c.real?.send(...a), onMessage: (fn) => { c.subs.push(fn); } };
  };

  // The players' states, by peer id.
  const states = {};
  const stateChan = channel('pstate');
  const stateSubs = [];
  stateChan.onMessage((state, { userId }) => {
    if (!state || typeof state !== 'object') return;
    states[userId] = state;
    fire(stateSubs, state, { userId, self: false });
  });

  function open() {
    room = joinRoom(config, roomId);
    for (const [name, c] of chans) {
      c.real = room.makeAction(name);
      c.real.onMessage((...a) => fire(c.subs, ...a));
    }
    room.onUserJoin((u) => { stateChan.send(me); fire(hooks.join, u); });
    room.onUserLeave((u) => { delete states[u.userId]; fire(hooks.leave, u); });
    room.onError((err) => fire(hooks.error, err));
    room.getSelf().then(({ userId }) => { selfId = userId; fire(hooks.self, userId); }).catch(() => {});
  }

  const peers = () => { try { return Object.keys(room?.getPeers() || {}).length; } catch { return 0; } };
  function rejoin() {
    const old = room;
    for (const id of Object.keys(states)) { delete states[id]; fire(hooks.leave, { userId: id }); }
    try { old?.leave(); } catch { /* ignore */ }
    open();
  }

  // Alone for a while: rejoin, waiting longer each time (1, 2, 4… up to 8 minutes) so a
  // partner who simply isn't playing costs next to nothing.
  let aloneSince = Date.now(), wait = 60e3;
  setInterval(() => {
    if (peers()) { aloneSince = Date.now(); wait = 60e3; return; }
    if (document.visibilityState === 'visible' && Date.now() - aloneSince > wait) {
      aloneSince = Date.now(); wait = Math.min(wait * 2, 480e3);
      rejoin();
    }
  }, 5000);
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 20e3 && !peers()) { aloneSince = Date.now(); wait = 60e3; rejoin(); }
  });

  const net = {
    room: {
      onUserJoin: (fn) => hooks.join.push(fn),
      onUserLeave: (fn) => hooks.leave.push(fn),
      onError: (fn) => hooks.error.push(fn),
      /** Your peer id, and again (fn) whenever it changes after a rejoin. */
      onSelf: (fn) => { hooks.self.push(fn); if (selfId) fn(selfId); },
      getPeers: () => room?.getPeers() || {},
      rejoin,
    },
    player: {
      set: (state) => { me = state; stateChan.send(state); },
      onChange: (fn) => stateSubs.push(fn),
      getAll: () => ({ ...states }),
    },
    // One-off events.
    emote: channel('emote'),
    chat: channel('chat'),
    // The shared save (see save.js).
    save: channel('save'),
    // Daily co-op games (town/daily/) and the Game Corner (versus/) share this channel.
    game: channel('game'),
  };
  open();
  return net;
}
