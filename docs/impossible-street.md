# The Impossible Street

UNBOUND's current prototype is a 42 × 38 m neighbourhood built to test what players do with Vector Override. The Silent Valley remains playable through the pause menu or `?valley`. The original production sequence is paused.

## Play

From the UNBOUND directory, run `pnpm install --frozen-lockfile` and `pnpm dev --host 127.0.0.1 --port 5178 --strictPort`. Open <http://127.0.0.1:5178/> on a desktop with WebGL 2 and a keyboard and mouse.

| Input | Action |
| --- | --- |
| WASD, Shift, Space | Move, sprint and jump |
| Click or G | Grab a visible object or release it |
| Mouse look, wheel or brackets | Move a grabbed object through space and change its distance |
| X, Z | Yaw or tilt what you are manipulating |
| Right-click or T | Throw the grabbed object |
| Q | Capture a moving object's motion |
| F, Shift + F | Redirect into your target or launch yourself forward and up |
| E | Carry or set down lighter cargo, operate the service lift, release the cart brake early or inspect the rooftop compass |
| R, B, Esc | Release active holds, reset the playground or pause |

The first click also requests mouse capture. Drag to look in Settings offers an alternative. The crate in front of you works immediately. The cart brake releases around five seconds after your first movement or grab. Watch the cart, move alongside its lane and press Q while it rolls. Try spending that charge on the drum, or aim toward the café from a few metres back and press Shift + F. The café also has an eastern staircase and a service lift near its front corner. Jump across the gap from the top of the lift.

The mint crates marked A–C go onto the raised loading deck. The ramp allows normal carry. The same parcels can be lifted over the edge and set down with Vector Override. The delivery count tracks settled cargo and falls if it is removed. The test yard has a constrained pendulum and loose stacks. Pull the bottom crate away, or supply a new moving body and see what it knocks over. B resets all stations at once without reloading the page.

## Reuse audit

| System | Street implementation |
| --- | --- |
| Three.js and assets | Keep the renderer, lighting and paused-frame redraw, transform interpolation, contact shadows and procedural character rig. New geometry lives under `src/street`. Legacy GLTFLoader and valley materials stay with the valley. |
| Rapier, collision and camera | One 60 Hz world per session. Keep collision groups, CCD, capsule movement, collision-corrected shoulder camera and shared scene queries. The street changes acceleration, braking, sprint speed and jump height locally. |
| Interactions and input | Keep Hands for short-range physical carry and the existing aim sweep as an assist. The street binds mouse, wheel and keyboard through Input. Shift + F records its modifier on the input edge. |
| Residents and audio | Reuse the valley's bounded routine pattern and the shared procedural modelling utility. The street has its own patrols and perception cues. Reuse the gesture-gated mixer, impact sampler and footfall timing across modes. |
| Skills and tools | Project router, physics-tuning, game-feel, camera-systems, input-systems, audio-design and web-game-playtest. Use Node and Playwright against the actual app, with observations read from the detached development state. |

## Simulation

- Vector Override applies transient linear and angular impulses at fixed ticks. A damped target compensates for gravity while the body remains dynamic. Hits on a movable part can target its parent body. Hard scenery still occludes targeting. The far reach is 18 m, the body speed limit is 22 m/s and the angular velocity limit is 12 rad/s. [Rapier force and impulse API](https://rapier.rs/docs/user_guides/javascript/rigid_body_forces_and_impulses/)
- Capture credits speed × √mass × 2.8 up to a 100-unit bank. It cancels most linear speed, damps spin and holds the body around 2.4 seconds. An 0.85 m/s minimum and per-prop cooldown prevent stationary and repeated capture. The cart brake re-engages after a successful stop. Charge is an abstract gameplay resource. Redirection spends it on a capped impulse or adds velocity to the existing capsule motor. Wall, ceiling and landing checks stay in the normal controller. [Rapier character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/)
- The cart has physical chassis and load colliders with raycast suspension. The brake release only starts the encounter. Prop contacts, displacement, captured state and resting location determine outcomes. The lift carries the player on one supported kinematic deck. Its requested step is swept against geometry, nearby cargo and rider clearance. The pendulum is a dynamic prop constrained by a rope joint. [Rapier controllers](https://rapier.rs/docs/user_guides/javascript/character_controller/) · [Rapier joints](https://rapier.rs/docs/user_guides/javascript/joints/)
- Three residents cycle work and travel. Directional look and gesture states follow nearby impacts, visible suspended bodies, obstructions, delivery or a powered leap. They use short-range perception and local avoidance. They have no rigid-body injury simulation.
- The session records unique manipulated IDs, donor and receiver pairings, peak height and physically resolved situations. B creates a fresh physics world using the authored spawn configuration, rebinds existing visual nodes, clears transient sounds and resets session state. There are no persistence or network dependencies.

## Browser verification

Run `pnpm street` against the development server. It drives Chrome through keyboard and mouse input and saves screenshots and a JSON report to artifacts/playtest. The automated route uses the drag-to-look option. A separate production smoke test used the default first-click grab, reset the playground and opened the valley from the pause menu. The production page has no diagnostic snapshot.

| Requested check | Observed on Chrome 159, Apple M1 Pro |
| --- | --- |
| 1. Lift, rotate, reposition and release | The crate centre reached 2.28 m, moved sideways by 0.82 m, yawed approximately 30 degrees and then fell back to the road. |
| 2. Throw into another prop | The thrown crate made the steel drum move about 0.21 m down the lane at the first displacement check. |
| 3. Capture actual motion | The rolling cart slowed from 2.89 to 0.38 m/s. The bank reached 81 units. Capturing again immediately left the bank unchanged. Capturing a stationary crate gave zero. |
| 4. Redirect into an object | The drum moved at 10.19 m/s after the transfer. The charge bank was empty. |
| 5–6. Launch and take distinct roof routes | Powered leap peaked at 6.39 m and landed on the café. The stair route reached the same roof with no charge. A third route rode the service lift and jumped from its deck. |
| 7. Resolve the cart twice | Captured and braked it, then on a fresh run moved it out of the lane without capture. The unattended run produced impacts and scattered the goods. |
| 8. Chain reaction | Pulling the bottom crate sent the top crate from 1.74 m to 3.10 m through the middle crate. |
| 9. Resident reaction | The site worker switched to watching near the moving stack. |
| 10. Reset | Tested fresh spawn and restored charge, encounter flags and object IDs. Twenty grab/reset cycles on a separate run stayed in the same document with 23 props, 26 bodies and 88 colliders. |
| Delivery | Two remote placements and one ordinary carry settled the three marked crates onto the deck. |

Build and 68 fixed-step tests passed. The existing bundle-size advisory remains at approximately 1.90 MB gzip for the JS chunk. Chrome's legacy practice court and full valley journey also passed, and the production speech probe confirmed Esme's subtitle still matched local speech.

## Limits and evaluation

The strongest tested sequence connects movement, one transferable resource and the same physical props. The cart can become a traversal resource or be moved away without building charge. The stack can be pulled apart while the player remains in control. Whether those interactions hold up after repeated open-ended play needs human sessions.

The street uses temporary collision proxies and desktop controls. The service lift is the supported rideable actuator. Arbitrary manipulated props receive ordinary collisions and can act as steps, but coordinated player travel on a tumbling prop has no dedicated support. Rooftop routes using improvised stacks and deliveries by throwing have yet to be verified. NPC reactions use local rays and authored patrols. There is no general navigation or physical knockback for residents. Audio playback was exercised in Chrome. Human listening, accessibility beyond desktop keyboard and mouse, and performance on other devices remain untested.
