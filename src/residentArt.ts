import * as T from "three";
import { part } from "./art";
import type { Resident, Residents } from "./residents";

const bronze = 0xc59554,
  brass = 0xe1b565,
  iron = 0x333e42,
  leather = 0x593d2a,
  linen = 0xe0c597;
const ball = (x: number, y: number, z: number) =>
  new T.SphereGeometry(1, 12, 9).scale(x, y, z);
const tube = (top: number, bottom: number, h: number) =>
  new T.CylinderGeometry(top, bottom, h, 14);
const ring = (r: number, width: number) => new T.TorusGeometry(r, width, 6, 18);
const half = Math.PI / 2;
function person(scene: T.Scene, p: Resident) {
  const mill = p.name === "Mara",
    garden = p.name === "Ivo",
    sky = p.name === "Esme";
  const coat = mill ? 0xb05130 : garden ? 0x546e4e : 0x4d4972;
  const trim = mill ? 0x764023 : garden ? 0x334b38 : 0x302946;
  const skin = mill ? 0x92583c : garden ? 0xc58d63 : 0xca8a69;
  const hair = mill ? 0x301f1c : garden ? 0x837361 : 0xd5c5ad;
  const actor = new T.Group();
  actor.scale.setScalar(mill ? 1.02 : garden ? 0.965 : 1.055);
  scene.add(actor);
  const hips = new T.Group();
  actor.add(hips);
  const body = part(hips);
  body.add(tube(0.204, 0.175, 0.44).scale(1, 1, 0.69), coat, [0, 0.225, 0]);
  body.add(ball(0.228, 0.111, 0.138), coat, [0, 0.431, 0]);
  body.add(
    tube(0.177, sky ? 0.255 : 0.204, sky ? 0.38 : 0.19).scale(1, 1, 0.74),
    trim,
    [0, sky ? -0.11 : -0.015, 0],
  );
  body.add(tube(0.19, 0.188, 0.065).scale(1, 1, 0.7), leather, [0, 0.079, 0]);
  body.box(brass, [0.066, 0.047, 0.023], [0, 0.081, -0.134], 0.006);
  body.add(tube(0.125, 0.16, 0.096), sky ? 0xba7851 : linen, [0, 0.49, 0]);
  if (mill) {
    body.box(leather, [0.264, 0.59, 0.029], [0, 0.103, -0.135], 0.012);
    body.box(0x865a3b, [0.213, 0.133, 0.032], [0, 0.07, -0.159], 0.01);
    for (const s of [-1, 1]) {
      body.box(
        leather,
        [0.046, 0.142, 0.034],
        [s * 0.106, 0.448, -0.153],
        0.008,
        0,
        0,
        -s * 0.29,
      );
      body.add(ball(0.014, 0.014, 0.009), brass, [s * 0.102, 0.366, -0.154]);
    }
    body.box(
      0xa2774e,
      [0.03, 0.273, 0.032],
      [0.188, 0.07, 0.081],
      0.005,
      -0.31,
    );
    body.box(iron, [0.098, 0.071, 0.125], [0.188, 0.21, 0.039], 0.009, -0.31);
  }
  if (sky) {
    body.add(tube(0.145, 0.3, 0.217).scale(1, 1, 0.72), coat, [0, 0.414, 0]);
    body.add(tube(0.29, 0.303, 0.028).scale(1, 1, 0.72), brass, [0, 0.313, 0]);
    body.box(trim, [0.42, 0.87, 0.046], [0, 0.048, 0.2], 0.02, -0.145);
    body.box(
      brass,
      [0.055, 0.055, 0.016],
      [0, 0.439, -0.165],
      0.007,
      0,
      0,
      0.785,
    );
    for (let i = 0; i < 3; i++)
      body.add(ball(0.015, 0.015, 0.013), linen, [
        (i - 1) * 0.045,
        0.365,
        0.187,
      ]);
  }
  if (garden) {
    body.box(
      leather,
      [0.045, 0.5, 0.032],
      [0, 0.27, -0.14],
      0.009,
      0,
      0,
      -0.63,
    );
    body.box(0x9b6439, [0.18, 0.19, 0.115], [-0.145, 0.029, 0.018], 0.034);
  }
  const head = part(body.finish(), 0, 0.55);
  head.add(tube(0.062, 0.064, 0.105), skin, [0, 0.004, 0]);
  head.add(ball(0.099, 0.127, 0.107), skin, [0, 0.124, -0.009]);
  head.add(ball(0.026, 0.034, 0.027), skin, [0, 0.114, -0.109]);
  head.add(ball(0.107, 0.081, 0.108), hair, [0, 0.196, 0.01], -0.24);
  head.add(ball(0.096, 0.094, 0.066), hair, [0, 0.136, 0.058]);
  for (const s of [-1, 1]) {
    head.add(ball(0.016, 0.028, 0.022), skin, [s * 0.093, 0.117, 0]);
    head.add(ball(0.01, 0.007, 0.008), 0x261e1a, [s * 0.039, 0.137, -0.108]);
    head.box(
      0x392c25,
      [0.036, 0.009, 0.012],
      [s * 0.039, 0.158, -0.109],
      0.004,
      0,
      0,
      s * 0.11,
    );
    if (mill) {
      head.add(ring(0.032, 0.007), brass, [s * 0.042, 0.21, -0.089], -0.38);
      head.add(ball(0.009, 0.017, 0.012), brass, [s * 0.103, 0.079, 0]);
    }
  }
  if (mill) {
    head.add(ball(0.09, 0.083, 0.086), hair, [0, 0.278, 0.082]);
    head.add(tube(0.075, 0.084, 0.034), bronze, [0, 0.229, 0.075]);
  } else if (garden) {
    head.add(ball(0.088, 0.087, 0.091), hair, [0, 0.046, -0.045]);
    head.add(tube(0.245, 0.254, 0.027), 0xc39553, [0, 0.212, 0], -0.08);
    head.add(tube(0.092, 0.143, 0.108), 0xd5ad67, [0, 0.272, 0], -0.08);
    head.add(tube(0.133, 0.144, 0.031), trim, [0, 0.242, 0], -0.08);
  } else {
    for (let i = 0; i < 8; i++)
      head.add(ball(0.039, 0.053, 0.045), hair, [
        ((i % 2) - 0.5) * 0.026,
        0.13 - i * 0.042,
        0.12 + i * 0.005,
      ]);
    head.add(tube(0.044, 0.041, 0.04), brass, [0, -0.159, 0.151]);
  }
  head.finish();
  const limbs = [-1, 1].map((s) => {
    const shoulder = part(body.root, s * 0.202, 0.426);
    shoulder.add(ball(0.08, 0.133, 0.08), coat, [0, -0.051, 0]);
    shoulder.add(tube(0.074, 0.064, 0.253), coat, [0, -0.133, 0]);
    shoulder.add(tube(0.068, 0.068, 0.052), trim, [0, -0.237, 0]);
    const forearm = part(shoulder.finish(), 0, -0.262);
    forearm.add(tube(0.063, 0.042, 0.251), mill ? skin : coat, [0, -0.115, 0]);
    forearm.add(tube(0.054, 0.05, 0.058), leather, [0, -0.223, 0]);
    forearm.add(ball(0.046, 0.074, 0.038), skin, [0, -0.284, 0]);
    forearm.finish();
    const hip = part(hips, s * 0.094, 0);
    hip.add(tube(0.09, 0.071, 0.423), iron, [0, -0.2, 0]);
    const shin = part(hip.finish(), 0, -0.403);
    shin.add(tube(0.072, 0.057, 0.39), iron, [0, -0.19, 0]);
    shin.add(tube(0.071, 0.059, 0.207), leather, [0, -0.29, 0]);
    shin.add(ball(0.065, 0.068, 0.122), leather, [0, -0.393, -0.048]);
    shin.box(0x382d25, [0.126, 0.029, 0.232], [0, -0.441, -0.048], 0.012);
    shin.finish();
    return {
      s,
      shoulder: shoulder.root,
      forearm: forearm.root,
      hip: hip.root,
      shin: shin.root,
    };
  });
  const tool = part(body.root);
  if (garden) {
    tool.add(tube(0.174, 0.122, 0.183), 0xb37c42, [0, -0.221, 0]);
    for (let i = 0; i < 4; i++)
      tool.add(
        ring(0.13 + i * 0.015, 0.011),
        0x81552e,
        [0, -0.3 + i * 0.057, 0],
        half,
      );
    tool.add(ring(0.159, 0.012), bronze, [0, -0.145, 0], 0, half);
    for (const s of [-1, 1])
      tool.add(ball(0.064, 0.073, 0.067), s === 1 ? 0xac452e : 0xe5ad48, [
        0,
        -0.141,
        s * 0.065,
      ]);
    tool.finish();
  } else if (sky) {
    tool.add(tube(0.04, 0.029, 0.56), bronze, [0, 0, -0.28], -half);
    for (const z of [-0.06, -0.3, -0.56])
      tool.add(tube(0.049, 0.049, 0.066), iron, [0, 0, z], -half);
    tool.add(tube(0.054, 0.054, 0.016), brass, [0, 0, -0.58], -half);
    tool.add(tube(0.042, 0.042, 0.012), 0x76b3ce, [0, 0, -0.59], -half);
    tool.finish();
  }
  let t = 0,
    reach = 0;
  actor.rotation.y = p.heading;
  return (dt: number) => {
    t += dt;
    const damp = (a: number, b: number) => T.MathUtils.damp(a, b, 13, dt);
    actor.position.copy(p.position);
    const diff = p.heading - actor.rotation.y;
    actor.rotation.y += damp(0, Math.atan2(Math.sin(diff), Math.cos(diff)));
    const work = !p.talking && !p.walking && !p.blocked;
    const scope = work && p.task === "observe";
    const kneel = work && (p.task === "irrigate" || p.task === "tend");
    const pull = work && p.task === "demonstrate";
    const phase = p.distance * 5.1;
    const stride = p.walking ? Math.sin(phase) : 0;
    reach = damp(reach, scope ? 1 : 0);
    hips.position.y = damp(
      hips.position.y || 0.858,
      0.858 - (kneel ? 0.128 : 0) - Math.abs(stride) * 0.029,
    );
    body.root.rotation.x = damp(
      body.root.rotation.x,
      kneel ? -0.75 : pull ? -0.31 : p.walking ? -0.071 : -0.03,
    );
    head.root.rotation.y = damp(head.root.rotation.y, p.headTurn * (1 - reach));
    head.root.rotation.x = damp(
      head.root.rotation.x,
      p.talking ? 0.085 * Math.sin(t * 6) : work && !sky ? -0.18 : 0.03,
    );
    for (const { s, shoulder, forearm, hip, shin } of limbs) {
      const step = stride * s;
      const bend = kneel ? 0.56 : 0.05;
      const lift = p.walking ? Math.max(0, s * Math.cos(phase)) : 0;
      hip.rotation.x = damp(hip.rotation.x, bend + 0.41 * step + 0.26 * lift);
      shin.rotation.x = damp(shin.rotation.x, -2 * bend - 0.59 * lift);
      const carry = garden && s === 1;
      const gesture = p.talking && s === -1;
      shoulder.rotation.z = damp(
        shoulder.rotation.z,
        carry ? 0.41 : scope ? -s * 0.35 : s * 0.087,
      );
      shoulder.rotation.x = damp(
        shoulder.rotation.x,
        scope
          ? s === 1
            ? 0.93
            : 0.45
          : carry
            ? 0.14
            : gesture
              ? 0.42
              : pull
                ? 1.27
                : kneel
                  ? 0.96
                  : -step * 0.38,
      );
      forearm.rotation.x = damp(
        forearm.rotation.x,
        scope
          ? s === 1
            ? 0.85
            : 1.9
          : carry
            ? 0.32
            : gesture
              ? 1.15 + 0.15 * Math.sin(t * 4)
              : pull
                ? 0.61 + 0.23 * Math.sin(t * 3)
                : 0.22,
      );
    }
    if (garden) {
      const hand = limbs[1].forearm;
      tool.root.position
        .set(0, -0.28, 0)
        .applyQuaternion(hand.quaternion)
        .add(hand.position)
        .applyQuaternion(limbs[1].shoulder.quaternion)
        .add(limbs[1].shoulder.position);
      tool.root.rotation.x = -body.root.rotation.x;
    } else if (sky) {
      tool.root.position.set(
        0.243 - 0.203 * reach,
        0.104 + 0.581 * reach,
        -0.192 + 0.055 * reach,
      );
      tool.root.rotation.x = -1.16 + reach * 1.18;
    }
  };
}

