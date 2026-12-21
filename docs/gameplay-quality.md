# UNBOUND gameplay quality pipeline

The [production prompt pack](../../docs/UNBOUND_Production_Prompt_Pack.md) defines the game. Use the [project skills](../.agents/README.md) to route each engineering task, then verify the actual build. The goal is a playable supernatural sandbox whose systems can combine with each other.

## Stack and baseline scope

The audited baseline is `77d62a4` on main. Prompt 00 established a standalone TypeScript browser project. Prompt 01 shipped the fixed-step motor, shoulder camera, practice court and physical handling. Prompt 02 added the connected Silent Valley, enterable buildings, doors, a ford, orchard, mill and observatory. This audit treats the subsequent technology evaluation and grounded art pass as 02.5. The production pack has no separately numbered 02.5. The optional Effekseer experiment is on a separate branch.

| Area | Implementation | Audit |
| --- | --- | --- |
| Project | TypeScript 5.9.3, Vite 8.4.4, pnpm 10.33.0. Browser entry in index.html. | tsx 4.23.16 drives the Node tests. Playwright 1.66.1 drives desktop Chrome. Prettier 3.10.3 and matching Three declarations are development dependencies. |
| Render and assets | Three.js 0.187.0 WebGL2, local GLB and WebP maps, procedural jointed traveler, directional shadows, instancing and terrain shaders. | Most meshes are authored primitives. Rigged animation, foot contacts and visual consistency inside buildings need a future art pass. |
| Physics and input | Rapier 0.21.0 WASM, fixed 60 Hz ticks with clamped catch-up, capsule sweeps, collision groups, CCD for small cargo, kinematic doors and deck. Input and player/camera/HUD orchestration live in input.ts, game.ts and main.ts. | The court and valley share the controller. Several modules access Rapier bodies directly. Keep new mass, contact and targeting rules in shared gameplay code. The camera, main loop and drawing remain coupled in main.ts. |
| World | terrain.ts samples the terrain. physics.ts assembles the bodies. hands.ts owns physical pickup, carry, toss and release. valley.ts runs controls, flow, suspension, fruit occupancy and checkpoints. | The wheel follows a bounded scalar flow model. The river supports wading and recovery. Surface deformation, buoyancy and save persistence are future work. |
| Scope | Observatory exposes a local switch-controlled gravity demonstration. | NPCs, player powers and gameplay audio are future production work. Most feedback is visual or textual. |

