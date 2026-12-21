import * as T from "three";
import { part } from "../art";
import type { Interactable, XYZ } from "../types";
import { props, streetBlocks } from "./layout";
import { wheels, type Street } from "./world";

const cube = new T.BoxGeometry();
const matte = (color: number) =>
  new T.MeshStandardMaterial({ color, roughness: 0.84 });
const ink = 0x303d4b,
  tire = 0x242a32,
  orange = 0xe9b663;

function label(text: string, fg: string, bg: string, size: [number, number]) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext("2d")!;
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg;
  g.font = "700 49px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, 256, 64, 480);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(...size),
    new T.MeshBasicMaterial({ map }),
  );
}

export function streetProp(scene: T.Scene, p: Interactable) {
  const spec = props.find((s) => s.id === p.id);
  const root = new T.Group();
  scene.add(root);
  const body = part(root);
  const [x, y, z] = p.half!;
  const color = spec?.color ?? 0x465a68;
  const style = spec?.style;
  if (style === "cart") {
    body.box(color, [1.46, 0.18, 2.04], [0, -0.12, 0], 0.035);
    for (const s of [-1, 1]) {
      body.box(ink, [0.1, 0.25, 2.03], [s * 0.68, 0.19, 0]);
      body.box(orange, [0.13, 0.085, 2.04], [s * 0.68, 0.31, 0]);
      body.box(ink, [0.1, 0.13, 0.1], [s * 0.55, 0.35, 0.88]);
    }
    body.box(orange, [1.28, 0.12, 0.12], [0, 0.44, 0.9], 0.025);
    body.box(0xaa7850, [0.96, 0.54, 0.98], [0, 0.31, 0.05], 0.033);
    for (let i = 0; i < wheels.length; i++) {
      const [wx, wy, wz] = wheels[i];
      const hub = part(root, wx, wy - 0.38, wz);
      hub.add(
        new T.CylinderGeometry(0.245, 0.245, 0.15, 16).rotateZ(Math.PI / 2),
        tire,
        [0, 0, 0],
      );
      hub.add(
        new T.CylinderGeometry(0.145, 0.145, 0.168, 12).rotateZ(Math.PI / 2),
        0x778895,
        [0, 0, 0],
      );
      hub.box(0xc3cfd1, [0.18, 0.14, 0.035], [0, 0, 0.056]);
      hub.finish().name = "wheel-" + i;
    }
  } else if (style === "table" || style === "chair") {
    const seat = style === "chair" ? 0.06 : 0.32;
    body.box(color, [x * 2, 0.13, z * 2], [0, seat, 0], 0.05);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        body.box(
          ink,
          [0.085, seat + y, 0.085],
          [a * (x - 0.08), (seat - y) / 2, b * (z - 0.08)],
        );
    if (style === "chair")
      body.box(color, [x * 2, 0.36, 0.09], [0, 0.25, 0.27], 0.026);
  } else if (spec?.shape === "ball" || p.id === "pendulum") {
    body.add(new T.IcosahedronGeometry(x, 2), color, [0, 0, 0]);
    body.add(new T.TorusGeometry(x * 0.95, 0.028, 5, 20), 0x92a5a9, [0, 0, 0]);
  } else if (spec?.shape === "drum") {
    body.add(new T.CylinderGeometry(x, x, y * 2, 20), color, [0, 0, 0]);
    for (const side of [-1, 1])
      body.add(new T.CylinderGeometry(x + 0.012, x + 0.012, 0.054, 20), ink, [
        0,
        side * y * 0.77,
        0,
      ]);
  } else if (style === "beam") {
    for (const side of [-1, 1])
      body.box(color, [x * 2, 0.094, z * 2], [0, side * (y - 0.047), 0]);
    body.box(0x74675c, [0.1, y * 2, z * 2], [0, 0, 0]);
  } else {
    body.box(color, [2 * x, 2 * y, 2 * z], [0, 0, 0], 0.035);
    if (style === "crate" || style === "barrier") {
      const paint =
        style === "barrier"
          ? 0xf5e7c4
          : p.id.startsWith("parcel")
            ? 0xb5e1ca
            : 0x91633e;
      for (const side of [-1, 1]) {
        body.box(
          paint,
          [x * 2 - 0.02, 0.085, 0.027],
          [0, side * y * 0.7, z + 0.008],
        );
        body.box(
          paint,
          [0.085, y * 2 - 0.025, 0.027],
          [side * x * 0.73, 0, -z - 0.008],
        );
      }
      if (p.id.startsWith("parcel")) {
        const mark = label(
          p.id.slice(-1).toUpperCase(),
          "#102e2c",
          "#cbe7d8",
          [0.29, 0.18],
        );
        mark.position.set(0, 0, z + 0.028);
        root.add(mark);
      }
    }
  }
  const mesh = body.finish().children[0] as T.Mesh;
  const material = mesh.material as T.MeshStandardMaterial;
  mesh.material = material.clone();
  return root;
}

