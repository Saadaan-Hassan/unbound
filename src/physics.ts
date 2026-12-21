import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q } from "three";
import { structures } from "./structures";
import { obstacles } from "./landscape";
import { fixtures, ground } from "./terrain";
import { cargo } from "./cargo";
import { Valley } from "./valley";
import { blocks } from "./court";
import { rampSection, streetBlocks } from "./street/layout";
import type { Interactable, XYZ } from "./types";
export const dt = 1 / 60;
// Membership in high bits, accepted layers in low bits.
export const layer = {
  solid: 0x10007,
  player: 0x20005,
  item: 0x40007,
  held: 0x40005,
};
export const up = new V(0, 1, 0),
  identity = new Q();
export const vec = (p: R.Vector) => new V(p.x, p.y, p.z);
export class Court {
  world = new R.World({ x: 0, y: -9.81, z: 0 });
  platform = this.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.12, -5),
  );
  deck = this.world.createCollider(
    R.ColliderDesc.cuboid(1.5, 0.12, 1.5).setCollisionGroups(layer.solid),
    this.platform,
  );
  solids = new Map<string, R.Collider>();
  props: Interactable[] = [];
  valley?: Valley;
  readonly streetMode: boolean;
  constructor(valley = false, street = false) {
    this.streetMode = street;
    if (valley) {
      this.deck.setEnabled(false);
      const mesh = R.ColliderDesc.trimesh(
        new Float32Array(ground.attributes.position.array),
        new Uint32Array(ground.index!.array),
        R.TriMeshFlags.FIX_INTERNAL_EDGES,
      );
      this.solids.set(
        "terrain",
        this.world.createCollider(mesh.setCollisionGroups(layer.solid)),
      );
    }
    this.world.timestep = dt;
    const layout = street
      ? streetBlocks
      : valley
        ? [...structures, ...obstacles, ...fixtures]
        : blocks;
    for (const block of layout) {
      const {
        id,
        center,
        size: [w, h, d],
        tilt = 0,
      } = block;
      const desc =
        street && tilt
          ? R.ColliderDesc.convexHull(
              new Float32Array(
                [-1, 1].flatMap((side) =>
                  rampSection(block).flatMap(([z, y]) => [
                    center[0] + (side * w) / 2,
                    y,
                    z,
                  ]),
                ),
              ),
            )!
          : R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
              .setTranslation(...center)
              .setRotation(new Q().setFromAxisAngle(new V(1, 0, 0), tilt));
      this.solids.set(
        id,
        this.world.createCollider(desc.setCollisionGroups(layer.solid)),
      );
    }
    if (valley) {
      this.props = cargo(this.world);
      this.valley = new Valley(this);
      this.world.step();
      return;
    }
    if (street) return;
    this.add("parcel", [0, 0.36, 7], 12);
    this.add("chest", [-3, 0.36, 8], 18);
    this.add("box", [3, 0.36, -2], 9);
    this.add("boulder", [2.4, 0.56, 9], 80, true);
    this.world.step();
  }
  private add(id: string, home: XYZ, mass: number, rock = false) {
    const body = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...home)
        .setCcdEnabled(!rock)
        .setAngularDamping(1)
        .setLinearDamping(0.25),
    );
    const collider = this.world.createCollider(
      (rock
        ? R.ColliderDesc.ball(0.55)
        : R.ColliderDesc.cuboid(0.35, 0.35, 0.35)
      )
        .setMass(mass)
        .setFriction(0.65)
        .setCollisionGroups(layer.item),
      body,
    );
    this.props.push({
      id,
      body,
      collider,
      mass,
      home,
      min: 5,
      max: 150,
      carryable: true,
      material: rock ? "rock" : "oak",
    });
  }
}
