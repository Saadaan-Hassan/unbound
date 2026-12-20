# UNBOUND · The Silent Valley

A familiar place has unfamiliar laws. Learn by moving through space and handling objects. The valley is a continuous exploratory level. There is no required order or win condition.

Launch from this directory's parent (unbound) with Node 24 and pnpm 10.33.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5178 --strictPort
```

Open http://127.0.0.1:5178/ on a desktop with WebGL 2 and WebAssembly. Restart with the same command after stopping Vite. Refresh for a fresh valley. Reloading clears progress. In development, Backquote reloads, H toggles live readings and F2 switches between valley and court, starting a fresh session.

## A first walk

Click to capture the mouse or drag to look. WASD moves, Shift sprints, Space jumps and C crouches. Aim with right mouse. Look down at small objects. E interacts or releases, X or the wheel turns held cargo, V lowers it and left click tosses after capture. Esc opens settings and releases the mouse.

- At the ridge, push the cart or try carrying the weight on the right. The gold lever on the nearby stone bench returns loose items and displaced stones. Open doors before taking cargo through them.
- The orchard is left of the downhill trail. Pick a low berry from the nearest row or take one from the ground by the basket. Hold it over the opening and release. The basket has a physical bottom and walls. Lift it by aiming at its rim.
- Turn right at the broken span for the village. The workshop has a sliding door and an exterior switch by the right-hand window. Try stacking crates by the well.
- Walk east along the river to the pale water between gold-tipped posts. The ford slows movement. Deep water returns you to a checkpoint. The bridge is deliberately broken.
- Across the river, follow the bank west to the watermill. Open the sluice at the wheel, then try the gear lever inside the maintenance room. Watch the wheel coast as the flow or clutch changes.
- Follow the cliff path to the journal alcove on the right. Climb between the railings, then go left for the observatory. Toggle the lever inside to ground or suspend three stones. The outside stairway on the right reaches the roof. Return the same way.

## Practice court

Use http://127.0.0.1:5178/?court in development.

1. Press E immediately to take the crate. Walk forward with W through the diamond gate. Hold V to lower, then tap E to leave it. Walk into it, look down, pick it up again and click to toss. X or the wheel turns it in 15° steps. The boulder on the right exceeds the 25-unit limit.
2. Click for mouse capture or drag to turn. The first click captures the mouse where permitted. Hold right mouse to aim. WASD moves relative to view. Shift sprints. Space jumps. Approach the gold-edged brown ledge face-on with empty hands and tap Space to climb. Hold C for the low passage.
3. Try the ramp and stairs at left. Walk onto the wooden crossing beyond the gate and stop. It should carry you sideways. The blue pool marking is dry.
4. Esc pauses and releases capture. Adjust look sensitivity, vertical inversion, reduced motion or field of view. Resume by button or Esc.
