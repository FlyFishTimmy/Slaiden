# Slaiden

A cozy co-op pixel RPG for two players, playable from anywhere in the world in the browser.

Collect tokens to hatch pets with rarities and traits, earn coins from adventures and jobs,
and decorate a shared home together.

## How it works

- **No server.** It's plain static files (no build step), so GitHub Pages can host it.
- **Peer-to-peer.** [Trystero](https://github.com/dmotz/trystero) finds the other player through
  public Nostr relays, then your browsers talk directly over WebRTC. Each room holds 2 players and
  is protected by its room code.
- **Phaser 3** draws the game. Pixel art is stored as text in `src/sprites.js`, so no image files are needed.

## Play

1. Open the game, pick a name and look, and click **Create our room**.
2. Click **Copy invite** (top right) and send the link to your partner.
3. They open the link and click **Join**.

Controls: WASD / arrows or click to walk · `Space` doors, fishing and the aquarium · `B` bag · `1`–`4` emotes · `Enter` to chat.

## Run locally

```sh
python3 -m http.server 8765
```

Open <http://localhost:8765/?test> in two windows. `?test` gives each tab its own identity
so one browser can play both players. In test mode, `C` adds 10 coins and `T` adds a token,
to check that the wallet syncs.

## Host on GitHub Pages

Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.
The game will be at `https://<your-user>.github.io/Slaiden/`.

## Roadmap

1. ✅ Foundation: host/join by code, walk around together, emotes and chat
   - ✅ Overworld valley (from `Slaiden overworld handoff.md`): 4× pixel art, y-sorting, shared day/night
     lighting, Pet House door with zoom transition.
   - ✅ Pet House interior at 7× (`src/interior.js`): egg shrine, pet beds, food counter, cat tree.
2. Economy
   - ✅ Shared save (`src/save.js`): coins, tokens, items, pets and furniture, saved in each browser and
     merged when you reconnect, so progress made while playing alone is never lost. Rooms start with
     100 coins, 3 tokens and Mochi. Keep using the same room code: the save belongs to it.
   - ✅ Fishing (`src/fishing.js`): cast from the end of the dock, react to the bite, stop the marker in
     the zone. 6 fish from Common to Legendary (Moonfish only at night), lost tokens, and a bonus for
     fishing side by side (faster bites, rarer fish, double catches).
   - ✅ Bag (`B`): sell fish for coins, or keep them.
   - ✅ Aquarium in the Pet House (`src/aquarium.js`): kept fish swim in a big shared tank (16 fish).
     Walk up and press Space to look closer; tap a fish to see who kept it and when.
   - A shop
3. Pets: eggs bought with tokens, rarities, traits, pets wandering the house
4. Decorating: place furniture, comfort, pet happiness
5. Adventures: turn-based battles with your pets
6. Extras: pet errands while offline, daily together bonus
