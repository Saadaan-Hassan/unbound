import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import type { Game, Commands } from "./game";
import { identity, layer, vec } from "./physics";
import type { Interactable, XYZ } from "./types";

export const beamHalf: XYZ = [0.67, 0.109, 3.5];
export const stoneHalf: XYZ = [0.74, 0.34, 0.927];
export const sockets = [
  new V(-0.74, 0.31, 0),
  ...[1, 0, -1].map((side) => new V(0.96, -0.14, side * 1.86)),
];

type Fit = "align" | "blocked" | "ready";

export class Bridge {
  pieces: Interactable[] = [];
  seats = sockets.map((): Interactable | undefined => undefined);
  preview?: { seat: number; fit: Fit };
  snaps = 0;
  hint = "";

  constructor(private game: Game) {
    const add = (
      id: string,
      kind: Interactable["kind"],
      x: number,
      z: number,
      half: XYZ,
      mass: number,
    ) => {
      const home: XYZ = [x, half[1] + 0.02, z];
      const body = game.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(...home)
          .setCcdEnabled(true)
          .setAngularDamping(1.7)
          .setLinearDamping(0.4),
      );
      const collider = game.world.createCollider(
        (id === "boulder"
          ? R.ColliderDesc.ball(half[0])
          : R.ColliderDesc.cuboid(...half)
        )
          .setMass(mass)
          .setFriction(0.77)
          .setCollisionGroups(layer.item),
        body,
      );
      this.pieces.push({
        id: "bridge-" + id,
        kind,
        home,
        half,
        body,
        collider,
        material: kind === "beam" ? "oak" : "rock",
        carryable: true,
        mass,
        baseMass: mass,
        min: 5,
        max: 150,
      });
    };
    add("beam", "beam", -2.92, 6.5, beamHalf, 80);
    add("iron", "iron", -1.35, 8.55, [0.38, 0.38, 0.38], 12);
    add("boulder", "stone", -7.4, 7, [0.62, 0.62, 0.62], 80);
    for (let i = 0; i < 3; i++) {
      add("block-" + i, "stone", 3.35 + 2.05 * i, 8.3, stoneHalf, 75);
    }
    game.props.push(...this.pieces);
  }

  get nearby() {
    const { x, z } = this.game.feet;
    return Math.abs(x) < 11 && z < 15 && z > -9;
  }

  snapshot() {
    return {
      beam: !!this.seats[0],
      stones: this.seats.slice(1).filter(Boolean).length,
      seats: this.seats.map((p) => p?.id),
      preview: this.preview,
      snaps: this.snaps,
    };
  }

  reset() {
    const { hands, world, weight, feet } = this.game;
    if (Math.abs(feet.x) < 2 && Math.abs(feet.z) < 3.9) {
      hands.warn("Step back onto the bank to reset");
      return;
    }
    // Check every home first. A blocked reset leaves the crossing and pair intact.
    for (const p of this.pieces) {
      if (
        world.intersectionWithShape(
          new V(...p.home),
          identity,
          p.collider.shape,
          R.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          undefined,
          undefined,
          (c) => !this.pieces.some((piece) => c === piece.collider),
        )
      ) {
        hands.warn("Clear the starting spots · B  Retry");
        return;
      }
    }
    if (hands.held && this.pieces.includes(hands.held))
      hands.release(hands.held);
    if (this.pieces.some((p) => p === weight.source || p === weight.receiver))
      weight.reset();
    this.seats.fill(undefined);
    this.preview = undefined;
    for (const { body, home, collider } of this.pieces) {
      body.setBodyType(R.RigidBodyType.Dynamic, true);
      collider.setCollisionGroups(layer.item);
      body.setTranslation(new V(...home), true);
      body.setRotation(identity, true);
      body.setLinvel(new V(), true);
      body.setAngvel(new V(), true);
    }
    hands.warn("Crossing reset");
  }

  private fit(p: Interactable, seat: number): Fit {
    const dest = sockets[seat];
    const pos = vec(p.body.translation());
    const rotation = new Quaternion().copy(p.body.rotation());
    const axis = new V(0, 0, 1).applyQuaternion(rotation);
    const beam = seat === 0;
    if (
      Math.abs(pos.x - dest.x) > 0.84 ||
      Math.abs(pos.z - dest.z) > (beam ? 1 : 0.82) ||
      Math.abs(pos.y - dest.y) > 1.6 ||
      Math.abs(axis.z) < (beam ? 0.94 : 0.8)
    )
      return "align";

    // Symmetric ends. Clear the approach as well as the landing, including
    // the player's capsule. Sweep horizontally above the seat, then lower.
    const { world } = this.game;
    const above = dest.clone().setY(Math.max(pos.y, dest.y));
    const shape = p.collider.shape;
    const flags = R.QueryFilterFlags.EXCLUDE_SENSORS;
    for (const [a, b] of [
      [pos, above],
      [above, dest],
    ]) {
      if (
        world.castShape(
          a,
          identity,
          b.clone().sub(a),
          shape,
          0,
          1,
          true,
          flags,
          undefined,
          undefined,
          p.body,
        )
      )
        return "blocked";
    }
    if (
      world.intersectionWithShape(
        dest,
        identity,
        shape,
        flags,
        undefined,
        undefined,
        p.body,
      )
    )
      return "blocked";
    return "ready";
  }

  update(_input: Commands, use: boolean) {
    const { hands, weight } = this.game;
    const p = hands.held;
    this.preview = undefined;
    this.hint = "";
    if (!this.nearby) return false;
    if (!p) {
      if (!hands.focus)
        this.hint =
          this.seats[0] || this.seats.slice(1).every(Boolean)
            ? "Crossing open · B  Reset"
            : "Lighten the beam or three stone blocks · Ford east · B  Reset";
      return false;
    }
    const beam = p.id === "bridge-beam";
    if (!beam && !p.id.startsWith("bridge-block-")) return false;
    const pos = vec(p.body.translation());
    let best = Infinity;
    let seat = -1;
    for (let i = 0; i < sockets.length; i++) {
      if ((i === 0) !== beam || this.seats[i]) continue;
      const d = sockets[i].distanceToSquared(pos);
      if (d < best) {
        seat = i;
        best = d;
      }
    }
    if (seat < 0) return false;
    const fit = this.fit(p, seat);
    this.preview = { seat, fit };
    this.hint =
      fit === "ready"
        ? beam
          ? "E  Seat beam on brass supports"
          : "E  Set stepping stone"
        : fit === "blocked"
          ? "Placement blocked · Clear the landing"
          : beam
            ? "Face across the left supports · X  Rotate · E  Drop"
            : "Carry to a marked stone seat on the right · E  Drop";
    if (!use || fit === "align") return false;
    if (fit === "blocked") {
      hands.warn(this.hint);
      return true;
    }
    hands.release(p);
    weight.reset();
    p.body.setBodyType(R.RigidBodyType.Fixed, true);
    p.body.setTranslation(sockets[seat], true);
    p.body.setRotation(identity, true);
    p.collider.setCollisionGroups(layer.solid);
    this.seats[seat] = p;
    this.snaps++;
    this.preview = undefined;
    this.hint = "";
    hands.warn(
      beam
        ? "Beam seated · Weight restored"
        : "Stepping stones · " + this.snapshot().stones + " / 3",
    );
    return true;
  }
}
