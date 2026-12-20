import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { beamHalf, stoneHalf, sockets, type Bridge } from "./bridge";
import type { XYZ } from "./types";
import type { valleySurfaces } from "./valleyMaterials";

export class BridgeArt {
  private draw: ((dt: number) => void)[] = [];

  constructor(
    bridge: Bridge,
    scene: T.Scene,
    surfaces: ReturnType<typeof valleySurfaces>,
  ) {
    const brass = new T.MeshStandardMaterial({
      color: 0xe4ac52,
      roughness: 0.43,
      metalness: 0.36,
    });
    const iron = new T.MeshStandardMaterial({
      color: 0x464a49,
      roughness: 0.77,
      metalness: 0.45,
    });
    const wood = surfaces.wood.clone();
    wood.color.setHex(0xc69c72);
    const stone = surfaces.stone.clone();
    stone.color.setHex(0xbab9a7);
    const cube = new T.BoxGeometry();
    const block = new RoundedBoxGeometry(1, 1, 1, 1, 0.075);
    function part(
      parent: T.Object3D,
      material: T.Material,
      pos: XYZ,
      size: XYZ,
      geometry: T.BufferGeometry = cube,
    ) {
      const node = new T.Mesh(geometry, material);
      node.position.set(...pos);
      node.scale.set(...size);
      node.castShadow = node.receiveShadow = true;
      parent.add(node);
      return node;
    }

    for (const p of bridge.pieces) {
      const group = new T.Group();
      scene.add(group);
      if (p.kind === "beam") {
        for (let i = -1; i <= 1; i++)
          part(group, wood, [0.444 * i, 0, 0], [0.433, 0.208, 7], block);
        for (const side of [-1, 1]) {
          part(group, iron, [0, 0, 3.13 * side], [1.34, 0.218, 0.25]);
          part(group, brass, [0, 0, 3.13 * side], [1.345, 0.225, 0.094]);
          for (const x of [-0.52, 0.52])
            part(group, iron, [x, 0.115, 3.13 * side], [0.055, 0.025, 0.055]);
        }
      } else if (p.kind === "iron") {
        part(group, iron, [0, 0, 0], [0.71, 0.72, 0.71], block);
        for (const s of [-1, 1]) {
          part(group, brass, [0, 0.29 * s, 0], [0.76, 0.067, 0.76], block);
          part(group, brass, [s * 0.267, 0, 0], [0.045, 0.755, 0.726]);
          part(group, brass, [0, 0, s * 0.267], [0.726, 0.755, 0.045]);
        }
        part(group, brass, [0, 0.366, 0], [0.22, 0.024, 0.22]).rotation.y =
          Math.PI / 4;
      } else if (p.id === "bridge-boulder") {
        part(
          group,
          stone,
          [0, 0, 0],
          [0.63, 0.63, 0.63],
          new T.DodecahedronGeometry(1, 1),
        );
      } else {
        part(group, stone, [0, 0, 0], [1.48, 0.68, 1.854], block);
        for (const x of [-0.57, 0.57])
          part(group, brass, [x, 0.34, 0], [0.044, 0.01, 1.53]);
        part(group, brass, [0, 0.34, 0], [0.21, 0.012, 0.21]).rotation.y =
          Math.PI / 4;
      }

      // Settle into the already secured, solid seat over a short visual beat.
      let fixed = false,
        time = 0;
      const start = new T.Vector3(),
        from = new T.Quaternion();
      const target = new T.Quaternion();
      this.draw.push((dt) => {
        const body = p.body;
        if (body.isFixed() && !fixed) {
          start.copy(group.position);
          from.copy(group.quaternion);
          time = 0;
        }
        fixed = body.isFixed();
        if (!fixed || time >= 0.2) {
          group.position.copy(body.translation());
          group.quaternion.copy(body.rotation());
          return;
        }
        time += dt;
        const dest = body.translation();
        const shift = T.MathUtils.smoothstep(time, 0, 0.09);
        group.position.lerpVectors(start, dest, shift);
        group.position.y = T.MathUtils.lerp(
          start.y,
          dest.y,
          T.MathUtils.smoothstep(time, 0.08, 0.2),
        );
        group.quaternion.copy(from).slerp(target.copy(body.rotation()), shift);
      });
    }

    for (const [i, pos] of sockets.entries()) {
      const [x, y, z] = i ? stoneHalf : beamHalf;
      const seat = new T.Group();
      seat.position.copy(pos);
      scene.add(seat);
      if (i === 0) {
        for (const side of [-1, 1]) {
          part(seat, brass, [0, -0.095, side * 3.13], [1.44, 0.044, 0.29]);
          for (const edge of [-1, 1])
            part(
              seat,
              iron,
              [edge * 0.715, -0.04, side * 3.13],
              [0.08, 0.14, 0.4],
            );
        }
      } else {
        // The stone seats are open frames with a submerged footing and
        // guiding pins above the current. No walkable deck until occupied.
        part(seat, stone, [0, -1.3, 0], [1.54, 1.92, 1.69], block);
        for (const side of [-1, 1]) {
          part(seat, iron, [side * 0.79, -0.16, 0], [0.085, 0.41, 1.61]);
          part(seat, brass, [side * 0.79, 0.052, 0], [0.085, 0.043, 1.61]);
        }
      }
      const material = new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        toneMapped: false,
      });
      const ghost = new T.Mesh(cube, material);
      ghost.scale.set(x * 2, y * 2, z * 2);
      const outline = new T.LineSegments(
        new T.EdgesGeometry(cube),
        new T.LineBasicMaterial({ toneMapped: false }),
      );
      ghost.add(outline);
      seat.add(ghost);
      this.draw.push(() => {
        const preview = bridge.preview;
        ghost.visible = preview?.seat === i;
        if (!ghost.visible) return;
        const color =
          preview?.fit === "ready"
            ? 0x83f4d9
            : preview?.fit === "blocked"
              ? 0xf57846
              : 0xffcf7c;
        material.color.setHex(color);
        outline.material.color.setHex(color);
      });
    }
  }

  update(dt: number) {
    this.draw.forEach((f) => f(dt));
  }
}
