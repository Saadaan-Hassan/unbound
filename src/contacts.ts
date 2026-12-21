import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { Game } from "./game";

// One soft contact batch, aligned to the actual supporting face, including
// slopes and moving decks. Fade out in flight and omit distant cargo.
export function contactsUnder(
  scene: T.Scene,
  game: () => Game,
  hero: T.Object3D,
  objects: { node: T.Object3D }[],
) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#211415b0");
  gradient.addColorStop(1, "#21141500");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const batch = new T.InstancedMesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      depthWrite: false,
      transparent: true,
    }),
    objects.length + 1,
  );
  batch.frustumCulled = false;
  scene.add(batch);
  const pose = new T.Object3D(),
    front = new T.Vector3(0, 0, 1),
    down = new T.Vector3(0, -1, 0);
  return () => {
    const g = game();
    batch.count = 0;
    for (let i = -1; i < objects.length; i++) {
      const p = g.loose[i];
      const center = p ? objects[i].node.position : hero.position;
      if (center.distanceToSquared(hero.position) > 225) continue;
      const origin = center.clone();
      if (!p) origin.y += 0.15;
      const radius =
        p?.half?.[1] ?? (p?.id === "boulder" ? 0.55 : p ? 0.35 : 0.15);
      const hit = g.world.castRayAndGetNormal(
        new R.Ray(origin, down),
        radius + 0.62,
        false,
        undefined,
        undefined,
        p?.collider ?? g.capsule,
        p?.body ?? g.body,
      );
      if (!hit || hit.normal.y < 0.5) continue;
      pose.position
        .copy(origin)
        .addScaledVector(down, hit.timeOfImpact - 0.016);
      pose.quaternion.setFromUnitVectors(
        front,
        new T.Vector3().copy(hit.normal),
      );
      const scale = Math.min(1, 1 - (hit.timeOfImpact - radius) / 0.62);
      pose.scale.set(
        Math.min(0.75, p?.half?.[0] ?? 0.46) * scale,
        Math.min(0.75, p?.half?.[2] ?? 0.38) * scale,
        1,
      );
      pose.updateMatrix();
      batch.setMatrixAt(batch.count++, pose.matrix);
    }
    batch.instanceMatrix.needsUpdate = true;
  };
}
