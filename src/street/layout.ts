import type { Block, XYZ } from "../types";

export const spawn: XYZ = [0, 0.915, 12];
export const cartHome: XYZ = [-4.6, 2.28, 7.2];
export const platformHome: XYZ = [10.7, 0.16, 3.2];
export const roofHeight = 3.2;
export const streetBlocks: (Block & { color: number })[] = [];
function box(id: string, center: XYZ, size: XYZ, color: number, tilt = 0) {
  streetBlocks.push({ id, center, size, color, tilt });
}
const concrete = 0xa5aba6,
  asphalt = 0x474d55,
  brick = 0x9f5546;
box("street-ground", [0, -0.3, 0], [42, 0.6, 38], asphalt);
box("street-slope", [-4.6, 0.99, 3.9], [4.8, 0.18, 10.2], asphalt, -0.214);
box("east-pavement", [12.5, -0.19, 0], [16, 0.62, 36], concrete);
box("west-pavement", [-14.65, -0.21, 0], [11.9, 0.62, 36], concrete);
for (const side of [-1, 1]) {
  box("edge-x" + side, [side * 21, 0.65, 0], [0.25, 1.3, 38], concrete);
  box("edge-z" + side, [0, 0.65, side * 19], [42, 1.3, 0.25], concrete);
}

// Open front and side entrance. Roof slabs extend only to their real supports.
box("cafe-back", [6, 1.49, -7.8], [8, 2.98, 0.28], brick);
box("cafe-west", [2.14, 1.49, -3.4], [0.28, 2.98, 8.8], brick);
box("cafe-east", [9.86, 1.49, -5.7], [0.28, 2.98, 4.2], brick);
box("cafe-pier", [9.86, 1.49, 0.05], [0.28, 2.98, 2.1], brick);
box("cafe-front", [4.1, 1.49, 0.9], [3.9, 2.98, 0.23], brick);
box("cafe-roof", [6, 3.08, -3.45], [8, 0.24, 9.05], concrete);
box("cafe-counter", [5, 0.66, -6.3], [4.4, 1.08, 1.1], 0x405d5f);
box("cafe-roof-back", [6, 3.53, -7.81], [8, 0.66, 0.24], brick);
box("cafe-roof-west", [2.13, 3.53, -3.4], [0.27, 0.66, 8.8], brick);
box("roof-discovery", [5.5, 3.43, -1.6], [0.52, 0.46, 0.52], 0xe7b65c);
for (let i = 0; i < 17; i++) {
  const top = 0.29 + (i + 1) * 0.171;
  box(
    "cafe-step" + i,
    [13.2, (top + 0.12) / 2, 1.5 - i * 0.5],
    [2, top - 0.12, 0.502],
    concrete,
  );
}
box("cafe-upper-walk", [11.1, 3.08, -6.65], [2.6, 0.24, 1.26], concrete);

box("loading-deck", [-12.4, 1.01, 5.1], [6, 0.38, 5.4], 0x656f6b);
box("loading-ramp", [-12.4, 0.59, 9.22], [2.75, 0.16, 3.12], concrete, 0.39);
box("loading-apron", [-12.4, 0.58, 5.1], [5.9, 0.55, 5.3], brick);
box("garage-body", [-15.8, 1.5, -3], [6, 3, 7], 0x778d88);
box("garage-roof", [-15.8, 3.12, -3], [6.2, 0.24, 7.2], concrete);
for (let i = 0; i < 17; i++) {
  const top = 0.1 + (i + 1) * 0.185;
  box(
    "garage-step" + i,
    [-11.7, (top + 0.1) / 2, 3.3 - i * 0.5],
    [1.9, top - 0.1, 0.502],
    concrete,
  );
}
box("garage-upper-walk", [-13.35, 3.12, -4.7], [2.3, 0.24, 1.24], concrete);
box("chain-ramp", [12.1, 0.52, -12], [2.3, 0.2, 4], concrete, -0.24);
box("chain-post", [14.45, 1.6, -13.5], [0.38, 3, 0.38], 0xd0a751);
box("chain-cross", [12.2, 3.15, -13.5], [4.75, 0.25, 0.29], 0xd0a751);

// The visual cross section and the convex collision hull share the same corners.
export function rampSection(block: Block): [number, number][] {
  const [, y, z] = block.center;
  const [, h, d] = block.size;
  const angle = block.tilt ?? 0;
  const floor = block.id === "street-slope" ? -0.02 : 0.08;
  const point = (side: number): [number, number] => [
    z + (Math.sin(angle) * h) / 2 + (Math.cos(angle) * side * d) / 2,
    Math.max(
      floor + 0.004,
      y + (Math.cos(angle) * h) / 2 - (Math.sin(angle) * side * d) / 2,
    ),
  ];
  const near = point(1),
    far = point(-1);
  return [[near[0], floor], near, far, [far[0], floor]];
}