function station(scene: T.Scene, r: Residents) {
  const base = part(scene, r.lever.x, 0, r.lever.z);
  base.box(0x795438, [2.08, 0.126, 0.76], [0, 0.878, 0], 0.014);
  for (const s of [-1, 1]) {
    base.box(leather, [0.172, 0.85, 0.62], [s * 0.89, 0.425, 0]);
    base.box(iron, [0.108, 0.355, 0.178], [s * 0.12, 1.08, 0.165]);
  }
  base.add(tube(0.09, 0.09, 0.57), iron, [0.59, 1.19, -0.114]);
  base.finish();
  const lever = part(base.root, 0, 1.151, 0.162);
  lever.add(tube(0.026, 0.036, 0.39), brass, [0, 0.12, 0]);
  lever.box(0xc35936, [0.237, 0.07, 0.07], [0, 0.3, 0], 0.019);
  lever.finish();
  const flywheel = part(base.root, 0.59, 1.4, -0.114);
  flywheel.add(ring(0.229, 0.021), brass, [0, 0, 0], half);
  for (let i = 0; i < 3; i++)
    flywheel.box(
      iron,
      [0.526, 0.044, 0.052],
      [0, 0, 0],
      0.008,
      0,
      (i * Math.PI) / 3,
    );
  flywheel.add(ball(0.06, 0.07, 0.06), bronze, [0.24, 0, 0]);
  flywheel.finish();
  const well = part(scene, -24, 0, -9.5);
  well.add(tube(0.682, 0.69, 0.74), 0x837861, [0, 0.37, 0]);
  well.add(tube(0.735, 0.722, 0.107), 0xb8ae97, [0, 0.79, 0]);
  well.add(tube(0.56, 0.56, 0.014), 0x375e64, [0, 0.842, 0]);
  well.add(ring(0.609, 0.043), 0xa29783, [0, 0.843, 0], half);
  well.finish();
  return (dt: number) => {
    lever.root.rotation.z = T.MathUtils.damp(
      lever.root.rotation.z,
      r.leverDown ? -0.71 : 0.71,
      12,
      dt,
    );
    flywheel.root.rotation.y = r.governor;
  };
}

export class ResidentArt {
  private readonly draw: ((dt: number) => void)[];
  constructor(residents: Residents, scene: T.Scene) {
    this.draw = [
      station(scene, residents),
      ...residents.people.map((p) => person(scene, p)),
    ];
  }
  update(dt: number) {
    for (const draw of this.draw) draw(dt);
  }
}
