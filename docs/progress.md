# Production ledger · main

The [Impossible Street reboot](impossible-street.md) is the default level. Prompts 00–05 describe the optional Silent Valley and the practice court. The Prompt 02 baseline was 36352c4. See [launch and controls](gameplay-contract.md), [engine boundaries](architecture.md) and [assets](asset-manifest.md).

| Scope | Status | Evidence |
| --- | --- | --- |
| 00 · isolation, locked dependencies, WebGL 2 and local WASM launch | verified | Frozen pnpm install, production build, Chrome production pickup and absent window.court. Original sibling repository left intact. |
| 01 · jointed character, camera, physical court | verified | Chrome screenshots of [spawn](evidence/spawn.png), [carrying through the gate](evidence/carry.png), [jump](evidence/jump.png) and [rear wall](evidence/wall.png). Browser input moved the player and camera. |
| 01 · collision, movement and handling | verified | test/court.test.ts runs the same Game.step as the app. 14 tests passed. Covers sprint and diagonal distance, slide and five-second wall contact, jump and buffer, ramp, stairs, deck ride, ledge mantle, forced crouch, doorway carry, moving release, push, pickup, toss, boulder rejection, occlusion, blocked release, rapid inputs and fall/prop recovery. |
| 01 · input and lifecycle | verified | test/browser.mjs drives Chrome with keyboard and mouse. Drag, capture, Escape unlock, pause/resume, repeated inputs, real tab focus switch, input clearing and court reset passed. No console errors or uncaught exceptions on the final run. |
| 01 · subjective handling and preference tuning | implemented not verified | Sensitivity, FOV, invert and reduced motion available. Awaiting personal review. |
| 02 · continuous level | verified | pnpm valley drove the character through all seven landmark areas and four interiors, across the ford, up the guarded cliff path and onto the 11 m roof. |
| 02 · props and recovery | verified | 13 additional physics tests including harvesting, corner fruit, loaded basket release, cart push, crate stack, log carry, door reversal, deep water, stone recovery and bench reset. |
| 02 · mechanisms | verified | Keyboard playthrough opened the sluice and read the journal. Fixed-step fixtures checked clutch isolation, two-way suspension, lights and the side rail. |
| 02 · development and production | verified | F2 switched levels. H reported the held weight at 21 kg. Production ignored ?court, omitted window.court, served bucket.glb and supported weight pickup. |
| 03 · Weight Transfer | verified | Physical mass and inertia, 30 restore cycles, rejected targets, lost objects, ledge release, independent ridge plate and carry in Chrome. |
| 03 · Broken Crossing | verified | Both routes crossed with keyboard and mouse, including reset. Fixed-step tests also cover an occupied landing. |
| 03 · Mill | verified | 72 kg basket and two 22 kg weights powered separate rides. Verified ascent clearance and descent recovery. |
| 04 · Routines, conversations and journal | verified | Walk-away and return, moving around an obstructing crate, mill readiness and collection of the sketch in Chrome. |
| 04 · Orchard, workshop and freight | verified | Physical harvest and repeat delivery, irrigation, spindle repair, shutter recovery and loaded trolley travel. |
| 04 · Optional spoken lines | implemented not verified | Production Chrome offered no local English voice. Subtitles and pause were verified. |
| 05 · Afternoon, character and graphics tiers | verified | [Normal](evidence/afternoon/afternoon.jpg), [performance](evidence/afternoon/performance.jpg) and [metrics](evidence/afternoon/presentation.json). |
| 05 · Sound and subtitles | verified | Chrome analyser, real input, wheel stop, surface fixtures and Esme production speech events below. |
| 05 · Subjective mix and rig fit across every prop | implemented not verified | Needs human listening and wider animation review. |
| 06 onward | not started | Awaiting player review. |

## Valley verification

With the dev server running, run pnpm valley and pnpm smoke separately. Both use installed Chrome. The valley route starts at the ridge and uses normal keyboard and mouse input in a 1056 × 640 window. Assertions read the detached development snapshot. No teleport or scenario flag writes. Fixed-step unit fixtures separately position the capsule for edge cases.

- [Ridge](evidence/valley-ridge.png), [broken span](evidence/valley-river.png), [orchard](evidence/valley-orchard.png), [square](evidence/valley-village.png), [workshop](evidence/valley-workshop.png)
- [Ford](evidence/valley-ford.png), [mill](evidence/valley-mill.png), [wheel](evidence/valley-wheel.png), [maintenance room](evidence/valley-maintenance.png)
- [Cliff](evidence/valley-cliff.png), [journal](evidence/valley-archive.png), [observatory](evidence/valley-observatory.png), [stone chamber](evidence/valley-inside.png), [overlook](evidence/valley-overlook.png)

Final frozen install succeeded. The production build transformed 25 modules. JavaScript was 5,012.98 kB before gzip and 1,848.30 kB after. Vite flagged the chunk size and pnpm skipped the esbuild install script. Both browser runs completed without console errors.

