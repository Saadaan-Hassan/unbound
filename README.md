# UNBOUND

**The Impossible Street** is a small third-person physics sandbox. You can grab, lift, rotate and throw everyday objects from a distance, catch the motion of a runaway cart, and redirect it into another object or a leap onto a rooftop.

Development stopped at this playable prototype. The earlier **Silent Valley** remains available from the pause menu.

![The player holding a crate with Vector Override in The Impossible Street](docs/evidence/impossible-street/street-grab.jpg)

## Run locally

Use Node.js 24 and pnpm 10.33.0. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5178 --strictPort
```

Open [The Impossible Street](http://127.0.0.1:5178/) in a desktop browser with WebGL 2 and WebAssembly. [The Silent Valley](http://127.0.0.1:5178/?valley) and the development [practice court](http://127.0.0.1:5178/?court) are also available.

## Play

Click the crate in front of you, look up to lift it, and right-click to throw. When the cart rolls downhill, aim at it and press **Q**. Spend the captured motion on the steel drum or use it to leap toward the café roof. The roof is also reachable by stairs or service lift. Try getting the three marked crates onto the loading deck or pulling the bottom crate out of a stack.

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Move, sprint and jump |
| Mouse, click or G | Aim, grab and release |
| Wheel or brackets, X, Z | Change hold distance, rotate and tilt |
| Right-click or T | Throw |
| Q, F, Shift + F | Capture motion, redirect it, or leap |
| E | Carry lighter props and operate nearby controls |
| R, B, Esc | Release active holds, reset the street, or pause |

The pause menu includes drag-to-look, audio levels, subtitles and reduced motion. The simulation runs locally and requires no account.

## Build and verify

- `pnpm build` type-checks and creates the production build in `dist/`.
- `pnpm test` runs the simulation tests.
- `pnpm street` runs the keyboard-and-mouse street route in installed Google Chrome with the dev server running.
- `pnpm playtest` starts its own local server and runs the Chrome playtest suite. Captures are written under `artifacts/playtest/`.

The shared stack is TypeScript, Vite, Three.js and Rapier. The movement, collisions and power effects run in a fixed-step simulation. See the [playtest report](docs/impossible-street.md), [measured browser results](docs/evidence/impossible-street/results.json), [architecture](docs/architecture.md) and [asset credits](docs/asset-manifest.md). The neighbourhood uses temporary geometry and is designed for keyboard and mouse.
