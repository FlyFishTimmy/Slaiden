# Slaiden: code map

A cozy co-op pixel game for two people playing long-distance. It's a static site with no build step:
- Phaser 3.90 from a CDN
- Trystero (WebRTC) for peer-to-peer play
- Cloud save on a Cloudflare Worker (`server/`)

Everything is drawn in code (text sprites and `d.r/d.e/d.p` drawers) and the music is Web Audio, so there are no asset files.
Live at flyfishtimmy.github.io/Slaiden; GitHub Pages caches for about 10 minutes, so hard refresh with Cmd+Shift+R.

Keep this file current: when you add a file, scene, save type or "how to add" step, update this map in the same commit.

## Rules
- Make a new branch for every feature. Merge to `main` (fast-forward, then push) only when the user says "merge".
- **Balance-check every update** against the ladder below. Gate rarer things by Home Level. Repeatable rewards must not be farmable (first-time-only XP, daily caps). All selling goes through the shared `MARKET` cap. Report what you checked.
- Rarer fish and pets must look cooler or cuter, never a recolour. Tapping an animal opens its card; hatched animals must be named.
- Cloud must stay on the Cloudflare free tier: keep `ROOM_DAILY_CAP` and frugal syncing. Tests use `?test`, which turns the cloud off.
- Never recreate an existing game or brand. Keep the user's personal info out of any external request.

## Big picture
- `src/main.js`: boot (lobby, who-picker, session), creates every scene (`game.scene.add`, plus the `startKey` list), calls every `setupX(session)` panel, and picks the music (`pickTune`).
- `src/core/save.js`: the shared store, built to be mergeable.
  - Counters: `add(key,n)`, `spend(key,n)` (returns bool), `balance(key)`.
  - Entities: `put(type,id,data)`, `get(type,id)`, `list(type)` (returns `{id,...data}`), `remove`.
  - `onChange(fn)` fires on any change.
  - Counters are per device and summed, so coins are shared.
- `src/core/session.js`: `session` object.
  - `{store, profile:{name, scene,...}, remotes:Map, atomic(fn) (the cloud lock, so wrap every spend), ui.toast, sfx, music, typing}`.
  - `PLACE_NAMES` maps each place to "the …".
  - Panels attach themselves to it: `session.garden/seedShop/farm/gifts/deco/...`.
- `src/core/catalog.js` is **the balance file**: XP, `MARKET`, habitats, decor, rods, `GARDEN` plots, `GREENHOUSE`, `CROPS`, `GOLDEN`, `RECIPES`, eggs, `TRIPS`, `PADDOCK`, `WINTER_LEVELS`, `homeLevel`, `gainXp`, `todayKey`, `unlockedSpecies`, `habitatOf`.
- `src/core/lighting.js`: shared clock (`gameTime`, `seasonName()`, `clockLabel`; one game day is 24 real minutes, one season is 28 game days) and `addLighting`.
- `src/core/net.js`: room codes `WORD-WORD-123456` (`newRoomCode`, `isRoomCode`). The `game` channel fans out, so daily games and the Game Corner both listen; Trystero's own `onMessage` keeps only the last listener. `cloud.js` handles cloud sync. `testmode.js`: `TEST` (`?test`).

## Scenes (`src/scenes/`, all extend `WalkScene`)

| Key | File | Map | Notes |
|---|---|---|---|
| valley | ValleyScene | maps/world.js | Cottage and Pet House doors, dock fishing, Our Tree, woods (maps/forest.js, home/woods.js), observatory, path west to the farm (`FARM_PATH`), stairs to town |
| farm | FarmScene | maps/farm.js | 12 plots (`FARM_PLOTS`), greenhouse, seed cart, Crop Log board |
| cottage | CottageScene | maps/cottage.js | Rooms doorway, desk for letters |
| pethouse | PetHouseScene | maps/interior.js | Egg Shrine, Pond tank, rooms doorway |
| room | RoomScene | maps/room.js | Every extra room (`data.roomId`); a placed `stove` in the kitchen is where you cook |
| town | TownScene | maps/town.js | Tailor, Posy's seeds, request board, daily games, shelter door, snowy path to Frostfall (`TOWN.NORTH`) |
| shelterhouse | ShelterScene | | Adopt animals |
| coast | CoastScene | maps/coast.js | River bridge fishing, Aquarium house |
| aquahouse / icehouse | AquaHouseScene (`AQUA` / `ICE` config) | | River and Sea tanks; the Ice tank |
| winter | WinterScene | maps/winter.js | Holiday Tree gifts, Juniper's stall, Snowy Paddock, ice fishing |

