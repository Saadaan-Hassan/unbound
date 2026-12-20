# UNBOUND technology evaluation before Prompt 03

**Decision.** Keep TypeScript, Vite, Three.js/WebGL2 and Rapier 0.21.0. Use Rapier for Weight Transfer and collision. Use a typed mass-transfer operation, a shared plate sensor and a bounded kinematic lift. Use Three for the first transfer cue. Keep the Effekseer study available as an option for later effects that benefit from editor authoring.

## Current build

The audit started at 506b62e. Main uses pnpm 10.33, Three 0.187, Rapier 0.21 (compat, local WASM) and Vite 8.4.4. Playwright and tsx are test tools. The default build includes one renderer and one physics solver. The measured production bundle is 5,013 kB of JS before compression and 1,848 kB gzipped, plus the 238 KiB optional bucket GLB. These are build sizes. They exclude HTTP overhead and do not measure time to control.

| Area | Current implementation | Consequence |
| --- | --- | --- |
| Renderer | WebGL2, one shadowed sun and hemisphere fill, instanced vegetation, batched buildings, procedural hero and props | Three can retain the current collisions and level layout while the art is replaced with authored meshes, animation and materials. |
| Physics | 60 Hz fixed step, collision groups, dynamic cargo, CCD on small carried bodies, kinematic doors and platform | Tests already protect contacts, carry and recovery. The rendered transforms are interpolated views of physical poses. |
| Controller | Kinematic capsule, Rapier character sweeps, step and slope handling, explicit jump and floor support, swept camera | Gravity scale changes affect dynamic bodies. Arbitrary player up vectors would also require coordinated changes to the capsule, gravity integration, grounding, mantle, camera and animation. |
| Terrain and water | A shared 1 m sampled triangle mesh over 140 × 100 m. Static collider and height-tinted render mesh. River has a shallow ford, depth recovery and visual water. Mill uses a separate scalar flow model. | Terrain edits would need synchronized mesh and collider replacement. Water visuals and mill flow are separate from buoyancy. |
| Gameplay | Game owns fixed-step sequencing, Hands owns pickup and forces, Valley owns mechanisms and checkpoints. Interactables have stable IDs and Rapier handles. Some have compound colliders. | Store base and effective mass by ID, update solver mass and inertia before stepping, and make hands and sensors read the same mass. Existing carry uses the original mass in several places. Exclude compound props from the initial transfer set. |

## Project fit

