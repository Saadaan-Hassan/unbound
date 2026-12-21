import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q } from "three";
import { Court, dt, layer, up, vec, identity } from "./physics";
import type { Interactable } from "./types";

const armReach = 3;

// A beam can be grasped at its tip even with its centre beyond arm's reach.
function holdRange(p: Interactable) {
  return armReach + (p.kind === "beam" && p.half ? Math.hypot(...p.half) : 0);
}

export class Hands {
  held?: Interactable;
  focus?: Interactable;
  angle = 0;
  notice = "";
  timer = 0;
  onRecover?: (p: Interactable) => void;
  constructor(
    private court: Court,
    private player: R.Collider,
  ) {}
  get prompt() {
    if (
      this.timer > 0 &&
      !(
        this.notice.endsWith("Checkpoint") &&
        (this.focus || this.court.valley?.prompt)
      )
    )
      return this.notice;
    if (this.held)
      return "E  Drop   ·   X  Rotate   ·   Hold V  Lower   ·   Click  Toss";
    if (this.focus?.onBranch && this.focus.body.isFixed())
      return "E  Pick berry";
    if (this.focus) {
      const name =
        this.focus.label ??
        this.focus.kind ??
        (this.focus.material === "rock" ? "boulder" : "crate");
      return this.focus.kind === "cart"
        ? "Cart · E  Grip an end · Walk to push"
        : this.canLift(this.focus)
          ? "E  Carry " + name
          : name + "  ·  Too heavy to lift";
    }
    return this.court.valley?.prompt ?? "";
  }
  canLift(p: Interactable) {
    return p.carryable && p.mass <= (p.carryLimit ?? 25);
  }
  warn(text: string) {
    this.notice = text;
    this.timer = text.startsWith("Field note") ? 4 : 1.2;
  }
  sight(origin: V, p: Interactable) {
    return (p.parts ?? [p.collider]).some((part) => {
      const d = vec(part.translation()).sub(origin);
      return (
        this.court.world
          .castRay(
            new R.Ray(origin, d),
            1,
            true,
            R.QueryFilterFlags.EXCLUDE_SENSORS,
            undefined,
            this.player,
          )
          ?.collider.parent() === p.body
      );
    });
  }
  target(eye: V, look: V, powerReach?: number) {
    // Small reticle tolerance, still require a clear ray to the centre from the player.
    const hit = this.court.world.castShape(
      eye,
      identity,
      look,
      new R.Ball(0.15),
      0,
      (powerReach ?? armReach) - 0.2,
      true,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      this.player,
    );
    return this.court.props.find(
      (p) =>
        p.body === hit?.collider.parent() &&
        (p.body.isDynamic() || p.onBranch) &&
        eye.distanceTo(p.body.translation()) <= (powerReach ?? holdRange(p)) &&
        this.sight(eye, p),
    );
  }
  canRelease(p: Interactable) {
    // Permit resting contact, still checking the full footprint of long or rotated cargo.
    return (p.parts ?? [p.collider]).every((part) => {
      let shape = part.shape;
      if (part.shapeType() === R.ShapeType.Cuboid) {
        const { x, y, z } = part.halfExtents()!;
        shape = new R.Cuboid(x - 0.003, y - 0.003, z - 0.003);
      } else if (part.shapeType() === R.ShapeType.Ball) {
        shape = new R.Ball(part.radius() - 0.003);
      }
      return !this.court.world.intersectionWithShape(
        part.translation(),
        part.rotation(),
        shape,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        p.body,
      );
    });
  }
  release(p: Interactable) {
    for (const c of p.parts ?? [p.collider]) c.setCollisionGroups(layer.item);
    p.body.setLinvel(new V(), true);
    p.body.setAngvel(new V(), true);
    this.held = undefined;
  }
  update(
    eye: V,
    forward: V,
    look: V,
    velocity: V,
    interact: boolean,
    toss: boolean,
    rotate: boolean,
    lower: boolean,
  ) {
    this.timer -= dt;

    if (!this.held && interact && this.focus && this.canLift(this.focus)) {
      this.held = this.focus;
      if (this.held.body.isFixed())
        this.held.body.setBodyType(R.RigidBodyType.Dynamic, true);
      for (const c of this.held.parts ?? [this.held.collider])
        c.setCollisionGroups(layer.held);
      this.angle = 0;
      interact = false;
      this.timer = 0;
    }
    const p = this.held;
    if (!p) return;
    const b = p.body,
      pos = vec(b.translation()),
      offset = pos.clone().sub(eye);
    const beam = p.kind === "beam";
    if (interact || toss || offset.length() > holdRange(p)) {
      if (!this.canRelease(p)) {
        this.warn("Blocked · Make room to release");
        return;
      }
      this.release(p);
      if (toss && this.sight(eye, p) && offset.dot(forward) > 0.65)
        b.applyImpulse(
          look
            .clone()
            .multiplyScalar(6)
            .addScaledVector(up, 2)
            .clampLength(0, 7)
            .multiplyScalar(p.mass),
          true,
        );
      return;
    }
    if (rotate) this.angle += Math.PI / 12;
    const reach = beam ? 3.98 : p.kind === "stone" ? 1.5 : 1.05;
    const desired = eye.clone().addScaledVector(forward, reach);
    desired.y =
      eye.y -
      (lower
        ? eye.y - this.player.translation().y > 0.45
          ? 1.04
          : 0.55
        : p.kind === "basket"
          ? 0.06
          : 0.42);
    // A velocity-limited spring leaves all contact resolution to Rapier.
    const v = desired
      .sub(pos)
      .multiplyScalar(115)
      .addScaledVector(velocity.clampLength(0, 4), 20)
      .addScaledVector(b.linvel(), -20)
      .addScaledVector(up, 9.81)
      .clampLength(0, 80);
    b.applyImpulse(v.multiplyScalar(dt * p.mass), true);
    const q = new Q()
      .setFromAxisAngle(up, Math.atan2(-forward.x, -forward.z) + this.angle)
      .multiply(new Q().copy(b.rotation()).invert());
    b.setAngvel(
      new V(q.x, q.y, q.z).multiplyScalar(q.w < 0 ? -18 : 18).clampLength(0, 5),
      true,
    );
  }
  recover() {
    if (this.held && !this.court.props.includes(this.held)) {
      if (this.held.body.isValid() && this.held.collider.isValid())
        this.release(this.held);
      else this.held = undefined;
    }
    for (const p of this.court.props) {
      const b = p.body;
      if (!b.isValid() || !p.collider.isValid()) {
        if (this.held === p) this.held = undefined;
        continue;
      }
      const { x, y, z } = b.translation();
      if (
        y < -4 ||
        y > 25 ||
        (this.court.streetMode
          ? Math.abs(x) > 23 || Math.abs(z) > 21
          : this.court.valley
            ? y < -1 || Math.abs(x) > 70 || Math.abs(z) > 50
            : Math.max(Math.abs(x), Math.abs(z)) > 15.5)
      ) {
        this.releaseLost(p);
        continue;
      }
      if (vec(b.angvel()).length() > 12)
        b.setAngvel(vec(b.angvel()).setLength(12), true);
      if (vec(b.linvel()).length() > (this.court.streetMode ? 22 : 18))
        b.setLinvel(
          vec(b.linvel()).setLength(this.court.streetMode ? 22 : 18),
          true,
        );
    }
  }
  releaseLost(p: Interactable) {
    if (this.held === p) this.release(p);
    this.onRecover?.(p);
    const home = new V(...p.home);
    const rotation = new Q().setFromAxisAngle(up, p.homeYaw ?? 0);
    while (
      home.y < 10 &&
      this.court.world.intersectionWithShape(
        home,
        rotation,
        p.half ? new R.Cuboid(...p.half) : p.collider.shape,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        undefined,
        p.body,
      )
    )
      home.y += 1.2;
    if (p.onBranch && home.y === p.home[1])
      p.body.setBodyType(R.RigidBodyType.Fixed, true);
    p.body.setTranslation(home, true);
    p.body.setRotation(rotation, true);
    p.body.setLinvel(new V(), true);
    p.body.setAngvel(new V(), true);
  }
}
