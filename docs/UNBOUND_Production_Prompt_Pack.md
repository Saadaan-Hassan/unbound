# UNBOUND — A World Without Fixed Laws
## Production prompt pack for T3 Code / agentic coding models

**Creative direction:** a third-person, physically interactive supernatural adventure in a believable world. Browser-first desktop prototype, expandable to touch devices. This is a proposed original game, not a clone of an existing title.

**How to use this pack:** Copy this file into the repository (for example, `docs/UNBOUND_Production_Prompt_Pack.md`). Give the agent Prompt 00 and ask it to work through ONE numbered prompt at a time. Do not paste every prompt as a single implementation request. A working, testable build is the gate into the next stage. The estimates and numeric defaults below are tuning hypotheses, not proven balance or benchmarks.

If previous attempts produced dashboards or abstract management games, retain that work separately; do not allow it to dictate the new game. Do not ask an agent to claim that an attractive scene is a finished game.

## Production map

| Phase | Prompt | Deliverable |
| --- | --- | --- |
| Core | 00 | Repo audit, project charter, game running |
| Core | 01 | Character, camera, physics test court |
| Core | 02 | Continuous handcrafted valley and actual interactable objects |
| Core | 03 | Weight Transfer, bridge and counterweight encounters |
| Core | 04 | Living village, NPCs, work and emergent interactions |
| Core | 05 | Responsive lighting, rendering, audio, voice and visual identity |
| Expansion A | 06 | Water, wind, buoyancy, fire and temperature systems |
| Expansion A | 07 | Gravity fields, aerial traversal, elemental combinations |
| Expansion B | 08 | Time bubbles, rewind, temporal echoes |
| Expansion B | 09 | Matter and spatial anomalies |
| Adventure | 10 | Seven connected scenario recipes and exploration progression |
| Release | 11 | Replay, challenge sharing and touch support |
| Every phase | 12 | QA, balancing, optimization, independent agent critique |

**First release candidate:** prompts 00–05 only, with the opening scenario from 03. Be ambitious about the quality of those systems, not the number of half-working features. Then expand. Prompts 06–09 may be individually selected once the core build is solid. Prompt 10 includes later scenarios; only implement ones whose powers exist.

---

# PROMPT 00 — Establish the project contract, audit and implementation workflow

Act as the technical director and lead gameplay engineer of UNBOUND. Read this entire document and the repository's existing instructions before starting. Our prior attempts made a superficial simulation or UI. That is not acceptable for this game.

## Product contract

UNBOUND is an original, third-person 3D supernatural adventure. Players inhabit and physically manipulate a real spatial world. They control a character with momentum, collisions, animation, a camera, and meaningful physical actions. The player can carry objects, do practical jobs, discover anomalies, and combine powers. The environment responds to actions through simulation rules, not just UI changes.

The central fantasy: **a familiar place has unfamiliar laws; the player learns these laws through hands-on experimentation.**

No city management dashboard, hex-grid interface, turn advancement, list-of-choices simulator, static scene, or fake interactivity. A minimap and brief context prompts may help navigation, but the 3D world is the primary interface.

## Repository audit and technology decision

1. Inspect files, package manager, lockfile, current engine, build scripts, browser console, existing tests, git state, and previous game implementation.
2. Preserve uncommitted user work. Do not erase old prototypes. If incompatible, isolate UNBOUND in a new branch or directory; make the least disruptive change.
3. Prefer a working existing Three.js + Rapier implementation over a rewrite. If truly greenfield, choose TypeScript + Vite + Babylon.js and Havok Physics V2, or Three.js + Rapier if you have a compelling technical reason. Choose ONE renderer and ONE physics engine. Do not install competing engines for the same build.
4. Check current official documentation and the installed package typings before invoking specific APIs. Pin compatible dependencies in the lockfile. Do not invent library features. Bundle WASM and assets locally for release rather than relying on experimental CDNs. Verify the selected engine works in the intended browser, including the user's Apple Silicon Mac if available; don't assume hardware.
5. Use a WebGL2-compatible baseline; enhanced WebGPU optional, not required for the initial release. If a real desktop engine is later chosen, document deployment costs and web export constraints before switching.
6. Add or update a short repository instruction file (respect existing AGENTS.md) and docs/architecture.md, docs/gameplay-contract.md, docs/progress.md, docs/asset-manifest.md. Record choices and do not duplicate conflicting instructions.
7. Start the app, verify a real 3D scene renders, and give the user the real run command and local URL. If graphics support is unavailable in your execution environment, state that and provide repeatable smoke-test instructions instead of pretending to see the game.

## Agent execution contract

For each prompt: inspect -> plan briefly -> implement real functionality -> run checks -> play/inspect when possible -> fix -> report. Do not stop after planning unless blocked. Retain a working build between phases.

Maintain a feature ledger: status = not started / implemented not verified / verified / blocked, with exact evidence. A button, shader, mock or TODO is not implementation. Instrument gameplay state in dev builds so browser tests can verify real world state, not just DOM labels. Make test hooks read-only unless explicitly test-only; real implementation must be used by tests. Record actual command outputs, screenshots/traces if possible, known limitations and changed paths. Never claim tests that did not run.

If multiple agents are available, use independent worktrees/branches for bounded tasks: gameplay/physics, environment/asset pipeline, audio, and QA. Agree on shared typed interfaces and ownership first. Do not allow concurrent agents to edit the same core files. The integrator reviews diffs and verifies interactions; a critic independently runs the build. A separate QA model does not fix bugs before documenting them. If no subagent infrastructure exists, work sequentially.

## Architecture boundaries

- Application/bootstrap; engine adapter; fixed-step simulation; input; character controller; interactions; ability system; environmental systems; NPCs; scene and asset loading; world entities; audio; rendering/VFX; save state; minimal HUD; dev tools; tests.
- Use stable entity IDs, metres as world units, seconds as time units, consistent coordinate system, explicit physics layers and collision masks.
- Shared interfaces: Interactable, PhysicsEntity, AbilityTarget, AbilityContext, EnvironmentalVolume, WorldEvent, EncounterState, SaveState. Use small typed components/services rather than deep inheritance or premature ECS.
- Gameplay state owns outcomes. A renderer, animation, audio event or dialogue line must never silently set a puzzle to solved.
- Fixed simulation step initially 1/60 s; clamp large frame deltas and limit catch-up steps to prevent a spiral of death. Interpolate transforms for visual smoothness. Pause when tab hidden; safely clear input on focus loss.
- Save stable state and versioned config, not engine handles or transient visual objects. Use tolerances for physical tests. Never promise bit-identical cross-platform rigid-body replays without testing.
- Use a central input mapping action -> input. Initial desktop: WASD move, mouse look, Space jump, Shift sprint, C crouch, E interact/carry/drop, RMB aim, LMB context action or toss held object, Q mark source, F confirm ability at target, R reset/cancel active power, 1–4 power slots, Esc pause/release pointer. Do not bind conflicting actions. Show context-specific labels, not an entire keyboard schematic permanently.

**Exit gate:** actual scene boot, no recurring console errors, dependencies locked, app restart documented, preserved previous work, progress ledger initialized. Then stop and allow the user to play before continuing to Prompt 01.

---

# PROMPT 01 — Character, camera and the physical playground

Implement and test a third-person character controller before building the open-world content. Read the shared project contract. Do not create a dashboard. I must control a real moving character in 3D.

## Test court