**WalkScene helpers:**
- Movement and prompts: `setupWalk({zoom,speed,spawn})`, `updateWalk` (returns `{dx,dy}`), `walkPath(findPath(target,W,H))`, `makePrompt(text,x,y,onTap)`, `makeDynamicPrompt` (returns `{chip,set}`), `keepPromptsClear` (keeps phone labels clear of the HUD).
- Decor: `setupDecor(place,{bounds,keepClear,baseSolids})`, `updateDecor`, `decorBlocked`.
- Pets and animals: `setupCompanions(homeMover, homePlace)`, `updateCompanions`, `makeAnimal`, `updateAnimalTags`.
- Places and rooms: `goTo(key, spawn, focus, extra)`, `setupRoomsDoor`.
- Each scene has its own `free(x,y)` for walkability.

**A map builder** (maps/*.js) returns `{W,H,ground,sprites,solids,lights}`. Objects are queued with `add(y, shadowFn, drawFn, solid)` and composed by `maps/compose.js`.

## Features (where the logic lives)
- **Fishing:**
  - `fishing/fishing.js`: `WATERS` (pond/river/sea/ice), `FISH`, `Fishing` class, `rollCatch`.
  - `aquarium.js`: tanks, `waterOpen`, `keepFish`.
  - `waters.js`: `TANK_REWARD` and unlocking the next water.
  - `tankdecor.js`: `TANK_PLACES`, `TANK_DECOR`.
- **Garden and farm:**
  - `home/garden.js`: `plant`, `harvest` (golden roll, Crop Log), `cantPlant` (season), `harvestXp`, crop pixel art `READY` and `PAL`, the plant panel and Posy's seed shop.
  - `farm/farm.js`: greenhouse, `cook`, `eatTogether`, `dishCanvas`, the `#farm-panel` (Crop Log / Cook / Cookbook).
  - `farm/decor.js`: `FARM_DECOR`.
- **Pets:**
  - `pets/hatching.js`: eggs, shrine, `rollPet`, `TRAITS`.
  - `hatchshow.js`: the hatching show.
  - `cards.js`: animal card and naming.
  - `care.js`: `foods` (kibble, crops, `gold_`, `dish_`), `feedPet`, bond.
  - `homes.js`: `petPlaces` (pethouse, pet rooms, winter).
  - `play.js`: `PLAY` and `homePlay` (pets using decor).
  - `buddies.js`: walking pets. `adventures.js`: `TRIPS` loot, including wild seeds. `shelter.js`, `book.js`.
- **Home:**
  - `home/furniture.js`: `FURNITURE` (every placeable), `PLACES` (Shop decor tabs), `fitsIn`, `placedOf`, `ownedCount`.
  - `roomdecor.js`: `ROOM_DECOR`, merged with `WINTER_DECOR` and `FARM_DECOR`.
  - `rooms.js`: `ROOMS` (kitchen, bedroom, …).
  - `shop.js`, `decorate.js`.
  - `together.js`: seats and moments.
  - `ourtree.js`, `observatory.js`, `woods.js`.
- **Town:** `town/quests.js` (village requests and `requestPool`), `clothes.js`, `daily/*` (co-op daily games, with rewards; the framework is `daily.js`, the drawing helpers `gfx.js`).
- **Game Corner** (🎮 in the top bar, `#vs-panel`): versus games, just for fun, no coins or XP.
  - `versus/corner.js`: framework (join, countdown, rematch, win tally in save type `versus`). The host picks the seed and calls the winner.
  - Games: `quickpaws.js` (reaction), `paddle.js` (pong; the host runs the ball), `berrydrop.js` (four in a row), `fruit.js` (catching race).
  - Same game shape as the daily games, plus `begin()` and `api.over(winner)`.
- **Frostfall:** `winter/gifts.js` (wrap and open gifts, `buildPaddock`, `#winter-panel`), `winter/decor.js`.
- **UI:**
  - `ui/bag.js`: sell / keep, plus extras rows for crops, golden crops and dishes.
  - `progress.js`: Home Level, `unlocksAt` (the level-up list).
  - `goals.js`: first-hour checklist. `intro.js`: welcome tour.
  - `players.js`: two players, who-picker. `letters.js`, `backup.js`.
  - `sounds.js`: sound effects from save changes.
  - `roomsui.js`.
- **Art and sound:**
  - `art/sprites.js`: `PETS`, fish sprites, player clothes, textures.
  - `art/music.js`: `TUNES` (valley, night, home, frost; all 104 BPM) and `SFX`.
- **Server:** `server/worker.js`: Durable Object `World` per room code, `MAX_SAVE`, `ROOM_DAILY_CAP`. Deploy with `npx wrangler deploy` from `server/`.

## Save entity types
pets, trips, tripday, eggs, eggpats, hatches, met, habitats, decor, placed, upgrades (rod, garden, greenhouse), plots (p0–p11), croplog, croprewards, cookbook, meals, aquarium, tanks, waters, rooms, orders, orderday, market, letters, gifts, winter (paddock), players, goals, flags, wardrobe, daily, dailygames, dailybest, stars, versus, shelter, treewater, treeprize, observatory, skyprize, felled, chops, together, exchange.

Counters: `coins`, `tokens`, `xp`, `wood`, `fish_<id>`, `crop_<id>`, `gold_<id>`, `seed_<id>`, `dish_<id>`, `food_kibble`, `furn_<item>`.

## How to add…
- **A new place/scene:**
  1. `maps/<x>.js` builder plus `scenes/<X>Scene.js`.
  2. In `main.js`: import it, `game.scene.add`, add it to the `startKey` list, and update `pickTune`.
  3. Add it to `PLACE_NAMES` (session.js).
  4. Add an entrance in the neighbouring scene.
  5. If it can be decorated: add it to `PLACES` (furniture.js) and give it a decor file merged in roomdecor.js.
- **Decor:** add an entry `{name, price, place, level?, w, h, draw(d)}` to the right decor file. `reward: true` means it isn't sold; `gift: true` means wrap-only. Pets use it if it's in `PLAY` (play.js).
- **A crop:**
  - Add it to `CROPS` (catalog.js) and give it art in `READY` plus colours in `PAL` (garden.js).
  - Optionally add `season` or `wild`. Wild crops need a `TRIPS[..].seed`.
  - It shows up in the Crop Log automatically.
- **A recipe:** add it to `RECIPE_LIST` (catalog.js; value, food and level are computed) and its art to `DISHES` (farm.js).
- **A fish:** add it to `FISH` (fishing.js) and `FISH_SPRITES` (sprites.js).
- **A pet:** add it to `PETS` (sprites.js), then gate it with a habitat (`HABITATS`) or `WINTER_LEVELS`.
- **A panel:** add a `<section class="modal" hidden>` to index.html, then a `setupX(session)` that sets `session.x = {open, close}` and is called in main.js. Set `session.typing` while it's open.

## Balance ladder (check against this)
- Market: 400 coins a day at full price, then a tenth.
- Habitats: 150 coins (Lv 2) up to 3,200 (Lv 10).
- Rods: 200, 600, 1,500.
- Plots: 2, then 4 (150, Lv 2), 6 (400, Lv 4), 8 (800, Lv 6), 10 (1,500, Lv 8), 12 (2,500, Lv 10).
- Greenhouse: 1,200 coins and 12 wood (Lv 5). Rooms: 400–1,200 coins plus wood. Paddock: 300 coins and 6 wood (Lv 2).
- XP: `XP.newKind` is 30. Harvest XP is `2 + min/3`. Shared meals: 3 a day at 20 XP.
- Tank rewards: about 400 coins and 4 tokens.

## Testing (the WebKit harness, scratchpad)
1. Serve with `python3 -m http.server 8765` from the repo root.
2. Run the JXA scripts with `osascript -l JavaScript <script>`. They load `index.html?test`.
   - `wktour` visits every scene. `wkfh` is the two-player first hour.
   - `wkcover` is the phone check (844×390): every tap label must be tappable.
   - Feature scripts: `wkwinter`, `wkfarm`, `wkmusic`.
   - Two-player scripts (second player clicks `join`): `wkvs` plays every versus game; `wkdvs` checks the daily games and the Game Corner side by side.
3. Check `__errs` is empty, and review the screenshots.
4. Worker logic is tested in Node (`wtest.mjs`, using a fake storage).
