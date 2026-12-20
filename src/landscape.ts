import * as T from "three";
import type { Block, XYZ } from "./types";
import { height, ground } from "./terrain";

function sampler(seed: number) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const plant = sampler(528);
const landmarks = [
  [0, 38],
  [-35, 22],
  [32, 22],
  [0, 0],
  [-26, -16],
  [22, -25],
  [0, -43],
];
function protectedArea(x: number, z: number) {
  return (
    (x < -38 && x > -59 && z > 13 && z < 28) ||
    (Math.abs(z + 30) < 9 && x > 10 && x < 33) ||
    Math.abs(x) < 5 ||
    Math.abs(Math.abs(z) - 12) < 3 ||
    Math.abs(z) < 6 ||
    Math.abs(x - 42) < 5 ||
    (z < 0 && Math.abs(x - 22) < 5) ||
    landmarks.some(([a, b]) => Math.hypot(x - a, z - b) < 11)
  );
}

// Keep the navigable clearings constant even if visual detail changes.
export const obstacles: Block[] = [];
for (let i = 0; i < 500; i++) {
  const x = plant() * 134 - 67,
    z = plant() * 94 - 47;
  if (
    protectedArea(x, z) ||
    obstacles.some((o) => Math.hypot(o.center[0] - x, o.center[2] - z) < 3)
  )
    continue;
  if (Math.abs(x) < 50 && Math.abs(z) < 40 && plant() < 0.64) continue;
  const rock = plant() < 0.18;
  const h = rock ? 0.8 + plant() * 1.6 : 4 + plant() * 4;
  const w = rock ? h * 1.18 : h * 0.071;
  obstacles.push({
    id: (rock ? "crag" : "cedar") + i,
    center: [x, height(x, z) + h * 0.5, z],
    size: [w, h, w],
  });
}

function sky(scene: T.Scene) {
  scene.background = new T.Color(0xffedce);
  scene.fog = new T.FogExp2(0xd9e6de, 0.009);
  const sun = new T.DirectionalLight(0xffe5b7, 2.38);
  sun.position.set(-64, 98, -45);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -84,
    right: 84,
    top: 74,
    bottom: -74,
    near: 10,
    far: 225,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00028;
  scene.add(sun, new T.HemisphereLight(0xe2f3ff, 0xc0a784, 1.68));
  const sphere = new T.SphereGeometry(330, 48, 42);
  const p = sphere.attributes.position;
  const colors: number[] = [];
  const skyBlue = new T.Color(0x659fd0);
  for (let i = 0; i < p.count; i++) {
    const altitude = p.getY(i) / 330;
    const glow = Math.max(
      0,
      1 -
        Math.hypot(
          p.getX(i) / 330 + 0.49,
          altitude - 0.36,
          p.getZ(i) / 330 + 0.8,
        ),
    );
    const c = new T.Color(0xffefd1).lerp(
      skyBlue,
      Math.min(1, Math.max(0, altitude * 1.45)) ** 0.72,
    );
    c.lerp(new T.Color(0xfff6d9), glow ** 5);
    colors.push(c.r, c.g, c.b);
  }
  sphere.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  scene.add(
    new T.Mesh(
      sphere,
      new T.MeshBasicMaterial({
        side: T.BackSide,
        fog: false,
        vertexColors: true,
      }),
    ),
  );
}

