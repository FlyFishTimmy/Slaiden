// Peer-to-peer networking with Trystero. Peers find each other through public
// Nostr relays and then talk directly over WebRTC, so there is no server to host.
import { joinRoom } from 'https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm';

const APP_ID = 'slaiden-cozy-coop-v1';
const WORDS = ['MOCHI', 'BOBA', 'TOFU', 'PEACH', 'CLOUD', 'HONEY', 'BEAN', 'MUFFIN', 'SPROUT', 'PUDDING'];

export function newRoomCode() {
  const n = crypto.getRandomValues(new Uint32Array(2));
  return `${WORDS[n[0] % WORDS.length]}-${String(n[1] % 10000).padStart(4, '0')}`;
}

export function normalizeCode(raw) {
  return raw.trim().toUpperCase().replace(/\s+/g, '-');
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
    // Daily co-op games (see daily/).
    game: room.makeAction('game'),
  };
}
