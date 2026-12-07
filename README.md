# The Lantern Keeper

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/mehrshad22020/point-and-click-game-makefun/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/mehrshad22020/point-and-click-game-makefun/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

A point-and-click adventure for the [make.fun bounty](https://make.fun/bounty/best-point-and-click-game-20261206-2000): **make the best point-and-click game**.

Mara, keeper of the Grey Gull lighthouse, must light the great lamp before the
night storm, so the fishing boat *Merryweather* can find her way home. Explore
the cliff path at dusk, talk to Bram the fisherman (he remembers what you have
found), pick up the brass key and the oil can, unlock the lighthouse, fill the
lamp, turn the lens to the sea — and light her.

## How to play

- **Click a hotspot** — Mara walks over and uses it. Click open ground to walk there.
- **Dialogue** appears at the top; click (or press Enter) to continue.
- **Inventory strip** at the bottom: click a slot (or press `1` / `2`) to hold an
  object ready, then click the thing to use it on. `Esc` puts it away.
- **Keyboard:** `Tab` / `Shift+Tab` cycles hotspots, `Enter` / `Space` uses the
  focused one. The fastest lighting time is saved on your machine.

Pure canvas 2D — no libraries, no images, no audio files, no network requests.
The whole game is static files under `game/`; serve it with `node serve.ts`
(default http://localhost:8080) or any static server.

## Layout

- `game/` — the playable game (`index.html` + `src/`: config, world, render, input, audio, shots, main)
- `screenshots/` — title, mid-play, lamp room, and ending frames
- `main.ts` — builds `dossier.json` from `game/` + `screenshots/` (run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`)
- `vendor/makefun-game.ts` — the make.fun dossier builder, unchanged from the kit

## License

MIT — see [LICENSE](LICENSE).
