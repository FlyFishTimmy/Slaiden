// Everything about "us" that outlives a single scene: who is online, where they
// are, and the one-off events (emotes, chat) that scenes turn into bubbles.

export const PLACE_NAMES = { valley: 'the valley', pethouse: 'the Pet House', cottage: 'the cottage', town: 'town', winter: 'Frostfall', icehouse: 'the Glacier Aquarium', farm: 'Meadow Farm' };
const SEND_EVERY_MS = 66;

export function createSession(net, profile, ui) {
  const listeners = new Set();
  const session = {
    net, ui, profile,
    selfId: null,
    joinedAt: Date.now(), // when this copy of the game joined (by this device's clock; only durations are ever sent)
    remotes: new Map(), // userId -> latest player state
    // True while the chat box or any panel is open: the game then ignores movement and Space.
    // Panels set it themselves, but any visible panel counts too, so one that forgets still blocks keys.
    _typing: false,
    get typing() {
      if (this._typing) return true;
      if (typeof document === 'undefined') return false;
      return [...document.querySelectorAll('.modal, .hatch-show, .intro')].some((m) => !m.hidden);
    },
    set typing(v) { this._typing = !!v; },
    lastSent: 0,
    /** Runs a spend (buying, selling, adopting...) so the two of you can't spend the same coins at once. The cloud replaces this with a locked version. */
    atomic(fn) { return fn(); },

    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    emit(evt) { for (const fn of listeners) fn(evt); },

    publish(state, force = false) {
      const now = performance.now();
      if (!force && now - this.lastSent < SEND_EVERY_MS) return false;
      this.lastState = state;
      net.player.set({ name: profile.name, hair: profile.hair, shirt: profile.shirt, style: profile.style || 'boy', top: profile.top || null, hat: profile.hat || null, acc: profile.acc || null, ...state, buddy: this.buddy || null, buddies: this.buddies || [], age: Date.now() - this.joinedAt });
      this.lastSent = now;
      return true;
    },

    /** Sends the last state again right away (after something like a buddy change). */
    republish() {
      if (this.lastState) this.publish(this.lastState, true);
    },

    emote(glyph) {
      net.emote.send(glyph);
      this.emit({ type: 'bubble', userId: 'me', text: glyph });
    },
    say(text) {
      net.chat.send(text);
      this.emit({ type: 'bubble', userId: 'me', text });
    },

    setPlace(place) {
      profile.scene = place;
      refreshStatus();
    },
  };

  function refreshStatus() {
    const partner = session.remotes.values().next().value;
    if (!partner) return ui.setPartner(null);
    const where = partner.scene && partner.scene !== profile.scene ? PLACE_NAMES[partner.scene] : null;
    ui.setPartner(partner.name, where);
  }

  const onPlayer = (state, { userId, self, removed }) => {
    if (self) return;
    if (removed || !state) session.remotes.delete(userId);
    else session.remotes.set(userId, { ...state, _rx: Date.now() }); // _rx: when it arrived, by our own clock
    refreshStatus();
  };
  net.player.onChange(onPlayer);
  net.room.onUserLeave(({ userId }) => { session.remotes.delete(userId); refreshStatus(); });
  net.room.onUserJoin(() => session.republish());

  net.emote.onMessage((glyph, { userId }) => session.emit({ type: 'bubble', userId, text: String(glyph).slice(0, 4) }));
  net.chat.onMessage((text, { userId }) => session.emit({ type: 'bubble', userId, text: String(text).slice(0, 60) }));

  // Learn our own id, and pick up a partner who was already in the room.
  net.room.onSelf((userId) => {
    session.selfId = userId;
    for (const [id, state] of Object.entries(net.player.getAll() || {})) {
      if (id !== userId && state) session.remotes.set(id, { ...state, _rx: Date.now() });
    }
    refreshStatus();
    session.republish();
  });

  // A quiet heartbeat (peer to peer only), so your partner's copy always knows how long you've been here.
  setInterval(() => session.republish(), 3000);

  refreshStatus();
  return session;
}
