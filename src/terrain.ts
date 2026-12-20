import * as T from "three";
import type { Block, XYZ } from "./types";
export function height(x: number, z: number) {
  if (z >= 28) return Math.min(6, (z - 28) * 0.75);
  if (z <= -27) return Math.min(7, (-27 - z) * 0.7);
  if (Math.abs(z) >= 4) return 0;
  const ford = T.MathUtils.smoothstep(Math.abs(x - 42), 3, 6);
  return -Math.min(1, (4 - Math.abs(z)) / 2) * (0.42 + 1.9 * ford);
}
export const ground = new T.PlaneGeometry(140, 100, 140, 100).rotateX(
  -Math.PI / 2,
);
const pos = ground.getAttribute("position");
for (let i = 0; i < pos.count; i++)
  pos.setY(i, height(pos.getX(i), pos.getZ(i)));
ground.computeVertexNormals();
export const fixtures: Block[] = [];
function add(id: string, center: XYZ, size: XYZ) {
  fixtures.push({ id, center, size });
}
for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++)
    add(
      "ford" + s + "-" + i,
      [42 + s * 2.9, 0.09, i * 2.25 - 3.37],
      [0.13, 1.26, 0.13],
    );
  add("span" + s, [0, 0.03, 4.4 * s], [4, 0.34, 3.2]);
  for (let i = 0; i < 28; i++)
    add(
      "rockZ" + s + "-" + i,
      [i * 5 - 67.5, 2, 51 * s],
      [5.6, 16 + Math.sin(i * 45) * 3, 4],
    );
  for (let i = 0; i < 20; i++)
    add(
      "rockX" + s + "-" + i,
      [71 * s, 2, i * 5 - 47.5],
      [4, 15 + Math.cos(i * 21) * 4, 5.5],
    );
  for (let i = 0; i < 6; i++) {
    const z = -27 - i * 2;
    add(
      "rail" + s + i,
      [22 + s * 2, height(22, z) + 0.45, z],
      [0.22, 1.1, 0.26],
    );
  }
  fixtures.push({
    id: "fence" + s,
    center: [22 + 2 * s, 4.35, -32],
    size: [0.18, 0.2, 12.2],
    tilt: Math.atan(0.7),
  });
}
add("alcove", [28, 1.9, -26.75], [5, 3.8, 0.55]);
add("awning", [28, 3.5, -25.4], [5, 0.6, 3]);
for (const x of [25.8, 30.2])
  add("side" + x, [x, 1.75, -25.6], [0.45, 3.5, 2.6]);
add("plinth", [28, 0.48, -25.4], [1.3, 0.96, 0.86]);
add("ledge", [15, 0.65, -27.5], [3, 1.3, 2]);
add("shortcut", [15, 1.25, -29.45], [3, 2.5, 1.8]);
add("bench", [4, 6.43, 39], [2.7, 0.86, 1]);
add("tools", [-32, 0.5, 26], [2.1, 1, 1]);
add("machine", [-31, 2, -15], [5.2, 5.2, 0.78]);
add("cage", [-28, 1.2, -20], [1.6, 2.4, 1.6]);
for (let row = 0; row < 3; row++)
  for (let col = 0; col < 5; col++)
    add(
      "pear" + row + col,
      [-55 + col * 3.1, 1, 16 + row * 4],
      [0.45, 2, 0.45],
    );
