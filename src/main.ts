import R from "@dimforge/rapier3d-compat";
import * as T from "three";
import { Input } from "./input";
import { Game } from "./game";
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
    camera = new T.PerspectiveCamera(64, 1, 0.035, 95);
  const reticle = document.getElementById("reticle")!;
  const input = new Input(canvas),
    g = new Game();
  const art = makeArt(scene, blocks);
  const objects = [
    { body: g.platform, node: art.platform },
    ...g.props.map((p) => ({ body: p.body, node: art.prop(p.material) })),
  ].map((o) => ({
    ...o,
    prev: vec(o.body.translation()),
    rot: new T.Quaternion().copy(o.body.rotation()),
  }));
  const resize = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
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
      return;
    }
    if (import.meta.env.DEV && input.take("reset")) location.reload();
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
    const point = aimPoint.project(camera);
    reticle.style.top = 50 - point.y * 50 + "%";
    reticle.style.left = 50 + point.x * 50 + "%";
    input.prompt(g.hands.prompt);
    renderer.render(scene, camera);
  });
}
start().catch((err) => {
  console.error(err);
  document.body.textContent =
    "Unable to start the court. Enable WebGL 2 and WebAssembly, then reload.";
});
