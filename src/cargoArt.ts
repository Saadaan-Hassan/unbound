import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import type { Interactable, XYZ } from "./types";

const wood = 0x945632,
  pale = 0xe3ac68,
  dark = 0x522e22,
  iron = 0x354146,
  gold = 0xffbd54,
  teal = 0x26666a;
const matte = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.76,
});
const cache = new Map<string, T.BufferGeometry>();

// Shared geometry per archetype. Separate contact shapes live in cargo.ts.
function build(kind: string) {
  const pieces: T.BufferGeometry[] = [];
  function add(
    g: T.BufferGeometry,
    c: number,
    at: XYZ,
    rotation: XYZ = [0, 0, 0],
  ) {
    if (g.index) g = g.toNonIndexed();
    const color = new T.Color(c);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    pieces.push(
      g
        .rotateX(rotation[0])
        .rotateY(rotation[1])
        .rotateZ(rotation[2])
        .translate(...at),
    );
  }
  const box = (color: number, d: XYZ, at: XYZ, r: XYZ = [0, 0, 0], round = 0) =>
    add(
      round ? new RoundedBoxGeometry(...d, 1, round) : new T.BoxGeometry(...d),
      color,
      at,
      r,
    );
  const disk = (
    color: number,
    rad: number,
    h: number,
    at: XYZ,
    across = false,
  ) =>
    add(new T.CylinderGeometry(rad, rad, h, 16), color, at, [
      0,
      0,
      across ? Math.PI / 2 : 0,
    ]);
  const sides = [-1, 1];
  switch (kind) {
    case "crate":
      box(wood, [0.64, 0.66, 0.62], [0, 0, 0]);
      for (const s of sides) {
        for (let i = -2; i <= 2; i++)
          box(
            i % 2 ? 0xb57741 : 0xc28b54,
            [0.123, 0.62, 0.026],
            [i * 0.126, 0, 0.316 * s],
          );
        box(pale, [0.73, 0.078, 0.036], [0, 0, 0.331 * s], [0, 0, s * 0.79]);
        for (const t of sides) {
          box(pale, [0.68, 0.07, 0.7], [0, 0.304 * t, 0.0]);
          box(iron, [0.079, 0.695, 0.079], [s * 0.307, 0, t * 0.307]);
          for (const u of sides)
            box(
              gold,
              [0.032, 0.032, 0.013],
              [s * 0.31, t * 0.265, u * 0.346],
              [0, 0, 0.785],
            );
        }
      }
      break;
    case "cart":
      box(dark, [1.42, 0.18, 2.2], [0, 0.05, 0]);
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          box(
            i === 2 ? pale : wood,
            [0.09, 0.134, 2.2],
            [s * 0.664, 0.205 + i * 0.155, 0],
          );
          box(
            i === 2 ? pale : wood,
            [1.24, 0.134, 0.09],
            [0, 0.205 + i * 0.155, s * 1.045],
          );
        }
        disk(iron, 0.072, 1.65, [0, -0.28, s * 0.72], true);
        for (const t of sides) {
          const x = s * 0.81,
            z = t * 0.72;
          box(iron, [0.08, 0.58, 0.09], [s * 0.708, 0.29, t * 0.96]);
          add(
            new T.TorusGeometry(0.278, 0.047, 6, 20),
            dark,
            [x, -0.28, z],
            [0, Math.PI / 2, 0],
          );
          for (let i = 0; i < 4; i++)
            box(
              pale,
              [0.057, 0.055, 0.56],
              [x, -0.28, z],
              [(i * Math.PI) / 4, 0, 0],
            );
          disk(gold, 0.083, 0.166, [x, -0.28, z], true);
        }
      }
      box(teal, [0.6, 0.47, 0.8], [0.25, 0.29, -0.42], [0, 0.17, 0], 0.08);
      break;
    case "log":
      disk(dark, 0.223, 2.29, [0, 0, 0], true);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        box(
          i % 3 === 0 ? 0x804728 : 0x693c27,
          [2.27, 0.025, 0.09],
          [0, 0.216 * Math.cos(a), 0.216 * Math.sin(a)],
          [a, 0, 0],
        );
      }
      for (const s of sides) {
        disk(pale, 0.199, 0.017, [s * 1.144, 0, 0], true);
        disk(wood, 0.118, 0.018, [s * 1.146, 0, 0], true);
        disk(0xe9bf88, 0.085, 0.019, [s * 1.147, 0, 0], true);
        disk(0xcca168, 0.237, 0.092, [s * 0.78, 0, 0], true);
      }
      break;
    case "basket":
      box(wood, [1.14, 0.079, 1.1], [0, -0.25, 0]);
      for (const s of sides) {
        for (let i = 0; i < 7; i++) {
          const y = -0.18 + i * 0.071,
            c = i % 2 ? pale : 0xc4863c;
          box(c, [1.11, 0.069, 0.07], [0, y, s * 0.51]);
          box(c, [0.07, 0.069, 0.99], [s * 0.53, y, 0]);
        }
        for (let i = -3; i <= 3; i++) {
          box(wood, [0.042, 0.5, 0.027], [0.162 * i, 0.03, s * 0.545]);
          box(wood, [0.027, 0.5, 0.042], [s * 0.56, 0.03, 0.154 * i]);
        }
        box(teal, [1.15, 0.06, 0.085], [0, 0.263, s * 0.51]);
        box(teal, [0.085, 0.06, 1.02], [s * 0.53, 0.263, 0]);
        box(gold, [0.3, 0.048, 0.1], [0, 0.3, s * 0.51]);
      }
      break;
    case "berry":
      add(new T.IcosahedronGeometry(0.142, 2), 0xd52a45, [0, 0, 0]);
      disk(dark, 0.014, 0.073, [0, 0.151, 0]);
      add(
        new T.OctahedronGeometry(1).scale(0.105, 0.036, 0.065),
        0x7ab843,
        [0.065, 0.16, 0],
        [0, 0, 0.32],
      );
      add(new T.IcosahedronGeometry(0.022), 0xffc595, [-0.057, 0.076, 0.101]);
      break;
    case "weight":
      disk(iron, 0.295, 0.47, [0, -0.065, 0]);
      for (const h of [-0.24, 0.115]) disk(gold, 0.304, 0.038, [0, h, 0]);
      add(
        new T.TorusGeometry(0.111, 0.028, 6, 16, Math.PI),
        iron,
        [0, 0.165, 0],
      );
      break;
    case "sack":
      box(0xc99868, [0.62, 0.68, 0.6], [0, -0.08, 0], [0, 0, 0], 0.15);
      add(
        new T.CylinderGeometry(0.099, 0.29, 0.16, 10),
        0xd9ae76,
        [0, 0.238, 0],
      );
      add(new T.CylinderGeometry(0.15, 0.093, 0.12, 10), pale, [0, 0.36, 0]);
      disk(dark, 0.119, 0.043, [0, 0.314, 0]);
      for (const s of sides)
        box(teal, [0.086, 0.38, 0.608], [s * 0.063, -0.054, 0]);
      break;
    case "lantern":
      disk(iron, 0.18, 0.074, [0, -0.28, 0]);
      disk(gold, 0.14, 0.035, [0, -0.225, 0]);
      for (const s of sides)
        for (const t of sides)
          box(iron, [0.028, 0.407, 0.028], [s * 0.116, -0.039, t * 0.116]);
      add(new T.CylinderGeometry(0.079, 0.195, 0.124, 8), iron, [0, 0.18, 0]);
      add(
        new T.TorusGeometry(0.064, 0.016, 5, 12, Math.PI),
        gold,
        [0, 0.24, 0],
      );
      break;
    default:
      throw Error("Unknown cargo " + kind);
  }
  return mergeGeometries(pieces);
}

export function cargoArt(scene: T.Scene, p: Interactable) {
  const kind = p.kind!;
  const group = new T.Group();
  if (!cache.has(kind)) cache.set(kind, build(kind));
  const mesh = new T.Mesh(cache.get(kind), matte.clone());
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  if (kind === "lantern") {
    const glass = new T.Mesh(
      new T.CylinderGeometry(0.094, 0.113, 0.344, 8),
      new T.MeshBasicMaterial({ color: 0xffdc83 }),
    );
    glass.position.y = -0.048;
    group.add(glass);
  }
  scene.add(group);
  return group;
}
