[![Emberfall Vale](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/cocolats18-svg/best-survival-game-20261130-2200-entry/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/cocolats18-svg/best-survival-game-20261130-2200-entry/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

# Emberfall Vale — a survival game

Wren the forager is snowed into a pine valley with five nights to survive.
Gather wood, stone, berries and fiber by day, raise a campfire and a shelter
before dusk, and hold off the grey wolves that come down at night. Eat to stay
strong, stay warm to stay alive — reach the dawn of Day 6 and the vale is yours.

Pure static files: open `game/index.html` in desktop Chrome and play — no build
step, no network requests, all art drawn on canvas and all sound synthesized
with WebAudio.

## How to play

- **WASD / arrows** — walk the valley.
- **Click or Space** — swing the hatchet: chop pines for wood, crack boulders
  for stone, strip berry bushes for berries and fiber, and drive off wolves.
- **E** — eat a berry (+26 hunger, +6 health).
- **F** — build a campfire (5 wood): warmth and light through the night.
  Wolves will not cross its glow.
- **B** — build a shelter (8 wood + 4 stone): a warm den the wolves avoid.
- **Q** — light a torch (2 wood + 1 fiber) for 45 seconds of light.
- **P / Esc** pauses, **M** mutes, **Enter** or click starts and restarts.

## Surviving

- Each day lasts 80 seconds: bright day, orange dusk, then a dark night when
  the wolves hunt. Hunger always drains; warmth drains at night unless you are
  by a fire or inside a shelter. Starving or freezing costs health; well fed
  and warm by a fire, you heal.
- A fire's fuel burns down — build more than one if you can. Berries are the
  only food, so strip every bush you pass.
- Survive to the dawn of Day 6 to win. Fall to cold, hunger or wolves and the
  vale claims you — your nights survived, gatherings, builds and wolves driven
  off are tallied on the game-over screen.

## Files

- `game/index.html` — the page, canvas and styles.
- `game/src/main.js` — bootstrap, fixed-step loop, `?shot=` screenshot scenes.
- `game/src/config.js` — every tuning number: world size, day length, costs.
- `game/src/game.js` — the clock, day/night phases, screens, the fixed step.
- `game/src/world.js` — the seeded valley: pines, boulders, bushes, the pond.
- `game/src/player.js` — Wren: walking, the hatchet, eating, building.
- `game/src/wolves.js` — the grey wolves: stalking, chasing, fire-shy circling.
- `game/src/render.js` — the valley, the firelight, the night, the HUD.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesized WebAudio sounds and the night pad.
- `game/src/shots.js` — deterministic scripted scenes for the screenshots.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output`
  and writes `/output/dossier.json` with the vendored make.fun library.
- `serve.ts` — `node serve.ts` serves `game/` on http://localhost:8080 for local play.

## Screenshots

`1-start.jpg` (the title over a dawn valley), `2-play.jpg` (day 1, gathering
by the campfire and shelter), `3-night.jpg` (night, five wolves circling the
firelight), `4-end.jpg` (the dawn of Day 6 — victory) — real renders of the
game's own code, staged by `game/src/shots.js` via `?shot=`.

## License

MIT — see `LICENSE`.