Construct a compact 30 x 30 metre outdoor courtyard with grass, stone paving, a ramp, a staircase, a wall, a low ledge, a narrow doorway, a small moving platform, a shallow pool outline and several rigid-body crates. Include a neutral sky, sunlight and ground shadow. Use it as a permanent developer test area accessible through a dev-only shortcut; normal players start in the valley later.

## Locomotion and animation

Use a capsule-type collision representation separate from the skinned visual model. Use the physics engine's character controller or collision sweep mechanism, not direct position updates that bypass collision. A kinematic controller needs explicit gravity/vertical velocity, grounding, slope/step handling, and intended motion computation. A dynamic controller needs stable upright constraints. Choose one.

Initial tuning defaults: walking 3.5 m/s, sprint 6.5 m/s, gravity ~9.8 m/s², jump vertical velocity ~5–6 m/s, step height about 0.30 m, max walkable slope about 45 degrees, small coyote/buffer windows about 0.1 s. Tune empirically. Smooth acceleration/deceleration. Normalize diagonal inputs. Camera-relative movement. Distinguish walking, running, airborne, falling, landing, crouch and carrying. Sprint can't persist under low ceiling or after losing focus.

Implement aim and direction independently when needed. Use a real skinned character if licensed asset is available, otherwise an original procedural jointed humanoid with clearly visible head, limbs and gait. A capsule alone is acceptable in the engineering court but not the release candidate. Use glTF clips and blending for idle/walk/run/jump/land/carry, or procedural animation with legs and arms. Feet should track movement speed; avoid obvious skating. Make sure animation displacement doesn't move the collider twice.

Jump, land on steps, move along slopes, collide and slide along walls. Add a bounded mantle only for tagged ledges after front/downward clearance queries. Never teleport through walls to mantle. Fail safely if blocked.

## Camera and game feel

Third-person orbit/shoulder camera: pivot near shoulders, adjustable yaw/pitch, target distance ~4 m, FOV ~60–70 degrees. Use a sphere/shape cast (or validated equivalent) from pivot toward desired camera position to prevent obstruction; ease back out more slowly. Clamp vertical pitch. Handle pointer lock only after a user click, fallback drag-look if denied; unlock on Esc. Camera is never a free-moving editor camera. Character remains visible near obstacles. Provide sensitivity, FOV, inverted Y options, reduced motion, and disable unnecessary camera shake.

## Physical object interactions

Ray/shape query from view and distance check from character. Interact within about 2.5–3 m, line of sight required. Show one concise contextual prompt on valid hover/aim. Designated objects have stable IDs, material, collision shape, mass range, carryability, current state. E picks up / releases a valid item. Carry uses a bounded spring/damped target or safe kinematic hold mode with sweep; don't constantly teleport a colliding dynamic body into walls. Disable collisions with player only while held if necessary, restore safely on drop. Respect capacity. Drop only in free space, or retain the object and tell player why. A toss is a capped game impulse. Rotate/place held object with secondary inputs (document in contextual guide). Heavy objects resist carrying until altered. Objects react to collisions, not just decorative meshes.

Use convex/primitive colliders for moving objects; simplify fixed terrain colliders. Reserve CCD for objects likely to tunnel. Wake sleeping body after changing physics properties. No negative/zero mass; limit angular velocity, extreme forces and out-of-bounds motion. Lost essential props respawn at their home anchor.

## Acceptance tests

- WASD moves character and camera follows; diagonal speed does not exceed straight speed.
- Walk against a wall for 5 seconds without penetrating it; jump lands and slopes do not trigger endless upward motion.
- Walk on a moving platform, move through doorway, approach camera obstruction; verify controller and camera do not pass through it.
- Carry crate, walk through doorway, release it, push it, pick it up again. Heavy boulder can't be carried at baseline.
- Pause/resume, release pointer, switch tabs, rapid inputs, recover from falling below level; input state is cleared and world is recoverable.
- Record actual test video or screenshots/trace if browser graphics available and list what was not tested.

Stop with a functional, playable test court and a simple in-game controls overlay. Do not spend the phase on procedural islands or AI-generated dialogue.

---

# PROMPT 02 — Build the valley as a real continuous 3D level

Build a small, handcrafted valley using the existing character and physics. This is NOT a world-generation technology demo. The level must contain memorable landmarks, traversable routes, enterable places, objects and reasons to investigate.

## Map: The Silent Valley (proposed ~140 x 100 m)

Use metres; north = positive Z in level coordinates (adapt if engine convention differs). Spawn on a grassy ridge at (0, -38). River east-west through z=0. Terrain heights ~0–18 m: gentle near village; steeper around ridge. Keep external bounds natural with cliffs/forest/return slopes. Design a sensible water crossing route even if bridge broken. No invisible arbitrary barriers across walkable areas.

Landmarks:
- South ridge, spawn (0,-38): look down into valley; abandoned cart + stone weight bench; first view of river, glowing hill tower beyond.
- Orchard (-35,-22): planted rows, small shed with door, harvestable fruit model, logs, sacks, sandbox workbench.
- Village (32,-22): 3 distinct buildings, one fully enterable workshop, one home courtyard, a small square, lamp posts, well, wind chimes. Actual doors with hinges/controlled animation and collisions, usable switch.
- Broken bridge (0,0): two banks with obvious support slots, floating debris, alternate shallow ford around (42,0). Keep river width ~5–8 m and place logs nearby.
- Watermill (-26,16): platform, counterweight cage, gears and wheel, lever, sluice channel, accessible maintenance room. Wheel state follows actual water flow and mechanical engagement, not proximity.
- North cliff path (22,25): walkable route with optional shortcut ledges. Offer a safe way back. A small alcove contains a collectible journal.
- Observatory (0,43) on a plateau, visible landmark: real stairs/door/shaft; one anomaly with suspended rocks. Stage 1 uses safe local gravity demonstration and a rewarding vantage point, not an impossible placeholder gate.

Place sight lines toward the next interesting location. Guide with environmental composition (light, paths, motion, sound), not constant arrows. Use a compact landmark map optional, not a mandatory menu. Enterable spaces must have continuous indoor/outdoor interaction or an honest scene loading transition.

## Visual asset pipeline

Use a unified stylised-realistic art direction: muted emerald, moss, warm stone, pale timber, rusty metal; anomalous regions use restrained silver-violet iridescence. Ground textures blend by slope/height; vary rocks/trees naturally with instances. Use original procedural geometry for props where plausible; for stronger presentation import licensed GLB models and PBR textures. Use the asset manifest with title, source URL, author, license, local path and modification notes. Do not use screenshots as fake 3D backgrounds, copy specific games' models/levels, hotlink random assets, or add copyrighted music.

If assets cannot be fetched, create honest procedural stand-ins and mark them. Add LOD/instancing for repeated static meshes, keep moving physics bodies limited to meaningful props, separate render/collision geometry, frustum culling. Baked textures and normals for detail. Avoid millions of individually simulated grass blades. Use glTF compression only after testing decoder/runtime support.

## Explore and do things

A player should interact physically with at least 12 props, not a list of buttons: doors, crates, basket, logs, fruit, wheel, lever, weights, ramp, lantern, cart, journal. Mark functional objects through subtle affordance (handle, glint, hover outline) not identical floating UI markers. Interactable doors don't trap the player. Player can gather a berry into a basket via pickup, carry a log, stack objects, move a lever, open door, traverse the river route and enter the observation area.

