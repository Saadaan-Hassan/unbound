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
| Slopes, painted banks, groves, sky and water | UNBOUND project, original procedural geometry | Project source | src/terrain.ts and src/landscape.ts. Shared height samples, generated grain, vertex colour and instanced detail. |
| Homes, mill, tower, mechanisms, cargo, orchard and journal | UNBOUND project, original procedural geometry | Project source | src/structures.ts, src/valleyArt.ts and src/cargoArt.ts. Batched buildings, instanced foliage and shared prop meshes. The cart wheels and floating splinters are visual stand-ins. |

The bucket is the only imported visual asset. The earlier note about no downloaded textures applies to the court. No CDN requests or runtime asset generation service.
