import type { Block, XYZ } from "./types";
export const blocks: Block[] = [];
function box(id: string, center: XYZ, size: XYZ, tilt = 0) {
  blocks.push({ id, center, size, tilt });
}
box("grass", [0, -0.25, 0], [30, 0.5, 30]);
for (const s of [-1, 1]) {
  box("borderX" + s, [15 * s, 1.15, 0], [0.4, 2.3, 30]);
  box("borderZ" + s, [0, 1.15, 15 * s], [30, 2.3, 0.4]);
  box("gate" + s, [2.4 * s, 1.65, 3], [3.2, 3.3, 0.55]);
}
box("gateLintel", [0, 2.82, 3], [1.6, 0.96, 0.55]);
box("wall", [0, 2, -10], [10, 4, 0.5]);
box("ledge", [7, 0.75, 5], [4, 1.5, 2.5]);
box("tunnel", [9, 1.65, 10], [4, 0.6, 2]);
for (const s of [-1, 1])
  box("tunnel" + s, [9 + 1.8 * s, 0.675, 10], [0.4, 1.35, 2]);
box("ramp", [-7, 0.6, 4], [3, 0.4, Math.hypot(6, 1.6)], Math.atan2(1.6, 6));
box("landingA", [-9.5, 0.8, -0.5], [8, 1.6, 3]);
for (let i = 0; i < 8; i++)
  box(
    "stair" + i,
    [-12, 0.1 * (8 - i), 1.3 + i * 0.6],
    [3, 0.2 * (8 - i), 0.6],
  );