Spawn point resets safely; scientific playground actions should be reversible. Add checkpoint anchors and a small reset-prop interaction, not game-over screens for mundane falls.

## Gate

Walk the whole continuous level, including at least one actual interior, crossing option, slopes, and guardrails. Test by moving the character rather than orbiting a debug camera. Capture views of spawn, village, river, mill and observatory. Show functional prop readings in dev HUD; don't substitute screenshots for testing. Do not build more world size until the first valley has activities.

---

# PROMPT 03 — Weight Transfer: a powerful general-purpose mechanic

Implement the reusable supernatural ability and two complete encounters. It must change physical behaviour in free play, not only play a scripted animation near a quest location.

## Rules

Each transferable single-body prop has base gameplay mass (kg-like units), current mass, minimum mass, maximum mass, carry threshold, collision shape, original physics attributes, ownership state and stable ID. This is fictional game weight, represented by effective inertial mass and normal gravitational acceleration, not scientifically accurate conservation of energy. For compound bodies, either implement correct aggregate mass/inertia updates or explicitly exclude them from this first implementation.

Default: donor 80 units (boulder), recipient 12 units (iron crate), transfer up to 60 units in a single operation, minimum 5, cap 150, carry threshold 25. Compute transfer = min(requested, donorCurrent-minimum, recipientMaximum-current). Refuse same-object or invalid pairs, occluded targets, non-movable bodies, or distance greater than ~12 m. Preserve the sum of masses in the pair. One active pair initially. On reset restore both base masses. If a prop is destroyed, unloaded or respawned, restore pair state atomically and clear selection. Avoid performing mass changes during active solver step. Apply through supported engine mass properties and update inertia consistently. Wake body, preserve bounded velocity rather than accidentally adding energy, cap carry impulses and use safe placement.

Q marks source while aiming; F selects aimed recipient; R cancels/restores; E carry/drop if within range; character still has direct movement. Reticle shows donor and receiver preview with approximate direction and weight changes; use clear thin tether and color/icon cues. Don't make the whole scene neon.

## General gameplay interactions

- Lighten a boulder, carry it across courtyard, drop it, restore weight; it is heavy again.
- Transfer weight from stone to crate, push crate onto a calibrated platform; it depresses, triggering a gear or gate.
- Move a counterweight to change an elevator's motion. Real stable hinge/prismatic mechanism or controlled kinematic actuator whose target is derived from measured game weights on sensors; do not pretend the kinematic motion is scientific rigid-body mechanics.
- Stack/carry lightened objects, rearrange them and recover essential objects if thrown out of bounds.

All mechanisms use shared physical trigger rules. Pressure plate checks bodies in sensor volume and sum of current gameplay weights (not just count), with debounce and hysteresis to prevent flicker. Kinematic moving platform collides and safely carries the player. A lever uses explicit state and correct collider positions. Avoid crush/trap conditions; retract/back off if obstructed.

## Encounter 1: The Broken Crossing

Start south of the river with a 6 m gap, fallen beam ~7 m, heavy boulder, small weight receiver, and visible bridge supports. Player can walk through shallow ford as alternative exploration route, so bridge isn't a single hard gate.

Solution 1: transfer beam weight to a receiver, carry and orient it toward both supports; snap only when within tolerant position/rotation and unobstructed; bridge collider becomes active, then restore weight safely. Player physically walks across.
Solution 2: move multiple lightened stone stepping blocks into designated shallow support zones, using safe placement and actual walkable colliders. Player can traverse without completing the beam route.
Optional: player takes the ford; the incomplete bridge remains visibly broken. Do not award bridge repair for simply reaching opposite side.

Do not require ten minutes of precise rotation. Give a preview, audible snap, short movement animation and consistent physical result. Essential pieces have local reset.

## Encounter 2: The Mill's Impossible Counterweight

In the mill maintenance room is a pressure platform linked to a lift. An iron basket starts too light to activate it. The player selects a heavy rock, transfers weight to basket, physically positions basket, then observes lift moving. Alternate solution: combine heavier available props on same plate within its capacity. Lift unlocks a lookout platform and small discovery. Add a second plate in the free-play area to verify the ability isn't special-cased to the mill.

## Tests

Assert:
- Baseline donor is not carryable; post transfer is carryable; total mass stays constant; recipient crosses plate threshold.
- Repeated Q/F/R cycles don't accumulate mass; same-target, unreachable, held-object and invalid pair actions are rejected or safely handled.
- Release on ledge; reset both bodies; collisions continue correctly; no NaN or infinite velocity.
- Each bridge route and both mill solutions can be achieved by normal inputs; reset restores initial state.
- Moving platform does not trap player, and lost objects can be retrieved.

Deliver a playable vertical slice with ordinary input, not a debug key that sets completed=true.

---

# PROMPT 04 — A living world: inhabitants, conversations, physical work and discoveries

Add inhabitants and everyday gameplay after the physical core. The world should feel like it exists without the player. Do not build a social network, relationship dashboard or an unbounded LLM conversation system.

## Characters

Create three original NPCs with clear personalities, silhouettes, animation, schedules and actual needs that manifest in the environment:

- Mara, a millwright: practical, curious about strange weight. Alternates inspecting mill, moving between workbench and courtyard, resting by well. Can demonstrate lever movement and react to working lift.
- Ivo, a gardener: patient, notices soil and water. Tends orchard, carries a small basket, checks irrigation. Reacts to blocked channel, objects blocking routes, and restored water.
- Esme, an observer: quiet, poetic but concise. Uses a telescope and walks between hill and village. Knows anomalies from observation, not magical exposition. Becomes surprised when player discovers something.

Use finite state machines, a few waypoints and obstacle checks first. If navigation complexity justifies it, use an installed supported navmesh solution; see Recast Navigation references. NPCs approach physical work locations, carry props with animation, avoid obvious collision obstacles, stop/replan gracefully, resume routine after conversation. NPCs must not teleport between waypoints in view or walk through walls. Interaction ranges and head/look-at adjustments. No convincing claim of deep AI agency if it is a state machine.

## Dialogue and reaction contract

Approach and E talks. Short voiced/subtitled exchanges triggered by real conditions; no full-screen modal except optional conversation log. Player can walk away. Dialogue must not claim a mechanism was restored until game state says so. Map flags to lines. Avoid infinite repetitive dialogue; use cooldowns, re-entry variants and meaningful acknowledgements.

Sample original lines:
- Mara, initial: "That weight has always been too much for my lift. Then again, the valley has started behaving strangely."
- Mara, weight transfer witnessed: "It moved? No lever, no pulley. You changed it."
- Mara, lift ready: "Now that's a machine I can work with."
- Ivo, initial: "Come and look. The lower beds are dry, but the river hasn't moved."
- Ivo, water restored: "Hear that? That's the orchard breathing again."
- Esme, anomaly discovered: "You've seen the stones standing still in the air. The world has rules. They aren't always ours."
- Esme, unknown: "Try it somewhere safe. The valley will tell you more than I can."

Lines are examples; implement subtitles regardless of audio availability. Actual audio requirements in Prompt 05.

## Physical work with multiple purposes

- Orchard: pick up fruit, place into physical basket (sensor counts unique fruit IDs), carry basket to workbench; Ivo recognizes delivery. Baskets can be used in machinery but don't destroy critical progression.
- Workshop: find part, carry to correct mount, align with snap preview, test repaired mechanism. Don't use a "repair" button without physical action. Accept a small set of substitute parts where gameplay makes sense.
- Cart: load physical crates, push/pull along path with bounded controller, unload. Avoid unbounded free vehicle simulation initially.
- Discovery: collect a journal by actually reaching its alcove, with short drawing and clue about anomaly. No giant exposition wall.
- NPCs react to nearby power effects, stay away from hazards and let player recover. No graphic harm or realistic fire-setting instructions.