```text
pnpm test
ℹ tests 27
ℹ pass 27
ℹ fail 0
pnpm valley
E  Open · Orchard
E  Open · Workshop
E  Open sluice
E  Open · Mill
E  Read field journal
E  Open · Observatory
overlook {
  x: 3.0118865966796875,
  y: 11.014919853210449,
  z: -40.995853424072266
}
pnpm smoke
Browser checks passed
```

The ford is the intended crossing. Deeper water recovers to a checkpoint. The wheel has a fixed collision envelope with a simulated shaft and blade animation. The cage is scenery pending Prompt 03. Loose river debris, chimes, distant canopy fruit and cart wheels are decorative. Checkpoints and journal state last for the current session. Desktop Chrome was tested. Safari, touch, long sessions and subjective handling remain unverified.

Independent checks reproduced under-counted corner fruit, release blocked by a berry and displaced stones escaping the chamber effect. Basket-local bounds, per-part clearance and bench recovery are covered by regression tests.

## Earlier court checks · c0ed820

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

The pre-Prompt 03 decision and measurements are in [the technology evaluation](technology-evaluation.md). The Effekseer prototype lives on its own branch.

## Grounded Silent Valley art pass

The chosen direction is grounded and atmospheric, with weathered materials and natural proportions. The ridge-to-bridge route is the reference slice. It uses a muted palette, a cloudy sky, receding mountain ridges, irregular pine boughs, a gravel track, aged bridge timber, rippling water and a more naturally proportioned traveler. The traveler still uses procedural joints and gait. Terrain height, collisions, interactions and the camera controller retain their existing gameplay values.

[Original ridge](evidence/valley-ridge.png) · [Updated ridge](evidence/grounded-valley/ridge.jpg) · [Updated bridge](evidence/grounded-valley/broken-span.jpg)

The valley uses ACES tone mapping, one directional shadow light and hemisphere fill. The eight local color and normal maps add 321 kB of encoded assets. Near grass has instanced blade geometry and the river animation affects visual normals only. Buildings retain their existing meshes and art. This slice establishes material and lighting direction. A full character rig, animation clips and an interior art pass remain future work.

Production build and 27 physics tests passed. The full Chrome valley route completed through the observatory roof. The route now approaches the workshop door from the west side to avoid selecting the light switch. A separate Chrome check captured the ridge and bridge, loaded all eight maps and passed pause/resume at 1024 × 600. Firefox and Playwright WebKit passed startup and movement checks. Mobile hardware and frame-rate impact are unmeasured.

## Gameplay quality pipeline before Prompt 03

The [audit and playtest workflow](gameplay-quality.md) records the Prompt 00–02.5 baseline, project skill selection, before/after evidence and limits. One repair pass kept the viewport visible on paused resize and resolved the workshop door and lamp target by view alignment. The final build passed 28 physics tests and all three Chrome routes in `pnpm playtest`. The loopback runner stores separate screenshots, metrics and logs under `artifacts/playtest`.

## Prompt 03 · Weight Transfer verification

