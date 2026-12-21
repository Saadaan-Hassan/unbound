import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import { Court, dt, identity, layer, up, vec } from "./physics";
import { Residents } from "./residents";
import { Conversation } from "./conversation";
import { Orchard } from "./orchard";
import { Work } from "./work";
import { Mill } from "./mill";
import { Bridge } from "./bridge";
import { Weight } from "./weight";
import { Hands } from "./hands";
import type { Motion } from "./types";

export interface Commands {
  yaw: number;
  pitch: number;
  down(key: string): boolean;
  take(key: string): boolean;
}
const radius = 0.31;
export class Game extends Court {
  body = this.world.createRigidBody(
    R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.92, 9),
  );
  capsule = this.world.createCollider(
    R.ColliderDesc.capsule(0.59, radius).setCollisionGroups(layer.player),
    this.body,
  );
  controller = this.world.createCharacterController(0.015);
  hands = new Hands(this, this.capsule);
  readonly loose = [...this.props];
  bridge?: Bridge;
  mill?: Mill;
  residents?: Residents;
  conversation?: Conversation;
  orchard?: Orchard;
  work?: Work;
  weight: Weight;
  velocity = new V();
  grounded = false;
  crouched = false;
  motion: Motion = "idle";
  facing = 0;
  speed = 0;
  tick = 0;
  private noteUntil = 0;
  get reading() {
    return this.tick < this.noteUntil;
  }
  private grace = 0;
  private buffer = 0;
  private landing = 0;
  private climb?: V;
  constructor(valley = false) {
    super(valley);
    if (this.valley) this.body.setTranslation(this.valley.spawn, true);
    if (valley) {
      this.bridge = new Bridge(this);
      this.mill = new Mill(this);
      this.work = new Work(this);
      this.orchard = new Orchard(this);
      this.residents = new Residents(this);
      this.conversation = new Conversation(this, this.residents);
    }
    this.weight = new Weight(this);
    const c = this.controller;
    c.enableAutostep(0.31, 0.12, false);
    c.enableSnapToGround(0.28);
    c.setMaxSlopeClimbAngle(Math.PI / 4);
    c.setMinSlopeSlideAngle(0.82);
    c.setApplyImpulsesToDynamicBodies(true);
    c.setCharacterMass(36);
    this.world.step();
  }
  get feet() {
    return vec(this.body.translation()).addScaledVector(up, -0.9);
  }
  get eye() {
    return this.feet.addScaledVector(up, this.crouched ? 0.96 : 1.45);
  }
  ray(p: V, d: V, len: number) {
    return this.world.castRay(
      new R.Ray(p, d),
      len,
      true,
      undefined,
      undefined,
      this.capsule,
    );
  }
  private mantle(f: V) {
    const from = this.feet.addScaledVector(up, 1);
    const front = this.ray(from, f, 0.82);
    if (!front || front.collider !== this.solids.get("ledge")) return;
    const high = from
      .clone()
      .addScaledVector(up, 1.1)
      .addScaledVector(f, front.timeOfImpact + 0.45);
    const top = this.ray(high, up.clone().negate(), 1.1);
    if (top?.collider !== front.collider) return;
    const dest = high.addScaledVector(up, 0.96 - top.timeOfImpact);
    const middle = new V(from.x, dest.y, from.z);
    const start = vec(this.body.translation());
    for (const [a, b] of [
      [start, middle],
      [middle, dest],
    ]) {
      if (
        this.world.castShape(
          a,
          identity,
          b.clone().sub(a),
          this.capsule.shape,
          0.005,
          1,
          false,
          undefined,
          undefined,
          this.capsule,
        )
      )
        return;
    }
    return dest;
  }
  step(input: Commands) {
    this.tick++;
    this.hands.recover();
    const { x, y, z } = this.body.translation();
    if (
      this.valley
        ? y < -0.65 || Math.abs(x) > 70 || Math.abs(z) > 50
        : y < -4 || Math.max(Math.abs(x), Math.abs(z)) > 15.5
    ) {
      if (this.hands.held) this.hands.releaseLost(this.hands.held);
      this.body.setTranslation(this.valley?.spawn ?? new V(0, 2.9, 9), true);
      if (this.valley) this.hands.warn("Deep water · Try the eastern ford");
      this.velocity.set(0, 0, 0);
      this.climb = undefined;
      this.grounded = false;
      this.grace = this.buffer = 0;
    }
    const pos = vec(this.body.translation()),
      feet = this.feet;
    const crouch =
      input.down("crouch") ||
      (this.crouched &&
        !!this.world.intersectionWithShape(
          pos,
          identity,
          new R.Capsule(0.59, radius),
          undefined,
          undefined,
          this.capsule,
        ));
    if (crouch !== this.crouched) {
      this.crouched = crouch;
      this.capsule.setShape(new R.Capsule(crouch ? 0.29 : 0.59, radius));
      this.capsule.setTranslationWrtParent(new V(0, crouch ? -0.3 : 0, 0));
    }
    const f = new V(Math.sin(input.yaw), 0, -Math.cos(input.yaw));
    const look = f
      .clone()
      .multiplyScalar(Math.cos(input.pitch))
      .addScaledVector(up, -Math.sin(input.pitch));
    let use = input.take("interact");
    if (input.take("recover") && this.valley) {
      if (this.bridge?.nearby) this.bridge.reset();
      else if (this.mill?.nearby) this.mill.reset();
      else if (this.work?.nearby) this.work.resetLocal();
      else
        this.hands.warn("Move closer to the crossing, mill, cart or workshop");
      use = false;
    }
    this.weight.update(input, this.eye, look);
    this.hands.focus = this.hands.held
      ? undefined
      : this.hands.target(this.eye, look);
    if (this.bridge?.update(input, use)) use = false;
    if (this.mill?.update(input, use)) use = false;
    if (this.work?.update(input, use)) use = false;
    this.orchard?.update(use);
    const free = !this.hands.held && !this.hands.focus && !this.work?.grip;
    const face = free && this.conversation?.aimedAtFace(look);
    const hadJournal = this.valley?.journal;
    this.valley?.update(
      this.eye,
      look,
      this.capsule,
      this.orchard!.fruitIds.length,
      free && !face,
      use,
      () => {
        this.weight.reset();
        for (const p of this.loose)
          if (p.kind !== "cart") this.hands.releaseLost(p);
        this.work?.reset();
        this.orchard?.reset();
        this.bridge?.reset();
        this.mill?.reset(true);
      },
      (s) => this.hands.warn(s),
    );
    if (this.valley?.journal && !hadJournal) this.noteUntil = this.tick + 480;
    if (input.take("journal") && hadJournal)
      this.noteUntil = this.reading ? 0 : this.tick + 480;
    const canTalk =
      free &&
      !this.valley?.prompt &&
      !this.work?.hint.startsWith("E ") &&
      !this.mill?.hint.startsWith("E ");
    if (this.conversation?.update(look, canTalk, use && canTalk)) use = false;
    this.hands.update(
      this.work?.carryEye ?? this.eye,
      f,
      look,
      vec(this.body.linvel()),
      use,
      input.take("toss"),
      input.take("rotate"),
      input.down("lower"),
    );
    const axis = (a: string, b: string) =>
      Number(input.down(a)) - Number(input.down(b));
    const dir = f
      .clone()
      .multiplyScalar(axis("forward", "back"))
      .addScaledVector(new V(-f.z, 0, f.x), axis("right", "left"))
      .normalize();
    const aiming = input.down("aim") || !!this.hands.held;
    if (this.work?.grip) this.facing = this.work.grip > 0 ? 0 : Math.PI;
    else if (aiming) this.facing = -input.yaw;
    else if (dir.lengthSq()) this.facing = Math.atan2(-dir.x, -dir.z);
    const limit = this.work?.grip
      ? 2.1
      : this.valley && feet.y < -0.07
        ? 2.2
        : crouch
          ? 1.65
          : aiming
            ? 2.8
            : input.down("sprint")
              ? 6.5
              : 3.5;
    const v = this.velocity;
    const change = dir
      .multiplyScalar(limit)
      .sub(new V(v.x, 0, v.z))
      .clampLength(0, (this.grounded ? 30 : 12) * dt);
    v.add(change);
    this.grace = this.grounded ? 0.1 : this.grace - dt;
    this.buffer = input.take("jump") ? 0.11 : this.buffer - dt;
    const deckX = 2.5 * Math.sin(this.tick * dt * 0.85);
    const ride =
      this.grounded &&
      this.ray(feet.clone().addScaledVector(up, 0.1), new V(0, -1, 0), 0.19)
        ?.collider === this.deck;
    this.platform.setNextKinematicTranslation(new V(deckX, 0.12, -5));
    if (this.buffer > 0 && this.grace > 0 && !crouch && !this.climb) {
      if (!aiming) this.climb = this.mantle(f);
      v.y = 5.4;
      this.grace = this.buffer = 0;
    }
    v.y = Math.max(-22, v.y - 9.81 * dt);
    const delta = v.clone().multiplyScalar(dt);

    if (ride) delta.x += deckX - this.platform.translation().x;
    if (this.climb) {
      delta.copy(this.climb).sub(pos);
      if (delta.y > 0.01) delta.set(0, delta.y, 0);
      delta.clampLength(0, 0.075);
      v.set(0, 0, 0);
    }
    this.residents?.separate(feet, delta);
    const c = this.controller;
    // Resolve flat support planes analytically while fully supported. Avoid
    // numerical drift from repeatedly sweeping tangentially into the floor.
    const deckPos = this.platform.translation();
    const supported =
      ride &&
      Math.abs(pos.x - deckPos.x) < 1.46 &&
      Math.abs(pos.z - deckPos.z) < 1.46;
    const rideMill = this.mill?.ride;
    const flat =
      !!rideMill ||
      (this.valley
        ? feet.y < 0.025 &&
          feet.y >= 0 &&
          ((z > 4.5 && z < 27.5) || (z < -4.5 && z > -26.5))
        : supported || (feet.y < 0.025 && feet.y >= 0));
    const support =
      rideMill?.collider ??
      (supported
        ? this.deck
        : this.solids.get(this.valley ? "terrain" : "grass"));
    const resting = flat && delta.y <= 0 && !this.climb;
    if (resting)
      delta.y =
        (rideMill ? rideMill.top + 0.015 : supported ? 0.255 : 0.015) - feet.y;
    c.computeColliderMovement(
      this.capsule,
      delta,
      undefined,
      layer.player,
      (collider) =>
        !flat ||
        (collider !== support &&
          (!rideMill || collider !== this.solids.get("terrain"))),
    );
    const moved = vec(c.computedMovement());
    const next = pos.add(moved);
    if (
      this.climb &&
      (next.distanceTo(this.climb) < 0.02 || moved.length() < 0.002)
    )
      this.climb = undefined;
    this.body.setNextKinematicTranslation(next);
    if (v.y > 0 && moved.y < delta.y * 0.4) v.y = 0;
    const ground = (resting || c.computedGrounded()) && v.y <= 0 && !this.climb;
    if (ground && !this.grounded && v.y < -2) this.landing = 0.14;
    this.landing -= dt;
    if (ground) v.y = 0;
    this.grounded = ground;
    this.speed = Math.min(
      limit,
      Math.hypot(
        moved.x - (ride ? deckX - this.platform.translation().x : 0),
        moved.z,
      ) / dt,
    );
    this.motion = !ground
      ? v.y > 0 || this.climb
        ? "jump"
        : "fall"
      : crouch
        ? "crouch"
        : this.landing > 0
          ? "land"
          : this.speed > 4
            ? "run"
            : this.speed > 0.1
              ? "walk"
              : "idle";
    this.world.step();
  }
  cameraDistance(pivot: V, back: V, max: number) {
    const hit = this.world.castShape(
      pivot,
      identity,
      back,
      new R.Ball(0.16),
      0,
      max,
      true,
      undefined,
      undefined,
      this.capsule,
      undefined,
      (c) => c !== this.hands.held?.collider,
    );
    return hit ? Math.max(0.04, hit.time_of_impact - 0.04) : max;
  }
}
