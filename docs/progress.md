# Production ledger · main

Tested gameplay revision c0ed820. Work stopped at the end of Prompt 01. See [launch and controls](gameplay-contract.md), [engine boundaries](architecture.md) and [assets](asset-manifest.md).

| Scope | Status | Evidence |
| --- | --- | --- |
| 00 · isolation, locked dependencies, WebGL 2 and local WASM launch | verified | Frozen pnpm install, production build, Chrome production pickup and absent window.court. Original sibling repository left intact. |
| 01 · jointed character, camera, physical court | verified | Chrome screenshots of [spawn](evidence/spawn.png), [carrying through the gate](evidence/carry.png), [jump](evidence/jump.png) and [rear wall](evidence/wall.png). Browser input moved the player and camera. |
| 01 · collision, movement and handling | verified | test/court.test.ts runs the same Game.step as the app. 14 tests passed. Covers sprint and diagonal distance, slide and five-second wall contact, jump and buffer, ramp, stairs, deck ride, ledge mantle, forced crouch, doorway carry, moving release, push, pickup, toss, boulder rejection, occlusion, blocked release, rapid inputs and fall/prop recovery. |
| 01 · input and lifecycle | verified | test/browser.mjs drives Chrome with keyboard and mouse. Drag, capture, Escape unlock, pause/resume, repeated inputs, real tab focus switch, input clearing and court reset passed. No console errors or uncaught exceptions on the final run. |
| 01 · subjective handling and preference tuning | implemented not verified | Sensitivity, FOV, invert and reduced motion available. Awaiting personal review. |
| 02 onward | not started | Outside approved scope. |

## Reproduce

Node 24.21, pnpm 10.33, macOS arm64. Run from unbound. The browser test needs installed Google Chrome and the dev server on port 5178. It rewrites evidence PNGs. Production preview was checked separately with Chrome 159.0.8154.112 reporting ANGLE Metal on Apple M1 Pro.

```text
pnpm install --frozen-lockfile
Lockfile is up to date, resolution step is skipped
Already up to date
pnpm test
ℹ tests 14
ℹ pass 14
ℹ fail 0
pnpm build
✓ 16 modules transformed.
dist/assets/index-DjGb3-DU.js   4,894.08 kB │ gzip: 1,812.10 kB
pnpm smoke
Browser checks passed
```

At the gate, player Z reached 1.53 m and the held parcel reached 0.43 m from starts of 9 and 7. The gate is at 3. Rear wall contact stopped the player at 14.475 m and the camera at 14.604 m before the 14.8 m inner surface. Smoke tests used 960 × 600. No frame-rate benchmark.

Review caught the initial camera hiding the crate and entering the character at the wall. The revised camera offsets to the shoulder and rises when pinned. Velocity compensation fixed premature overlap on moving drops. Explicit flat support fixed drift. A synthetic freeze check did not reliably reproduce focus loss. The final test switches tabs with focus emulation disabled.

## Limits

The camera angle becomes steep against a wall. The procedural hands approximate contact and can separate from an obstructed crate. Back away if a release is blocked. Forced fall recovery uses an isolated physics fixture. No real-world falls are required for normal play. Settings reset on reload. Safari, mobile and extended sessions are unverified. pnpm skipped the esbuild install script and Vite warned about the single large JS chunk containing the engines. Build and runtime checks passed with those warnings.