Gameplay revision `da1e46d`. [Controls and route guide](gameplay-contract.md#weight-transfer) · [Implementation](architecture.md#prompt-03--weight-transfer).

- `pnpm test` passed 46/46. `pnpm build` passed with the existing large bundle warning (1,860.58 kB gzip JS). A Chrome production preview opened the valley even with `?court`, walked downhill to the crossing and paused. The development snapshot was absent.
- On macOS arm64 with Chrome 159 at 1056 × 640, the five-route pipeline in `artifacts/playtest/run-GrnoNc` passed responsiveness, court, bridge, transfer and valley. The walk sampled 172 frame intervals with 16.7 ms median, 16.8 ms p95 and a 166.7 ms maximum. This short run does not establish sustained frame rate.
- The new sixth route ran separately with `node test/ridge.mjs`. [Pushing a 72 kg crate](evidence/weight-transfer/ridge-load.jpg) depressed the ridge plate. R restored 12 kg and disengaged it. B returned the crate. The regression suite verifies a local B reset leaves unrelated transfers intact.
- [Beam alignment](evidence/weight-transfer/bridge-beam-ready.jpg), [walk across the seated beam](evidence/weight-transfer/bridge-beam-crossing.jpg) and [crossing on three blocks](evidence/weight-transfer/bridge-stone-crossing.jpg) used normal inputs from spawn. Misalignment, reset while standing on the crossing and recovery from the bank were checked. A separate fixture put a crate in the landing path and verified that placement only succeeded after removal.
- The review found the rising lift could pass through a rider under the adjacent deck. After adding a capsule sweep, `node test/transfer.mjs` repeated both solutions in `artifacts/playtest/final03`. The [basket transfer](evidence/weight-transfer/mill-stone-preview.jpg) loaded 72 kg. The lift [paused at 2.38 m](evidence/weight-transfer/lift-clearance.jpg), with the rider supported at 2.397 m. Stepping inward resumed travel. After descent and reset, one 22 kg weight left the plate inactive and two supplied 44 kg. Both runs reached the [4.5 m lookout](evidence/weight-transfer/weights-lookout.jpg) and returned to ground.
- Limitations include one active pair, single-collider transfers, authored seats and a controlled lift. No new mobile or cross-browser testing, audio listening test or persistence. Subjective comfort, challenge and appearance still need player review. Prompt 04 remains untouched.

## Prompt 04 · Living valley verification

[Meet the residents and try the jobs](gameplay-contract.md#meet-the-valley) · [Simulation boundaries](architecture.md#prompt-04--people-and-work)

The integrated [ten-route run](evidence/living-valley/summary.json) passed in Chrome 159 on macOS arm64 at 1056 × 640. After review fixes, the dialogue, residents, orchard, work, transfer and valley routes were run again individually and passed. The [short frame sample](evidence/living-valley/responsiveness.json) recorded 173 intervals, median and p95 of 16.7 ms, with one frame at 149.9 ms. This is a short desktop observation only.

- [Esme](evidence/living-valley/esme-first.jpg) paused for E, ignored a repeated tap, resumed on departure and offered a different line on return. The player reached the [journal](evidence/living-valley/valley-sketch.png), hid and reopened it, then visited the observatory roof.
- Ivo [stopped for a crate](evidence/living-valley/ivo-obstacle.jpg) and [arrived at his bench](evidence/living-valley/ivo-detour.jpg) with one detour. The crate remained in place. He acknowledged [fruit delivery](evidence/living-valley/orchard-ivo-delivery.jpg) and [restored irrigation](evidence/living-valley/orchard-ivo-water.jpg). Lifting and returning the same fruit earned no additional credit.
- The [loaded cart](evidence/living-valley/work-pull.jpg) travelled from Z 38 to 41.67 m before push and unload. The [aligned spindle](evidence/living-valley/work-aligned.jpg) drove a 1.83 m shutter. Both materials passed fixed-step tests. Chrome used brass. The player retrieved the crate and [walked out after a refused reset](evidence/living-valley/work-safe-exit.jpg).
- [Mara acknowledged the loaded plate](evidence/living-valley/mara-ready.jpg). Both lift solutions remained playable. Fixed-step checks covered withdrawal of a stale readiness line, visible versus occluded weight transfers, and distinct responses to collecting the sketch and seeing the stones.
- Independent review reproduced three issues. Direct face aim now wins over the sluice, the player cannot walk through a stationary speaker in the tested approach, and recovery cannot close the storeroom around the player. A further browser replay exposed a spindle respawning above the player and rolling into the shutter. Reset now asks the player to step clear.
- Final checks at `ac19619` passed 62/62 tests and the production build. The JS chunk warning remains at 1,871.55 kB gzip. A production Chrome preview opened the valley with no development snapshot, displayed Esme’s subtitle and hid it on pause. No local English voice was available in that run. No listening, mobile, cross-browser or endurance tests were performed for this phase.

Residents use finite work circuits with obstacle avoidance. Their hand tools are visual accessories, while player cargo, fitted spindles and mechanisms have physical state. Delivery credit and discoveries last until reload.

## Prompt 05 · Afternoon verification

- Production build passed at a1fd305 with the existing large chunk warning at 1,878.15 kB gzip. All 68 tests passed. A reviewer reproduced identical impacts for the same wood parcel falling on grass and stone. The fixed test now preserves wood resonance and distinguishes the two receiving materials.
- Chrome 159 on Apple M1 Pro Metal at 1056 × 640 gave 60 fps in both short stationary ridge samples. Normal submitted 403 calls and 450,550 triangles. Performance submitted 186 calls and 266,978 triangles. Reported JS heap was approximately 49 and 47 MB. This does not establish sustained device performance.
- The presentation, browser, dialogue and valley routes passed with real controls. The analyser showed nonzero output after input and silence during pause and mute. The [court transfer](evidence/afternoon/carrying.jpg) recorded one pickup, one drop and one impact. After restore, the tether gain and live one-shot count reached zero.
- The river node gain fell from 0.08933 near the crossing to 0.02030 on the orchard approach. The [wheel](evidence/afternoon/wheel.jpg) gain fell from 0.01650 to zero after closing the sluice. The route reopened it, entered the [mill](evidence/afternoon/maintenance.jpg), visited the [stone chamber](evidence/afternoon/inside.jpg) and reached the roof. The [workshop](evidence/afternoon/workshop-lamps.jpg) lights follow its switch.
- Production initially chose a novelty voice that Chrome interrupted at caption expiry. After shortening lines and selecting ordinary system voices, the production check saw local start and end events for [Esme's matching caption](evidence/afternoon/esme-first.jpg) at volume 0.5776. The dialogue route passed again after this change. Other voices and operating systems may vary. No human listening test, mobile, cross-browser or endurance pass. The other browser routes were tested before the final speech edit. The entire eleven-route suite was not rerun.
- The existing sluice spill and sheltered journal alcove provide the falling-water and enclosed-space cues. There is no new waterfall or cave level. Acoustic occlusion uses location, not geometry tracing. Procedural hands cannot reach every large piece and feet can intersect steep slopes. Prompt 06 remains unstarted.

## The Impossible Street reboot

The street is the active prototype. See the [controls, reuse audit and playtest report](impossible-street.md). The previous sequence stops at Prompt 05.
