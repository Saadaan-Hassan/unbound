import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { architecture } from "./structures";
import { landscape } from "./landscape";
import { weathered, valleySurfaces } from "./valleyMaterials";
import { fixtures } from "./terrain";
import { controls, type Valley } from "./valley";
import type { XYZ } from "./types";

export function buildValley(
  scene: T.Scene,
  v: Valley,
  surfaces: ReturnType<typeof valleySurfaces>,
) {
  const river = landscape(scene, surfaces);
  const windows = architecture(scene, surfaces);
  // Decorative bucket shares the well collider. Loading never gates gameplay.
  new GLTFLoader()
    .loadAsync(import.meta.env.BASE_URL + "bucket.glb")
    .then(({ scene: bucket }) => {
      bucket.scale.setScalar(1.28);
      for (const pos of [
        [27, 1.02, 25],
        [35.2, 1.05, 19.5],
      ] as XYZ[]) {
        const detail = new T.LOD();
        detail.position.set(...pos);
        detail.addLevel(bucket.clone(), 0);
        detail.addLevel(new T.Group(), 24, 0.1);
        scene.add(detail);
      }
    })
    .catch(() => console.warn("Well bucket unavailable"));

  const cube = new T.BoxGeometry(),
    stone = new T.DodecahedronGeometry(1),
    cliffStone = new T.DodecahedronGeometry(1, 1);
  const timber = 0x694032,
    copper = 0xba6839,
    gold = 0xf8bd59,
    slate = 0x314243;
  const materials = new Map<number, T.MeshStandardMaterial>();
  function mesh(
    parent: T.Object3D,
    color: number,
    size: XYZ,
    at: XYZ,
    shape: T.BufferGeometry = cube,
  ) {
    if (!materials.has(color))
      materials.set(color, new T.MeshStandardMaterial({ color }));
    const m = new T.Mesh(shape, materials.get(color)!);
    m.position.set(...at);
    m.scale.set(...size);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function group(p: XYZ) {
    const g = new T.Group();
    g.position.set(...p);
    scene.add(g);
    return g;
  }
  const batches = new Map<T.BufferGeometry, ReturnType<typeof mesh>[]>();
  function fixed(
    color: number,
    size: XYZ,
    at: XYZ,
    shape = cube as T.BufferGeometry,
    tilt = 0,
  ) {
    const m = mesh(scene, color, size, at, shape);
    m.rotation.x = tilt;
    if (!batches.has(shape)) batches.set(shape, []);
    batches.get(shape)!.push(m);
    return m;
  }
  for (const {
    id,
    center: [x, y, z],
    size,
    tilt,
  } of fixtures) {
    if (id.startsWith("ford") || id.startsWith("span") || id === "machine")
      continue;
    if (id.startsWith("rock")) {
      const high = size[1] * 0.76;
      // Keep the dressed cliff face behind the observatory rear wall.
      const behindTower = z === -51 && Math.abs(x) < 13;
      const depth = behindTower ? size[2] * 0.5 : size[2] * 0.94;
      const rock = fixed(
        0x939c8a,
        [size[0] * 0.94, high, depth],
        [x, y, z],
        cliffStone,
      );
      rock.rotation.y = behindTower ? 0 : x * z;
      fixed(
        0x627552,
        [size[0] * 0.91, high * 0.32, depth * 0.93],
        [x, y + high * 0.67, z],
        stone,
      );
    } else if (id.startsWith("pear")) {
      fixed(timber, size, [x, y, z]);
      if (z === 24) fixed(timber, [0.07, 0.58, 0.07], [x, 1.72, z + 1.1]);
      for (let j = 0; j < 3; j++)
        fixed(
          [0x648437, 0x93a34d, 0x527543][j],
          [1.5, 1.3, 1.5],
          [
            x + Math.sin(j * 4) * 0.67,
            2.7 + j * 0.42,
            z + Math.cos(j * 4) * 0.53,
          ],
          stone,
        );
      for (let j = 0; j < 9; j++)
        fixed(
          0xe54d31,
          [0.15, 0.19, 0.15],
          [
            x + Math.cos(j * 7) * 1.4,
            2.42 + Math.sin(j * 39) * 0.49,
            z + Math.sin(j * 7) * 1.45,
          ],
          stone,
        );
    } else if (id === "tools" || id === "bench") {
      const top = y + size[1] / 2;
      for (let j = -1; j <= 1; j++) {
        fixed(
          [0x966341, 0x825136, 0x956949][j + 1],
          [size[0], 0.125, 0.322],
          [x, top - 0.063, z + j * 0.333],
        );
        for (const sign of [-1, 1])
          fixed(
            slate,
            [0.038, 0.009, 0.038],
            [x + sign * 0.86, top + 0.003, z + j * 0.333],
          );
      }
      for (const sign of [-1, 1]) {
        fixed(timber, [0.19, 0.14, 0.95], [x + sign * 0.86, top - 0.18, z]);
        for (const end of [-1, 1])
          fixed(
            0x674537,
            [0.17, size[1] - 0.22, 0.16],
            [x + sign * 0.86, y - 0.11, z + end * 0.32],
          );
      }
      fixed(timber, [1.88, 0.12, 0.15], [x, top - 0.57, z]);
    } else
      fixed(
        id.startsWith("rail") || id.startsWith("fence") ? timber : 0x837b68,
        size,
        [x, y, z],
        cube,
        tilt,
      );
  }
  // One instanced batch per shape for cliffs, orchard, guardrails and furniture.
  const grain = weathered(surfaces.wood);
  grain.vertexColors = false; // instanceColor supplies the paint
  for (const [geo, pieces] of batches) {
    const batch = new T.InstancedMesh(
      geo,
      geo === cliffStone
        ? surfaces.stone
        : geo === cube
          ? grain
          : new T.MeshStandardMaterial(),
      pieces.length,
    );
    pieces.forEach((m, i) => {
      m.updateMatrix();
      batch.setMatrixAt(i, m.matrix);
      batch.setColorAt(i, m.material.color);
      scene.remove(m);
    });
    batch.castShadow = batch.receiveShadow = true;
    scene.add(batch);
  }
  const panels = v.doors.map((d) => {
    const g = group([0, 0, 0]);
    for (let i = -3; i <= 3; i++)
      mesh(
        g,
        i % 2 ? 0x815334 : 0x975f39,
        [0.327, 2.52, 0.16],
        [i * 0.34, 0, 0],
      );
    for (const s of [-1, 1]) {
      mesh(g, slate, [2.38, 0.16, 0.21], [0, s * 0.91, 0]);
      mesh(g, gold, [0.14, 0.35, 0.32], [0.82, -0.16, s * 0.13]);
    }
    mesh(g, copper, [0.18, 2.8, 0.19], [0, 0, 0]).rotation.z = -0.84;
    return g;
  });
  const knobs = Object.entries(controls).map(([k, at]) => {
    const g = group(at);
    if (k === "journal") {
      mesh(g, 0x833a2c, [0.65, 0.16, 0.45], [0, 0, 0]);
      mesh(g, gold, [0.12, 0.18, 0.46], [0.14, 0, 0]);
    } else {
      mesh(g, slate, [0.48, 0.44, 0.26], [0, -0.14, 0]);
      if (k === "clutch" || k === "sluice" || k === "lab")
        mesh(g, timber, [0.21, 0.86, 0.21], [0, -0.57, 0]);
      const handle = mesh(g, copper, [0.1, 0.75, 0.1], [0, 0.14, 0.2]);
      const cap = mesh(handle, gold, [2.35, 0.3, 2.35], [0, 0.5, 0]);
      cap.material.emissive.setHex(0x713a11);
    }
    return { k, g };
  });
  const wheel = group([-31, 2.12, -15]),
    gear = group([-28.18, 2.12, -15.15]);
  for (const [obj, r, n] of [
    [wheel, 2.45, 16],
    [gear, 0.6, 12],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n;
      mesh(
        obj,
        copper,
        [0.19, r * 0.17, 0.85],
        [Math.cos(a) * r, Math.sin(a) * r, 0],
      ).rotation.z = a;
      if (i % 2 === 0)
        mesh(obj, timber, [r * 2, 0.12, 0.33], [0, 0, 0]).rotation.z = a;
    }
    for (const s of [-1, 1])
      mesh(
        obj,
        timber,
        [1, 1, 1],
        [0, 0, s * 0.31],
        new T.TorusGeometry(r * 0.9, 0.1, 6, 36),
      );
    mesh(obj, gold, [0.28, 0.28, 0.58], [0, 0, 0], stone);
  }
  const gate = mesh(scene, timber, [1.9, 1.2, 0.15], [-31, 0.55, -13.7]);
  const ripples = Array.from({ length: 16 }, (_, i) =>
    mesh(
      scene,
      0xc6ece5,
      [0.45, 0.035, 0.08],
      [-31 + Math.sin(i * 83) * 0.6, 0.09, -13],
    ),
  );
  // A single unshadowed light serves the nearest interior. Each pool falls
  // to zero before crossing the midpoint between buildings.
  const light = new T.PointLight(0xffb652, 0, 7);
  const village = new T.Vector3(32, 2.25, 21),
    mill = new T.Vector3(-26, 2.65, -21),
    lab = new T.Vector3(0, 9.1, -43.7);
  scene.add(light);

  // Panels and wheel assemblies only move as units. Keep their local pivots
  // and submit all the rigid box details together.
  const rigid = grain;
  for (const assembly of [...panels, wheel, gear]) {
    const parts = assembly.children.filter(
      (m): m is T.Mesh<T.BoxGeometry, T.MeshStandardMaterial> =>
        m instanceof T.Mesh && m.geometry === cube,
    );
    const batch = new T.InstancedMesh(cube, rigid, parts.length);
    parts.forEach((part, i) => {
      part.updateMatrix();
      batch.setMatrixAt(i, part.matrix);
      batch.setColorAt(i, part.material.color);
      assembly.remove(part);
    });
    batch.castShadow = batch.receiveShadow = true;
    assembly.add(batch);
  }
  const bulbs = [-1, 1].map((s) =>
    mesh(scene, 0xffcd72, [0.28, 0.42, 0.28], [32 + s * 2, 2.5, 22.4], stone),
  );
  const stones = v.rocks.map(({ radius }) =>
    mesh(scene, 0x847ea6, [radius, radius, radius], [0, 0, 0], stone),
  );

  return (t: number, reduced = false, low = false, player?: T.Vector3) => {
    river(reduced ? 0 : t, low, player, reduced);
    windows(v.lights, v.lab);
    panels.forEach((g, i) => g.position.copy(v.doors[i].body.translation()));
    knobs.forEach(({ k, g }) => {
      if (k === "reset") return;
      if (k === "journal") g.visible = !v.journal;
      else
        g.children.at(-1)!.rotation.z = v[
          k as "sluice" | "clutch" | "lab" | "lights"
        ]
          ? -0.72
          : 0.72;
    });
    const atMill = player && player.distanceToSquared(mill) < 144;
    const atLab = player && player.distanceToSquared(lab) < 144;
    light.position.copy(atMill ? mill : atLab ? lab : village);
    light.color.setHex(atMill ? 0x92d5ff : atLab ? 0xb69aff : 0xffb652);
    const power = atMill ? 38 : atLab ? (v.lab ? 32 : 0) : v.lights ? 75 : 0;
    const distance = player?.distanceTo(light.position) ?? 0;
    light.intensity = power * (1 - T.MathUtils.smoothstep(distance, 7, 12));
    bulbs[0].material.emissive.setHex(v.lights ? 0xffab31 : 0);
    stones.forEach((m, i) => {
      m.position.copy(v.rocks[i].body.translation());
      m.quaternion.copy(v.rocks[i].body.rotation());
      m.material.emissive.setHex(v.lab ? 0x564078 : 0);
    });
    wheel.rotation.z = v.wheel;
    gear.rotation.z = -4 * v.wheel;
    gate.position.y = 0.55 + v.flow * 1.45;
    const stream = v.discharge;
    ripples.forEach((m, i) => {
      m.visible = v.flow > 0.03;
      m.position.z = -13.6 + ((i * 0.61 + stream) % 9.5);
    });
  };
}
