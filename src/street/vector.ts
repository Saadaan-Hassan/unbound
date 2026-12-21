import { Quaternion, Vector3 as V } from "three";
import type { Game, Commands } from "../game";
import { dt, vec, up } from "../physics";
import type { Interactable } from "../types";

const reach = 18;
const maxCharge = 100;
type Cue = (kind: string, at: V, id?: string) => void;
export class VectorOverride {
  target?: Interactable;
  held?: Interactable;
  charge = 0;
  notice = "";
  noticesUntil = 0;
  private distance = 3;
  private orientation = new Quaternion();
  private cooldown = new Map<string, number>();
  private suspension?: { prop: Interactable; point: V; until: number };
  readonly manipulated = new Set<string>();
  readonly combinations = new Set<string>();
  private donor = "";
  constructor(
    private game: Game,
    private cue: Cue,
  ) {}

  get captured() {
    return this.suspension?.prop;
  }
  get prompt() {
    if (this.noticesUntil > this.game.tick) return this.notice;
    if (this.held)
      return "Aim to move · Wheel in/out · X rotate / Z tilt · Click release · Right-click throw";
    if (this.target) {
      const label = this.target.label ?? this.target.id;
      const moving = vec(this.target.body.linvel()).length() > 0.85;
      return (
        label +
        " · Click grab" +
        (moving ? " · Q capture" : "") +
        (this.charge ? " · F redirect" : "")
      );
    }
    return this.charge
      ? "Shift + F  Leap   ·   Aim at an object + F to redirect"
      : "";
  }
  tell(message: string, seconds = 1.65) {
    this.notice = message;
    this.noticesUntil = this.game.tick + seconds * 60;
  }
  private hold(prop: Interactable, eye: V) {
    this.held = prop;
    this.distance = eye.distanceTo(prop.body.translation());
    this.orientation.copy(prop.body.rotation());
    if (this.captured === prop) this.suspension = undefined;
    this.manipulated.add(prop.id);
    this.cue("grab", vec(prop.body.translation()), prop.id);
  }
  private drive(prop: Interactable, point: V, orientation?: Quaternion) {
    const b = prop.body;
    // Transient impulses implement a damped spring with gravity compensation.
    // The collider stays dynamic, including contacts with the player and other cargo.
    const correction = point
      .clone()
      .sub(b.translation())
      .multiplyScalar(32)
      .addScaledVector(vec(b.linvel()), -11)
      .addScaledVector(up, 9.81)
      .clampLength(0, prop.mass >= 60 ? 46 : 67);
    b.applyImpulse(correction.multiplyScalar(b.mass() * dt), true);
    if (!orientation) return;
    const error = orientation
      .clone()
      .multiply(new Quaternion().copy(b.rotation()).invert());
    const spin = new V(error.x, error.y, error.z)
      .multiplyScalar(error.w < 0 ? -15 : 15)
      .clampLength(0, 4.8);
    // Limit the angular servo using the body's local inertia and an angular impulse.
    const rotation = new Quaternion().copy(b.rotation());
    const localError = spin
      .sub(vec(b.angvel()))
      .applyQuaternion(rotation.clone().invert());
    const inertia = b.principalInertia();
    localError
      .multiply(vec(inertia))
      .multiplyScalar(Math.min(1, 14 * dt))
      .applyQuaternion(rotation);
    b.applyTorqueImpulse(localError, true);
  }

