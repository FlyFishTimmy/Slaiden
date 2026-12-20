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

Controls: WASD / arrows or click to walk · `1`–`4` emotes · `Enter` to chat.

## Run locally

```sh
python3 -m http.server 8765
```

Open <http://localhost:8765/?test> in two windows. `?test` gives each tab its own identity
so one browser can play both players.

## Host on GitHub Pages

Repo **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root**.
The game will be at `https://<your-user>.github.io/Slaiden/`.

## Roadmap

1. ✅ Foundation: host/join by code, walk around together, emotes and chat
   - ✅ Overworld valley (from `Slaiden overworld handoff.md`): 4× pixel art, y-sorting, shared day/night
     lighting, Pet House door with zoom transition.
   - ✅ Pet House interior at 7× (`src/interior.js`): egg shrine, pet beds, food counter, cat tree.
2. Economy: coins, a first job (fishing), a shop, saves
3. Pets: eggs bought with tokens, rarities, traits, pets wandering the house
4. Decorating: place furniture, comfort, pet happiness
5. Adventures: turn-based battles with your pets
6. Extras: pet errands while offline, daily together bonus