// A single reusable grain tile. Path colour and wet banks are baked separately
// per ground vertex so the path follows the same slope as the collider.
function soil(scene: T.Scene, random: () => number) {
  const geo = ground.clone();
  const pos = geo.attributes.position;
  const n = geo.attributes.normal;
  const colors: number[] = [],
    uv: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const variation =
      Math.sin(z * 0.8) * Math.cos(x * 0.36) * 0.19 +
      Math.sin(0.33 * x + 0.23 * z) * 0.24 +
      random() * 0.16;
    const tint = new T.Color(0x54855b).lerp(
      new T.Color(0xa8b956),
      0.46 + variation,
    );
    tint.lerp(new T.Color(0xb2ad69), T.MathUtils.smoothstep(y, 2, 8) * 0.32);
    tint.lerp(
      new T.Color(0x938265),
      T.MathUtils.smoothstep(1 - n.getY(i), 0.08, 0.32) * 0.6,
    );
    if (Math.abs(z) <= 5)
      tint.lerp(new T.Color(0x938471), Math.abs(z) <= 4 ? 1 : 0.36);
    const track = path(x, z);
    if (track < 2.4)
      tint.lerp(
        new T.Color(0xdfb67c),
        1 - T.MathUtils.smoothstep(track + random() * 0.36, 0.95, 2.38),
      );
    tint.multiplyScalar(0.93 + random() * 0.12);
    colors.push(tint.r, tint.g, tint.b);
    uv.push(x * 0.19, z * 0.19);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const grain = 224 + Math.round(31 * random());
    data.set([grain, grain, grain, 255], i);
  }
  const map = new T.DataTexture(data, 128, 128);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  const terrain = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, map, roughness: 0.96 }),
  );
  terrain.receiveShadow = true;
  scene.add(terrain);
}

function path(x: number, z: number) {
  const center = Math.abs(x - 1.24 * Math.sin(z * 0.24));
  const crossing = Math.abs(x - 42);
  const crossRoad = Math.abs(Math.abs(z) - 12 - 1.1 * Math.sin(x * 0.24));
  return Math.min(
    center,
    crossing,
    x >= -35 && x <= 42 ? crossRoad : 99,
    z > 12 && z < 28 ? Math.min(Math.abs(x + 26), Math.abs(x - 18)) : 99,
    (x >= -44 && x <= -26) || (x >= 18 && x <= 42) ? Math.abs(z - 27) : 99,
    x >= 22 && x <= 28 ? Math.abs(z + 23) : 99,
    z < -12 && z > -24 ? Math.abs(x + 26) : 99,
    z < -12 && z >= -41 ? Math.abs(x - 22) : 99,
    z <= -37 && x >= 0 && x <= 22 ? Math.abs(z + 38) : 99,
  );
}

