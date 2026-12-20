# UNBOUND agent skills

Source is [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/tree/4a1a306d4edd3b7668012d3f5a2849246ed5be10) at revision `4a1a306d4edd3b7668012d3f5a2849246ed5be10`. See [license](LICENSE) and [notice](NOTICE).

The selected skill instructions and Markdown references are checked in for project discovery from `.agents/skills`. If the host lists user-wide copies or starts above the UNBOUND Git root, open the checked-in files directly. No personal settings or package dependencies are needed.

This selection excludes upstream runners, engine-specific profiler assets and optional UI metadata. Where a guide refers to one of those files, use [UNBOUND's gameplay pipeline](../docs/gameplay-quality.md) or review the referenced upstream code at the pinned revision before opting in. The router's full index includes skills outside this selection. Route to the closest installed skill and use the current Three.js and Rapier APIs.

| Skill | Use in UNBOUND |
| --- | --- |
| router | Identify the target game and select a small set of relevant guides. |
| game-loop | Play, measure, repair and replay within the user's iteration budget. |
| physics-tuning | Tune fixed-step forces, CCD, constraints, friction and collision groups. |
| game-feel | Evaluate response, timing, affordances and feedback through play. |
| camera-systems | Check shoulder framing, obstruction, pitch limits and return to normal. |
| input-systems | Check bindings, press buffering, focus loss and input preferences. |
| level-design | Test sightlines, approaches, alternate paths and recovery. |
| game-visuals | Maintain the grounded palette and readability of supernatural cues. |
| shader-programming | Review material blending, water, depth and effect costs. |
| game-ai | Plan future NPC perception, finite states and navigation. |
| ai-behavior-trees-utility-ai | Consider richer decision rules only when future NPC behavior needs them. |
| audio-design | Plan spatial, event-driven feedback and mixing. |
| performance-optimization | Profile representative runs before tuning rendering or simulation. |
| game-ui-ux | Check contextual HUD, settings, focus and readability. |
| threejs-scene-setup | Review scene lifetimes, transforms, rendering and resize. |
| threejs-materials-lighting | Verify maps, color spaces, tone mapping and shadow budgets. |
| threejs-gltf-loading | Import and dispose authored models and animation against installed loaders. |
| web-game-playtest | Drive keyboard and mouse, check read-only state, capture actual frames. |

To update, pin and inspect a new upstream revision, diff this selection and preserve local project guidance. Project decisions and explicit user instructions govern scope and tool use.
