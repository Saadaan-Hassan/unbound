import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Motion, Block, XYZ } from "./types";

// Bake each rigid part once, including its trim, into one draw.
const matte = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.87,
});
export function part(parent: T.Object3D, x = 0, y = 0, z = 0) {
  const root = new T.Group();
  parent.add(root);
  root.position.set(x, y, z);
  const pieces: T.BufferGeometry[] = [];
  function add(
    geo: T.BufferGeometry,
    paint: number,
    xyz: XYZ,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new T.Color(paint);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(
      g
        .rotateX(rx)
        .rotateY(ry)
        .rotateZ(rz)
        .translate(...xyz),
    );
  }
  function box(
    color: number,
    size: XYZ,
    pos: XYZ,
    radius = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    add(
      radius
        ? new RoundedBoxGeometry(...size, 1, radius)
        : new T.BoxGeometry(...size),
      color,
      pos,
      rx,
      ry,
      rz,
    );
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), matte);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    pieces.length = 0;
    return root;
  }
  return { root, add, box, finish };
}
const ivory = 0xffe6ac,
  brass = 0xe4a453,
  slate = 0x45505b,
  dark = 0x252531,
  wood = 0x754438,
  red = 0xcf4824,
  blue = 0x205264;
function court(scene: T.Scene, blocks: Block[]) {
  scene.background = new T.Color(0xc9e2ed);
  scene.fog = new T.Fog(0xdce9ec, 20, 72);
  const sun = new T.DirectionalLight(0xffebc7, 2.35);
  sun.position.set(-16, 22, -9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    top: 22,
    bottom: -22,
    near: 0.1,
    far: 62,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.018;
  sun.shadow.bias = -0.00015;
  scene.add(sun, new T.HemisphereLight(0xe1f2ff, 0xe4cbb7, 1.66));
  const { add, box, finish } = part(scene);
  for (const { id, center, size, tilt } of blocks) {
    const [x, y, z] = center,
      [w, h, d] = size;
    const border = id.startsWith("border");
    const gate = id.startsWith("gate");
    const color =
      id === "grass"
        ? 0x859e56
        : border
          ? 0x858679
          : gate
            ? 0xbdab91
            : id === "ramp"
              ? 0xad8262
              : id === "ledge"
                ? 0x836056
                : 0x99998e;
    box(color, size, center, id === "grass" ? 0 : 0.035, tilt);
    if (!tilt && h > 0.15 && id !== "grass") {
      box(
        gate ? slate : 0xd1c7ac,
        [w, 0.08, d],
        [x, y + h / 2 - 0.038, z],
        0.018,
      );
      if (id === "ledge" || id.startsWith("stair"))
        box(brass, [w - 0.08, 0.04, 0.014], [x, y + h / 2 - 0.115, z + d / 2]);
      if (gate) {
        box(wood, [w, 0.12, d + 0.012], [x, y + h / 2 - 0.14, z]);
        if (w > h) {
          for (const s of [-1, 1]) {
            const side = z + s * (d / 2 + 0.012);
            box(
              blue,
              [0.39, 0.39, 0.025],
              [x, y, side],
              0.01,
              0,
              0,
              Math.PI / 4,
            );
            box(
              brass,
              [0.22, 0.22, 0.03],
              [x, y, side + s * 0.006],
              0.01,
              0,
              0,
              Math.PI / 4,
            );
          }
        } else box(slate, [w + 0.01, 0.24, d + 0.01], [x, y - h / 2 + 0.12, z]);
      }
    }
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 4; j++) {
      box(
        [0xbcb49f, 0xc9baa2, 0xc0b29c, 0xd2c3a6][(i * i + 3 * j + i * j) % 4],
        [0.985, 0.04, 0.735],
        [j - 1.5, -0.014, i * 0.75 - 5.625],
      );
    }
  box(0x599597, [6, 0.025, 5], [9, -0.009, -7]);
  for (const s of [-1, 1]) {
    box(ivory, [6.16, 0.035, 0.16], [9, 0, -7 + s * 2.5]);
    box(ivory, [0.16, 0.035, 5], [9 + s * 3, 0, -7]);
  }
  // A few distant silhouettes keep the horizon legible above the walls.
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    add(
      new T.ConeGeometry(12, 14 + Math.cos(i * 17) * 7, 6),
      0x839794,
      [43 * Math.sin(a), -3, 43 * Math.cos(a)],
      0,
      a,
    );
  }
  finish();
  const deck = part(scene);
  deck.box(slate, [3, 0.24, 3], [0, 0, 0], 0.04);
  for (let j = -3; j <= 3; j++)
    deck.box(0xb17748, [0.39, 0.04, 2.76], [j * 0.407, 0.11, 0]);
  for (const s of [-1, 1]) deck.box(brass, [3, 0.07, 0.01], [0, 0, s * 1.5]);
  return deck.finish();
}

