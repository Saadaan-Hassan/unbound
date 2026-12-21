# UNBOUND · The Silent Valley

This is the legacy level contract. See [The Impossible Street](impossible-street.md) for the current default.

A familiar place has unfamiliar laws. Learn by moving through space and handling objects. The valley is a continuous exploratory level. There is no required order or win condition.

Launch from this directory's parent (unbound) with Node 24 and pnpm 10.33.

```sh
pnpm install --frozen-lockfile
pnpm dev --host 127.0.0.1 --port 5178 --strictPort
```

Open http://127.0.0.1:5178/?valley on a desktop with WebGL 2 and WebAssembly. Restart with the same command after stopping Vite. Refresh for a fresh valley. Reloading clears progress. In development, Backquote reloads, H toggles live readings and F2 switches between valley and court, starting a fresh session.

## A first walk

Click to capture the mouse or drag to look. WASD moves, Shift sprints, Space jumps and C crouches. Aim with right mouse. Look down at small objects. E interacts or releases, X or the wheel turns held cargo, V lowers it and left click tosses after capture. Esc opens settings and releases the mouse.

- At the ridge, push the cart or try carrying the weight on the right. The gold lever on the nearby stone bench returns loose items and displaced stones. Open doors before taking cargo through them.
- The orchard is left of the downhill trail. Pick a low berry from the nearest row or take one from the ground by the basket. Hold it over the opening and release. The basket has a physical bottom and walls. Lift it by aiming at its rim.
- Turn right at the broken span for the village. The workshop has a sliding door and an exterior switch by the right-hand window. Try stacking crates by the well.
- Walk east along the river to the pale water between gold-tipped posts. The ford slows movement. Deep water returns you to a checkpoint. The two bridge repairs below are optional. Taking the ford leaves the span untouched.
- Across the river, follow the bank west to the watermill. Open the sluice at the wheel, then try the gear lever inside the maintenance room. Watch the wheel coast as the flow or clutch changes.
- Follow the cliff path to the journal alcove on the right. Climb between the railings, then go left for the observatory. Toggle the lever inside to ground or suspend three stones. The outside stairway on the right reaches the roof. Return the same way.

## Meet the valley

Look a little to the right on the starting ridge. **Esme** has a telescope and a dark violet coat. Approach empty-handed and aim at her face. Press **E** to talk, then E again if a follow-up question appears. Walk away to end the exchange. She walks down to the village and returns. Subtitles work without sound. Esc offers optional spoken dialogue when the browser has a local English voice.

- **Orchard.** Find **Ivo** in the straw hat west of the downhill trail. Pick up a berry, hold it over the open basket and drop it with E. Aim down at the rim, lift the basket and set it on the brass-marked workbench. Wait for it to settle. Each fruit earns credit once. Move the log off the grate beside the shed to water the lower beds. Try moving a crate into Ivo’s route, then give him room to walk around it.
- **Freight cart.** On the left of the ridge, take a crate from beside the rails. Approach the cart and release it over the bed. Look down at either end, press E to grip and walk forward or backward along the rails. Press E to let go. Aim at the top of the crate to unload.
- **Workshop.** Enter the building in the eastern village. Carry either spindle to the brass sockets on the back counter. Turn with X if needed. When the preview aligns, press E to seat the spindle and E again to wind the shutter. Retrieve the crate behind it. B returns local parts once you stand clear of the storeroom and spindle starting spots.
- **Mill.** Look for **Mara** in the rust-coloured coat. Watch her demonstrate the governor at the courtyard bench. You can try it yourself with E. Aim at her face to talk, or lower your gaze to operate the sluice. Try loading the plate inside the mill, then return to her.
- **Discovery.** Reach the sheltered alcove east of the cliff railings. Press E to take the illustrated journal. J reopens or folds the sketch. Follow the clue to the observatory and look directly at the suspended stones before finding Esme again.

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

## Prompt 05 · Seeing and hearing the valley

Walk down the ridge toward the water. Listen for the landing after jumping, then try the muddy bank, shallow eastern ford and plank walkway outside the mill. Open the sluice and close it again. The spill follows the water supply while the axle and gear sounds follow rotation. A completed Weight Transfer hums until the pair is restored. The observatory has a quiet chord while the stones are suspended.

Open **Esc** for [controls and audio levels](evidence/afternoon/options.jpg). Performance mode trades sun shadows, distant grass and pollen for fewer draws and caps pixel ratio at one. Reduced motion and pulsing suppress decorative movement while keeping physical state changes visible. Larger subtitles are independent of sound. Master, environment, gameplay, music and speech levels apply to this session. Speech is opt-in on browsers with local English voices. You can walk away mid-line. Pause silences the game and cancels speech. Resume keeps the current subtitle until its normal expiry.
