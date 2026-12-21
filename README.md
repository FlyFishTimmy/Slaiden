# Slaiden

A cozy co-op pixel RPG for two players, playable from anywhere in the world in the browser.

Collect tokens to hatch pets with rarities and traits, earn coins from adventures and jobs,
and decorate a shared home together.

## How it works

- **No server.** It's plain static files (no build step), so GitHub Pages can host it.
- **Peer-to-peer.** [Trystero](https://github.com/dmotz/trystero) finds the other player through
  public Nostr relays, then your browsers talk directly over WebRTC. Each room holds 2 players and
  is protected by its room code.
- **Phaser 3** draws the game. Pixel art is stored as text in `src/art/sprites.js`, and the music is made live with Web Audio, so there are no image or sound files.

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

## What's in it

- **Home:** a valley that starts bare, a cottage and a Pet House to decorate together, and a garden.
- **Fishing:** pond, river and sea, each with its own fish and tank. Fill a tank to open the next water.
- **Pets:** hatch eggs with tokens, build habitats to unlock more animals, care for them, take them
  on adventures, or adopt from the animal shelter in town.
- **Town:** Bramble's Tailor (clothes, accessories and a designer rail), Posy's Seeds, the Daily Games
  board (five co-op puzzles a day) and the Village Requests board.
- **Home Level:** shared XP from everything you do together, paced to take weeks, not hours.

## Project layout

```
index.html          the page: HUD, menus and panels (GitHub Pages serves it from the root)
styles/style.css    all styling
docs/               design notes (the original overworld handoff)
src/
  main.js           start-up: profile, room, and wiring everything together
  core/             networking, the shared save, session, catalog (prices, XP), day/night clock
  scenes/           Phaser scenes: WalkScene (shared walking) and one per place
  maps/             pixel-art builders for each place (valley, town, coast, cottage, Pet House)
  art/              sprites (characters, pets, fish, clothes) and music
  fishing/          fishing minigame, aquarium tanks, opening new waters
  pets/             hatching, care, animal cards, buddies, shelter, adventures, Pet Book
  home/             furniture, decorate mode, garden, the Shop
  town/             clothes, village requests, daily/ (the five co-op games)
  ui/               the bag and Home Level HUD
```

## Cloud save (optional)

`server/` is a tiny Cloudflare Worker with one Durable Object per room. It keeps
the room's save safe (merged exactly like the browsers do) and gives out a short
"spending lock" so the two of you can't spend the same coins at the same moment.
Movement and chat stay peer-to-peer. Without it the game works as before.

    cd server && npm install
    npx wrangler login     # once
    npx wrangler deploy    # prints https://slaiden.<you>.workers.dev

Put that URL in `CLOUD_URL` in `src/core/cloud.js`. Try a server without
changing code with `?cloud=<url>`; run one locally with `npx wrangler dev`.
