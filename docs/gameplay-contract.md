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
- Walk east along the river to the pale water between gold-tipped posts. The ford slows movement. Deep water returns you to a checkpoint. The two bridge repairs below are optional. Taking the ford leaves the span untouched.
- Across the river, follow the bank west to the watermill. Open the sluice at the wheel, then try the gear lever inside the maintenance room. Watch the wheel coast as the flow or clutch changes.
- Follow the cliff path to the journal alcove on the right. Climb between the railings, then go left for the observatory. Toggle the lever inside to ground or suspend three stones. The outside stairway on the right reaches the roof. Return the same way.

## Weight Transfer

Aim with the dot. A gold ring marks a loose target. Press **Q** to take weight from it, aim at a second object and check the projected weights before pressing **F**. The amber end of the thread loses weight and the blue end gains it. **R** cancels a mark or restores both original weights. Right mouse narrows the camera distance if you want a closer view.

You can move up to 60 kg per transfer. Keep both objects in sight and within 12 m of you and each other. Only one pair can be active. A carryable object must weigh 25 kg or less. Drop held cargo before starting another transfer. The orchard basket and cart have multiple colliders and cannot exchange weight.

- **Ridge gear.** Go right from the starting view, past the bench. Transfer weight from the round stone to the crate, then walk against the crate to push it onto the brass-edged plate. Try R while it sits on the plate.
- **Broken Crossing.** Walk downhill. On the left, aim at the end of the fallen beam, mark it with Q and transfer to the small brass-bound box. Look back at the beam, use E to pick it up, then face across the river. Walk out on the left side of the approach. X turns the beam in 15° increments if needed. When the outline turns turquoise, E seats it and restores the pair. Walk across.
- **Stone route.** On the right, lighten and carry one block at a time. Use the same receiver each time. Set the nearest block from the bank, then stand on each new stone to set the next one. Orange warns of a blocked landing.
- **Mill.** Past the river, head left to the wheel and open the maintenance room. Load the 42 kg plate on the left. Transfer from the rock to the iron basket, then push the basket sideways. Alternatively, carry both 22 kg weights from the right and set them side by side. Leave through the door and walk around the east wall to the lift. Stand in the centre, face the brass lever and press E. Step right onto the lookout. Use the upper lever to return.
- **Recovery.** B returns nearby encounter pieces. Stand clear of their starting spots and step off the crossing before resetting it. The ridge bench returns cargo across the valley. Esc opens controls and sound settings.

## Practice court

Use http://127.0.0.1:5178/?court in development.

1. Press E immediately to take the crate. Walk forward with W through the diamond gate. Hold V to lower, then tap E to leave it. Walk into it, look down, pick it up again and click to toss. X or the wheel turns it in 15° steps. The boulder on the right exceeds the 25-unit limit.
2. Click for mouse capture or drag to turn. The first click captures the mouse where permitted. Hold right mouse to aim. WASD moves relative to view. Shift sprints. Space jumps. Approach the gold-edged brown ledge face-on with empty hands and tap Space to climb. Hold C for the low passage.
3. Try the ramp and stairs at left. Walk onto the wooden crossing beyond the gate and stop. It should carry you sideways. The blue pool marking is dry.
4. Esc pauses and releases capture. Adjust look sensitivity, vertical inversion, reduced motion or field of view. Resume by button or Esc.