function actor(scene: T.Scene, index: number) {
  const root = new T.Group();
  scene.add(root);
  const torso = part(root, 0, 0.93, 0);
  const coat = [0xe3a946, 0x69a39a, 0x5488a7][index];
  torso.box(coat, [0.41, 0.48, 0.28], [0, 0.24, 0], 0.067);
  torso.box(0xf5dbad, [0.42, 0.058, 0.29], [0, 0.16, 0]);
  torso.add(
    new T.SphereGeometry(0.134, 12, 8),
    [0xbc815e, 0xd7a783, 0x946149][index],
    [0, 0.62, 0],
  );
  torso.box(ink, [0.269, 0.11, 0.26], [0, 0.72, 0], 0.049);
  torso.finish();
  const limbs = [-1, 1].map((side) => {
    const leg = part(root, 0.106 * side, 0.92, 0);
    leg.box(ink, [0.158, 0.8, 0.17], [0, -0.4, 0], 0.038);
    leg.box(tire, [0.18, 0.111, 0.24], [0, -0.84, -0.045], 0.027);
    const arm = part(torso.root, side * 0.261, 0.39, 0);
    arm.box(coat, [0.118, 0.35, 0.135], [0, -0.16, 0], 0.044);
    arm.box(0xb98562, [0.095, 0.12, 0.1], [0, -0.375, 0], 0.025);
    return { leg: leg.finish(), arm: arm.finish(), side };
  });
  return { root, limbs };
}

