import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import type { Commands, Game } from "./game";
import { dt, identity, layer, vec } from "./physics";
import type { Interactable, XYZ } from "./types";

export const liftX = -20,
  liftZ = -19.5,
  low = 0.22,
  high = 4.5,
  deckHalf = 1.3;
const threshold = 42;
const approach = (value: number, goal: number, speed: number) =>
  value + Math.max(-dt * speed, Math.min(dt * speed, goal - value));

function movingBox(g: Game, at: XYZ, half: XYZ) {
  const body = g.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(...at),
  );
  const collider = g.world.createCollider(
    R.ColliderDesc.cuboid(...half).setCollisionGroups(layer.solid),
    body,
  );
  return { body, collider };
}

class Plate {
  readonly surface;
  readonly half = 1.15;
  private readonly volume = new R.Cuboid(this.half, 1, this.half);
  private ticks = 0;
  active = false;
  mass = 0;
  ids: string[] = [];
  top: number;
  constructor(
    private g: Game,
    readonly x: number,
    readonly y: number,
    readonly z: number,
  ) {
    this.top = y + 0.05;
    this.surface = movingBox(
      g,
      [x, this.top - 0.025, z],
      [this.half, 0.025, this.half],
    );
  }

  reset() {
    this.ids = [];
    this.active = false;
    this.ticks = this.mass = 0;
  }

  update() {
    // Collect by body, then follow upward contacts so stacks count once and
    // props held above or brushing the side of the platform don't contribute.
    const candidates = new Set<Interactable>();
    const { world, props, hands } = this.g;
    world.intersectionsWithShape(
      new V(this.x, this.top + 1, this.z),
      identity,
      this.volume,
      (c) => {
        const p = props.find((p) => p.body === c.parent());
        if (p && p !== hands.held && p.body.isDynamic()) {
          const at = p.body.translation();
          if (
            Math.abs(at.x - this.x) <= this.half &&
            Math.abs(at.z - this.z) <= this.half
          )
            candidates.add(p);
        }
        return true;
      },
      R.QueryFilterFlags.ONLY_DYNAMIC,
    );
    const supports = [this.surface.collider];
    this.mass = 0;
    this.ids.length = 0;
    for (const support of supports)
      for (const p of candidates) {
        const parts = p.parts ?? [p.collider];
        if (
          !parts.some(
            (part) =>
              (support.contactCollider(part, 0.012)?.normal1.y ?? 0) > 0.6,
          )
        )
          continue;
        this.mass += p.mass;
        this.ids.push(p.id);
        candidates.delete(p);
        supports.push(...parts);
      }
    const pressed = this.mass >= threshold - (this.active ? 4 : 0);
    this.ticks = pressed === this.active ? 0 : this.ticks + 1;
    if (this.ticks >= 10) {
      this.active = pressed;
      this.ticks = 0;
    }
    this.top = approach(this.top, this.y + (this.active ? 0.015 : 0.05), 0.16);
    this.surface.body.setNextKinematicTranslation(
      new V(this.x, this.top - 0.025, this.z),
    );
  }

  snapshot() {
    return {
      mass: this.mass,
      ids: [...this.ids],
      active: this.active,
      top: this.top,
    };
  }
}

function prop(
  g: Game,
  id: string,
  kind: "stone" | "iron" | "crate" | "weight",
  x: number,
  y: number,
  z: number,
): Interactable {
  const stone = kind === "stone",
    weight = kind === "weight";
  const half: XYZ = stone
    ? [0.45, 0.45, 0.45]
    : weight
      ? [0.3, 0.3, 0.3]
      : [0.35, 0.35, 0.35];
  const mass = stone ? 80 : weight ? 22 : 12;
  const home: XYZ = [x, y + half[1] + 0.015, z];
  const body = g.world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(...home)
      .setCcdEnabled(true)
      .setAngularDamping(2)
      .setLinearDamping(0.45),
  );
  const shape = stone
    ? R.ColliderDesc.ball(0.45)
    : weight
      ? R.ColliderDesc.cylinder(0.3, 0.3)
      : R.ColliderDesc.roundCuboid(0.26, 0.26, 0.26, 0.09);
  const collider = g.world.createCollider(
    shape
      .setCollisionGroups(layer.item)
      .setMass(mass)
      .setFriction(stone || weight ? 0.65 : 0.24),
    body,
  );
  const p: Interactable = {
    id: "mill-" + id,
    kind,
    half,
    body,
    collider,
    home,
    mass,
    baseMass: mass,
    material: stone || weight ? "rock" : "oak",
    min: 5,
    max: 150,
    carryable: true,
  };
  g.props.push(p);
  return p;
}