## Acceptance

Talk, walk away, return, deliver item, move crate into NPC path and observe safe avoidance/replan, complete mill task and get accurate reaction. Repeated item delivery can't duplicate credit. NPCs continue their routines while player explores. If an NPC can't reach a position, fail gracefully rather than blocking progression.

---

# PROMPT 05 — Make the world feel, look and sound alive

Improve the existing gameplay, not the screenshots alone. Inspect visual and audio state before changing. Do not alter the world physics simply for visual spectacle.

## Art bible and rendering

Target stylised realism, not photorealistic AAA on all devices. Inspired by natural landscapes and miniature physical detail without copying proprietary designs. Define one time of day (late afternoon) first. Use PBR materials, defined roughness and normal maps, one main directional sun, ambient/environment fill and appropriate tone mapping/output color space for installed renderer. Stable shadows with a sensible camera coverage; use low-quality tier without expensive effects. Keep local practical lights limited and avoid every torch casting dynamic shadows. Use fog for depth, shadowed trees, soft ambient gradient, subtle atmospheric particles. Wind movement for vegetation via vertex deformation or simple animation (visual only); no per-grass physics. Use glow only for supernatural surfaces; readability > visual clutter.

Landmark lighting: warm village windows, cool mill interior, pale violet observatory anomaly. Each scene has a clear silhouette and normal-world material cues. Add grounded shadows/contact suggestions for character and props. Place decals for wet stone, dirt paths and wear only where useful; avoid excessive bloom/color grading.

Character: consistent scale ~1.7–1.9 m; recognizable original silhouette, clothing, motion blends, hand alignment while carrying, turning and landing animation. Add foot contacts aligned with surface type. Correct any clipping through objects. If no rig exists, a procedural animated humanoid is the fallback; list limitations.

Optimize GLB assets via glTF Transform only if meshopt/Draco/texture compression are supported by chosen loader; bundle decoder resources. Texture size budgets (e.g. 512–1024px for many props, higher only important surfaces). Use instancing of trees/rocks, LOD, material reuse, frustum culling. Dispose meshes/textures/audio/physics bodies when removed; avoid stacking event listeners. Measure frame rate, draw calls, asset size and memory where tooling allows.

## Sound direction

Build an audio event system and bus/mixer: master, music, environment, gameplay effects, dialogue. Resume audio context only on deliberate user interaction; muted game must remain playable. Provide sound/subtitle volume, reduced motion/flashing, pause/resume and no autoplay surprises.

Use spatial emitters positioned on world objects:
- river flow and waterfall: distance falloff, indoor low-pass/occlusion approximation;
- wooden footfalls, grass, stone, mud, shallow water (surface query + animation contact/cadence);
- light and heavy object impacts: material and relative impact magnitude control gain/pitch, debounced to prevent audio storm;
- pickup and drop: distinct gentle sounds, not repeated per frame;
- transfer: low rising tone at donor, resonant pulse at receiver, subtle tether loop that stops on reset;
- mill: creak, gear rhythm and waterwheel loop tied to actual rotation;
- environment: distant birds, wind, leaves, insects, isolated wind chime; different ambience during anomaly and cave;
- movement: landing, sprint breathing optional and volume-capped;
- optional music: original ambient stems, not constant loud orchestration. Fade on entry to eerie observatory.

Use actual licensed assets or create original procedural audio using Web Audio nodes. A basic filtered noise rustle, soft oscillator pulse and decaying collision tone can be original placeholders. Audio assets need manifests and license checks; no impersonation or copying a real speaker's voice without authorization. Do not include copyrighted soundtracks or ripped commercial game sounds.

## Voices

Use short original authored lines. Optional pre-generate reusable TTS clips offline with an authorized provider and explicit synthetic voice disclosure where required. Check current TTS provider availability/docs and terms; do not rely on a specific model without verifying. Never embed API keys in browser code, call paid services without authorization, clone real individuals, or pretend voices exist when files are absent. Use subtitles and text when voice assets are unavailable. Include local files, captions, speaker ID, playback triggers and volume. Character voice briefs:
- Mara: grounded, energetic, warm alto; clipped practical sentences.
- Ivo: calm, thoughtful, soft weathered delivery.
- Esme: curious, measured, slight awe, no celebrity imitation.

## Pass criteria

Audio starts after user gesture, environment gets louder with approach and quieter with distance, no repeated sound leaks, impact sound varies by surface, wheel sound stops when wheel stops, subtitles match state and clip. Character still controllable while dialogue plays. Capture normal and performance-tier screenshots. Test on actual hardware/browser when available, state when benchmark isn't available.

# PROMPT 06 — Water, wind, fire and environmental causality

Prerequisite: playable valley and Weight Transfer. Implement one environmental system at a time and verify the three interactions in this prompt before enabling additional systems. We want game physics, not costly research-grade CFD, combustion or weather modelling. Keep all fire/heat rules abstract and fictional, with bounded designated puzzle objects, no real-world combustion recipes or realistic hazardous instructions. The objective is fun elemental interaction.

## Water system (visual vs gameplay)

Create a WaterVolume component with surface elevation, horizontal polygon/box bounds, current vector, depth query, fluid coefficients and surface material. For visuals, animated normal maps + simple waves, Fresnel reflection approximation, shore foam, ripple rings and waterfall particles. Actual gameplay uses a separate water geometry/volume and sample points; do not claim the water physically flows merely because UVs scroll. NVIDIA GPU Gems water chapter and Babylon WaterMaterial / Three water addons are references for rendering, not fluid physics.

For a floating prop approximated by simple shape, calculate submerged fraction from bounds or multiple sample points. Apply bounded upward force proportional to submerged volume and gameplay density (Archimedes-inspired), drag relative to current, angular damping if necessary. Use engine forces at fixed steps; avoid accumulating force across ticks if API persists it (clear or apply transient impulses appropriately). Ensure neutral/float/sink can be observed; cap maximum forces and avoid unrealistically explosive impulses. Dynamic body wake/sleep and water entry/exit events. Don't apply buoyancy to every decorative mesh. Multiple volumes have explicit priority/overlap rules. Weight Transfer changes effective mass; the same crate can now float or sink with a predictable difference. Keep visuals and detection surface within tolerances.

Shallow water: slow wading, splash, draggable objects. Deep water: implement bounded swim state if needed, camera follows, upward swimming toward surface, water exits at ladders/banks, no infinite underwater lock; optional simple air meter only if fun. If swimming is not ready, keep accessible areas shallow and use visible barriers rather than claiming swimming is implemented.

## Control water and flow

Introduce / unlock second ability "Current Weave" (slot 2): while aiming, Q selects a designated controllable stream inlet or water node, F selects one of visibly linked outlets; the player physically redirects a bounded amount of flow for a short interval or until reset. No unrestricted voxel liquid simulation.
- Represent waterways as connected channel segments with bounded storage/capacity, transfers conserving volume within tolerance, external sources/sinks explicit, and each segment's flow vector derived from endpoints. At fixed coarse steps (e.g. 10 Hz) calculate transfers from snapshot, accumulate then commit; clamp source volume, prevent order-dependent negative storage; update physics/current volumes and visual streams.
- Flow can activate waterwheels, wet puzzle plants, carry floatable objects, turn a small turbine, extinguish luminous fictional flame.
- For the first implementation use a three-branch channel, not a simulation of the whole landscape. Let the player switch branches during free play. The route visibly changes.
- Waterwheel uses actual local flow magnitude and engagement state to determine bounded angular speed, with target lerped or physics torque. Stopping flow visibly stops wheel and audio, and mechanisms dependent on it react.

