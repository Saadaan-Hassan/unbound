import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { weathered, type valleySurfaces } from "./valleyMaterials";
import type { Block, XYZ } from "./types";

// Authored in metres relative to the front threshold. Each landmark bakes
// independently so looking away from it culls all of its ornamental details.
export const structures: Block[] = [];
type Shape = {
  kind: "box" | "round";
  size: XYZ;
  center: XYZ;
  color: number;
  angle: number;
  light: boolean;
};
const groups = new Map<string, Shape[]>();
const wood = 0x704431,
  oak = 0xaa7246,
  pale = 0xe7b67a,
  stone = 0xb3a489,
  cream = 0xe2d2aa,
  slate = 0x384b50,
  teal = 0x387073,
  copper = 0xb75032,
  iron = 0x363a43,
  brass = 0xd99747,
  windowBlue = 0x49717b;
function site(name: string, origin: XYZ) {
  const parts: Shape[] = [];
  groups.set(name, parts);
  const world = ([x, y, z]: XYZ): XYZ => [
    x + origin[0],
    y + origin[1],
    z + origin[2],
  ];
  let n = 0;
  function solid(size: XYZ, pos: XYZ) {
    structures.push({ id: name + "." + n++, size, center: world(pos) });
  }
  function box(color: number, size: XYZ, pos: XYZ, angle = 0, light = false) {
    parts.push({ kind: "box", size, center: world(pos), color, angle, light });
  }
  function wall(color: number, size: XYZ, pos: XYZ) {
    solid(size, pos);
    box(color, size, pos);
  }
  function round(
    color: number,
    top: number,
    bottom: number,
    h: number,
    pos: XYZ,
    light = false,
  ) {
    parts.push({
      kind: "round",
      size: [top, bottom, h],
      center: world(pos),
      color,
      angle: 0,
      light,
    });
  }
  return { box, solid, wall, round };
}