function makeProp(scene: T.Scene, material: "oak" | "rock") {
  const { add, box, finish } = part(scene);
  if (material === "rock")
    add(new T.IcosahedronGeometry(0.55, 1), slate, [0, 0, 0]);
  else {
    box(wood, [0.65, 0.65, 0.65], [0, 0, 0]);
    for (let i = -2; i <= 2; i++)
      box(i % 2 ? 0xc08546 : 0xbd7538, [0.124, 0.66, 0.66], [i * 0.13, 0, 0]);
    for (const s of [-1, 1]) {
      box(0xe1a361, [0.065, 0.68, 0.68], [s * 0.29, 0, 0], 0.008);
      box(0xe1a361, [0.67, 0.065, 0.68], [0, s * 0.29, 0], 0.008);
      box(0xe1a361, [0.67, 0.68, 0.065], [0, 0, s * 0.29], 0.008);
      box(0xe1a361, [0.076, 0.72, 0.03], [0, 0, s * 0.335], 0.006, 0, 0, 0.785);
      for (const t of [-1, 1])
        box(slate, [0.083, 0.083, 0.7], [t * 0.29, s * 0.29, 0], 0.012);
    }
  }
  return finish();
}

export function makeArt(scene: T.Scene, blocks: Block[]) {
  const platform = blocks.length ? court(scene, blocks) : new T.Group();
  const hero = new T.Group();
  scene.add(hero);
  const hips = new T.Group();
  hero.add(hips);
  const coat = 0x556455;
  const folds = 0x47584d;
  const trousers = 0x4b4940;
  const leather = 0x523a28;
  const scarf = 0x914532;
  const skin = 0xb68467;
  const hair = 0x262318;
  const ellipsoid = (x: number, y: number, z: number) =>
    new T.SphereGeometry(1, 12, 9).scale(x, y, z);
  // Each profile is authored from the lowest garment ring to the highest.
  const garment = (profile: [number, number][], depth: number) =>
    new T.LatheGeometry(
      profile.map(([radius, y]) => new T.Vector2(radius, y)),
      14,
    ).scale(1, 1, depth);
  const torso = part(hips);
  torso.add(
    garment(
      [
        [0, -0.11],
        [0.181, -0.109],
        [0.173, 0.04],
        [0.161, 0.19],
        [0.198, 0.37],
        [0.212, 0.45],
        [0.187, 0.51],
        [0.103, 0.54],
        [0, 0.54],
      ],
      0.66,
    ),
    coat,
    [0, 0, 0],
  );
  torso.add(
    garment(
      [
        [0.173, 0.04],
        [0.173, 0.074],
      ],
      0.69,
    ),
    leather,
    [0, 0, 0],
  );
  torso.box(0x91816c, [0.055, 0.034, 0.022], [0, 0.053, -0.127], 0.006);
  torso.add(ellipsoid(0.091, 0.07, 0.088), scarf, [0, 0.526, 0]);
  torso.add(ellipsoid(0.115, 0.094, 0.071), folds, [0, 0.445, 0.112], 0.32);
  torso.box(
    scarf,
    [0.076, 0.26, 0.023],
    [0.092, 0.39, 0.133],
    0.018,
    -0.08,
    0,
    0.21,
  );
  torso.box(
    leather,
    [0.198, 0.235, 0.122],
    [-0.06, 0.246, 0.165],
    0.045,
    0.02,
    0,
    -0.1,
  );
  torso.box(
    0x7e5c3c,
    [0.209, 0.112, 0.14],
    [-0.06, 0.326, 0.17],
    0.03,
    0,
    0,
    -0.1,
  );
  torso.box(0x9c8460, [0.038, 0.043, 0.02], [-0.058, 0.284, 0.24], 0.006);
  torso.box(
    0x654f38,
    [0.04, 0.415, 0.028],
    [0.055, 0.3, 0.116],
    0.012,
    -0.03,
    0,
    -0.29,
  );
  for (const s of [-1, 1]) {
    torso.box(
      folds,
      [0.107, 0.16, 0.052],
      [s * 0.094, -0.005, -0.098],
      0.022,
      0,
      0,
      -s * 0.13,
    );
    torso.box(
      0x768170,
      [0.109, 0.039, 0.055],
      [s * 0.094, 0.05, -0.103],
      0.01,
      0,
      0,
      -s * 0.13,
    );
  }
  torso.finish();

  const head = part(torso.root, 0, 0.571);
  head.add(ellipsoid(0.053, 0.066, 0.055), skin, [0, 0.002, -0.003]);
  head.add(ellipsoid(0.089, 0.115, 0.096), skin, [0, 0.103, -0.013]);
  head.add(ellipsoid(0.085, 0.06, 0.096), hair, [0, 0.174, 0.003], -0.16);
  head.add(ellipsoid(0.087, 0.055, 0.042), hair, [0, 0.116, 0.064]);
  head.add(ellipsoid(0.024, 0.031, 0.018), skin, [0, 0.101, -0.104], 0.17);
  for (const s of [-1, 1]) {
    head.add(ellipsoid(0.016, 0.029, 0.021), skin, [s * 0.083, 0.097, 0.003]);
    head.add(ellipsoid(0.012, 0.007, 0.007), hair, [s * 0.039, 0.133, -0.099]);
  }
  head.finish();

  const limbs = [-1, 1].map((s) => {
    const arm = part(torso.root, s * 0.195, 0.446);
    arm.add(
      garment(
        [
          [0, -0.308],
          [0.059, -0.307],
          [0.066, -0.19],
          [0.081, -0.061],
          [0.079, 0.028],
          [0.041, 0.055],
          [0, 0.055],
        ],
        0.87,
      ),
      coat,
      [s * 0.016, 0, 0],
      0,
      0,
      s * 0.09,
    );
    const elbow = part(arm.finish(), s * 0.02, -0.269);
    elbow.add(
      garment(
        [
          [0, -0.27],
          [0.045, -0.269],
          [0.052, -0.18],
          [0.059, -0.052],
          [0.059, 0.036],
          [0, 0.059],
        ],
        0.85,
      ),
      folds,
      [0, 0, 0],
    );
    elbow.add(
      garment(
        [
          [0.045, -0.253],
          [0.049, -0.212],
        ],
        0.9,
      ),
      coat,
      [0, 0, 0],
    );
    elbow.add(
      ellipsoid(0.041, 0.075, 0.033),
      leather,
      [0, -0.293, -0.008],
      -0.12,
    );
    elbow.finish();
    const thigh = part(hips, s * 0.087);
    thigh.add(
      garment(
        [
          [0, -0.454],
          [0.061, -0.453],
          [0.068, -0.33],
          [0.079, -0.19],
          [0.093, -0.038],
          [0.079, 0.087],
          [0, 0.087],
        ],
        0.95,
      ),
      trousers,
      [0, 0, 0],
    );
    const knee = part(thigh.finish(), 0, -0.414);
    knee.add(
      garment(
        [
          [0, -0.392],
          [0.05, -0.391],
          [0.053, -0.25],
          [0.063, -0.106],
          [0.065, 0.015],
          [0, 0.04],
        ],
        0.92,
      ),
      trousers,
      [0, 0, 0],
    );
    knee.add(
      garment(
        [
          [0.053, -0.379],
          [0.054, -0.26],
          [0.059, -0.247],
        ],
        0.88,
      ),
      leather,
      [0, 0, 0],
    );
    const boot = part(knee.finish(), 0, -0.376);
    boot.box(leather, [0.117, 0.104, 0.24], [0, -0.015, -0.048], 0.037);
    boot.box(0x2c2a25, [0.122, 0.028, 0.239], [0, -0.066, -0.05], 0.011);
    boot.box(0x897253, [0.083, 0.013, 0.051], [0, 0.034, -0.059], 0.005);
    boot.finish();
    return {
      s,
      arm: arm.root,
      elbow: elbow.root,
      thigh: thigh.root,
      knee: knee.root,
      boot: boot.root,
    };
  });
  let phase = 0,
    clock = 0;
  function animate(
    motion: Motion,
    carrying: boolean,
    speed: number,
    dt: number,
    reduced: boolean,
    raised = false,
  ) {
    const low = motion === "crouch",
      run = motion === "run",
      air = motion === "jump" || motion === "fall";
    const stride = run ? 0.74 : low ? 0.37 : 0.55;
    phase += (dt * speed * Math.PI) / (2 * stride);
    clock += dt;
    const weight = air ? 0 : Math.min(1, speed / 2);
    const blend = (v: number, target: number) =>
      T.MathUtils.damp(v, target, 21, dt);
    const bob = reduced
      ? 0
      : Math.sin(clock * 3) * 0.006 -
        Math.abs(Math.sin(phase)) * 0.038 * weight;
    hips.position.y = low
      ? 0.478
      : blend(
          hips.position.y || 0.873,
          (motion === "land" ? 0.778 : 0.873) + bob,
        );
    torso.root.rotation.x = low
      ? -0.754
      : blend(torso.root.rotation.x, run ? -0.23 : -0.064 * weight);
    head.root.rotation.x = -torso.root.rotation.x * 0.72;
    for (const { s, arm, elbow, thigh, knee, boot } of limbs) {
      const swing = Math.sin(phase) * s * weight;
      const lift = Math.max(0, s * Math.cos(phase)) * weight;
      const bend = low ? 1.12 : motion === "land" ? 0.53 : air ? 0.42 : 0.07;
      thigh.rotation.x = blend(
        thigh.rotation.x,
        bend + (air ? s * 0.39 : swing * stride + lift * 0.38),
      );
      knee.rotation.x = blend(
        knee.rotation.x,
        -2 * bend - lift * (low ? 0.19 : 0.79),
      );
      boot.rotation.x = -knee.rotation.x - thigh.rotation.x;
      arm.rotation.x = blend(
        arm.rotation.x,
        carrying
          ? (raised ? 1.64 : 1.04) - torso.root.rotation.x
          : -swing * 0.73,
      );
      arm.rotation.z = blend(
        arm.rotation.z,
        s * (air && !carrying ? 0.92 : carrying ? 0.19 : 0.08),
      );
      elbow.rotation.x = blend(
        elbow.rotation.x,
        carrying ? 0.58 : run ? 0.85 : 0.24,
      );
    }
  }
  return {
    hero,
    platform,
    prop: (material: "oak" | "rock") => makeProp(scene, material),
    animate,
  };
}
