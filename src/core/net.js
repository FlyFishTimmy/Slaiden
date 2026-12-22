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

/** An action whose onMessage adds a listener instead of replacing the last one. */
function fanOut(action) {
  const subs = [];
  action.onMessage((...args) => { for (const fn of subs) fn(...args); });
  return { send: (...a) => action.send(...a), onMessage: (fn) => { subs.push(fn); } };
}

/**
 * Joins the two-player room for `code`.
 * `?test` in the URL gives each tab its own identity, so two tabs in one
 * browser can play together while developing.
 */
export function connect(code, initialPlayer) {
  const testMode = new URLSearchParams(location.search).has('test');
  const config = { appId: APP_ID, password: `slaiden:${code}`, maxUsers: 2 };
  if (testMode) config.identity = 'none';

  const room = joinRoom(config, `home-${code.toLowerCase()}`);
  return {
    room,
    // Each player owns one slot: position, facing, look and name.
    player: room.makeUserState('player', initialPlayer),
    // One-off events.
    emote: room.makeAction('emote'),
    chat: room.makeAction('chat'),
    // The shared save (see save.js).
    save: room.makeAction('save'),
    // Daily co-op games (town/daily/) and the Game Corner (versus/) share this
    // channel: every listener gets every message (each ignores other games' ids).
    game: fanOut(room.makeAction('game')),
  };
}
