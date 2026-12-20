import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { Input } from "./input";
import { weightArt } from "./weightArt";
import { Game } from "./game";
import { BridgeArt } from "./bridgeArt";
import { MillArt } from "./millArt";
import { valleySurfaces } from "./valleyMaterials";
import { buildValley } from "./valleyArt";
import { cargoArt } from "./cargoArt";
import { blocks } from "./court";
import { makeArt } from "./art";
import { dt, vec, up } from "./physics";

async function start() {
  await R.init();
  const canvas = document.querySelector("canvas")!;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.035, 480);
  const reticle = document.getElementById("reticle")!;
  const input = new Input(canvas),
    g = new Game(!(import.meta.env.DEV && location.search === "?court"));
  const valley = g.valley;
  const feedback = weightArt(scene, g);
  if (!valley) {
    document.getElementById("recover-label")!.hidden = true;
    document.getElementById("recover-key")!.hidden = true;
  }
  if (valley) {
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
  }
  const surfaces = valley ? valleySurfaces() : undefined;
  const millArt =
    g.mill && surfaces ? new MillArt(g.mill, scene, surfaces) : undefined;
  const bridgeArt =
    g.bridge && surfaces ? new BridgeArt(g.bridge, scene, surfaces) : undefined;
  const draw =
    valley && surfaces ? buildValley(scene, valley, surfaces) : undefined;
  if (valley) {
    input.pitch = 0.19;
    document
      .querySelector("canvas")!
      .setAttribute(
        "aria-label",
        "The Silent Valley. WASD moves, E interacts, Escape opens controls.",
      );
  } else
    canvas.setAttribute(
      "aria-label",
      "Practice court. WASD moves, E interacts, Escape opens controls.",
    );
  document.title = valley
    ? "UNBOUND · The Silent Valley"
    : "UNBOUND · The Court";
  const hud = document.createElement("pre");
  hud.hidden = true;
  if (import.meta.env.DEV) document.body.append(hud);

  const art = makeArt(scene, valley ? [] : blocks);
  const objects = [
    { body: g.platform, node: art.platform },
    ...g.loose.map((p) => ({
      body: p.body,
      node: valley ? cargoArt(scene, p) : art.prop(p.material),
    })),
  ].map((o) => ({
    ...o,
    prev: vec(o.body.translation()),
    rot: new T.Quaternion().copy(o.body.rotation()),
  }));
  let redrawPausedFrame = false;
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    redrawPausedFrame = true;
  };
  window.addEventListener("resize", resize);
  resize();
  let last = performance.now(),
    acc = 0,
    previous = g.feet,
    distance = 4;
  if (import.meta.env.DEV)
    Object.defineProperty(window, "court", {
      get: () =>
        structuredClone({
          valley: valley && {
            checkpoint: valley.checkpoint,
            doors: valley.doors.map((d) => d.slide),
            fruit: valley.fruit,
            flow: valley.flow,
            wheel: valley.wheel,
            journal: valley.journal,
            lights: valley.lights,
            lab: valley.lab,
            stones: valley.rocks.map(({ body }) => body.translation()),
            clutch: valley.clutch,
          },
          mill: g.mill?.snapshot(),
          bridge: g.bridge?.snapshot(),
          weight: {
            target: g.weight.target?.id,
            source: g.weight.source?.id,
            receiver: g.weight.receiver?.id,
            preview: g.weight.preview,
          },
          tick: g.tick,
          feet: g.feet,
          grounded: g.grounded,
          motion: g.motion,
          paused: input.paused,
          held: g.hands.held?.id,
          focus: g.hands.focus?.id,
          props: g.props.map((p) => ({
            id: p.id,
            pos: p.body.translation(),
            mass: p.body.mass(),
            rot: p.body.rotation(),
          })),
          platform: g.platform.translation(),
          camera: camera.position,
          distance,
          yaw: input.yaw,
          pitch: input.pitch,
        }),
    });
  renderer.setAnimationLoop((now) => {
    const elapsed = Math.max(0, Math.min((now - last) / 1000, 0.1));
    last = now;
    if (input.paused || document.hidden) {
      acc = 0;
      // Resizing the drawing buffer clears it. Present the frozen scene again.
      if (redrawPausedFrame && !document.hidden) {
        renderer.render(scene, camera);
        redrawPausedFrame = false;
      }
      return;
    }
    if (import.meta.env.DEV && input.take("reset")) location.reload();
    if (import.meta.env.DEV && input.take("court"))
      location.search = valley ? "?court" : "";
    if (import.meta.env.DEV && input.take("hud")) hud.hidden = !hud.hidden;
    acc += elapsed;
    while (acc >= dt) {
      previous = g.feet;
      for (const o of objects) {
        o.prev.copy(o.body.translation());
        o.rot.copy(o.body.rotation());
      }
      g.step(input);
      acc -= dt;
    }
    const alpha = acc / dt;
    for (const { body, node, prev, rot } of objects) {
      const surface = node.children[0];
      if (valley && surface instanceof T.Mesh)
        surface.material.emissive.setHex(
          body === g.hands.focus?.body && !g.hands.held ? 0x51300b : 0,
        );
      node.position.lerpVectors(prev, body.translation(), alpha);
      node.quaternion
        .copy(rot)
        .slerp(new T.Quaternion().copy(body.rotation()), alpha);
    }
    const hero = art.hero;
    hero.position.lerpVectors(previous, g.feet, alpha);
    const diff = g.facing - hero.rotation.y;
    hero.rotation.y +=
      Math.atan2(Math.sin(diff), Math.cos(diff)) *
      (1 - Math.exp(-20 * elapsed));
    art.animate(g.motion, !!g.hands.held, g.speed, elapsed, input.reduced);
    const pivot = hero.position
      .clone()
      .addScaledVector(up, g.crouched ? 0.96 : 1.45);
    camera.rotation.set(-input.pitch, -input.yaw, 0, "YXZ");
    const back = camera.getWorldDirection(new T.Vector3()).negate();
    const aimPoint = pivot.clone().addScaledVector(back, -2.1);
    const arm = back
      .clone()
      .multiplyScalar(input.down("aim") ? 2.45 : 3.85)
      .addScaledVector(
        new T.Vector3(Math.cos(input.yaw), 0, Math.sin(input.yaw)),
        1.15,
      );
    const length = arm.length();
    arm.normalize();
    const max = g.cameraDistance(pivot, arm, length);
    distance = Math.min(max, T.MathUtils.damp(distance, max, 6, elapsed));
    camera.position.copy(pivot).addScaledVector(arm, distance);
    // At a wall, slide up above the shoulder without crossing a lintel.
    if (distance < 1.3) {
      const rise = g.cameraDistance(
        camera.position,
        up,
        (1.3 - distance) * 1.25,
      );
      camera.position.addScaledVector(up, rise);
      const adjusted = camera.position.clone().sub(pivot);
      const reach = adjusted.length();
      adjusted.normalize();
      camera.position
        .copy(pivot)
        .addScaledVector(adjusted, g.cameraDistance(pivot, adjusted, reach));
    }
    camera.lookAt(
      pivot
        .clone()
        .lerp(aimPoint, T.MathUtils.smoothstep(distance, 0, 1.3) * 0.68 + 0.32),
    );
    camera.fov = input.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Shoulder parallax matters when selecting a receiver across the room.
    const target = g.weight.target;
    const point = target
      ? vec(target.body.translation()).project(camera)
      : aimPoint.project(camera);
    reticle.style.top = 50 - point.y * 50 + "%";
    reticle.style.left = 50 + point.x * 50 + "%";
    draw?.((g.tick + alpha) * dt);
    bridgeArt?.update(input.reduced ? 1 : elapsed);
    millArt?.update(elapsed);
    if (import.meta.env.DEV && !hud.hidden) {
      const p = g.hands.held ?? g.hands.focus;
      hud.textContent = [
        valley?.checkpoint ?? "Court",
        g.feet
          .toArray()
          .map((n) => n.toFixed(1))
          .join("  "),
        g.motion,
        p &&
          p.id +
            "  " +
            p.body.mass().toFixed(1) +
            " kg  " +
            p.body.linvel().y.toFixed(2) +
            " m/s Y",
        valley &&
          "Flow " +
            valley.flow.toFixed(2) +
            "  Wheel " +
            valley.speed.toFixed(2) +
            " rad/s  Fruit " +
            valley.fruit,
      ]
        .filter(Boolean)
        .join("\n");
    }

    const placing =
      g.bridge?.preview &&
      g.bridge.preview.fit !== "align" &&
      g.hands.timer <= 0;
    feedback(
      input.reduced,
      placing ? "" : g.bridge?.hint || g.mill?.hint,
      g.bridge?.snaps,
    );
    input.prompt(placing ? g.bridge!.hint : g.hands.prompt);
    renderer.render(scene, camera);
    redrawPausedFrame = false;
  });
}
start().catch((err) => {
  console.error(err);
  document.body.textContent =
    "Unable to start the court. Enable WebGL 2 and WebAssembly, then reload.";
});
