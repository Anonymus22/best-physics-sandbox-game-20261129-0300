# Topple Town - Physics Sandbox

[![make.fun bounty](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Anonymus22/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Anonymus22/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

**Build it, break it.** Topple Town is a 2D physics sandbox that runs in a
desktop browser from its own static files - no build step, no network.
Stack crates, planks, beams and blocks in four materials (pine, stone,
rubber, ice), roll balls and wheels, then test your masterpiece against
gravity sliders, moon gravity, flipped gravity, wind - and a bomb tool.

Three challenge cards give building a point:

- **Sky High** - hold any part over the golden star line.
- **Bridge It** - bridge the banks and park a ball in the goal hoop.
- **Crown Down** - build the castle, then knock its crown to the ground.

Every sound is synthesized live with WebAudio, all art is drawn in code,
and the physics engine (impulse solver with friction, restitution and
sleeping stacks) is written from scratch in `game/src/physics.js`.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve the `game/` folder with any static file server and open
`index.html`. Mouse and keyboard: click to spawn, drag to throw, Q/E
rotates, G grab, R rotate, B bomb, X erase, Space pause, M mute, C clear.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library in `vendor/`.

Entry for the make.fun bounty
[best-physics-sandbox-game-20261129-0300](https://make.fun/c/best-physics-sandbox-game-20261129-0300).

## License

MIT - see `LICENSE`.