function lodge(
  name: string,
  x: number,
  z: number,
  w: number,
  d: number,
  roof: number,
  open = true,
) {
  const { box, wall, solid } = site(name, [x, 0, z]);
  const shed = name === "shed",
    mill = name === "mill";
  const eaves = shed ? 3.05 : 3.6;
  const pitch = mill ? 0.58 : 0.49;
  const half = w / 2,
    side = (w - 2.4) / 2;
  const plaster = shed ? oak : mill ? stone : cream;
  wall(plaster, [w, eaves, 0.28], [0, eaves / 2, -d]);
  for (const s of [-1, 1]) {
    wall(plaster, [side, eaves, 0.28], [s * (half - side / 2), eaves / 2, 0]);
    wall(plaster, [0.28, eaves, d], [s * (half - 0.14), eaves / 2, -d / 2]);
    box(wood, [0.31, eaves, 0.38], [s * (half - 0.15), eaves / 2, 0]);
    box(wood, [0.18, 2.7, 0.43], [s * 1.29, 1.35, 0]);
    box(stone, [0.37, 0.46, d + 0.24], [s * (half - 0.13), 0.23, -d / 2]);
    box(wood, [0.4, 0.22, d + 0.95], [s * (half - 0.13), eaves - 0.12, -d / 2]);
    for (let j = 1; j < d; j += 2) {
      box(
        wood,
        [0.33, eaves - 0.4, 0.18],
        [s * (half - 0.14), eaves / 2 + 0.1, -j],
      );
      box(oak, [0.74, 0.21, 0.18], [s * (half - 0.14), eaves - 0.23, -j]);
    }
    const wx = (s * (half + 1.2)) / 2;
    box(wood, [1.37, 1.6, 0.16], [wx, 1.74, 0.173]);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(
          shed ? windowBlue : mill ? 0x98c7d6 : b > 0 ? 0xffc674 : 0xffa452,
          [0.51, 0.61, 0.045],
          [wx + 0.297 * a, 1.74 + b * 0.35, 0.263],
          0,
          !shed,
        );
    box(pale, [1.53, 0.115, 0.43], [wx, 0.92, 0.26]);
    box(wood, [side, 0.41, 0.32], [s * (half - side / 2), 0.21, 0]);
    box(
      wood,
      [0.19, 1.02, 0.21],
      [s * (half - 0.54), eaves - 0.43, 0.105],
      -s * 0.78,
    );
    const run = half + 0.54;
    const slope = run / Math.cos(pitch);
    const ridge = eaves + Math.tan(pitch) * half;
    const cy = ridge - (run * Math.tan(pitch)) / 2;
    box(roof, [slope, 0.23, d + 1.18], [(s * run) / 2, cy, -d / 2], -s * pitch);
    for (let k = 0; k < slope; k += 0.56)
      box(
        roof === copper ? 0xcf7349 : 0x598080,
        [0.12, 0.08, d + 1.18],
        [s * k * Math.cos(pitch), ridge + 0.13 - k * Math.sin(pitch), -d / 2],
        -s * pitch,
      );
    box(
      wood,
      [slope, 0.31, 0.19],
      [(s * run) / 2, cy, -d / 2 + (d + 1.24) / 2],
      -s * pitch,
    );
    box(
      pale,
      [slope, 0.066, 0.05],
      [(s * run) / 2, cy + 0.02, 0.73],
      -s * pitch,
    );
  }
  if (!open) wall(wood, [2.4, 2.6, 0.28], [0, 1.3, 0]);
  if (!open)
    for (let i = -3; i <= 3; i++)
      box(oak, [0.29, 2.4, 0.1], [i * 0.32, 1.22, 0.16]);
  wall(plaster, [2.4, eaves - 2.6, 0.28], [0, (2.6 + eaves) / 2, 0]);
  box(wood, [w, 0.18, 0.4], [0, eaves - 0.095, 0]);
  box(wood, [2.84, 0.19, 0.42], [0, 2.7, 0]);
  box(pale, [2.93, 0.06, 0.47], [0, 2.8, 0]);
  box(roof, [0.45, 0.45, 0.19], [0, eaves - 0.44, 0.19], Math.PI / 4);
  box(brass, [0.24, 0.24, 0.09], [0, eaves - 0.44, 0.31], Math.PI / 4);
  // Solid attic above a visible plank ceiling, gable boards fitted to the pitch.
  wall(wood, [w, 0.15, d], [0, eaves, -d / 2]);
  const height = half * Math.tan(pitch);
  for (let i = 0; i < 16; i++) {
    const run = w * (1 - (i + 0.5) / 16);
    for (const plane of [0, -d])
      box(
        i % 2 ? oak : 0xbb8859,
        [run, height / 16 + 0.008, 0.2],
        [0, eaves + (height * (i + 0.5)) / 16, plane],
      );
  }
  box(wood, [0.22, height, 0.35], [0, eaves + height / 2, 0]);
  box(wood, [0.27, 0.27, d + 1.41], [0, eaves + height + 0.1, -d / 2]);
  if (!shed) {
    const cx = half * 0.53;
    const h = eaves + height + 0.45;
    box(stone, [0.78, h - eaves, 0.84], [cx, (h + eaves) / 2, -d * 0.64]);
    box(iron, [0.97, 0.22, 0.99], [cx, h, -d * 0.64]);
  }
  if (open) {
    for (let i = 0; i < d * 2; i++)
      box(
        i % 2 ? 0x9e744f : 0xab815c,
        [w - 0.4, 0.032, 0.489],
        [0, -0.007, -(i + 0.5) / 2],
      );
    for (let k = 1; k < d; k += 2)
      box(wood, [w, 0.24, 0.19], [0, eaves - 0.19, -k]);
    if (mill) {
      // High clerestory above the mill bench, inset against the rear wall.
      for (const side of [-1, 1]) {
        box(wood, [2.34, 1.35, 0.13], [side * 1.86, 2.36, -d + 0.19]);
        for (let pane = -1; pane <= 1; pane++) {
          box(
            0xbce4ed,
            [0.65, 1.12, 0.04],
            [side * 1.86 + pane * 0.72, 2.36, -d + 0.27],
            0,
            true,
          );
        }
        box(oak, [2.49, 0.11, 0.32], [side * 1.86, 1.66, -d + 0.28]);
      }
    }
    if (name === "workshop") {
      // Tool board, measuring pegs, plane, mallets and spare worktops.
      box(wood, [4.5, 1.46, 0.16], [0, 1.97, -d + 0.26]);
      for (let i = -6; i <= 6; i++) {
        const x = i * 0.32;
        box(oak, [0.27, 1.31, 0.08], [x, 1.97, -d + 0.38]);
        if (i % 2 === 0) {
          box(pale, [0.066, 0.68, 0.08], [x, 1.91, -d + 0.48], 0.16);
          box(
            i % 4 === 0 ? iron : brass,
            [0.41, 0.2, 0.14],
            [x - 0.05, 2.21, -d + 0.49],
            0.16,
          );
        }
      }
      for (const s of [-1, 1]) {
        wall(oak, [1, 1, 2.8], [s * 3.25, 0.5, -3.45]);
        box(pale, [1.15, 0.1, 3], [s * 3.25, 1, -3.45]);
        for (let i = 0; i < 5; i++)
          box(
            i % 2 ? teal : copper,
            [0.53, 0.12, 0.84],
            [s * 3.25, 1.12 + i * 0.13, -3.9],
          );
      }
    }
    // Built-in shelf with folded cloth and ceramic storage.
    wall(wood, [w - 1, 0.87, 0.59], [0, 0.435, -d + 0.48]);
    box(pale, [w - 0.88, 0.125, 0.68], [0, 0.88, -d + 0.48]);
    for (const i of [-1, 1])
      box(teal, [0.83, 0.25, 0.42], [i * 1.1, 1.05, -d + 0.48]);
  } else {
    const s = name === "east" ? -1 : 1;
    solid([w, 0.63, 0.23], [0, 0.315, 1.93]);
    box(wood, [w, 0.14, 0.16], [0, 0.55, 1.93]);
    for (let i = 0; i <= w; i++)
      box(oak, [0.12, 0.82, 0.12], [i - half, 0.41, 1.93]);
    wall(wood, [0.13, 0.65, 2], [s * half, 0.325, 1]);
  }
}