## Wind volumes

WindVolume vector field with box/sphere domain, strength profile, optional gust signal (seeded or time-based). Apply forces to light props and designated surface area tags; only visual deformation for leaves. Add two marked wind vents and a movable simple cloth sail on a cart/raft. A valve rotates or redirects current/wind, with a visible ribbon or particles as directional clue. Weight-altered props respond differently through their effective mass. Avoid claiming cloth is fully soft-body simulated; use visual bending + physical sail-force proxy.

## Fire and temperature as fictional game-state interactions

Implement a bounded 3–5 prop test "ember garden": temperature category (cold/normal/warm/hot), moisture 0–1, material class, flameEnabled, extinguished, cooldown. Heat transfer represented by simple proximity/adjacency of designated magical nodes; no realistic material ignition thresholds, explosive materials or uncontrolled spread across the world. Use an original magical flame emitter; visual flame via particles, emissive glow, smoke, limited near light, crackle. Water contact/wet sensor reduces heat and extinguishes the fictional flame. Player/NPC safe recovery from hazard; ambience signals proximity. Heat can power one magical crystal valve, dry one damp textile, or thaw an anomalous ice prop. It is not a fire-starting simulation. Use configuration so no spread beyond authored puzzle-lab bounds.

Add "Thermal Shift" later as slot 3 variant only if this system is enjoyable. In the initial system the player carries existing warm/cold magical stones and redirects water to change state; no new independent power necessary.

## Verification scenarios

1. Floating crate: place in river, observe drift; increase weight until sink; release/reset and recover from bank. Wet contact event and sound.
2. Mill: redirect flow to wheel, local flow rotates wheel and opens optional mechanism; switch outlet, wheel slows and stops. Player can manipulate valves with normal movement.
3. Ember garden: carry glimmerstone to designated heat socket; it activates a fictional crystal. Redirect stream to cool/wet the target; flame/audio extinguish and crystal resets. Repeat safely.
4. Wind cart: sail attached, low-mass prop moves farther than normal; disconnect sail, effect differs. Ensure force magnitude capped.

Test volume conservation, empty/full channels, two sources contending for same outlet, negative values, repeated switches, paused physics, body exiting water, missing sound files. No power should produce NaNs or permanent essential-object loss. If flow visuals work but gameplay doesn't, mark feature incomplete.

---

# PROMPT 07 — Gravity fields and supernatural traversal

Prerequisite: Weight Transfer and stable player controller. Make the player want to traverse the place because movement and powers are fun. This phase introduces the more dramatic spatial fantasy without building a full arbitrary-gravity planet.

## Ability: Updraft / gravity lens (slot 1 alternate, unlocked after Weight Transfer)

Create a bounded spherical or cylindrical gravity field with radius ~3–4 m, fixed duration ~8 seconds, one active field, placement range ~10–12 m, valid support surfaces only, preview before F confirm, R cancel. Default is low gravity with a capped upward force or reversed component, not infinite acceleration. Pull mode optional only after basic lift works. Clearly signal edge and direction via subtle dust/suspended leaves and a readable soft boundary. Use physics gravity scaling or apply a bounded gravity delta force to designated dynamic bodies; don't double count normal gravity. Restore original settings on exit, cancel, scene unload, respawn and overlapping volumes. If engine forces persist, reset only the force contribution you own, never erase other gameplay forces accidentally. Prefer an explicit force accumulator per tick.

Character is not necessarily dynamic: a kinematic character does not respond to forces. Integrate field acceleration with its vertical velocity/movement state and collision sweeps instead. Cap ascent speed and fall speed, prevent repeated jump from granting infinite energy, allow meaningful glide/landing and safe exits. For first implementation keep character upright and use vertical effects; full wall/ceiling walking requires separate controller and camera redesign. Do not promise it. Camera should remain predictable during airborne movement.

Field should interact with objects:
- Float light logs, move them across a gap, collapse gracefully when field expires.
- A heavy counterweight resists; change weight to let it travel through the lens.
- Lift player to an intermediate ledge; jump out of field to land.
- Water droplets or vapor may be visual particles. If only visual, state so. For environmental gameplay use connected nodes/flow volumes rather than pretend rendering is physical.

## Encounter: The Inverted Waterfall

Beyond mill cliff, an anomalous vertical stream rises toward a bowl. The bowl drains to the waterwheel downstream. Player discovers an inactive channel and an updraft vent.

Build an alternate, clearly testable route through floating stepping platforms: low-gravity lens lifts designated platform/log to set height; a bounded motion rail prevents it leaving play area; real colliders permit traversal. Player can also use switchback stairs if no risky jump. If timed lens expires, return to last safe ledge without losing progress. Unlock a view of the hidden observatory. Optional combination: lighten stone sluice counterweight, put on upper platform using lens, open water route and cause mill machinery to turn.

## Free-play course

Three heights: 2, 4 and 6 m, rails, gaps and recovery pad. The player learns power by experimenting, not reading long tutorial. Show a compact contextual prompt. Provide a visible safe route down, prevent traversal outside of physics bounds.

## Pass tests

Validate field membership entry/exit, player jump into/out of field, normal gravity restoration, rigid-body mass effects, field expiring below platform, save/respawn with active field, two power systems interacting, repeated cast, blocked placement, no camera clipping/NaN/softlock. Implement real motion from forces/controller, not invisible teleportation. Document any constrained rail or scripted visual effect.

---

# PROMPT 08 — Local time and temporal echoes (the first mind-bending mechanic)

Only proceed after basic field and interaction systems are stable. Full simulation rollback or arbitrary time dilation across every body is too risky for this phase. Implement bounded, explicit temporal mechanics with a curated registry of compatible components.

## Power: Stillness (slot 3)

Player places a small time bubble at valid target position (e.g. radius 3 m, duration 6 s). UI indicates affected devices before cast. Affect only tagged compatible objects: rotating gear, moving platform, dropped prop and optional magical particles. Exclude player, NPCs, essential physics infrastructure, water solver and complex constrained assemblies unless implementation explicitly supports them.

For a standalone moving object: capture body type, velocities, gravity settings and pose; pause/hold while leaving collision behavior intentional. Use supported body API or stable kinematic representation. For authored mechanism, pause its local animation/logic clock with actual collider pose; avoid freezing its rendering while its physical state still moves. On resume check overlap, defer if obstructed, restore body state and bounded velocity without sudden energy injection; release safe fallback. Reject conflicting groups and invalid simultaneous modifiers. Do not change frame delta globally or write directly to physics handle without engine-supported operations. Freeze/resume effects and audio should signal state. Limit active effects.

This allows player to cross a slow-moving platform, hold an elevator at intermediate height, freeze a swinging obstacle, or create timing windows. A frozen rotating gear must actually stop forwarding motion to dependent mechanisms.

## Power: Echo (slot 4)