export interface PropSpec {
  id: string;
  label: string;
  home: XYZ;
  half: XYZ;
  mass: number;
  color: number;
  shape?: "ball" | "drum";
  style?: "crate" | "chair" | "table" | "cart" | "barrier" | "beam";
  metal?: boolean;
}
export const props: PropSpec[] = [
  {
    id: "starter",
    label: "Packing crate",
    home: [0, 0.46, 9.15],
    half: [0.47, 0.45, 0.45],
    mass: 12,
    color: 0xd89b52,
    style: "crate",
  },
  {
    id: "receiver",
    label: "Steel drum",
    home: [1.55, 0.48, 6.6],
    half: [0.38, 0.46, 0.38],
    mass: 26,
    color: 0x479e9b,
    shape: "drum",
    metal: true,
  },
  {
    id: "cart",
    label: "Delivery cart",
    home: cartHome,
    half: [0.73, 0.34, 1.02],
    mass: 100,
    color: 0xe5b54c,
    style: "cart",
    metal: true,
  },
  {
    id: "barrier",
    label: "Road barrier",
    home: [-4.6, 0.33, -4.45],
    half: [0.73, 0.32, 0.24],
    mass: 16,
    color: 0xe67246,
    style: "barrier",
  },
  {
    id: "goods-a",
    label: "Freight crate",
    home: [-4.9, 0.48, -7.3],
    half: [0.46, 0.46, 0.48],
    mass: 19,
    color: 0xdca36d,
    style: "crate",
  },
  {
    id: "goods-b",
    label: "Freight crate",
    home: [-4.9, 1.33, -7.3],
    half: [0.38, 0.38, 0.38],
    mass: 10,
    color: 0xe9bd83,
    style: "crate",
  },
  {
    id: "goods-c",
    label: "Freight crate",
    home: [-3.92, 0.4, -7.35],
    half: [0.45, 0.39, 0.47],
    mass: 16,
    color: 0xc48550,
    style: "crate",
  },
  {
    id: "parcel-a",
    label: "Delivery A",
    home: [-9.95, 0.46, 10.2],
    half: [0.36, 0.35, 0.36],
    mass: 9,
    color: 0x5da28c,
    style: "crate",
  },
  {
    id: "parcel-b",
    label: "Delivery B",
    home: [-11.0, 0.46, 11.05],
    half: [0.36, 0.35, 0.36],
    mass: 11,
    color: 0x5da28c,
    style: "crate",
  },
  {
    id: "parcel-c",
    label: "Delivery C",
    home: [-12.05, 0.46, 11.72],
    half: [0.36, 0.35, 0.36],
    mass: 12,
    color: 0x5da28c,
    style: "crate",
  },
  {
    id: "table",
    label: "Cafe table",
    home: [6.1, 0.56, -3.2],
    half: [0.67, 0.43, 0.58],
    mass: 25,
    color: 0xd2ac81,
    style: "table",
  },
  {
    id: "chair",
    label: "Cafe chair",
    home: [7.8, 0.56, -3.15],
    half: [0.31, 0.43, 0.32],
    mass: 7,
    color: 0x70a6a5,
    style: "chair",
  },
  {
    id: "stool",
    label: "Counter stool",
    home: [4.25, 0.52, -5.2],
    half: [0.27, 0.39, 0.27],
    mass: 8,
    color: 0x658a9b,
    style: "table",
  },
  {
    id: "beam",
    label: "Steel I-beam",
    home: [-14, 0.36, 13.3],
    half: [0.25, 0.25, 2.45],
    mass: 65,
    color: 0x9f7e5b,
    style: "beam",
    metal: true,
  },
  {
    id: "pallet",
    label: "Pallet",
    home: [-10, 0.22, 14],
    half: [0.7, 0.105, 1.03],
    mass: 20,
    color: 0xa1764e,
    style: "crate",
  },
  {
    id: "spool",
    label: "Cable reel",
    home: [-14, 0.72, 10.95],
    half: [0.64, 0.61, 0.64],
    mass: 48,
    color: 0x9c754e,
    shape: "drum",
  },
  {
    id: "roller",
    label: "Wrecking ball",
    home: [12.1, 1.21, -13.38],
    half: [0.43, 0.43, 0.43],
    mass: 34,
    color: 0x576679,
    shape: "ball",
    metal: true,
  },
  {
    id: "stack-a",
    label: "Test crate",
    home: [12.1, 0.48, -9.02],
    half: [0.53, 0.35, 0.48],
    mass: 15,
    color: 0xd29e66,
    style: "crate",
  },
  {
    id: "stack-b",
    label: "Test crate",
    home: [12.1, 1.15, -9.02],
    half: [0.46, 0.315, 0.46],
    mass: 11,
    color: 0xe5bd87,
    style: "crate",
  },
  {
    id: "stack-c",
    label: "Test crate",
    home: [12.1, 1.76, -9.02],
    half: [0.34, 0.29, 0.34],
    mass: 7,
    color: 0xc98557,
    style: "crate",
  },
  {
    id: "block",
    label: "Concrete ballast",
    home: [15.8, 0.57, -9.8],
    half: [0.61, 0.44, 0.54],
    mass: 125,
    color: 0xb5b4a7,
  },
  {
    id: "lunch",
    label: "Roof planter",
    home: [7.6, 3.55, -4.15],
    half: [0.35, 0.34, 0.35],
    mass: 16,
    color: 0xc18365,
    shape: "drum",
  },
];