export class Mill {
  readonly plate;
  readonly free;
  readonly cargo;
  readonly lift;
  readonly handles;
  readonly lookout;
  readonly fixtures: { center: XYZ; size: XYZ }[] = [];
  lever = false;
  blocked = false;
  discovered = false;
  top = low;
  gear = 0;
  hint = "";
  private leverAngle = -0.68;

  constructor(private g: Game) {
    this.plate = new Plate(g, -28, 0, -20);
    this.free = new Plate(g, 7, 6, 38);
    this.cargo = [
      prop(g, "stone", "stone", -28, 0, -17.4),
      prop(g, "iron", "iron", -26, 0, -20),
      prop(g, "weight-1", "weight", -23, 0, -19.35),
      prop(g, "weight-2", "weight", -23, 0, -20.65),
      prop(g, "ridge-stone", "stone", 6.5, 6, 40.5),
      prop(g, "ridge-crate", "crate", 9, 6, 38),
    ];
    this.lift = movingBox(
      g,
      [liftX, low - 0.1, liftZ],
      [deckHalf, 0.1, deckHalf],
    );
    this.handles = [low, high].map((h) => {
      const part = movingBox(
        g,
        [liftX, h + 0.85, liftZ - 1.52],
        [0.07, 0.29, 0.07],
      );
      part.body.setRotation(
        new Quaternion().setFromAxisAngle(new V(0, 0, 1), this.leverAngle),
        true,
      );
      return part;
    });
    const timber = (center: XYZ, size: XYZ) => {
      this.fixtures.push({ center, size });
      return g.world.createCollider(
        R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2)
          .setTranslation(...center)
          .setCollisionGroups(layer.solid),
      );
    };
    timber([liftX, 3, liftZ - 1.75], [0.48, 6, 0.24]);
    this.lookout = timber([-17, high - 0.12, liftZ], [3.36, 0.24, 3]);
    for (const s of [-1, 1]) {
      timber([liftX - 1.48, 3.1, liftZ + s * 1.12], [0.21, 6.2, 0.21]);
      timber([-15.54, high / 2, liftZ + s * 1.31], [0.25, high, 0.25]);
      timber([-17, high + 0.92, liftZ + s * 1.42], [3.36, 0.14, 0.14]);
    }
    timber([-15.4, high + 0.92, liftZ], [0.14, 0.14, 2.8]);
    timber([7, 6.6, 36.48], [0.32, 1.2, 0.28]);
  }

  get nearby() {
    const { x, z } = this.g.feet;
    return Math.hypot(x + 23, z + 18) < 10 || Math.hypot(x - 7, z - 38) < 6;
  }

  get ride() {
    if (!this.g.grounded) return;
    const at = this.g.feet;
    const on = (x: number, z: number, half: number, current: number) =>
      Math.abs(at.x - x) < half &&
      Math.abs(at.z - z) < half &&
      Math.abs(at.y - current - 0.015) < 0.03;
    if (
      Math.abs(at.x + 17) < 1.69 &&
      Math.abs(at.z - liftZ) < 1.5 &&
      Math.abs(at.y - high - 0.015) < 0.03
    )
      return { collider: this.lookout, top: high + 0.002 };
    if (on(liftX, liftZ, deckHalf, this.lift.body.translation().y + 0.1))
      return { collider: this.lift.collider, top: this.top + 0.002 };
    // The capsule can straddle millimetre-high plate edges. Resolve its
    // rounded contact patch analytically across the seam with the terrain.
    for (const p of [this.plate, this.free]) {
      const gap = Math.hypot(
        Math.max(0, Math.abs(at.x - p.x) - p.half),
        Math.max(0, Math.abs(at.z - p.z) - p.half),
      );
      if (gap < 0.24 && at.y >= p.y - 0.01 && at.y < p.y + 0.09) {
        const rise = 0.325 - Math.sqrt(0.325 ** 2 - gap ** 2);
        return {
          collider: p.surface.collider,
          top: Math.max(p.y, p.top - rise),
        };
      }
    }
  }

  reset(all = false) {
    const ridge = this.g.feet.z > 0;
    // releaseLost restores the active pair only if one member returns.
    if (!all)
      this.g.hands.warn(
        ridge ? "Ridge weights returned" : "Mill reset · Weights returned",
      );
    for (const p of this.cargo)
      if (all || ridge === p.home[2] > 0) this.g.hands.releaseLost(p);
    if (all || ridge) {
      this.free.reset();
      this.gear = 0;
    }
    if (all || !ridge) {
      this.plate.reset();
      this.lever = this.discovered = false;
    }
  }

  private moveLift() {
    if (!this.plate.active) this.lever = false;
    this.leverAngle = approach(this.leverAngle, this.lever ? 0.68 : -0.68, 4);
    const rot = new Quaternion().setFromAxisAngle(
      new V(0, 0, 1),
      this.leverAngle,
    );
    for (const h of this.handles) h.body.setNextKinematicRotation(rot);
    // Reserve the entire space
    // below the deck before descending, backing off until it's clear.
    const height = this.top - 0.2;
    this.blocked =
      !this.lever &&
      this.top > low &&
      !!this.g.world.intersectionWithShape(
        new V(liftX, height / 2, liftZ),
        identity,
        new R.Cuboid(deckHalf + 0.05, height / 2 + 0.01, deckHalf + 0.05),
        R.QueryFilterFlags.EXCLUDE_FIXED,
        undefined,
        this.lift.collider,
      );
    const rising = this.lever || this.blocked;
    const { feet, capsule, world } = this.g;
    // The capsule can overhang the edge even while the feet are on the lift.
    // Sweep ahead of the rider, leaving room to sidestep out from under the lip.
    const underLip =
      rising &&
      this.top < high &&
      Math.abs(feet.x - liftX) < deckHalf + 0.32 &&
      Math.abs(feet.z - liftZ) < deckHalf + 0.32 &&
      Math.abs(feet.y - this.top) < 0.32 &&
      !!world.castShape(
        capsule.translation(),
        identity,
        new V(0, 0.12, 0),
        capsule.shape,
        0.02,
        1,
        false,
        undefined,
        undefined,
        capsule,
        undefined,
        (c) => c === this.lookout,
      );
    if (underLip) this.blocked = true;
    else this.top = approach(this.top, rising ? high : low, 1.6);
    this.lift.body.setNextKinematicTranslation(
      new V(liftX, this.top - 0.1, liftZ),
    );
  }

  update(input: Commands, use: boolean) {
    this.plate.update();
    this.free.update();
    if (this.free.active) this.gear += dt * 1.5;
    const { feet, eye, hands } = this.g;
    let consumed = false;
    this.hint = "";
    if (Math.hypot(feet.x - 7, feet.z - 38) < 4.5) {
      this.hint = this.free.active
        ? "Ridge gear turning"
        : `Ridge gear · ${this.free.mass} / ${threshold} kg`;
    } else if (Math.hypot(feet.x + 26, feet.z + 19) < 4.4) {
      this.hint = this.plate.active
        ? "Lift ready · Outside the east wall"
        : `Lift plate · ${this.plate.mass} / ${threshold} kg · Push the iron basket or combine weights`;
    } else if (Math.hypot(feet.x - liftX, feet.z - liftZ) < 4.7) {
      this.hint = this.plate.active
        ? "Lift · Face the brass lever"
        : "Load the 42 kg plate inside the mill";
      const handle = this.handles.find(
        (h) => eye.distanceTo(h.body.translation()) < 2.7,
      );
      if (handle && !hands.held && !hands.focus) {
        const delta = vec(handle.body.translation()).sub(eye);
        const forward = new V(Math.sin(input.yaw), 0, -Math.cos(input.yaw));
        const hit = this.g.ray(eye, delta, 1);
        if (
          forward.dot(delta) > delta.length() * 0.55 &&
          hit?.collider === handle.collider
        ) {
          if (this.plate.active)
            this.hint = this.lever ? "E  Lower lift" : "E  Raise lift";
          if (use) {
            consumed = true;
            if (this.plate.active) this.lever = !this.lever;
            else hands.warn("Too light · Load the plate inside");
          }
        }
      }
      if (
        feet.y >= high - 0.05 &&
        feet.x > -18.15 &&
        feet.x < -15.4 &&
        Math.abs(feet.z - liftZ) < 1.45 &&
        this.g.grounded
      ) {
        this.hint =
          "Mill lookout · The brass compass points to the observatory";
        if (!this.discovered)
          hands.warn(
            "Field note · The millwright marked the cliff observatory on her compass.",
          );
        this.discovered = true;
      }
    }
    this.moveLift();
    if (this.blocked && Math.hypot(feet.x - liftX, feet.z - liftZ) < 4)
      this.hint = this.lever
        ? "Step toward the centre of the lift"
        : "Lift blocked · Clear the space beneath";
    if (
      this.hint &&
      (this.hint.startsWith("Ridge") ||
        this.hint.startsWith("Lift plate") ||
        this.hint.startsWith("Lift ready"))
    )
      this.hint += " · B  Reset";
    return consumed;
  }

  snapshot() {
    return {
      plate: this.plate.snapshot(),
      free: this.free.snapshot(),
      lever: this.lever,
      lift: this.top,
      blocked: this.blocked,
      discovered: this.discovered,
    };
  }
}
