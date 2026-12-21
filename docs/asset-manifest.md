# Court assets

| Asset | Author and origin | Rights and changes | Location |
| --- | --- | --- | --- |
| Jointed traveller with scarf, satchel and boots | UNBOUND project, original procedural geometry | Project source, no external model or clips | src/art.ts |
| Practice grounds, distant peaks, gate, pool outline, moving deck, cargo and rock | UNBOUND project, original geometry and colours | Project source, generated locally from primitives | src/art.ts and src/court.ts |
| Diamond mark and reticle | UNBOUND project, original inline SVG and CSS | Project source | index.html and src/style.css |

No downloaded textures, fonts, audio or external asset requests. Text uses installed system fonts. Three.js including its geometry utilities and Rapier's bundled WASM are package dependencies pinned in pnpm-lock.yaml. Retain their distributed licenses for redistribution.

## Silent Valley

| Asset | Author and source | License | Local path and changes |
| --- | --- | --- | --- |
| Wooden Bucket 01 | James Ray Cock, [Poly Haven](https://polyhaven.com/a/wooden_bucket_01) | [CC0](https://polyhaven.com/license) | public/bucket.glb. Packed the 1K glTF and binary locally, resized the three maps to 256 px including normal and packed material channels. Cloned at the well and workshop with a 24 m detail cutoff. Decorative only. |
| Slopes, painted banks, groves, sky and water | UNBOUND project, original procedural geometry | Project source | src/terrain.ts and src/landscape.ts. Shared height samples, texture blending, vertex colour and instanced detail. Boughs, grass blades and distant ridges are authored in src/valleyLandforms.ts. |
| Homes, mill, tower, mechanisms, cargo, orchard and journal | UNBOUND project, original procedural geometry | Project source | src/structures.ts, src/valleyArt.ts and src/cargoArt.ts. Batched buildings, instanced foliage and shared prop meshes. The cart wheels and floating splinters are visual stand-ins. |

The note about downloaded textures applies to the court. The valley loads local assets at runtime.

| Surface | Author and source | License | Local files |
| --- | --- | --- | --- |
| Grass Ground | Charlotte Baglioni, [Poly Haven](https://polyhaven.com/a/grass_ground) | CC0 | public/valley/meadow.webp and meadow.normal.webp. Colour graded toward cool green. |
| Gravelly Sand | Dario Barresi, [Poly Haven](https://polyhaven.com/a/gravelly_sand) | CC0 | public/valley/track.webp and track.normal.webp |
| Rough Wood | Rob Tuytel, [Poly Haven](https://polyhaven.com/a/rough_wood) | CC0 | public/valley/timber.webp and timber.normal.webp |
| Rock Face 04 | Dimitrios Savva, [Poly Haven](https://polyhaven.com/a/rock_face_04) | CC0 | public/valley/stone.webp and stone.normal.webp |

The eight maps were converted to WebP from 1K source JPEGs. The albedo maps are 512 px and the OpenGL tangent-space normals are 256 px. Total encoded size is 321,298 bytes. [Poly Haven asset license](https://polyhaven.com/license).

## Prompt 03

UNBOUND original procedural models and material arrangements in `src/bridgeArt.ts` and `src/millArt.ts` reuse the valley stone and wood maps above. The tether, markers and synthesized Web Audio cues in `src/weightArt.ts` use no external files. No new runtime dependencies.

## Prompt 04

Original procedural characters, tools, governor, well, orchard irrigation, workshop and trolley components in `src/residentArt.ts`, `src/orchardArt.ts` and `src/workArt.ts`. The illustrated field note is an original inline SVG in `index.html`. Spoken dialogue is opt-in and uses available local system voices. No voice recordings, downloads or new dependencies.

## Prompt 05

Original procedural travel clothing, rig, foliage movement, contact textures and lighting. Existing local maps and bucket are unchanged. Public payload totals 564,878 bytes. No new models, decoders, downloads or dependencies.

All environmental, movement, handling, impact, gear, transfer and observatory music sounds are generated in src/sound.ts and src/mixer.ts from filtered noise and oscillators. This replaces the earlier weightArt.ts cues. No external samples or recordings. The original dialogue and captions in src/conversation.ts use optional, explicitly labelled on-device synthetic speech. No generated voice files are distributed.

## The Impossible Street

Original temporary geometry and painted signs from src/street. The street uses the existing traveller rig and original synthesized audio. It loads no new external assets. The valley's local GLB and WebP files remain available in legacy mode.
