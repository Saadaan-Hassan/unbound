import * as T from "three";
import { cargoArt } from "./cargoArt";
import { liftX, liftZ, high, type Mill } from "./mill";
import type { XYZ } from "./types";
import type { valleySurfaces } from "./valleyMaterials";

const brass = 0xd8a14b,
  bronze = 0x9a6138,
  iron = 0x3e4b4b,
  oak = 0xba9366;
const cube = new T.BoxGeometry();
const metal = new T.MeshStandardMaterial({ roughness: 0.58, metalness: 0.28 });

// One batch per moving assembly, with the same transform as its collider.
function joinery(parent: T.Object3D, material: T.Material = metal) {
  const pieces: { at: XYZ; size: XYZ; tint: number; rotation: XYZ }[] = [];
  function add(at: XYZ, size: XYZ, tint: number, rotation: XYZ = [0, 0, 0]) {
    pieces.push({ at, size, tint, rotation });
  }
  function finish() {
    const mesh = new T.InstancedMesh(cube, material, pieces.length);
    const part = new T.Object3D();
    pieces.forEach(({ at, size, tint, rotation }, i) => {
      part.position.set(...at);
      part.rotation.set(...rotation);
      part.scale.set(...size);
      part.updateMatrix();
      mesh.setMatrixAt(i, part.matrix);
      mesh.setColorAt(i, new T.Color(tint));
    });
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  return { add, finish };
}

function basket(root: T.Group) {
  const frame = joinery(root);
  frame.add([0, -0.04, 0], [0.61, 0.52, 0.61], 0x222a2c);
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) {
      frame.add([0.13 * i, 0, s * 0.314], [0.048, 0.61, 0.046], iron);
      frame.add([s * 0.314, 0, 0.13 * i], [0.046, 0.61, 0.048], iron);
    }
    for (const t of [-1, 1]) {
      frame.add([0, 0.294 * t, s * 0.311], [0.68, 0.075, 0.054], bronze);
      frame.add([s * 0.311, 0.294 * t, 0], [0.054, 0.075, 0.68], bronze);
      frame.add([s * 0.299, 0, t * 0.299], [0.081, 0.684, 0.081], brass);
    }
    frame.add([0, 0.21, 0.349 * s], [0.295, 0.054, 0.054], brass);
    frame.add([0.349 * s, 0.21, 0], [0.054, 0.054, 0.295], brass);
    frame.add([0, -0.044, 0.338 * s], [0.18, 0.18, 0.022], brass, [
      0,
      0,
      Math.PI / 4,
    ]);
  }
  for (let i = -3; i <= 3; i++)
    frame.add([0, 0.316, i * 0.088], [0.6, 0.043, 0.045], iron);
  frame.finish();
}

function cog(scene: T.Scene, x: number, y: number, z: number) {
  const gear = joinery(scene);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    gear.add(
      [0.39 * Math.cos(a), 0.39 * Math.sin(a), 0],
      [0.126, 0.166, 0.076],
      bronze,
      [0, 0, a],
    );
    gear.add(
      [0.484 * Math.cos(a), 0.484 * Math.sin(a), 0],
      [0.098, 0.073, 0.06],
      brass,
      [0, 0, a],
    );
    if (i % 4 === 0)
      gear.add([0, 0, 0], [0.775, 0.066, 0.043], iron, [0, 0, a / 2]);
  }
  gear.add([0, 0, 0.035], [0.17, 0.17, 0.096], brass, [0, 0, Math.PI / 4]);
  const node = gear.finish();
  node.position.set(x, y, z);
  return node;
}

function signal(scene: T.Scene, x: number, y: number, z: number) {
  const m = new T.Mesh(
    new T.OctahedronGeometry(0.125),
    new T.MeshStandardMaterial({ color: brass }),
  );
  m.position.set(x, y, z);
  scene.add(m);
  return (active: boolean) => {
    m.material.emissive.setHex(active ? 0x4eb49b : 0x492910);
    m.material.color.setHex(active ? 0x83f3c9 : brass);
  };
}

export class MillArt {
  private readonly animate: (() => void)[] = [];