  update(input: Commands, eye: V, look: V) {
    const g = this.game;
    const ray = g.ray(eye, look, reach);
    const aim =
      g.props.find(
        (p) => p.body === ray?.collider.parent() && p.body.isDynamic(),
      ) ?? g.hands.target(eye, look, reach);
    this.target = aim === g.hands.held ? undefined : aim;
    if (this.suspension && g.tick >= this.suspension.until)
      this.suspension = undefined;
    const grab = input.take("vector-grab");
    const cancel = input.take("cancel");
    const toss = input.take("vector-throw");
    const rotate = input.take("rotate");
    const tilt = input.take("vector-tilt");
    const distanceChange =
      (input.take("pull") ? -1 : 0) + (input.take("push") ? 1 : 0);
    if (cancel || (grab && this.held)) {
      if (this.held)
        this.cue("release", vec(this.held.body.translation()), this.held.id);
      this.held = undefined;
      if (cancel) this.suspension = undefined;
    } else if (grab && this.target && !g.hands.held) {
      this.hold(this.target, eye);
      this.noticesUntil = 0;
    } else if (grab)
      this.tell(
        g.hands.held
          ? "Set down what you’re carrying first"
          : "Aim at a visible object within 18 m",
      );
    if (input.take("mark")) this.capture(this.held ?? this.target);
    const self = input.take("confirm-self");
    const redirect = input.take("confirm");
    if (self || redirect)
      this.redirect(self ? undefined : (this.held ?? this.target), self, look);
    if (toss && this.held) {
      const prop = this.held;
      this.held = undefined;
      this.launch(
        prop,
        look.clone().addScaledVector(up, 0.12).normalize(),
        prop.mass >= 60 ? 9 : 15,
      );
      this.cue("throw", vec(prop.body.translation()), prop.id);
    }
    if (this.held) {
      const prop = this.held;
      if (eye.distanceTo(prop.body.translation()) > reach + 2) {
        this.held = undefined;
        this.tell("Object slipped out of range");
      } else {
        this.distance = Math.max(
          Math.max(1.7, (prop.half?.[2] ?? 0.5) + 0.85),
          Math.min(15, this.distance + distanceChange),
        );
        if (tilt)
          this.orientation.premultiply(
            new Quaternion().setFromAxisAngle(
              new V(-look.z, 0, look.x).normalize(),
              Math.PI / 12,
            ),
          );
        if (rotate)
          this.orientation.premultiply(
            new Quaternion().setFromAxisAngle(up, Math.PI / 6),
          );
        // Stop pushing into walls and ceilings even if the cursor goes beyond them.
        const hit = g.ray(eye, look, this.distance);
        const distance =
          hit && hit.collider.parent() !== prop.body
            ? Math.min(this.distance, Math.max(0.85, hit.timeOfImpact - 0.3))
            : this.distance;
        this.drive(
          prop,
          eye.clone().addScaledVector(look, distance),
          this.orientation,
        );
      }
    }
    if (this.suspension)
      this.drive(this.suspension.prop, this.suspension.point);
  }
  private capture(prop?: Interactable) {
    if (!prop) return this.tell("Q needs a moving object in sight");
    if (this.held === prop)
      return this.tell("Release the object before capturing its motion");
    if (
      this.captured === prop ||
      (this.cooldown.get(prop.id) ?? 0) > this.game.tick
    )
      return this.tell("Motion already captured");
    const b = prop.body;
    const velocity = vec(b.linvel());
    const speed = velocity.length();
    if (speed < 0.85) return this.tell("Too little motion to capture");
    const gained = Math.min(
      maxCharge - this.charge,
      Math.round(speed * Math.sqrt(b.mass()) * 2.8),
    );
    if (!gained) return this.tell("Charge full · F redirect or Shift + F leap");
    this.charge += gained;
    this.donor = prop.id;
    b.applyImpulse(velocity.multiplyScalar(-0.98 * b.mass()), true);
    b.setAngvel(vec(b.angvel()).multiplyScalar(0.13), true);
    this.suspension = {
      prop,
      point: vec(b.translation()).addScaledVector(up, 0.19),
      until: this.game.tick + 145,
    };
    this.cooldown.set(prop.id, this.game.tick + 205);
    this.cue("capture", vec(b.translation()), prop.id);
    this.tell("Motion captured · F redirect / Shift + F leap");
  }
  private redirect(prop: Interactable | undefined, self: boolean, look: V) {
    if (this.charge < 10) return this.tell("Capture moving cargo with Q first");
    if (!self && !prop)
      return this.tell("Aim at cargo for F · Shift + F to leap");
    if (self) {
      if (!this.game.powerLeap(look, this.charge / maxCharge))
        return this.tell("Land before launching again");
      this.cue("leap", this.game.feet);
    } else if (prop) {
      if (this.held === prop) this.held = undefined;
      if (this.captured === prop) this.suspension = undefined;
      this.launch(
        prop,
        look,
        Math.min(20, 5 + this.charge * 0.18 * Math.sqrt(18 / prop.body.mass())),
      );
      this.cue("redirect", vec(prop.body.translation()), prop.id);
    }
    this.combinations.add(this.donor + " → " + (self ? "self" : prop!.id));
    this.charge = 0;
    this.noticesUntil = 0;
  }
  private launch(prop: Interactable, direction: V, speed: number) {
    const body = prop.body;
    const next = vec(body.linvel())
      .multiplyScalar(0.3)
      .addScaledVector(direction, speed)
      .clampLength(0, 22);
    body.applyImpulse(
      next.sub(body.linvel()).multiplyScalar(body.mass()).clampLength(0, 2100),
      true,
    );
  }
}