export function streetArt(scene: T.Scene) {
  scene.background = new T.Color(0xc2d5df);
  scene.fog = new T.Fog(0xc2d5df, 35, 87);
  const sun = new T.DirectionalLight(0xffe3bf, 2.36);
  sun.position.set(-16, 29, 12);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -27,
    right: 27,
    bottom: -25,
    top: 25,
    near: 1,
    far: 77,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.026;
  scene.add(sun, new T.HemisphereLight(0xdceeff, 0xa79078, 1.43));
  const world = part(scene);
  for (const block of streetBlocks) {
    world.box(block.color, block.size, block.center, 0, block.tilt);
    if (!block.tilt) continue;
    const [x, y, z] = block.center,
      [w, h, d] = block.size;
    const angle = block.tilt;
    const point = (sign: number) => [
      y + (Math.cos(angle) * h) / 2 - (Math.sin(angle) * sign * d) / 2,
      z + (Math.sin(angle) * h) / 2 + (Math.cos(angle) * sign * d) / 2,
    ];
    const [nearHeight, near] = point(1),
      [farHeight, far] = point(-1);
    const ground = block.id === "street-slope" ? 0 : 0.1;
    const contour = new T.Shape();
    contour.moveTo(near, ground);
    contour.lineTo(near, Math.max(ground + 0.004, nearHeight));
    contour.lineTo(far, Math.max(ground + 0.004, farHeight));
    contour.lineTo(far, ground);
    contour.closePath();
    const fill = new T.ExtrudeGeometry(contour, {
      depth: w,
      bevelEnabled: false,
    }).rotateY(-Math.PI / 2);
    world.add(fill, block.id === "street-slope" ? 0x727a7e : block.color, [
      x + w / 2,
      0,
      0,
    ]);
    if (block.id === "street-slope")
      for (let i = 0; i < 5; i++) {
        const zOffset = -3.7 + i * 1.72;
        world.box(
          0xe2d6b9,
          [0.1, 0.012, 1],
          [x, y + 0.099 - Math.sin(angle) * zOffset, z + zOffset],
          0,
          angle,
        );
      }
  }
  const paint = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    color = 0xeae1c2,
  ) => world.box(color, [w, 0.012, d], [x, y, z]);
  for (let z = -16; z <= 16; z += 3) paint(-1.78, 0.008, z, 0.085, 1.45);
  for (let x = -7.8; x < 2; x += 0.76) paint(x, 0.008, -12.4, 0.37, 1.6);
  for (let z = -15; z <= 15; z += 2.5) {
    paint(2, 0.127, z, 0.1, 2.1, 0xd5ac54);
    paint(-8.74, 0.107, z, 0.1, 2.1, 0xd5ac54);
  }
  for (let i = 0; i < 8; i++)
    paint(10.53, 0.128, 1.77 + i * 0.39, 0.23, 0.22, 0xd5ac54);
  for (let i = 0; i < 3; i++)
    paint(-14.1 + 1.62 * i, 1.207, 5, 1.33, 2.7, 0x81bc9d);
  for (let i = 0; i < 4; i++) {
    world.box(
      0x39515b,
      [0.73, 0.93, 0.035],
      [3.0 + 0.75 * (i % 2), 1.7 + (i > 1 ? 0.02 : 0), 1.021],
    );
    world.box(
      0xb6d7cf,
      [0.53, 0.72, 0.04],
      [3.0 + 0.75 * (i % 2), 1.72 + (i > 1 ? 0.02 : 0), 1.038],
    );
    world.box(0x57645e, [1.6, 0.035, 0.072], [3.33, 1.18, 1.052]);
    world.box(
      0xd1ceb5,
      [1.1, 0.025, 0.12],
      [13.2, 0.31 + 0.171 * i, 1.77 - 0.5 * i],
    );
  }
  world.box(0x345a59, [3.3, 0.18, 1.23], [4.06, 2.72, 1.46], 0, 0.105);
  world.box(0x426369, [3.2, 2.34, 0.06], [-16.2, 1.29, 0.53]);
  for (let i = 0; i < 9; i++)
    world.box(0x798d8b, [3.2, 0.036, 0.04], [-16.2, 0.49 + i * 0.224, 0.566]);
  world.finish();
  for (const [title, x, y, z, w] of [
    ["CORNER CAFE", 4.05, 2.48, 1.037, 3.15],
    ["DELIVERIES A–C", -12.35, 1.65, 2.52, 3.24],
    ["PUBLIC WORKS", -16.2, 2.67, 0.568, 3.15],
    ["TEST YARD", 12.1, 3.18, -13.3, 3.4],
  ] as const) {
    const sign = label(title, "#f6f1de", "#304851", [w, 0.5]);
    sign.position.set(x, y, z);
    scene.add(sign);
    if (title === "DELIVERIES A–C") sign.rotation.y = Math.PI;
  }
  const platform = new T.Group();
  scene.add(platform);
  const deck = part(platform);
  deck.box(0x434d55, [3, 0.24, 3], [0, 0, 0], 0.018);
  for (const side of [-1, 1]) {
    deck.box(0xd4aa54, [0.1, 0.026, 2.95], [side * 1.4, 0.116, 0]);
    for (let i = 0; i < 6; i++)
      deck.box(
        tire,
        [0.11, 0.028, 0.16],
        [side * 1.4, 0.123, -1.2 + i * 0.48],
        0,
        0,
        0.4,
      );
  }
  deck.finish();
  const rope = new T.Line(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(6), 3),
    ),
    new T.LineBasicMaterial({ color: ink }),
  );
  rope.frustumCulled = false;
  scene.add(rope);
  const actors = [0, 1, 2].map((i) => actor(scene, i));
  const outlines = new T.LineSegments(
    new T.EdgesGeometry(cube),
    new T.LineBasicMaterial({
      color: 0x8ef9df,
      transparent: true,
      opacity: 0.9,
    }),
  );
  scene.add(outlines);
  const tether = new T.Line(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(6), 3),
    ),
    new T.LineBasicMaterial({
      color: 0x8ef9df,
      transparent: true,
      opacity: 0.54,
    }),
  );
  tether.frustumCulled = false;
  scene.add(tether);
  const streaks = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(new Float32Array(props.length * 6 + 12), 3),
    ),
    new T.LineBasicMaterial({
      color: 0xffbb67,
      transparent: true,
      opacity: 0.51,
    }),
  );
  streaks.frustumCulled = false;
  scene.add(streaks);
  const a = new T.Vector3(),
    b = new T.Vector3(),
    right = new T.Vector3();
  const line = (
    geometry: T.BufferGeometry,
    from: T.Vector3Like,
    to: T.Vector3Like,
  ) => {
    const attr = geometry.attributes.position;
    attr.setXYZ(0, from.x, from.y, from.z);
    attr.setXYZ(1, to.x, to.y, to.z);
    attr.needsUpdate = true;
  };
  return {
    platform,
    update(
      s: Street,
      eye: T.Vector3,
      hero: T.Object3D,
      nodes: Map<number, T.Object3D>,
      tick: number,
      reduced: boolean,
      items: Interactable[],
    ) {
      line(
        rope.geometry,
        { x: 12.1, y: 3.04, z: -13.5 },
        s.pendulum.translation(),
      );
      const p = s.power.held ?? s.power.target ?? s.power.captured;
      outlines.visible = !!p;
      if (p) {
        const body = nodes.get(p.body.handle)!;
        outlines.position.copy(body.position);
        outlines.quaternion.copy(body.quaternion);
        outlines.scale.set(...p.half!).multiplyScalar(2.1);
        outlines.material.color.setHex(
          s.power.captured === p ? 0xffce87 : 0x8ef9df,
        );
      }
      tether.visible = !!s.power.held && !reduced;
      if (tether.visible) {
        a.copy(eye);
        a.y -= 0.39;
        right.set(0.24, 0, 0).applyQuaternion(hero.quaternion);
        line(
          tether.geometry,
          a.add(right),
          nodes.get(s.power.held!.body.handle)!.position,
        );
      }
      const trail = streaks.geometry.attributes.position;
      let count = 0;
      if (!reduced)
        for (const item of items) {
          b.copy(item.body.linvel());
          if (b.lengthSq() < 12) continue;
          a.copy(nodes.get(item.body.handle)!.position);
          trail.setXYZ(count++, a.x, a.y, a.z);
          a.addScaledVector(b, -0.067);
          trail.setXYZ(count++, a.x, a.y, a.z);
        }
      trail.needsUpdate = true;
      streaks.geometry.setDrawRange(0, count);
      const cart = nodes.get(s.cart.body.handle)!;
      wheels.forEach((_, i) => {
        const wheel = cart.getObjectByName("wheel-" + i)!;
        wheel.rotation.x = s.vehicle.wheelRotation(i) ?? 0;
        wheel.position.y = -0.13 - (s.vehicle.wheelSuspensionLength(i) ?? 0.25);
      });
      s.people.forEach((p, i) => {
        const { root, limbs } = actors[i];
        root.position.copy(p.position);
        root.rotation.y = p.facing;
        for (const { leg, arm, side } of limbs) {
          const swing =
            p.mode === "walking" ? side * 0.42 * Math.sin(tick * 0.16) : 0;
          leg.rotation.x = swing;
          arm.rotation.x =
            p.mode === "working"
              ? -0.85 + 0.24 * Math.sin(tick * 0.092 + side)
              : p.mode === "startled"
                ? -1.32
                : p.mode === "avoiding"
                  ? -0.25
                  : p.mode === "appreciating"
                    ? -0.83 * side
                    : -swing * 0.78;
          arm.rotation.z = p.mode === "startled" ? side * 0.42 : side * 0.1;
        }
      });
    },
  };
}