type Stamp = { at: XYZ; size: XYZ; color: number; yaw: number; roll: number };
function brush(
  scene: T.Scene,
  geometry: T.BufferGeometry,
  shadow = true,
  material: T.Material = new T.MeshStandardMaterial({ roughness: 0.9 }),
) {
  const stamps: Stamp[] = [];
  function put(at: XYZ, size: XYZ, color: number, yaw = 0, roll = 0) {
    stamps.push({ at, size, color, yaw, roll });
  }
  function bake() {
    const mesh = new T.InstancedMesh(geometry, material, stamps.length);
    const t = new T.Object3D();
    stamps.forEach(({ at, size, color, yaw, roll }, i) => {
      t.position.set(...at);
      t.scale.set(...size);
      t.rotation.set(0, yaw, roll);
      t.updateMatrix();
      mesh.setMatrixAt(i, t.matrix);
      mesh.setColorAt(i, new T.Color(color));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }
  return { put, bake };
}
export function landscape(scene: T.Scene) {
  const random = sampler(487);
  const pick = (palette: number[]) =>
    palette[Math.floor(random() * palette.length)];
  sky(scene);
  soil(scene, random);
  const rocks = brush(scene, new T.DodecahedronGeometry(1));
  const cliffs = brush(scene, new T.IcosahedronGeometry(1), false);
  const stems = brush(scene, new T.CylinderGeometry(0.6, 1, 1, 7));
  const needles = brush(scene, new T.ConeGeometry(1, 1, 8));
  const farPines = brush(scene, new T.ConeGeometry(1, 1, 6), false);
  const timber = brush(scene, new T.BoxGeometry());
  const sprigs = brush(scene, new T.ConeGeometry(0.5, 1, 4), false);
  const pebbles = brush(scene, new T.IcosahedronGeometry(1), false);

  // Two ridges outside play, with a saddle behind the tower.
  for (let i = 0; i < 122; i++) {
    const a = i * 2.4;
    const far = i % 2;
    const x = Math.sin(a) * (far ? 154 : 127),
      z = Math.cos(a) * (far ? 136 : 112);
    const h =
      (20 + random() * 21 + far * 18) *
      (0.62 + 0.55 * Math.abs(Math.sin(a * 3)));
    cliffs.put(
      [x, -6, z],
      [18 + random() * 23, h, 16 + random() * 12],
      pick([0x526c72, 0x64797d, 0x56746e, 0x6f807a]),
      a,
      random() * 0.46 - 0.23,
    );
  }
  for (let i = 0; i < 540; i++) {
    const horizontal = random() < 0.5;
    const sign = random() < 0.5 ? -1 : 1;
    const x = horizontal ? random() * 148 - 74 : sign * (72 + random() * 12);
    const z = horizontal ? sign * (51 + random() * 10) : random() * 107 - 54;
    farPines.put(
      [x, 6 + random() * 2, z],
      [1.4 + random(), 9 + random() * 12, 1.7],
      pick([0x274f44, 0x41674c, 0x235549]),
    );
  }
  for (const {
    id,
    center: [x, y, z],
    size: [w, h],
  } of obstacles) {
    if (id.startsWith("crag")) {
      rocks.put(
        [x, y - h * 0.16, z],
        [w * 0.78, h * 0.75, w * 0.79],
        pick([0x696e66, 0x878273, 0x687568]),
        random() * 6,
        0.12,
      );
      continue;
    }
    stems.put([x, y - h * 0.22, z], [w * 0.67, h * 0.78, w * 0.67], 0x674936);
    const palette =
      random() < 0.77
        ? [0x235945, 0x347054, 0x538453]
        : [0x53672f, 0x849138, 0xb2ad43];
    for (let j = 0; j < 3; j++) {
      const r = h * (0.26 - 0.046 * j);
      needles.put(
        [x, y + h * (0.06 + j * 0.12), z],
        [r, h * (0.56 - j * 0.068), r * 0.92],
        palette[j],
        random() * 6,
        0.035 * j,
      );
    }
  }
  // Patches of gold grass and tiny drifts of flowers, interspersed with trail gravel.
  for (let i = 0; i < 3400; i++) {
    const x = random() * 138 - 69,
      z = random() * 98 - 49;
    if (Math.abs(z) < 4.05) continue;
    if (landmarks.some(([a, b]) => Math.abs(a - x) < 7 && Math.abs(b - z) < 8))
      continue;
    const y = height(x, z),
      road = path(x, z);
    if (road < 1.67) {
      const r = 0.04 + random() * 0.12;
      pebbles.put(
        [x, y + 0.008, z],
        [r, 0.025, r * 0.7],
        pick([0xa58962, 0xf4dca2, 0xdcb98e]),
        random() * 5,
      );
      continue;
    }
    const h = 0.1 + random() * 0.25;
    const color = pick([0x758d40, 0x597c39, 0x90ad50, 0xc2bd56]);
    for (let j = -1; j <= 1; j++) {
      sprigs.put(
        [x + j * 0.069, y + h * 0.42, z],
        [h * 0.38, h, h * 0.26],
        color,
        random() * 2,
        -j * 0.36,
      );
    }
    if (random() < 0.16)
      pebbles.put(
        [x, y + h * 0.97, z],
        [0.075, 0.063, 0.074],
        pick([0xffcb42, 0xfff0cc, 0xfff1cf, 0xc1a5c5]),
      );
  }
  // The shore and shallow stone causeway share the real ford footprint.
  const waterGeometry = new T.PlaneGeometry(140, 7.86, 140, 8).rotateX(
    -Math.PI / 2,
  );
  const wp = waterGeometry.attributes.position;
  const waterColors: number[] = [];
  for (let i = 0; i < wp.count; i++) {
    const x = wp.getX(i),
      z = wp.getZ(i);
    const tint = new T.Color(0x197e88).lerp(
      new T.Color(0x89d6bb),
      Math.max(
        1 - T.MathUtils.smoothstep(Math.abs(x - 42), 2, 5),
        Math.abs(z) * 0.17,
      ) *
        0.8 +
        random() * 0.14,
    );
    waterColors.push(tint.r, tint.g, tint.b);
  }
  waterGeometry.setAttribute(
    "color",
    new T.Float32BufferAttribute(waterColors, 3),
  );
  const water = new T.Mesh(
    waterGeometry,
    new T.MeshStandardMaterial({
      transparent: true,
      opacity: 0.81,
      vertexColors: true,
      roughness: 0.38,
      depthWrite: false,
    }),
  );
  water.position.y = -0.15;
  water.receiveShadow = true;
  scene.add(water);
  const glints = brush(
    scene,
    new T.BoxGeometry(),
    false,
    new T.MeshBasicMaterial(),
  );
  // Repeat a 20 m strip so the drift wraps without a visible jump.
  for (let i = 0; i < 38; i++) {
    const x = random() * 20 - 10,
      z = random() * 7.4 - 3.7;
    const size: XYZ = [random() * 1.18 + 0.16, 0.012, 0.025 + random() * 0.033];
    const color = pick([0xc0ede8, 0x6ac8c6, 0x89dbd1]);
    const yaw = random() * 0.09 - 0.045;
    for (let j = -4; j < 4; j++)
      glints.put([x + 20 * j, -0.139, z], size, color, yaw);
  }
  const ripples = glints.bake();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 114; i++) {
      const x = random() * 138 - 69;
      if (Math.abs(x) < 3 || Math.abs(x - 42) < 3.2) continue;
      const r = random() * 0.28 + 0.055;
      rocks.put(
        [x, -0.065, side * (3.78 + random() * 0.4)],
        [r * 1.6, r, r],
        pick([0x656558, 0x868873, 0xb0a089]),
        random() * 3,
      );
    }
    for (let i = 0; i < 8; i++) {
      const z = side * (3 + i * 0.4);
      timber.put(
        [0, 0.111, z],
        [3.98, 0.18, 0.377],
        pick([0xac7548, 0xaa8059, 0xbe8d54]),
      );
    }
    for (const x of [-1.7, 1.7]) {
      timber.put([x, -0.26, side * 3.08], [0.48, 0.94, 0.5], 0x625340);
      timber.put([x, 0.209, side * 3.08], [0.48, 0.024, 0.5], 0x362822);
      for (const dx of [-0.24, 0.24])
        timber.put([x + dx, 0.248, side * 3.08], [0.068, 0.1, 0.5], 0xe8ab4f);
      timber.put([x, 0.23, side * 4.45], [0.09, 0.09, 2.17], 0x715138);
    }
    for (let i = 0; i < 4; i++) {
      const x = 42 + side * 2.9,
        z = i * 2.25 - 3.37;
      timber.put([x, 0.09, z], [0.13, 1.26, 0.13], 0x644939);
      timber.put([x, 0.59, z], [0.14, 0.19, 0.14], 0xffdc88);
    }
  }
  for (let i = 0; i < 150; i++) {
    const x = 39 + random() * 6,
      z = random() * 6.6 - 3.3;
    pebbles.put(
      [x, height(x, z) + 0.03, z],
      [0.4, 0.1, 0.29],
      pick([0xa69974, 0x998965, 0xb2a989]),
      random() * 3,
    );
  }
  const flotsam = brush(scene, new T.BoxGeometry());
  for (let i = 0; i < 8; i++)
    flotsam.put(
      [random() * 9 + 3, 0, random() * 4 - 2],
      [0.38 + random() * 0.78, 0.11, 0.19],
      0x8e6038,
      random() * 1.7,
    );
  const debris = flotsam.bake();
  for (const group of [
    rocks,
    cliffs,
    stems,
    needles,
    farPines,
    timber,
    sprigs,
    pebbles,
  ])
    group.bake();
  return (time: number) => {
    ripples.position.x = (time * 0.92) % 20;
    ripples.position.z = Math.sin(time * 0.5) * 0.07;
    debris.position.set(
      0.42 * Math.sin(time * 0.68),
      -0.143 + 0.023 * Math.sin(time * 2.4),
      0,
    );
  };
}