  constructor(
    mill: Mill,
    scene: T.Scene,
    surfaces: ReturnType<typeof valleySurfaces>,
  ) {
    for (const p of mill.cargo) {
      const node =
        p.kind === "weight" || p.kind === "crate"
          ? cargoArt(scene, p)
          : new T.Group();
      if (p.kind === "stone") {
        const mesh = new T.Mesh(
          new T.DodecahedronGeometry(0.46, 1),
          surfaces.stone,
        );
        mesh.castShadow = mesh.receiveShadow = true;
        node.add(mesh);
      } else if (p.kind === "iron") basket(node);
      scene.add(node);
      this.animate.push(() => {
        node.position.copy(p.body.translation());
        node.quaternion.copy(p.body.rotation());
      });
    }

    const timber = joinery(scene, surfaces.wood);
    for (const { center, size } of mill.fixtures) timber.add(center, size, oak);

    for (const plate of [mill.free, mill.plate]) {
      const { x, y, z } = plate;
      const scale = joinery(scene);
      scale.add([0, -0.026, 0], [2.3, 0.05, 2.3], iron);
      for (let i = -4; i <= 4; i++)
        scale.add(
          [i * 0.218, -0.008, 0],
          [0.212, 0.02, 1.96],
          i % 2 ? 0x657076 : 0x536064,
        );
      for (const s of [-1, 1]) {
        scale.add([0, -0.012, s * 1.055], [2.26, 0.032, 0.075], brass);
        scale.add([s * 1.055, -0.012, 0], [0.075, 0.032, 2.26], brass);
        for (const t of [-1, 1]) {
          scale.add([s * 0.38, 0.004, t * 0.38], [1.1, 0.01, 0.037], brass, [
            0,
            (-s * t * Math.PI) / 4,
            0,
          ]);
          scale.add([s * 0.88, 0.004, t * 0.88], [0.112, 0.011, 0.112], brass, [
            0,
            Math.PI / 4,
            0,
          ]);
        }
      }
      const panel = scale.finish();
      const free = plate === mill.free;
      const spindle = free ? 6.96 : 1.78;
      if (!free) timber.add([x, 1.55, -22.36], [0.36, 1.27, 0.28], oak);
      const gear = cog(scene, x, spindle, free ? 36.7 : -22.12);
      const light = signal(scene, x, spindle, gear.position.z + 0.13);
      this.animate.push(() => {
        panel.position.set(x, plate.top, z);
        gear.rotation.z = free
          ? mill.gear
          : (mill.top - 0.22) * 2 + (plate.y + 0.05 - plate.top) * 14;
        light(plate.active);
      });
    }

    // Timber frame, paired guide ropes, planked deck and linked lever posts.
    const rig = joinery(scene);
    for (const s of [-1, 1]) {
      const z = liftZ + 1.12 * s;
      timber.add([liftX - 0.7, 6.12, z], [1.78, 0.19, 0.22], oak);
      timber.add([liftX - 1, 5.72, z], [1.1, 0.13, 0.16], oak, [0, 0, 0.71]);
      rig.add([liftX - 1.33, 3, z], [0.056, 6, 0.06], iron);
      const rope = new T.Mesh(
        cube,
        new T.MeshStandardMaterial({ color: 0xb99260 }),
      );
      scene.add(rope);
      this.animate.push(() => {
        rope.position.set(liftX - 1.12, (mill.top + 6.13) / 2, z);
        rope.scale.set(0.047, 6.13 - mill.top, 0.047);
      });
      for (const x of [-18.48, -15.58]) {
        timber.add([x, high + 0.48, liftZ + s * 1.42], [0.14, 1, 0.14], oak);
        rig.add([x, high + 0.98, liftZ + s * 1.42], [0.17, 0.085, 0.17], brass);
      }
      timber.add(
        [-17, high + 0.5, liftZ + 1.42 * s],
        [3.24, 0.107, 0.095],
        oak,
      );
      timber.add(
        [-17.03, high - 0.64, liftZ + s * 1.31],
        [1.81, 0.19, 0.19],
        oak,
        [0, 0, 0.62],
      );
    }
    const deck = joinery(scene, surfaces.wood);
    for (let i = -4; i <= 4; i++)
      deck.add([i * 0.288, 0, 0], [0.281, 0.2, 2.6], i % 2 ? oak : 0xe4b881);
    const floor = deck.finish();
    const edging = joinery(scene);
    for (const s of [-1, 1]) {
      edging.add([0, 0, s * 1.26], [2.6, 0.21, 0.082], brass);
      edging.add([s * 1.26, 0, 0], [0.082, 0.21, 2.6], brass);
      edging.add([s * 0.3, 0.105, 0], [0.87, 0.012, 0.07], brass, [
        0,
        -s * 0.64,
        0,
      ]);
    }
    const trim = edging.finish();
    this.animate.push(() => {
      floor.position.copy(mill.lift.body.translation());
      trim.position.copy(floor.position);
    });
    for (const handle of mill.handles) {
      const { x, y, z } = handle.body.translation();
      rig.add([x, y, z - 0.092], [0.58, 0.68, 0.064], iron);
      const light = signal(scene, x, y + 0.54, z);
      const lever = joinery(scene);
      lever.add([0, 0, 0], [0.062, 0.56, 0.075], brass);
      lever.add([0, 0.23, 0], [0.154, 0.145, 0.145], 0xffbd53);
      lever.add([0, -0.23, 0], [0.135, 0.122, 0.122], bronze);
      const arm = lever.finish();
      arm.position.set(x, y, z);
      this.animate.push(() => {
        light(mill.plate.active);
        arm.quaternion.copy(handle.body.rotation());
      });
    }
    // Compass rose set flush in the lookout deck. The arrow points uphill.
    const rose = joinery(scene);
    const bearing = Math.atan2(17, 20.5);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      rose.add(
        [0.83 * Math.cos(a), 0, 0.83 * Math.sin(a)],
        [0.067, 0.012, 0.338],
        brass,
        [0, -a, 0],
      );
      if (i % 2 === 0)
        rose.add(
          [0.64 * Math.cos(a), 0, 0.64 * Math.sin(a)],
          [0.178, 0.015, 0.045],
          iron,
          [0, -a, 0],
        );
    }
    rose.add([0, 0, 0], [0.066, 0.023, 1.33], brass);
    rose.add([0, 0.004, -0.59], [0.195, 0.025, 0.195], brass, [
      0,
      Math.PI / 4,
      0,
    ]);
    const compass = rose.finish();
    compass.position.set(-17, high + 0.008, liftZ);
    compass.rotation.y = -bearing;
    const ring = signal(scene, -17, high + 0.086, liftZ);
    this.animate.push(() => ring(mill.discovered));
    timber.finish();
    rig.finish();
    this.update(0);
  }

  update(_dt: number) {
    for (const draw of this.animate) draw();
  }
}
