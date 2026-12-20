import * as T from "three";
import { cargoArt } from "./cargoArt";
import { mount, rail, type Work } from "./work";
import type { valleySurfaces } from "./valleyMaterials";
import type { XYZ } from "./types";

const brass = 0xe6b665,
  iron = 0x383e41,
  oak = 0xb57943,
  walnut = 0x996136;
const cube = new T.BoxGeometry();
function boards(parent: T.Object3D, material: T.Material) {
  const list: { position: XYZ; size: XYZ; color: number; angle: number }[] = [];
  return {
    add(position: XYZ, size: XYZ, color: number, angle = 0) {
      list.push({ position, size, color, angle });
    },
    build() {
      const mesh = new T.InstancedMesh(cube, material, list.length);
      const local = new T.Object3D();
      list.forEach(({ position, size, color, angle }, i) => {
        local.position.set(...position);
        local.scale.set(...size);
        local.rotation.z = angle;
        local.updateMatrix();
        mesh.setMatrixAt(i, local.matrix);
        mesh.setColorAt(i, new T.Color(color));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    },
  };
}

export class WorkArt {
  private draws: (() => void)[] = [];
  constructor(
    work: Work,
    scene: T.Scene,
    surfaces: ReturnType<typeof valleySurfaces>,
  ) {
    const metal = new T.MeshStandardMaterial({
      metalness: 0.28,
      roughness: 0.58,
    });
    const timber = boards(scene, surfaces.wood),
      trim = boards(scene, metal);
    for (const { center, size } of work.fixtures) timber.add(center, size, oak);
    for (let i = 0; i < 14; i++)
      timber.add(
        [rail.x, 6.012, 36.65 + i * 0.7],
        [2, 0.036, 0.15],
        i % 2 ? walnut : oak,
      );
    for (const sign of [-1, 1]) {
      trim.add([rail.x + 0.81 * sign, 6.03, 41.23], [0.09, 0.04, 9.8], iron);
      trim.add([32 + 0.65 * sign, 1.06, 16.4], [0.154, 0.205, 0.414], brass);
      trim.add(
        [32 + 0.65 * sign, 1.06, 16.61],
        [0.113, 0.112, 0.03],
        iron,
        Math.PI / 4,
      );
      trim.add([33.7 + 0.67 * sign, 1.77, 17], [0.065, 3.53, 0.17], iron);
      for (const z of [rail.start - 0.99, rail.end + 0.99])
        trim.add([rail.x + sign * 0.81, 6.2, z], [0.26, 0.024, 0.13], brass);
    }
    trim.add([32, 0.58, 16.78], [0.35, 0.35, 0.04], brass, Math.PI / 4);
    trim.add([32, 0.58, 16.81], [0.23, 0.23, 0.04], iron, Math.PI / 4);
    timber.build();
    trim.build();
    const gate = new T.Group();
    const leaves = boards(gate, surfaces.wood),
      braces = boards(gate, metal);
    for (let i = -5; i <= 5; i++)
      leaves.add([0, i * 0.15, 0], [1.36, 0.146, 0.15], i % 2 ? oak : walnut);
    for (const s of [-1, 1]) {
      braces.add([s * 0.46, 0, 0.084], [0.063, 1.66, 0.042], iron);
      braces.add([0, s * 0.665, 0.105], [1.36, 0.075, 0.04], brass);
      braces.add([0.13 * s, 0, 0.097], [0.42, 0.059, 0.044], brass, -s * 0.77);
    }
    leaves.build();
    braces.build();
    scene.add(gate);
    this.draws.push(() => gate.position.copy(work.shutter.translation()));

    const handles = boards(scene, metal);
    for (const sign of [-1, 1]) {
      handles.add([0, 0.39, 1.19 * sign], [0.62, 0.07, 0.07], brass);
      for (const x of [-0.3, 0.3])
        handles.add([x, 0.39, 1.12 * sign], [0.07, 0.08, 0.18], iron);
    }
    const grip = handles.build();
    this.draws.push(() => grip.position.copy(work.cart.body.translation()));
    for (const p of [...work.crates, work.prize, ...work.spindles]) {
      const node = p.kind === "crate" ? cargoArt(scene, p) : new T.Group();
      if (p.kind === "spindle") {
        const shaft = boards(node, metal);
        shaft.add(
          [0, 0, 0],
          [0.98, 0.158, 0.158],
          p.id.endsWith("oak") ? oak : brass,
        );
        for (const s of [-1, 1]) {
          shaft.add([s * 0.375, 0, 0], [0.09, 0.23, 0.23], iron);
          shaft.add([s * 0.4, 0, 0], [0.026, 0.237, 0.236], brass);
          shaft.add([s * 0.118, 0, 0], [0.036, 0.185, 0.185], iron);
        }
        shaft.build();
        scene.add(node);
      }
      this.draws.push(() => {
        node.position.copy(p.body.translation());
        node.quaternion.copy(p.body.rotation());
        if (p === work.mounted) node.rotation.x = work.stroke * 7;
      });
    }
    const ghost = new T.Mesh(
      cube,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    ghost.scale.set(0.98, 0.23, 0.23);
    ghost.position.copy(mount);
    scene.add(ghost);
    // The held spindle can fill the preview. Keep its two bearings readable.
    for (const sign of [-1, 1]) {
      const marker = new T.Mesh(cube, ghost.material);
      marker.scale.set(0.145, 0.57, 0.09);
      marker.position.set(0.66 * sign, 0, 0.995);
      marker.rotation.z = Math.PI / 4;
      ghost.add(marker);
    }
    this.draws.push(() => {
      ghost.visible = !!work.preview;
      ghost.material.color.setHex(
        work.preview === "ready"
          ? 0x91ffdf
          : work.preview === "blocked"
            ? 0xff773f
            : 0xfad882,
      );
    });
    this.update(0);
  }
  update(_dt: number) {
    for (const draw of this.draws) draw();
  }
}