See [architecture](architecture.md), [technology evaluation](technology-evaluation.md) and [asset manifest](asset-manifest.md). Existing shader and physics techniques use the shipped Three and Rapier APIs. The local browser runner uses [Vite's server API](https://vite.dev/guide/api-javascript.html#createserver).

## Run and reproduce

From the UNBOUND root with desktop Chrome installed:

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm playtest
```

`pnpm playtest` launches a private loopback Vite server on a free port and closes it when done. It runs ten Chrome checks sequentially, saving logs, screenshots and a summary under a fresh ignored `artifacts/playtest/run-*` directory. Launch and engine errors fail the relevant case. If it fails, read the case log and last screenshot before changing code.

For a focused replay, use the regular development server on port 5178 and run `pnpm smoke`, `pnpm valley` or `node test/responsiveness.mjs`. Prompt 03 adds `node test/ridge.mjs`, `node test/bridge.mjs` and `node test/transfer.mjs`. Prompt 04 adds `node test/dialogue.mjs`, `node test/residents.mjs`, `node test/orchard.mjs` and `node test/work.mjs`. Override `UNBOUND_URL` for a different local server and `UNBOUND_EVIDENCE` for a separate artifact directory. Compare matched runs on the same browser, hardware, viewport and route with minimal background load. Keep checked-in evidence separate from generated runs. For the previous revision, use a detached checkout of `77d62a4` and run the current probe against its loopback server.

| Check | Evidence |
| --- | --- |
| Residents | Talk, interrupt by leaving, return, and watch Esme resume her route. Place an orchard crate across Ivo’s route and assert a detour, arrival and an unmoved obstacle. |
| Orchard | Check fruit IDs through carry, rest and repeat delivery. Move the channel obstruction and check Ivo’s separate acknowledgements. |
| Workshop and cart | Load a crate, pull and push, unload, fit and wind the spindle, collect the stores, reset inside and walk back out. |
| Weight Transfer | The ridge test pushes a weighted crate onto the free-play plate, restores its mass and resets. The transfer route starts in the court with heavy pickup rejection, transfer, transport, release and restoration. |
| Crossing | The bridge route tests misalignment, seating, full traversal on both routes, refusal to reset underfoot and safe recovery on the bank. |
| Mill | The transfer route enters via the ford, loads the basket, rides to the lookout, descends, resets and repeats with the two smaller weights. |
| Movement and camera | Court route walks and jumps, drag-looks and acquires pointer lock. It drives into a rear wall and checks body and camera positions. Fixed-step tests cover sprint speed, normalized diagonal input, slopes, step-up, mantle, crouch and moving platform support. |
| Rigid bodies and collision | Court carries, rotates, releases and tosses a crate through real input. Fixtures cover blocked release, wall occlusion, heavy-object rejection, loaded basket, crate stacks, cart pushes and home recovery. |
| Input and responsiveness | Court exercises tab switching, pause/resume, held-key clearing and rapid key presses. The ridge probe times the first observed motion after a real key event. |
| Frame pacing | Three seconds of walking from the ridge, after at least 30 ticks and network idle. Capture median, p95, maximum browser animation-frame intervals and the actual physics ticks. Use these as observations. Profile CPU/GPU and multiple runs before treating timing differences as regressions. |
| Lighting and rendering | Inspect screenshots of the ridge, bridge route, interiors, active controls and pause overlay. The resize probe samples background pixels from the composed frame and checks that the simulation remained frozen. Review material, depth, occlusion, controls and legibility at play size. |
| Environmental reactions | Valley route enters buildings, crosses the ford, lights the workshop, runs the mill, reads the field journal and reaches the roof. It also grounds and resuspends the observatory stones and checks their physical height. Fixtures check isolation of the wheel clutch and deep-water recovery. |
| NPC and power extensions | Add scripted input once implemented. Read public observations such as agent state, target, mass, contact result or actuator position. Require a valid action, a rejected or obstructed action, recovery and interaction with a second system. The existing chamber tests cover the gravity exhibit. |

For rendered changes, open the captures. For feel, play the first ridge descent, turn through a doorway, handle an awkward prop and recover from a missed placement. Note where input, framing or feedback makes the next action hard to infer. Inspect Firefox, WebKit and target devices when changing browser support. Automated headless timing cannot establish subjective feel or device performance. For audio, listen in a real session and check mute, gain, repeated events and timing when a system ships.

## Baseline and repair results

Baseline `77d62a4` compiled, passed 27 physics tests and completed the original court and valley routes. Targeted checks reproduced two shortcomings those routes did not assert. One bounded improvement pass repaired both.

| Observation | Reproduction and baseline | Result after repair |
| --- | --- | --- |
| Paused resize cleared the world | Walk down the ridge, pause and resize from 1056 × 640 to 1024 × 600. The sample outside the dialog contained one background color and the physics tick stayed at 235. | Redraw the frozen scene only when its framebuffer was resized. The sample contained 337 colors and the tick stayed at 233. Resume advanced physics again. |
| Lamp switch preempted the door | At workshop position (32.1, 24) facing the door, E selected the lamp before considering the door. The door remained at slide fraction 0 in the reproduction fixture. | Nearby controls and doors compete on view alignment with occlusion and distance checks. The door reached slide fraction 1 and the lamp stayed off. The browser route also opened the door from the center and toggled the lamp from a second approach. |

[Paused before](evidence/gameplay-quality/baseline-paused-resize.jpg) · [Paused after](evidence/gameplay-quality/fixed-paused-resize.jpg) · [Baseline data](evidence/gameplay-quality/baseline.json) · [After data](evidence/gameplay-quality/fixed.json)

The samples use Chrome 159.0.8154.112 with ANGLE Metal on Apple M1 Pro. Over about three seconds each, 91 animation intervals and 184 simulation ticks were observed in both runs. Median and p95 intervals were 33.3 and 33.4 ms in both. Distance was 10.56 m before and 10.53 m after. The first sampled movement after W was observed after 13.2 ms and 4.3 ms respectively. Those single input samples depend on where the key arrived in the frame. End-to-end latency and any improvement require repeated measurements with a display. The reported pacing describes these headless desktop samples, with other test activity during the baseline. GPU cost, thermal behavior, long sessions and mobile are unmeasured.

The final frozen install, production build and all 28 physics tests passed. The responsiveness, court and extended valley routes exited successfully with no page or console errors. The extended route separately selected the workshop door and lamps, opened the sluice, grounded and resuspended the stones, and reached the 11.015 m observatory roof. The browser suite took about 136 seconds. The production chunk-size and skipped esbuild install-script notices persist. [Browser run summary](evidence/gameplay-quality/summary.json) · [Workshop lighting capture](evidence/gameplay-quality/workshop-lamps.jpg).

## Quality review at the Prompt 02 baseline

| Question | Current assessment |
| --- | --- |
| Does the player control the experience? | Keyboard and mouse drive exploration, camera, carry and mechanisms in running tests. Routes use the same inputs available to a player. |
| Does the world respond consistently? | World and prop state assertions cover doors, slope collisions, object recovery, fruit occupancy, wheel flow, checkpoints and physical stone height. Maintain a failing case for any newly discovered edge case. |
| Are objects simulated? | Rapier impulses and contacts drive the props. Tests verify real positions after tossing, stacking and carrying. Art and material states read the simulation. |
| Do powers affect other systems? | The exhibit changes gravity on three bodies that still collide in the room. Prompt 03 will need a game mechanic that feeds carry eligibility, collision response and platform load from the same effective mass. |
| Is feedback meaningful? | Contextual prompts, contact motion and state-dependent visuals convey changes. Audio feedback and tactile readability remain open. |
| Can the player discover combinations? | Crates stack, a cart can be pushed and a carried berry can settle in the basket. Test new systems with existing props and affordances, including a plausible unintended combination and a recoverable failure. |
| Is movement enjoyable? | Tests verify controllability and collision. A human session should assess pace, turn-in, uphill readability, camera recovery near walls, jump effort and repeatability. |
| Does it feel like a world? | The continuous route, physics and alternate ford support exploration. The mill and exhibit respond to actions. The current slice has limited narrative and little gameplay linking these areas. |

## Recommendation recorded before Prompt 03

Implement one pre-step mass transaction and use the computed mass consistently in the carry gate, impulses and trigger weights. Keep the one active pair, conservation and atomic reset tests from the pack. Add a sensor-driven plate and obstruction-aware kinematic lift, then use browser routes to verify the bridge and mill solutions, failed placement and recovery. Add small depth-aware feedback driven by game events. Keep the desktop checkpoint route as a regression suite. Profile before changing solvers or rendering libraries.

## Prompt 05 checks

With the development server running, use `node test/presentation.mjs` for the ridge comparison, audio activation, pause, mute, jump, carry, transfer and restoration. Use `pnpm valley` for river distance, sluice start/stop and indoor filtering. Both are in `pnpm playtest`. Inspect the two ridge captures alongside presentation.json. The timing sample covers 90 animation intervals after warm-up. The low capture also has reduced motion and mute enabled. Heap values are Chrome estimates, excluding GPU allocations.

Run `pnpm build && node test/local-voice.mjs` separately. This serves dist on loopback, checks Esme's subtitle and watches the real system utterance start and finish when available. With no local voice, it checks text-only fallback. For listening review use headphones, turn through 180 degrees beside the mill, alternate clutch and sluice, and compare identical drops on contrasting surfaces. Check dialogue intelligibility over water. Browser events and analyser samples cannot determine comfort or artistic quality.
