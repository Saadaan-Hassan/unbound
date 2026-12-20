import * as T from "three";
import { bench, grate, type Orchard } from "./orchard";
import type { valleySurfaces } from "./valleyMaterials";

const cube = new T.BoxGeometry();

export class OrchardArt {
  private readonly draw: (() => void)[] = [];

  constructor(
    orchard: Orchard,
    scene: T.Scene,
    surfaces: ReturnType<typeof valleySurfaces>,
  ) {
    const parts: {
      x: number;
      y: number;
      z: number;
      w: number;
      h: number;
      d: number;
      color: number;
      angle: number;
    }[] = [];
    function add(
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      color: number,
      angle = 0,
    ) {
      parts.push({ x, y, z, w, h, d, color, angle });
    }
    function bake(material: T.MeshStandardMaterial) {
      const batch = new T.InstancedMesh(cube, material, parts.length);
      const m = new T.Object3D();
      parts.forEach(({ x, y, z, w, h, d, color, angle }, i) => {
        m.position.set(x, y, z);
        m.scale.set(w, h, d);
        m.rotation.y = angle;
        m.updateMatrix();
        batch.setMatrixAt(i, m.matrix);
        batch.setColorAt(i, new T.Color(color));
      });
      batch.receiveShadow = true;
      scene.add(batch);
      parts.length = 0;
      return batch;
    }
    // Stone-lined rills at ground level. The water plane expands away from
    // the actual blocked intake rather than animating an independent timer.
    const water = new T.MeshStandardMaterial({
      color: 0x529c9c,
      roughness: 0.23,
      metalness: 0.08,
    });
    const channel = (
      x: number,
      z: number,
      dx: number,
      dz: number,
      start: number,
      end: number,
    ) => {
      const length = Math.hypot(dx, dz);
      const angle = Math.atan2(-dz, dx);
      add(x + dx / 2, 0.005, z + dz / 2, length, 0.012, 0.46, 0x745847, angle);
      const n = Math.ceil(length / 0.64);
      for (const side of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const u = (i + 0.5) / n;
          add(
            x + dx * u - (0.247 * side * dz) / length,
            0.023,
            z + dz * u + (0.247 * side * dx) / length,
            length / n - 0.012,
            0.062,
            0.092,
            i % 2 ? 0xcbb691 : 0xa69679,
            angle,
          );
        }
      }
      const surface = new T.Mesh(cube, water);
      surface.rotation.y = angle;
      surface.receiveShadow = true;
      scene.add(surface);
      this.draw.push(() => {
        const f =
          end === 0
            ? 1
            : T.MathUtils.clamp((orchard.flow - start) / (end - start), 0, 1);
        surface.visible = f > 0;
        surface.position.set(x + (dx * f) / 2, 0.027, z + (dz * f) / 2);
        surface.scale.set(Math.max(0.001, length * f), 0.008, 0.4);
      });
    };
    channel(-37.5, 22.3, 0, 1.7, 0, 0);
    channel(-37.5, 24, -1, 0, 0, 0);
    channel(grate.x, 24, -1.5, 0, 0, 0.23);
    channel(-40, 24, 0, -9.6, 0.23, 1);
    channel(-40, 22, -5.5, 0, 0.46, 0.84);
    channel(-40, 18, -5.5, 0, 0.74, 1);
    bake(surfaces.stone);

    // Amber grid and matching diamond at the harvest bench.
    const brass = 0xedb04b;
    for (let i = -3; i <= 3; i++)
      add(grate.x + i * 0.081, 0.064, grate.z, 0.035, 0.025, 0.58, brass);
    for (const side of [-1, 1]) {
      add(grate.x, 0.064, grate.z + side * 0.29, 0.6, 0.035, 0.042, brass);
      add(
        bench.x + 0.68 * side,
        bench.y + 0.008,
        bench.z,
        0.043,
        0.013,
        0.98,
        brass,
      );
      add(
        bench.x,
        bench.y + 0.013,
        bench.z + 0.443 * side,
        1.4,
        0.012,
        0.039,
        brass,
      );
    }
    add(bench.x, bench.y + 0.004, bench.z, 1.35, 0.006, 0.91, 0x466258);
    add(
      bench.x,
      bench.y + 0.01,
      bench.z,
      0.33,
      0.008,
      0.33,
      brass,
      Math.PI / 4,
    );
    add(
      bench.x,
      bench.y + 0.018,
      bench.z,
      0.24,
      0.008,
      0.24,
      0x466258,
      Math.PI / 4,
    );
    bake(new T.MeshStandardMaterial({ roughness: 0.64 }));

    // Shallow planted beds darken as the irrigation reaches them.
    const herbs = new T.MeshStandardMaterial();
    for (const z of [18, 22]) {
      for (const side of [-1, 1]) {
        add(-42.86, 0.034, z + side * 0.67, 4.94, 0.074, 0.62, 0x855633);
        for (let i = 0; i < 15; i++) {
          const x = -40.65 - i * 0.316;
          const h = 0.16 + 0.06 * Math.cos(46 * i);
          add(
            x,
            h * 0.5 + 0.07,
            z + side * 0.67,
            0.16,
            h,
            0.23,
            0x9dad4d,
            i * 0.73,
          );
        }
      }
    }
    bake(herbs);
    const dry = new T.Color(0xf6cb87),
      wet = new T.Color(0x8afd9b);
    this.draw.push(() => herbs.color.lerpColors(dry, wet, orchard.flow));
    this.update(0);
  }

  update(_dt: number) {
    for (const draw of this.draw) draw();
  }
}