Let the player record a short sequence (~10–15 sec) using an obvious record/play/cancel state (e.g. Q start/cancel recording, F end/place echo, R clear; display control context). Record sampled poses and explicitly permitted interactions (hold pressure switch, pull tagged lever, stand on sensor) with entity IDs, local timestamps and validation. Play a translucent ghost with interpolation. The echo cannot duplicate inventories, exert arbitrary impulses, clip through walls to trigger unreachable interactions, create more echoes, permanently repeat irreversible tasks or exploit item credit. The echo's permitted interactions revalidate target state, distance and line of sight; if blocked it visually stalls/skips the action and reports why. Cap active echoes at one initially. Ghost collides with only specifically designated echo-sensitive sensors; not full physical player clones. Do not pretend cross-machine deterministic replay physics.

The echo is not a video; it must affect actual game state through authorized game actions.

## Encounter: Tomorrow's Door

In a stone observatory chamber, two separated mechanisms must remain active for a door to open. Player physically holds one switch, records a sequence moving to/staying on it, stops recording, and sets echo running. Player moves to other switch while echo performs its permitted hold. Door opens through real sensors and resets safely if overlap lost. Alternate route: use sufficiently weighted movable object for one ordinary plate while player holds the other (optional). Alternate Stillness route: freeze a slowly moving lever at valid timing if explicitly designed for it. Door cannot close through the character; keep exit side release button / return route.

## Encounter: The Clock That Forgot Rain

A moving sluice briefly aligns with a stream branch. Freeze the tagged sluice at alignment, redirect water to a lower pool, carry a lightened float into current, and discover hidden ledge. System changes only if each physical event actually happens. When Stillness expires, sluice resumes; store progression as discovery, not magically permanent flow.

## Tests

Start recording, cancel, record actual pose, replay, manipulate valid switch, prevent unsupported duplication, change environment and observe correct blocked echo behavior. Freeze moving object, verify collider and renderer agree, pause/unpause while blocked, save/load with clean recovery, unfreeze twice without duplicate velocity, reset. Timing tests use controlled clock. Show that reusing alternate solution works. Avoid adding rewind of arbitrary living world until a bounded snapshot design is tested.

---

# PROMPT 09 — Change matter and space, safely

A later experimental module, not required for initial release. Do NOT implement portals, cloth, full deformable solids and arbitrary world rewrites in one step. Pick one matter prototype, verify it, then one spatial prototype.

## Matter Shift (variant of power slot 2/3; don't overload controls)

Designated anomalous material patches have states: solid platform, soft/bouncy, phase-through or liquid-like. Define a finite state transition graph per object. The renderer, actual collider and physical behavior must agree. State changes occur at simulation boundaries, validate that the character/other bodies are not intersecting the new solid volume, defer or refuse unsafe change, restore after duration or reset. Maintain stable object ID and original material. Bounce uses bounded restitution and optional game impulse, with cooldown. A solidified water patch creates a temporary collidable platform over a marked pool; freeze visual matching collider. No arbitrary voxel modification, no real molecular transformation claim.

Interaction:
- Create stepping platforms over water.
- Make one designated stone pad springy to reach a ledge.
- Make a marked wall panel intangible only when the far side is safe and accessible.
- Combinations: use weight transfer to carry a crystal onto bouncy pad; change current to float it to another shore; use temporary platform for recovery.

## Spatial Doors: the impossible interior

Create one original small cottage whose door connects to a larger impossible interior (separate scene or distant loaded chamber). Implementation may use a validated scene transfer at crossing, with a convincing portfolio-quality view/transition; do not claim seamless portal rendering if not implemented. Preserve player orientation relative to portal, velocity within safe caps, held prop only if supported, prevent recursive bounce (cooldown), check destination collision clearance, keep route back. Load destination before teleport or present brief loading transition. Disallow unsafe or unloaded transform destinations. If portal render-to-texture is considered, cap recursion depth to one and disable on low-quality tier. Player must cross the threshold physically, not click a teleporter menu.

The interior looks like a vast dusk field with one floating platform and a river folding back onto itself. Player discovers the same cottage silhouette visible in distance. Spatial mystery is experiential; exploration and recovery route must be coherent.

## Phase Shift: later alternate prototype

If interested, build TWO versions of one small room sharing spatial coordinates but different props. Toggle swaps collision/render layers atomically after overlap validation, preserving character and explicitly transferable props. Refuse unsafe destination; show silhouette of blocked volume before shift. Only two curated regions, not an entire double open-world. One reality has intact stairs, the other visible hidden machinery. Carrying across allowed only for tagged items and valid destinations. Real consequences must follow supported rules, not a generic phase visual effect.

## Acceptance

Perform each implemented state change with actual player inputs. Try shift while occupying destination, after save/load, after fall, on timing expiry, while holding object and when asset absent. Verify visuals match collision; a frozen water patch can be stood on and returns safely. Enter/exit the impossible room twice; no position loop or leaked scene. Mark all speculative features as not started until passing.

---

# PROMPT 10 — Connected adventure scenarios: design goals + implementation instructions

Read the implemented mechanic ledger. Select ONLY encounters whose existing mechanics pass tests. Each encounter includes a location, readable physical objects, environmental goal, two or more legitimate approaches when practical, failure recovery and reward. Use physical interaction and simulation feedback. Don't replace tasks with quests you complete by pressing an unrelated button. Keep the same continuous valley and expand the world only when a landmark can support several interesting actions.

## S1: The Valley Wakes (core, 8–15 minutes total initial experience)
**Opening:** Player stands at ridge. Birds, wind, distant mill, odd levitating stone. Walk down natural path. See Mara near a chest-high boulder and unusable crate. Approach, carry light crate normally; heavy stone resists. A pale shimmer suggests transferable targets. Learn weight transfer from nearby discovery and perform a free-play action.
**Goal:** Reach and explore village, repair crossing, restore lift at mill, reach observatory lookout. No hard cinematic interruption. Give players a voluntary moment to experiment before introducing task.
**Alternatives:** Beam bridge or stone stepping route, ford for exploration; load counterweight via transfer or multiple props. Optional orchard delivery, journal, chase wind chime sound.
**Reward:** Vantage point over world, brief original sound motif, new view; checkpoint. If not enough accessible tasks, scope smaller rather than pad.

## S2: The Orchard That Drinks the Sky (water + wind + gravity)
A dry orchard and high cistern need water. Below it runs a stream; existing water branch can be diverted to mill or orchard. Wind vent lifts a movable sail. Player physically carries an available gate/weight part to sluice, redirects flow, uses lightened basket/pipe piece, observes actual fill and wet plant state. Do not fake growth solely in cutscene.
- Route A: open orchard channel from adjacent valve, float repaired part downstream into catching basin, carry to mount.
- Route B: use gravity lens to reach high walkway and activate upper valve, redirect bounded flow into cistern. Both use real objects.
- Consequence: wheel temporarily loses flow if all water diverted; optional balance via split outlets.
- Recovery: flush/restart local channel, recover props from banks. Reward: orchard lights, NPC reacts, new fruit for basket.
- Test: flow mass within tolerance, plant changes only when water arrives, routes genuinely distinct, no permanently drained river.

## S3: The Library of Rain (gravity + stillness + water)
An abandoned stone archive contains a wheel-lift. Rainwater appears to fall upward in one anomalous volume. A rotating ring aligns paths to upper balconies. A floating small container has a key-like marker (original, not literal key requirement).
- Route A: hold tagged platform motion with Stillness, traverse safe walkway, use lift field for one higher jump, release.
- Route B: increase counterweight to raise lower lift, redirect current carrying float to accessible catch basin.
- Reward: hidden mural representing anomalous physics, view of valley. Alternate solutions reveal different vantage points, not exclusive essential progression.
- Recovery: platform resets to safe height after timeout; fall returns to entrance; essentials protected. The upward water appearance can be visual-only if no vertical gameplay water solver exists; clearly distinguish.