lodge("shed", -35, 22, 6, 5, teal);
lodge("workshop", 32, 22, 8, 7, copper);
lodge("west", 24, 19.5, 5, 5, teal, false);
lodge("east", 39, 18, 4.8, 4.6, copper, false);
lodge("mill", -26, -16, 8, 7, teal);

function square() {
  const { box, wall, round, solid } = site("square", [27, 0, 25]);
  for (let i = -1; i < 13; i++)
    for (let j = -2; j <= 2; j++) {
      box(
        (i + j) % 3 === 0 ? 0xb8a585 : 0xc8ba9c,
        [0.965, 0.026, 0.965],
        [i, -0.006, j],
      );
    }
  solid([1.76, 1, 1.76], [0, 0.5, 0]);
  round(stone, 0.91, 0.96, 0.8, [0, 0.4, 0]);
  round(cream, 1.03, 1.03, 0.2, [0, 0.9, 0]);
  round(slate, 0.79, 0.79, 0.02, [0, 1.01, 0]);
  for (const s of [-1, 1]) {
    wall(wood, [0.19, 2.58, 0.2], [s * 0.87, 1.29, 0]);
    box(teal, [1.4, 0.19, 1.75], [s * 0.6, 2.64, 0], -s * 0.43);
  }
  box(wood, [1.93, 0.14, 0.17], [0, 1.94, 0]);
  box(wood, [0.05, 0.75, 0.05], [0, 1.56, 0]);
  for (const dx of [2, 9]) {
    wall(wood, [0.18, 3, 0.18], [dx, 1.5, 1.9]);
    box(iron, [0.92, 0.1, 0.1], [dx + 0.27, 2.94, 1.9]);
    box(iron, [0.13, 0.23, 0.13], [dx + 0.58, 2.8, 1.9]);
    round(brass, 0.17, 0.21, 0.42, [dx + 0.58, 2.51, 1.9], true);
    round(iron, 0.16, 0.3, 0.11, [dx + 0.58, 2.75, 1.9]);
    round(iron, 0.21, 0.15, 0.12, [dx + 0.58, 2.24, 1.9]);
  }
  // Hanging brass tubes on unequal cords below the workshop overhang.
  for (let i = 0; i < 6; i++) {
    const len = 0.21 + i * 0.035;
    const px = 7.2 + i * 0.135;
    round(iron, 0.012, 0.012, 0.39, [px, 3.36, -2.66]);
    round(brass, 0.042, 0.042, len, [px, 3.165 - len / 2, -2.66]);
  }
}
square();