| Project | Compatibility and decision |
| --- | --- |
| [Jolt Physics](https://github.com/jrouwe/JoltPhysics) | Native C++ solver. CharacterVirtual, rigid and soft bodies, constraints and rigid-body buoyancy are relevant. Native capabilities alone do not establish browser binding availability. |
| [JoltPhysics.js](https://github.com/jrouwe/JoltPhysics.js) | Usable with TypeScript, Vite and Three as a replacement for Rapier. Published package jolt-physics 1.1.2, inspected binding revision 9d1d7aa. A single-threaded WASM package is available. Multithreaded WASM introduces worker lifecycle and cross-origin isolation. Embind/WebIDL objects require explicit lifetime handling. Budget a rewrite of physics adapter, world creation, character, camera queries, picking, joints, resets and test fixtures. |
| [Terrain3D](https://github.com/TokisanGames/Terrain3D) | Godot 4 GDExtension for editable heightfield terrain with terrain painting and LOD. Compatible as a Godot system or an offline authoring tool with a separate export pipeline. Runtime editing would require a Godot port or reimplementation. [Terrain3D web builds](https://terrain3d.readthedocs.io/en/1.1/docs/platforms.html#webgl) are documented as experimental, with platform-specific results. |
| [Effekseer](https://github.com/effekseer/Effekseer) | Desktop editor and native effect toolkit. Useful for artists authoring reusable timed particle, ribbon and model effects. The native renderer is unnecessary in the browser. |
| [EffekseerForWeb](https://github.com/effekseer/EffekseerForWeb) | The published WebGL runtime can draw into Three’s WebGL2 context. Verified below with the official [1.80.8 release archive](https://github.com/effekseer/Effekseer/releases/tag/1808). The current upstream source at a6a0758 documents a separate modular WebGL/WebGPU runtime. That newer source build was reviewed and left untested. |
| [Godot Voxel Tools](https://github.com/Zylann/godot_voxel) | Godot module or GDExtension for volumetric data, meshing, streaming and editing. A candidate if tunnels, overhangs or digging through terrain become core gameplay. The [module uses matching Godot export templates](https://voxel-tools.readthedocs.io/en/latest/getting_the_module/). The documented GDExtension distribution lists native platforms. A web GDExtension build requires matching Emscripten tooling. |

### Physics comparison

| Criterion | Rapier 0.21 observation | JoltPhysics.js documented binding |
| --- | --- | --- |
| Character motion and collision | Court and valley fixtures cover normalized walk/sprint, wall sliding, jumping, crouch, mantle, stairs, slopes, moving deck, doors and pickup. The main suite passed 27 tests. | CharacterVirtual and supported contacts, stairs and grounding have a working upstream example. Port and game-specific parity unmeasured. |
| Runtime mass | Tests transferred 60 units from 80/12 to 20/72, retained total 92 and restored base state across 100 cycles. A principal inertia component changed from 6.533/0.980 to 1.633/5.880. A +20 N·s impulse produced 1.000 and 0.278 m/s. | MotionProperties.SetMassProperties is bound. Requires new mass properties with scaled inertia, body activation and similar reset/velocity policy. |
| Gravity | Positive and negative body scales gave −9.81 and +9.81 m/s after 60 steps. Restoring normal gravity canceled the rising velocity over the next 60 steps. | Body gravity factor and PhysicsSystem.SetGravity are bound. Local directional gravity and character orientation still need gameplay code. |
| Constraints | A suspended 15-unit rigid load stayed at the 2.000 m rope limit. Rapier also exposes spring, revolute and prismatic joints. The game already carries the player on a kinematic deck. | Dedicated pulley constraint, sliders, ropes via constraints or particles, and driven mechanisms are relevant. A coupled moving pulley is a distinct future spike. |
| Soft bodies | The installed build created a 9 × 9 cloth. Its four pinned corners held and the centre fell from Y 4.000 to 3.815 m in one second. Cloth material tuning and collision against moving game bodies are unmeasured. | Soft-body position-based solver is available through the binding, with cloth and pressure examples. |
| Water | A local water volume, submerged fraction, buoyant force and drag can use Rapier force/impulse APIs. Buoyancy is unimplemented. | Rigid-body ApplyBuoyancyImpulse is exposed and demonstrated upstream. It models buoyancy and drag against a supplied surface. A river solver and wave/current authoring remain gameplay code. |
| Performance and memory | Measured below. | Unmeasured for UNBOUND. |
| Browser | Existing valley initialized and advanced its simulation in installed Chrome and Playwright Firefox and WebKit on macOS. | Project ships browser demos and single/multithreaded WASM. UNBOUND compatibility and device performance are unmeasured. |

Jolt’s dedicated pulley and surface buoyancy are concrete advantages when those mechanics are required. Prompt 03 can use its specified weight-driven actuator and simple constraints. Rapier already covers the near-term controller, mass, gravity and cloth work. That does not justify an isolated Jolt build at this stage. No Jolt dependency or fictitious head-to-head numbers were added. Revisit if a required coupled pulley or buoyant-body interaction cannot meet gameplay or browser budgets with the current solver. At that point compare the same fixture, body counts, solver cadence, contact tolerances, browser versions and CPU/memory metrics.

References for inspected interfaces and examples. [Jolt JS binding](https://github.com/jrouwe/JoltPhysics.js/blob/master/JoltJS.idl), [Jolt JS demos](https://jrouwe.github.io/JoltPhysics.js/), [Rapier cloth API](https://rapier.rs/docs/user_guides/javascript/soft_bodies/), [Rapier rigid-body API](https://rapier.rs/docs/user_guides/javascript/rigid_bodies/).

### Rapier measurements

Run `pnpm exec tsx test/physics-evaluation.mjs` from the repository. The script prints raw readings and fails if the probes violate tolerances. Measurements below are one run on a 16 GiB MacBook with Apple M1 Pro and Node 26.8.1 arm64. A 300-tick warmup preceded each 900-tick timing sample. Rendering is excluded.

| Workload | Median per tick | p95 per tick |
| --- | ---: | ---: |
| Idle valley Game.step, 27 bodies and 411 colliders | 0.113 ms | 0.161 ms |
| 64 moving balls in freefall without a floor, isolated solver sanity check | 0.057 ms | 0.065 ms |

WASM initialization took 35.5 ms in the diagnostic process. Process RSS was 277.3 MiB before the timing samples and 306.6 MiB after. JS heap used went from 26.5 to 32.0 MiB. These are process-wide snapshots including Node, transpilation, imports, WASM and sampled allocations. They cannot isolate solver memory, GPU memory or a leak. The active-ball fixture has few contacts and cannot estimate the cost of a densely constrained or deformable scene.

## Effekseer experiment

Branch `experiment/effekseer-depth` contains the source emitter, local WebGL runtime, adapter, test and captures. The main build has no effect asset requests or effect runtime dependency. The official release ZIP SHA-256 matches the release digest `cf52e634f7db0c46d925561341170b0c44cfb33b3299c852ee72018e18fce57e`.

The original effect orbits three levels of silver-violet motes around the existing ridge weight. It follows the interpolated render transform while the player carries the weight. Three supplies the camera matrices and opaque scene depth. Effekseer draws without clearing the buffer, then Three resets its cached GL state. The effect uses a bounded number of handles, skips updates while the game is paused, draws fewer stationary motes in reduced-motion mode, and releases handles and context on page exit. The prototype disables the effect for the current page on GL context loss.

The 24-mote effect changed 1,313 visible pixels in one Chrome 159 run at 960 × 600, 1,519 while carried and zero when the same handles were placed under opaque terrain. The runtime plus JS wrapper totaled 1,595,761 bytes raw and roughly 414 kB gzipped. The sprite and effect together add 1.4 kB. Chrome’s local initialization and asset load were 361 ms in that run. One sampled CPU submission was 0.4 ms before pickup and 0.7 ms during carry. These are single observations, with synchronous readback used only by the test. No GPU duration, mobile power, long-run memory or transparent water sorting claims.

| Browser on macOS | Changed pixels at rest | Changed pixels while held | Changed pixels beneath terrain |
| --- | ---: | ---: | ---: |
| Chrome 159.0.8154.112 | 1,313 | 1,519 | 0 |
| Playwright Firefox 162.0.1 | 1,250 | 1,303 | 0 |
| Playwright WebKit 27.2 | 1,257 | 1,290 | 0 |

A separate Chrome production preview loaded the local effect and texture, kept the development hook absent and completed weight pickup without errors. All three browser engines passed the depth and pickup assertions, stopping and restarting particles, reduced motion, disposal on the pagehide event and default startup. Firefox logged the same depth comparison warning on the base game. WebKit logged a non-portable polygon-mode extension warning with the effect enabled. The effect still rendered with zero changed pixels below ground. Playwright WebKit is a browser-engine check. Shipping Safari, mobile and GPU time are unverified.

## Godot migration cost

The current level can export some existing geometry or height samples for authoring. Direct use of either Godot terrain system at runtime would move the game to Godot. Work includes rebuilding the level as scenes and resources, importing assets and recreating materials and shaders, porting input and pause, controller sweeps and camera, physics filters and body ownership, prop interaction and reset state, mechanisms, VFX and automated tests. Terrain3D requires encoding the shared heightfield and authoring its material regions. Voxel Tools needs a volumetric representation, mesh/collider streaming, edit persistence and chunk budgets. Forecast both as separate engine-port projects.

Web delivery needs a fresh Compatibility-renderer export, matching addon WASM or templates, deploy headers where thread or extension support is enabled, and tests of startup weight, browser compatibility, memory and pointer lock. Godot’s native demos do not establish those results. [Godot web export requirements](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_web.html).

For future shallow surface deformation in the current build, separate height samples into bounded dirty chunks and update render and simplified collision geometry together at fixed-step boundaries. Test seams, resnap actors and props and budget rebuilds. Prototype caves or overhangs as a separate volume feature only after deciding whether they belong in the gameplay.

## Prompt 03 implementation decision

1. Run one pre-step transaction for the donor and recipient. Clamp to per-object limits, recompute both bodies, wake them and keep velocities bounded. Validate line of sight, distance, ownership and eligibility before the transaction. Reset atomically on cancellation, loss or recovery.
2. Drive plates from sensor overlap and the sum of effective masses with hysteresis. Use the tested kinematic platform path for the lift and bound it with obstruction checks. Keep real Rapier colliders on bridge placements. Keep simulation state and VFX loosely coupled through stable IDs and a transfer event.
3. Start with a small, depth-aware Three cue for donor, recipient and transfer confirmation. Promote the optional effect runtime only when an authored effect warrants its payload and WebGL state costs. Reassess Jolt after an encounter requires one of its distinct solver capabilities.

## Visual direction

The ridge screenshot shows the current blocky silhouette, repeated cone trees, broad evenly filled daylight, crisp polygon cliff shapes and mostly flat surface colours. Those choices read as a stylized prototype. A physics migration would leave those art decisions intact.

Use one ridge-to-bridge slice to settle the look. A proposed target is a grounded, atmospheric valley with weathered timber and stone, varied tree silhouettes, softer layered distance, stronger silhouette lighting and a more naturally proportioned traveler. Keep anomalous light rare so the observatory and a transfer stand out. Build this as a playable camera-height scene using authored meshes, texture sets and animation with the existing colliders. Compare the same ridge and bridge views before and after, in motion as well as in stills. Confirm the look before applying it to every landmark. This is an art direction proposal pending player input.