## S4: A Garden Between Seconds (matter + echo)
A greenhouse has a slowly rotating skylight and two pressure plates that reveal an alcove. Make an echo stand at plate A while player manipulates plate B; use a bouncy marked pad or temporary platform to reach upper garden. Another route: move appropriate weight to one plate instead of echo.
- The garden contains plants that visually respond to light and water; gameplay only uses discrete states.
- Player discovers a voice fragment when stepping into alcove; pre-authored original subtitle/audio.
- Recovery: echo expires, door holds open while player inside or exit lever returns them. Unique item IDs prevent duplicated harvest. Timing aid uses progress indicators rather than punishing exact milliseconds.

## S5: The Infinite Cottage (spatial doors)
Enter through a real small cottage. Inside is a spacious field, an impossible view of the house from the opposite direction, and a broken route across a small pool. Traverse with solidified platform or safe stepping stones. Find a movable unusual object and bring it back if transfer is supported. A second route uses marked exit portal shortcut.
- Puzzle: align two physical door signs/objects to reveal which doorway leads back (no arbitrary text guessing).
- Recovery: permanent visible return doorway, check destination clearance, lost objects reset. No recursive scene explosion.
- Reward: reusable pocket-space experiment room, not an endless maze.

## S6: The Sleeping Colossus (late, optional environmental animation)
A hill appears ordinary until the player notices slow movement and a giant stone-like living shape. Use a bounded, authored environmental animation and safe moving platform colliders (not full living-body deformation). The player investigates three motion-related mechanisms: wind pulses, water oscillation and weight-sensitive stone platforms.
- Goal: access lookout on flank without harming creature; repair stabilising miniature wind vane and observe environmental rhythm. Use lift field or walk up rotating ledge during safe phase. Avoid precision platforming that depends on framerate.
- Reward: creature shifts, opens passage to a new viewpoint; maintain control and don't force long cutscene.
- This is the most ambitious environment set piece. Prototype one moving surface and player collision first. Don't promise complex creature simulation.

## S7: The Workshop of Unreasonable Machines (repeatable free play)
Unlock a compact experimental yard with source and return bins: blocks, floatable crate, beam, pressure plates, small wheel, pendulum, bounded wind vent, shallow pool, magical heat node and motion target. Let players assemble odd contraptions using snap connectors and physics constraints. The goal is not predetermined: create a machine that moves an object from one marked area to another, or simply experiment. Add optional "deliver parcel" challenges with constraints, seed and original replay. Avoid full complex construction editor until several pieces feel satisfying.
- At least two valid approaches for delivery: float/current route or gravity-lift + placement.
- Use a reset bench and save contraption configuration (known parts, validated positions/joints), not arbitrary executable code. Prevent collisions on load; recover essential parts.
- Player can record surprising solutions and share later (Prompt 11).

## Encounter implementation protocol

For each selected scenario:
1. Add greybox geometry, actual climb/walkable collision and reset points.
2. Connect relevant reusable components using typed encounter config, not huge per-scene conditional script.
3. Implement expected physical outcomes and two solutions where appropriate.
4. Add environmental guidance (light, geometry, movement, sound), then small tutorial if users fail to understand.
5. Implement progress flags based on observed world conditions, checkpoint, recovery and optional reward.
6. Test each approach with ordinary input, including incomplete state, abandoning task, reset, repeated completion, missing item, save/load.
7. Art polish only after mechanic works. Ask a human to play blind; measure first intervention, voluntary experimentation, retries and enjoyment, not just "test completed".

---

# PROMPT 11 — Player creativity, sharing, persistence and accessibility

Prerequisite: enjoyable local game. Now turn player creations into playable, shareable experiences. Do NOT build a full live multiplayer backend before proving the game. The first visitor should be able to play without sign-up.

Implement versioned saves with stable IDs, world config, unlocked powers, checkpoint, essential state, permitted contraption part types + bounded transforms, and completed discoveries. Don't serialize raw engine objects. On load reconstruct scene safely, validate bounds, body types, allowed components and version. Unknown/malformed inputs rejected without executing code. Reset dangerous or unsupported transient effects safely. Store locally with graceful quota failure and explicit reset confirmation.

Share a challenge: a compact seed/scenario ID and supported contraption configuration to a playable link. If local URL can carry bounded payload, validate checksum/length and sanitize; if too big, implement minimal durable server only if actual hosting is available and user authorizes deployment. Do not claim cross-device sharing offline. Recipient starts inside same scenario and can try different approach. Optional share actual short replay: snapshots of poses/events for playback rather than promise deterministic physics across browsers. No arbitrary JS, user uploads or scripts in share payload. Keep private saves private. For user-generated names, escape/sanitize; anonymous default.

Optional challenge: friend delivers parcel using same pieces, compare outcome/time, no forced leaderboard or paid mechanic. Player can share screenshots/replays without intrusive account wall. Only add authentication or online room services if meaningful.

Touch support after desktop control good: twin-stick movement/look or drag camera; buttons for jump/sprint/E and contextual powers; clear touch target sizes and safe-area, no conflicting page scroll; portrait fallback or honest orientation recommendation. Test actual gestures and camera. Avoid "works on mobile" claim if only resized desktop. Support gamepad later if tested. Settings: remappable inputs, sensitivity, reduced motion/flash, mute/volumes, subtitles, HUD scale, high contrast ability outlines. App should pause on focus loss; pointer lock opt-in; keyboard shortcuts must not interfere with text fields. Provide fallback error/retry if WebGL/WASM unsupported.

Measure start success, time to first movement/interaction/completion, voluntary replay and share link open→play (privacy-minimal opt-in or local tests). No dark patterns, no mandatory analytics/tracking, no paywall before first experience. Keep one meaningful game, not a gallery of unrelated minigames.

---

# PROMPT 12 — Independent implementation audit, performance and playtest (repeat after every phase)

Act as an adversarial gameplay QA engineer and technical reviewer. Inspect the implementation and actually play it. Do not trust docs saying a feature works. Produce an evidence-backed report and then repair verified defects within scope.

## Reproducible technical checks

- Install from lockfile using existing package manager; typecheck/lint if configured; run unit/integration tests and production build; report commands/results.
- Use Playwright or available browser automation to verify startup, canvas rendering, no recurring console exceptions, input movement, interaction targeting, actual gameplay state changes. WebGL CI may need software rendering or appropriate browser; don't substitute a static screenshot for live play.
- Use a test-only read-only telemetry snapshot with player pose, grounded flag, ability state, selected object IDs, current masses, mechanisms, volume/flow variables, NPC state, completed discoveries, entity counts and frame timing. Tests should simulate real keyboard/mouse inputs (pointer capture may require manual verification) and assert outcomes. Don't expose cheat endpoints in release.
- Unit/integration tests: mass conservation; reset; bounded forces; pressure plates; stable state; water conservation; field lifecycle; temporal invalid targets; safe scene swaps; save validation. Use fixed-step controlled simulation tests, state invariants and tolerances rather than fragile frame-count assumptions.
- Test ordinary completion, multiple approaches, abandoning task, repeatedly resetting prop, collision with walls/stairs/ceilings, camera in doorway, rapid keyboard, pause, focus, fall recovery, bad saves, reload, missing optional assets, unsupported graphics, object left in wrong location, repeated scene loads.
- Confirm that all saved events reflect real physics or controlled world mechanics, not hard-coded completion flags.
- Collect screenshots from actual game (spawn/interior/ability/encounter result) and browser trace/video where available. Explain what cannot be evaluated by automation; ask user to manually comment on input feel if needed.

