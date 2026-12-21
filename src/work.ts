import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import type { Commands, Game } from "./game";
import { dt, identity, layer, vec } from "./physics";
import type { Interactable, XYZ } from "./types";

export const mount = new V(32, 1.05, 16.4);
export const rail = { x: -5, start: 37.45, end: 45 };
const axle: XYZ = [0.49, 0.115, 0.115];
const box: XYZ = [0.35, 0.35, 0.35];
const travel = 1.83;

function loose(g: Game, id: string, home: XYZ, spindle = false): Interactable {
  const half = spindle ? axle : box;
  const mass = spindle ? (id.endsWith("oak") ? 6 : 14) : 11;
  const body = g.world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...home)
      .setCcdEnabled(true)
      .setAngularDamping(2)
      .setLinearDamping(0.4),
  );
  const collider = g.world.createCollider(
    R.ColliderDesc.cuboid(...half)
      .setCollisionGroups(layer.item)
      .setMass(mass)
      .setFriction(0.77),
    body,
  );
  const p: Interactable = {
    id,
    kind: spindle ? "spindle" : "crate",
    half,
    home,
    body,
    collider,
    mass,
    min: 5,
    max: 150,
    carryable: true,
    material: "oak",
  };
  g.props.push(p);
  return p;
}

export class Work {
  hint = "";
  carryEye?: V;
  grip = 0;
  mounted?: Interactable;
  preview?: "ready" | "align" | "blocked";
  cycles = 0;
  stroke = 0;
  private opening = false;
  private blocked = false;
  private gap = 0;
  readonly cart;
  readonly crates;
  readonly spindles;
  readonly prize;
  readonly shutter;
  readonly fixtures: { center: XYZ; size: XYZ }[] = [];

  constructor(private g: Game) {
    this.spindles = [
      loose(g, "work-spindle-brass", [30.3, 0.13, 18.5], true),
      loose(g, "work-spindle-oak", [33.7, 0.13, 18.5], true),
    ];
    this.prize = loose(g, "work-stores", [33.7, 0.37, 16.38]);
    this.crates = [
      loose(g, "cart-north", [-7.45, 6.37, 37.55]),
      loose(g, "cart-south", [-7.45, 6.37, 38.45]),
    ];
    this.cart = g.props.find((p) => p.id === "cart")!;
    const timber = (center: XYZ, size: XYZ) => {
      this.fixtures.push({ center, size });
      g.world.createCollider(
        R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
          .setTranslation(...center)
          .setCollisionGroups(layer.solid),
      );
    };
    timber([32, 0.43, 16.4], [1.5, 0.86, 0.73]);
    for (const sign of [-1, 1]) {
      timber([32 + sign * 0.65, 1.01, 16.4], [0.15, 0.32, 0.4]);
      timber([33.7 + sign * 0.68, 1, 16.4], [0.12, 2, 0.98]);
    }
    timber([33.7, 1.95, 16.4], [1.4, 0.1, 1]);
    const shutter = g.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(33.7, 0.84, 17),
    );
    g.world.createCollider(
      R.ColliderDesc.cuboid(0.7, 0.83, 0.075).setCollisionGroups(layer.solid),
      shutter,
    );
    this.shutter = shutter;