function tailrace() {
  const { box, wall } = site("sluice", [-31, 0, -15]);
  for (const s of [-1, 1]) {
    wall(stone, [0.35, 0.24, 11], [s * 1.65, 0.12, 5.5]);
    for (let k = 0; k < 11; k++)
      box(
        k % 2 ? cream : stone,
        [0.39, 0.07, 0.98],
        [s * 1.65, 0.245, k + 0.5],
      );
  }
  box(0x427e80, [3, 0.067, 11], [0, 0.016, 5.5]);
  for (let i = 0; i < 23; i++)
    box(0x92bab0, [0.55, 0.007, 0.038], [Math.sin(i * 19), 0.052, i * 0.478]);
  // Walkway over the mill race aligns with the cross-valley footpath.
  wall(wood, [4, 0.2, 1.8], [0, 0.11, 3]);
  for (let j = 0; j < 10; j++)
    box(oak, [0.38, 0.054, 1.8], [-1.8 + j * 0.4, 0.238, 3]);
}
tailrace();
function summit() {
  const { box, wall, solid, round } = site("tower", [0, 7, -40]);
  wall(stone, [10, 4, 0.4], [0, 2, -7.8]);
  wall(stone, [2.4, 1.4, 0.4], [0, 3.3, 0]);
  for (const s of [-1, 1]) {
    wall(stone, [0.4, 4, 8], [s * 4.8, 2, -4]);
    wall(stone, [3.8, 4, 0.4], [s * 3.1, 2, 0]);
    for (const x of [1.4, 4.65]) {
      box(slate, [0.45, 4, 0.65], [s * x, 2, 0]);
      for (const y of [0.25, 3.51])
        box(cream, [0.58, 0.39, 0.76], [s * x, y, 0]);
    }
    box(slate, [0.99, 2.56, 0.15], [s * 3, 1.94, 0.21]);
    box(teal, [0.78, 2.32, 0.15], [s * 3, 1.94, 0.3]);
    box(brass, [0.49, 0.49, 0.09], [s * 3, 2.18, 0.42], Math.PI / 4);
    box(brass, [0.053, 1.24, 0.09], [s * 3, 1.47, 0.42]);
  }
  box(slate, [3.6, 0.38, 0.71], [0, 2.8, 0]);
  box(brass, [0.5, 0.5, 0.1], [0, 3.18, 0.3], Math.PI / 4);
  wall(cream, [10.3, 0.32, 8.4], [0, 3.84, -4]);
  box(iron, [10.35, 0.08, 8.45], [0, 3.82, -4]);
  // External steps, returning landing and unbroken outer parapet.
  for (let i = 0; i < 20; i++) {
    const h = (i + 1) * 0.2;
    wall(i % 2 ? stone : cream, [2.2, h, 0.34], [6.2, h / 2, 0.33 - i * 0.34]);
    wall(slate, [0.18, h + 0.9, 0.34], [7.22, (h + 0.9) / 2, 0.33 - i * 0.34]);
  }
  wall(stone, [2.2, 4, 1.92], [6.2, 2, -7.26]);
  wall(slate, [0.18, 0.9, 1.92], [7.22, 4.45, -7.26]);
  for (const [width, x, z] of [
    [12.48, 1.08, -8.12],
    [10.3, 0, 0.13],
  ]) {
    wall(slate, [width, 0.88, 0.17], [x, 4.44, z]);
    box(brass, [width, 0.08, 0.21], [x, 4.9, z]);
  }
  wall(slate, [0.18, 0.88, 8.4], [-5.06, 4.44, -4]);
  wall(slate, [0.18, 0.88, 6.26], [5.06, 4.44, -2.91]);
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 7; j++)
      box(
        (i + j) % 2 ? 0x736f75 : 0x817e84,
        [0.985, 0.05, 0.985],
        [i - 4, -0.014, -j - 0.75],
      );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++)
      box(brass, [0.035, 2.7, 0.04], [s * (1.9 + i * 0.5), 1.6, -7.55]);
    box(slate, [0.16, 0.12, 6.5], [s * 4.55, 0.21, -4]);
  }
  // Enclosed optical shaft links the chamber and the sky lantern.
  solid([2.25, 11, 2.25], [0, 5.5, -5.8]);
  round(slate, 1.19, 1.19, 11, [0, 5.5, -5.8]);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    round(
      0xbeb6ff,
      0.075,
      0.075,
      10.7,
      [1.18 * Math.cos(a), 5.5, -5.8 + 1.18 * Math.sin(a)],
      true,
    );
  }
  for (const h of [0.25, 3.3, 4.24, 7, 10.6])
    round(brass, 1.43, 1.43, 0.29, [0, h, -5.8]);
  round(teal, 1.55, 2.13, 0.75, [0, 11, -5.8]);
  round(0xd1c4ff, 1.33, 1.33, 2.65, [0, 12.57, -5.8], true);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    round(slate, 0.14, 0.14, 2.98, [
      1.46 * Math.cos(a),
      12.58,
      -5.8 + 1.46 * Math.sin(a),
    ]);
  }
  round(brass, 1.84, 1.84, 0.26, [0, 13.91, -5.8]);
  round(teal, 0.12, 2.3, 3.25, [0, 15.58, -5.8]);
  round(brass, 0.025, 0.19, 1.92, [0, 17.62, -5.8]);
}
summit();