## Performance targets (provisional test budgets, not assurances)

First-load desktop target ~10–20 MB compressed for initial playable slice, progressively loaded optional zones/assets; check actual requests, not just bundle size. Aim ~60 FPS on representative ordinary laptop, usable ~30 FPS low tier, report device/resolution/quality settings and actual median/p95 frame timing if measurable. Don't assert Safari/iOS support without verifying. Cap shader/postprocessing cost, shadows, dynamic lights, DPR, particles and active rigid bodies. Profile before optimizing. Provide low/high presets. Measure load-to-control, memory growth after resets, long sessions, and render/physics update hotspots where tooling permits. No massive 3D world or expensive volumetrics for polish. Prefer simple physical affordances with good lighting/audio.

## Human game-design test

Recruit or simulate only the test procedure (do not fabricate testers or feedback). Give real participants the link and no explanation. Observe:
- Can they move and interact within seconds?
- Is the first weird moment understandable and exciting?
- Do they deliberately try an unintended combination?
- Do they solve via physical actions instead of relying on menu text?
- Do they want to revisit a location, attempt another method, share a contraption?
- Do camera, precision placement, recoverability, sound and motion feel right?
- What surprised them? What bored them? What did they never notice?

Separate technical correctness from fun. Propose two remedies for each major design weakness, choose the cheapest testable change, and fix one loop before adding more features. A mechanics demo is not automatically a fun game.

Deliver a concise handoff: tested commit/branch, launch instructions, verified gameplay checklist, failed/blocked checks, screenshots/traces paths, performance numbers only when measured, next one priority. No fake claims.

---

# Technical reference index (official docs and source material)

Use official documentation matching installed versions. These links establish capabilities and design techniques, not an instruction to copy proprietary visuals/mechanics or guarantee particular APIs across versions.

## Engines and movement

- Babylon.js engine capabilities: https://www.babylonjs.com/specifications/
- Babylon Physics V2: https://doc.babylonjs.com/features/featuresDeepDive/physics
- Havok plugin and initialization: https://doc.babylonjs.com/features/featuresDeepDive/physics/havokPlugin/
- Babylon PhysicsCharacterController: https://doc.babylonjs.com/features/featuresDeepDive/physics/characterController/
- Babylon introductory physics scene: https://doc.babylonjs.com/features/introductionToFeatures/chap9/physics/
- Three.js official documentation, including GLTFLoader, Raycaster, AnimationMixer, PositionalAudio and water addons: https://threejs.org/docs/
- Three.js example gallery (study technique, do not transplant commercial assets/screens): https://threejs.org/examples/
- Rapier kinematic controller: https://www.rapier.rs/docs/user_guides/javascript/character_controller/
- Rapier controller collisions: https://www.rapier.rs/docs/user_guides/javascript/character_controller_collisions/
- Rapier rigid bodies (forces, impulses, gravity scale, waking): https://rapier.rs/docs/user_guides/javascript/rigid_bodies/
- Rapier colliders and mass properties: https://rapier.rs/docs/user_guides/javascript/colliders/
- Rapier mass/inertia cautions: https://rapier.rs/docs/user_guides/javascript/rigid_body_mass_properties/
- Rapier CCD/tunneling: https://rapier.rs/docs/user_guides/javascript/rigid_body_ccd/
- Rapier common mistakes: https://rapier.rs/docs/user_guides/javascript/common_mistakes/
- Optional NPC navmesh integration for Three: https://github.com/isaac-mason/recast-navigation-js
- Optional editor-driven path: Godot official docs https://docs.godotengine.org/ — check current web export compatibility before adopting; do not combine this with a JavaScript engine in the initial build.

## Water, particles, lighting and visual effects

- NVIDIA GPU Gems, chapter 1, Effective Water Simulation from Physical Models (water rendering/waves): https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models
- NVIDIA GPU Gems 2, generic refraction (visual approximation): https://developer.nvidia.com/gpugems/gpugems2/part-ii-shading-lighting-and-shadows/chapter-19-generic-refraction-simulation
- Babylon water material: https://doc.babylonjs.com/toolsAndResources/assetLibraries/materialsLibrary/waterMat
- Babylon particles: https://doc.babylonjs.com/features/featuresDeepDive/particles/
- Babylon node material: https://doc.babylonjs.com/features/featuresDeepDive/materials/node_material/nodeMaterial
- Three docs water, lighting, materials, animations: https://threejs.org/docs/index.html?q=water
- Physics principles used here: bounded force/impulse application, Archimedes-inspired approximate buoyancy (not CFD), drag toward current, finite-state fictional thermal effects, fixed time stepping. Use engine-supported APIs with verified behavior, not imagined simulation packages.

## Assets and animation

- Blender glTF exporter manual: https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html (match your installed Blender version).
- glTF Transform docs/optimization: https://gltf-transform.dev/ — check decoder support for compression.
- Poly Haven HDRIs, models, textures, CC0 asset license: https://polyhaven.com/license
- ambientCG materials and CC0 license: https://docs.ambientcg.com/license/
- Prefer original procedural/original commissioned assets or licensed local assets. Verify exact license for each character rig, animation, audio, model, font and texture. Maintain an asset manifest even if attribution is not required. Never fetch from random unofficial copies of proprietary game assets.
- Art direction: draw original environment references (not copied layouts): natural valley composition, hand-built wood/stone structures, visual storytelling, subtle anomalies, distinct silhouettes and colors.

## Audio, voices and sound

- MDN PannerNode for 3D audio direction/distance: https://developer.mozilla.org/en-US/docs/Web/API/PannerNode
- MDN Web Audio best practices/user gesture: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
- Babylon audio engine docs: https://doc.babylonjs.com/features/featuresDeepDive/audio/
- Sonniss GDC sound resource and applicable license: https://gdc.sonniss.com/ and https://sonniss.com/gdc-bundle-license/ — check applicable download-date terms and restrictions before using; do not redistribute libraries as raw content.
- Optional original procedural sound through Web Audio: filtered noise/sines/envelopes, distance/panning, impact gain/pitch. Never copy existing music.
- Optional generated speech: https://developers.openai.com/api/docs/guides/text-to-speech (verify current models, cost and required disclosure; use authorized original voices, never embed credentials or impersonate real people). Alternative licensed narration or subtitles only if provider/access unavailable.

## Testing and performance

- Playwright trace viewer: https://playwright.dev/docs/trace-viewer
- Playwright screenshot/video/trace settings: https://playwright.dev/docs/test-use-options
- Use browser DevTools performance panels, graphics renderer statistics and in-game developer telemetry. Confirm normal user controls, not just internal test helpers.

## Final instruction to the coding agent

The goal is NOT an enormous technical demo. It is a genuinely fun world with satisfying movement, recognizable physical objects, and a handful of supernatural laws that combine in surprising ways. Build, play, test, refine. Add complexity only when the previous interaction is already enjoyable. Keep the player inside a real 3D game and preserve their ability to explore and physically do things themselves.
