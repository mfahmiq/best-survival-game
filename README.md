[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/mfahmiq/best-survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/mfahmiq/best-survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

# Emberfall Vale

A complete survival game in a forest vale, built for the [best survival game](https://make.fun/c/best-survival-game-20261130-2200) bounty on make.fun. One wanderer, one axe, one fire — and three nights of wolves.

You wake in a green vale at dawn with nothing but an axe. Chop trees for wood, mine rocks for stone, pick berry bushes before your hunger runs out. Before dark, build a campfire and raise a palisade around it: when night falls the grey wolves hunt, and they will not cross firelight. Feed the fire with wood — rain burns it twice as fast — cook meals at its edge to heal, and hold the vale until the dawn of the fourth day.

> The fire is the whole game: light is safety, wood is light, and every wall you raise is wood you cannot burn.

## The vale at a glance

- **A character on a world with day and night** — a hooded wanderer in a 2600×1900 forest vale, with a full day cycle: bright day, orange dusk, dark night lit only by firelight and fireflies, and a pale dawn.
- **Health and hunger readouts** — big wooden-framed bars, top-left, readable at a glance; hunger drains faster at night and starving hurts.
- **A small inventory** — wood, stone, berries, cooked meals and torches, five slots along the bottom with counts.
- **Something gathered** — trees felled for wood, rocks mined for stone, bushes picked for berries; every swing shows a floating `+1` and a burst of chips.
- **Something built** — a campfire (light, warmth, cooking, healing) and a wooden palisade wolves cannot cross, placed with the mouse where you want them.
- **A threat on screen** — grey wolves with eyes that glow after dark, stalking, charging, and circling the fire's edge; they arrive in a bigger pack each night.
- **Weather and mood** — rain showers that dim the world and eat your fire's fuel, drifting fireflies, swaying pines.
- **Sound, synthesized live** — chops, pickups, crafting chimes, wolf growls, a crackling fire and a dawn fanfare, all made with WebAudio. No audio files, no network.

## How it was chosen

16 genuinely different survival concepts — a tidepool castaway, a snow valley, a glow-mushroom cavern, a desert drifter, a swamp, floating islands, a scrapyard, a volcano slope, an underwater reef, a meteor meadow, a hedge maze, a dual-biome trek, a greenhouse, a crashed airship, a deep forest, and this forest vale — played a single-elimination pairwise tournament against the brief's criteria in weight order: completeness in screenshots first, then depth, feel, look, and structure. 15 matches, finalists Emberfall Vale vs Starfall Meadow; the Vale won because every required element is a concrete, instantly readable object in one frame — wood, stone and berries gathered, a campfire and a palisade built, wolves on screen, health and hunger bars, day and night. See `TOURNAMENT.md` for every concept and every match.

## How to play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No build step, no network — every script, style and sound is a file under `game/` or synthesized live.

- **Move** — WASD or arrow keys. The camera follows you and shows the danger before it arrives.
- **Chop, mine, pick, fight** — click toward a tree, a rock, a berry bush, or a wolf. Your axe swings where the mouse points.
- **Eat** — `1` eats a berry (+18 hunger), `Q` eats a cooked meal (+40 hunger, +25 health).
- **Build** — `3` places a campfire (5 wood, 3 stone), `4` raises a palisade (4 wood), `5` crafts a torch (2 wood). Click the ground to place; right-click cancels.
- **Cook** — `2` roasts 3 berries into a meal, standing by a lit campfire.
- **Feed the fire** — `F` near a campfire spends 1 wood for 60 more seconds of light. Rain burns fuel twice as fast.
- **Survive** — hunger drains, faster at night; starving hurts. Wolves hunt after dark and will not cross firelight or a palisade. Rest near a lit fire to heal. Live to the dawn of day 4 and the vale endures.

## The loop, in one line

Gather by day → build before dusk → hold the light through the night → spend wood on warmth or walls, never both → wake, gather again, one night closer to dawn.

## Files

- `game/index.html` + `game/styles.css` — the page shell and its frame.
- `game/src/main.js` — boot, game loop, state machine, axe swings and building.
- `game/src/config.js` — every tuning number and recipe in one place.
- `game/src/world.js` — the vale, its nodes, the day-night clock and the rain.
- `game/src/player.js` — movement, hunger, health and eating.
- `game/src/creatures.js` — the wolves: stalking, charging, fearing firelight.
- `game/src/crafting.js` — recipes, campfires, palisades, torches, cooked meals.
- `game/src/inventory.js` — the five-slot inventory and its spending rules.
- `game/src/render.js` — camera, world, firelight, rain and the HUD.
- `game/src/audio.js` — every sound synthesized with WebAudio; no audio files.
- `game/src/input.js` — keyboard and mouse state.
- `game/src/random.js` — the seeded generator behind the vale and the shots.
- `game/src/shots.js` — deterministic screenshot staging (`?shot=cover|day|dusk|dawn`).
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the kit's `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game's own code, taken in desktop Chrome: night at the campfire (cover), day gathering, dusk with wolves closing in, dawn of day 3.
- `TOURNAMENT.md` — the 16 concepts and all 15 tournament matches.
- `LICENSE` — MIT.

## Run it and hand it in

```sh
node serve.ts                 # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # write out/dossier.json
```

Verified locally: the game loads with no console errors, plays end to end (move, chop, gather, craft), makes no network request, and `main.ts` run twice writes byte-identical output. Screenshots are 1280×720 JPEGs, each under 256 KiB.

## Referral

Built by [mfahmiq](https://make.fun/r/fntpv568) — play more make.fun bounties via https://make.fun/r/fntpv568.