export function architecture(
  scene: T.Scene,
  surfaces: ReturnType<typeof valleySurfaces>,
) {
  const masonry = weathered(surfaces.stone);
  const boards = weathered(surfaces.wood);
  const timber = new Set([wood, oak, pale, 0xbb8859, 0x9e744f, 0xab815c]);
  const lights = new T.MeshBasicMaterial({ vertexColors: true });
  const lantern = lights.clone(),
    workshop = lights.clone();
  for (const [name, group] of groups) {
    const glass =
      name === "tower" ? lantern : name === "workshop" ? workshop : lights;
    for (const material of [masonry, boards, glass]) {
      const pieces = group
        .filter(
          (p) =>
            (p.light ? glass : timber.has(p.color) ? boards : masonry) ===
            material,
        )
        .map(({ kind, size: [w, h, d], color, angle, center }) => {
          const raw =
            kind === "box"
              ? new T.BoxGeometry(w, h, d)
              : new T.CylinderGeometry(w, h, d, 12);
          // Tile at a consistent physical scale across planks, jambs and plaster.
          if (kind === "box") {
            const uv = raw.attributes.uv,
              n = raw.attributes.normal;
            for (let i = 0; i < uv.count; i++) {
              const u = uv.getX(i) * (n.getX(i) ? d : w),
                v = uv.getY(i) * (n.getY(i) ? d : h);
              const upright = material === boards && h > w && h > d;
              uv.setXY(
                i,
                (upright ? v : u) * 0.46 + center[0],
                (upright ? -u : v) * 0.46 + center[1],
              );
            }
          }
          const geo = raw
            .toNonIndexed()
            .rotateZ(angle)
            .translate(...center);
          const rgb = new T.Color(color);
          const colors = new Float32Array(3 * geo.attributes.position.count);
          for (let j = 0; j < geo.attributes.position.count; j++) {
            const y = geo.attributes.position.getY(j);
            const aboveFloor = y - (name === "tower" ? 7 : 0);
            const shade =
              material === glass
                ? 1
                : 0.64 + 0.36 * T.MathUtils.smoothstep(aboveFloor, 0, 1.15);
            rgb.toArray(colors, j * 3);
            for (let c = 0; c < 3; c++) colors[j * 3 + c] *= shade;
          }
          geo.setAttribute("color", new T.BufferAttribute(colors, 3));
          return geo;
        });
      if (!pieces.length) continue;
      const mesh = new T.Mesh(mergeGeometries(pieces), material);
      mesh.castShadow = mesh.receiveShadow = material !== glass;
      scene.add(mesh);
    }
  }
  return (powered: boolean, active: boolean) => {
    workshop.color.setHex(powered ? 0xffffff : 0x967454);
    lantern.color.setHex(active ? 0xffffff : 0x555569);
  };
}