    // Replace the old solid cargo proxy with a floor and four physical rim boards.
    // The cart stays dynamic, constrained to one straight run of level track.
    const { collider, body, parts, mass } = this.cart;
    collider.setShape(new R.Cuboid(0.71, 0.09, 1.1));
    collider.setTranslationWrtParent(new V(0, 0.05, 0));
    collider.setFriction(0.86);
    for (const sign of [-1, 1]) {
      for (const wall of [
        R.ColliderDesc.cuboid(0.045, 0.22, 1.1).setTranslation(
          sign * 0.665,
          0.36,
          0,
        ),
        R.ColliderDesc.cuboid(0.62, 0.22, 0.045).setTranslation(
          0,
          0.36,
          sign * 1.05,
        ),
      ])
        parts!.push(
          g.world.createCollider(
            wall.setCollisionGroups(layer.item).setFriction(0.45),
            body,
          ),
        );
      for (const z of [rail.start - 0.99, rail.end + 0.99])
        timber([rail.x + sign * 0.81, 6.095, z], [0.25, 0.19, 0.12]);
    }
    for (const part of parts!) part.setMass(mass / parts!.length);
    body.recomputeMassPropertiesFromColliders();
    body.lockRotations(true, true);
    body.setEnabledTranslations(false, false, true, true);
    body.enableCcd(true);
  }

  private get atTrack() {
    const { x, z } = this.g.feet;
    return Math.abs(x - rail.x) < 4.5 && z > 34 && z < 48;
  }
  get nearby() {
    const { x, z } = this.g.feet;
    return this.atTrack || (Math.abs(x - 32) < 4 && z >= 15 && z < 22);
  }
  get loaded() {
    const at = this.cart.body.translation();
    return this.g.props
      .filter((p) => {
        if (p.kind !== "crate" || p === this.g.hands.held) return false;
        const pos = p.body.translation();
        return (
          Math.abs(pos.x - at.x) < 0.62 &&
          Math.abs(pos.z - at.z) < 1 &&
          (this.cart.collider.contactCollider(p.collider, 0.01)?.normal1.y ??
            0) > 0.6
        );
      })
      .map((p) => p.id);
  }
  private returnTrack() {
    const { hands, world } = this.g;
    const { home, body } = this.cart;
    if (
      world.intersectionWithShape(
        new V(...home),
        identity,
        new R.Cuboid(0.9, 0.59, 1.1),
        undefined,
        undefined,
        undefined,
        body,
        (c) => !this.crates.some((p) => p.body === c.parent()),
      )
    ) {
      hands.warn("Clear the cart's starting bay · B  Retry");
      return;
    }
    this.grip = 0;
    for (const p of this.crates) hands.releaseLost(p);
    body.setTranslation(new V(...home), true);
    body.setLinvel(new V(), true);
    hands.warn("Cart and crates returned");
  }
  // The shutter is the only exit. Its own sweep cannot detect a player
  // already behind the panel, where the stored crate also respawns.
  private get insideStore() {
    const { x, y, z } = this.g.feet;
    return Math.abs(x - 33.7) < 0.7 && z >= 15.7 && z < 17 && y < 1.95;
  }
  private returnParts() {
    if (this.insideStore) {
      this.g.hands.warn("Leave the storeroom before resetting");
      return;
    }
    const feet = this.g.feet;
    if (
      this.spindles.some(
        ({ home, half }) =>
          Math.abs(feet.x - home[0]) < half![0] + 0.31 &&
          Math.abs(feet.z - home[2]) < half![2] + 0.31,
      )
    ) {
      this.g.hands.warn("Step clear of the spindle racks · B  Retry");
      return;
    }
    this.opening = false;
    this.blocked = false;
    this.cycles = 0;
    this.mounted = undefined;
    for (const p of [...this.spindles, this.prize]) {
      p.body.setBodyType(R.RigidBodyType.Dynamic, true);
      this.g.hands.releaseLost(p);
    }
    this.g.hands.warn("Workshop parts returned");
  }
  resetLocal() {
    if (this.atTrack) this.returnTrack();
    else this.returnParts();
  }
  reset() {
    this.returnTrack();
    this.returnParts();
  }

  private roll(use: boolean) {
    const { feet, hands, velocity } = this.g;
    const { body } = this.cart;
    const pos = body.translation(),
      v = body.linvel();
    const dx = feet.x - pos.x,
      dz = feet.z - pos.z;
    let consumed = false;
    if (
      this.grip &&
      (this.grip * dz < 1 ||
        Math.abs(dx) > 1.05 ||
        Math.abs(dz) > 3.1 ||
        Math.abs(feet.y - 6) > 0.5 ||
        hands.held ||
        !hands.sight(this.g.eye, this.cart))
    )
      this.grip = 0;
    if (this.grip) {
      this.hint = "Walk to push or pull · E  Release handle";
      if (use) {
        this.grip = 0;
        consumed = true;
      }
    } else if (hands.focus === this.cart && !hands.held) {
      if (Math.abs(dx) < 1 && Math.abs(dz) > 1.1) {
        this.hint = this.loaded.length
          ? "E  Grip cart · Aim at a crate top to unload"
          : "E  Grip cart · Walk to push or pull";
        if (use) {
          this.grip = Math.sign(dz);
          this.gap = Math.min(1.85, Math.abs(dz));
          consumed = true;
        }
      } else this.hint = "Grip either end to move the cart";
    }
    // Bounded handle force follows the player, leaving impacts and crate slip to Rapier.
    if (this.grip) {
      const target = velocity.z + 7 * (dz - this.grip * this.gap);
      const delta = Math.max(
        -18 * dt,
        Math.min(18 * dt, Math.max(-2.4, Math.min(2.4, target)) - v.z),
      );
      body.applyImpulse(new V(0, 0, delta * body.mass()), true);
    } else if (Math.abs(v.z) > 2.4)
      body.setLinvel(new V(0, 0, Math.sign(v.z) * 2.4), true);
    if (this.atTrack && !this.hint) {
      if (hands.held?.kind === "crate" && Math.hypot(dx, dz) < 3.6) {
        this.carryEye = this.g.eye.add(new V(0, 0.7, 0));
        this.hint = "Raise over the rim · E  Drop into the cart";
      } else
        this.hint =
          "Ridge trolley · " + this.loaded.length + " aboard · B  Reset";
    }
    return consumed;
  }

  private operate() {
    if (this.insideStore && !this.opening) {
      this.blocked = true;
      return;
    }
    const next = Math.max(
      0,
      Math.min(travel, this.stroke + (this.opening ? 1 : -1) * dt * 1.15),
    );
    this.blocked = false;
    if (next === this.stroke) return;
    const dest = new V(33.7, 0.84 + next, 17);
    if (
      this.g.world.intersectionWithShape(
        dest,
        identity,
        new R.Cuboid(0.7, 0.83, 0.075),
        R.QueryFilterFlags.EXCLUDE_FIXED,
        undefined,
        undefined,
        this.shutter,
      )
    ) {
      // Never close through a person or a loose crate. Hold until the sweep
      // clears, including during reset when there is no spindle left to turn.
      this.blocked = true;
      return;
    }
    this.stroke = next;
    this.shutter.setNextKinematicTranslation(dest);
    if (next === travel && this.mounted) this.cycles++;
  }

  private fit(p: Interactable): NonNullable<Work["preview"]> {
    const position = vec(p.body.translation());
    const axis = new V(1, 0, 0).applyQuaternion(
      new Quaternion().copy(p.body.rotation()),
    );
    if (position.distanceTo(mount) > 0.59 || Math.abs(axis.x) < 0.96)
      return "align";
    if (
      this.g.world.castShape(
        position,
        identity,
        mount.clone().sub(position),
        p.collider.shape,
        0,
        1,
        true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        p.body,
      ) ||
      this.g.world.intersectionWithShape(
        mount,
        identity,
        p.collider.shape,
        undefined,
        undefined,
        undefined,
        p.body,
      )
    )
      return "blocked";
    return "ready";
  }

  update(input: Commands, use: boolean) {
    this.hint = "";
    this.preview = undefined;
    this.carryEye = undefined;
    this.operate();
    if (this.roll(use)) return true;
    if (!this.nearby || this.atTrack) return false;
    const { hands, eye, weight } = this.g,
      p = hands.held;
    if (this.blocked && !this.mounted) {
      this.hint = "Shutter blocked · Clear its path";
      return false;
    }
    if (!this.mounted && p && this.spindles.includes(p)) {
      this.preview = this.fit(p);
      this.hint =
        this.preview === "ready"
          ? "E  Seat spindle"
          : this.preview === "blocked"
            ? "Clear the brass sockets"
            : "Align with brass sockets · X  Rotate";
      if (!use || this.preview === "align") return false;
      if (this.preview === "blocked") return true;
      hands.release(p);
      if (weight.source === p || weight.receiver === p) weight.reset();
      p.body.setBodyType(R.RigidBodyType.Fixed, true);
      p.body.setTranslation(mount, true);
      p.body.setRotation(identity, true);
      this.mounted = p;
      this.preview = undefined;
      hands.warn("Spindle seated · E  Test shutter");
      return true;
    }
    if (!this.mounted) {
      this.hint = "Store shutter · Fit a brass or oak spindle · B  Reset";
    } else if (
      !p &&
      !hands.focus &&
      eye.distanceTo(mount) < 2.5 &&
      this.g.ray(eye, mount.clone().sub(eye), 1)?.collider ===
        this.mounted.collider &&
      new V(Math.sin(input.yaw), 0, -Math.cos(input.yaw)).dot(
        mount.clone().sub(eye),
      ) > 0.5
    ) {
      this.hint = this.blocked
        ? "Shutter blocked · E  Reverse"
        : this.opening
          ? "E  Close shutter"
          : "E  Wind shutter";
      if (use) {
        this.opening = !this.opening;
        return true;
      }
    } else
      this.hint = this.blocked
        ? "Shutter blocked · Clear its path"
        : "Store shutter · Face the spindle · B  Reset";
    return false;
  }
  snapshot() {
    return {
      mounted: this.mounted?.id,
      preview: this.preview,
      cycles: this.cycles,
      stroke: this.stroke,
      blocked: this.blocked,
      grip: this.grip,
      loaded: this.loaded,
      cartZ: this.cart.body.translation().z,
    };
  }
}
