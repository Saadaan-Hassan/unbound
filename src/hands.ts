import R from "@dimforge/rapier3d-compat";
import { Vector3 as V, Quaternion as Q } from "three";
import { Court, dt, layer, up, vec, identity } from "./physics";
import type { Interactable } from "./types";

export class Hands {
  held?: Interactable;
  focus?: Interactable;
  angle = 0;
  notice = "";
  timer = 0;
  constructor(
    private court: Court,
    private player: R.Collider,
  ) {}
  get prompt() {
    if (this.timer > 0) return this.notice;
    if (this.held)
      return "E  Drop   ·   X  Rotate   ·   Hold V  Lower   ·   Click  Toss";
    if (this.focus)
      return this.focus.kind==="cart"?"Cart · Walk against it to push":this.canLift(this.focus)
        ? "E  Carry "+(this.focus.kind??"crate")
        : "Boulder  ·  Too heavy to lift";
    return this.court.valley?.prompt??"";
  }
  canLift(p: Interactable) {
    return p.carryable && p.mass <= 25;
  }
  warn(text: string) {
    this.notice = text;
    this.timer = 1.2;
  }
  sight(origin: V, p: Interactable) {
    const d = vec(p.body.translation()).sub(origin);
    return (
      this.court.world.castRay(
        new R.Ray(origin, d),
        p.parts?1.6:1,
        true,
        undefined,
        undefined,
        this.player,
      )?.collider.parent() === p.body
    );
  }
  target(eye: V, look: V) {
    // Small reticle tolerance, still require a clear ray to the centre from the player.
    const hit = this.court.world.castShape(
      eye,
      identity,
      look,
      new R.Ball(0.15),
      0,
      2.8,
      true,
      undefined,
      undefined,
      this.player,
    );
    return this.court.props.find(
      (p) =>
        p.body === hit?.collider.parent() &&
        eye.distanceTo(p.body.translation()) <= 3 &&
        this.sight(eye, p),
    );
  }
  release(p: Interactable) {
    for(const c of p.parts??[p.collider])c.setCollisionGroups(layer.item);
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
    this.focus = this.held ? undefined : this.target(eye, look);
    if (!this.held && interact && this.focus && this.canLift(this.focus)) {
      this.held = this.focus;
      for(const c of this.held.parts??[this.held.collider])c.setCollisionGroups(layer.held);
      this.angle = 0;
      interact = false;
      this.timer = 0;
    }
    const p = this.held;
    if (!p) return;
    const b = p.body,
      pos = vec(b.translation()),
      offset = pos.clone().sub(eye);
    const clear = (p.parts??[p.collider]).every(part=>!this.court.world.intersectionWithShape(
      part.translation(),
      part.rotation(),
      p.parts?part.shape:new R.Cuboid(.348,.348,.348),
      undefined,
      undefined,
      undefined,p.body,
    ));
    if (interact || toss || offset.length() > 3) {
      if (!clear) {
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
    const desired = eye.clone().addScaledVector(forward, 1.05);
    desired.y =
      eye.y -
      (lower
        ? eye.y - this.player.translation().y > 0.45
          ? 1.04
          : 0.55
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
    for (const p of this.court.props) {
      const b = p.body,
        { x, y, z } = b.translation();
      if (y < -4 || y > 25 || (this.court.valley?y< -1||Math.abs(x)>70||Math.abs(z)>50:Math.max(Math.abs(x), Math.abs(z)) > 15.5)) {
        this.releaseLost(p);
        continue;
      }
      if (vec(b.angvel()).length() > 12)
        b.setAngvel(vec(b.angvel()).setLength(12), true);
      if (vec(b.linvel()).length() > 18)
        b.setLinvel(vec(b.linvel()).setLength(18), true);
    }
  }
  releaseLost(p: Interactable) {
    if (this.held === p) this.release(p);
    const home = new V(...p.home);
    while (
      home.y < 10 &&
      this.court.world.intersectionWithShape(
        home,
        identity,
        p.half?new R.Cuboid(...p.half):p.collider.shape,
        undefined,
        undefined,
        undefined,p.body,
      )
    )
      home.y += 1.2;
    p.body.setTranslation(home, true);
    p.body.setRotation(identity, true);
    p.body.setLinvel(new V(), true);
    p.body.setAngvel(new V(), true);
  }
}
