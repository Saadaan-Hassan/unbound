import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import type { Game, Commands } from "../game";
import { dt, layer, vec, up, identity } from "../physics";
import { Impacts } from "../acoustics";
import { cartHome, platformHome, props, roofHeight, spawn } from "./layout";
import { VectorOverride } from "./vector";

const down = new V(0, -1, 0);
const cartAngle = -0.214;
const wheelRadius = 0.245;
export const wheels = [
  [-0.69, 0, -0.68],
  [0.69, 0, -0.68],
  [-0.69, 0, 0.68],
  [0.69, 0, 0.68],
] as const;
type Event = { kind: string; at: V; id?: string; tick: number };
type Resident = {
  id: string;
  position: V;
  stops: V[];
  goal: number;
  facing: number;
  mode:
    | "working"
    | "walking"
    | "watching"
    | "startled"
    | "avoiding"
    | "appreciating";
  until: number;
  focus?: V;
};

export class Street {
  readonly power: VectorOverride;
  readonly events: Event[] = [];
  readonly people: Resident[] = [
    this.resident("Delivery worker", [-8.1, 0, 2.8], [-8.1, 0, -5.3]),
    this.resident("Barista", [8.3, 0.12, -5.9], [8.3, 0.12, -1.4]),
    this.resident("Site worker", [15.8, 0.12, -12.2], [17.1, 0.12, -7.6]),
  ];
  readonly resolved = new Set<string>();
  peak = 0;
  delivered = 0;
  startAt = 0;
  cartState: "parked" | "rolling" | "caught" | "safe" | "collision" = "parked";
  liftUp = false;
  liftBlocked = false;
  cart;
  vehicle;
  pendulum: R.RigidBody;
  private impacts;
  private inspected = false;
  private cartBraked = false;
  private observedCartImpact = false;
  private clearTicks = 0;

  constructor(private g: Game) {
    g.body.setTranslation(new V(...spawn), true);
    g.platform.setTranslation(new V(...platformHome), true);
    for (const p of props) {
      const [x, y, z] = p.half;
      const body = g.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(...p.home)
          .setCcdEnabled(true)
          .setLinearDamping(p.id === "cart" ? 0.06 : 0.2)
          .setAngularDamping(0.76)
          .setAdditionalSolverIterations(p.id === "cart" ? 8 : 3),
      );
      const shape =
        p.shape === "ball"
          ? R.ColliderDesc.ball(x)
          : p.shape === "drum"
            ? R.ColliderDesc.cylinder(y, x)
            : R.ColliderDesc.cuboid(x, y, z);
      const collider = g.world.createCollider(
        shape
          .setMass(p.mass)
          .setFriction(p.id === "cart" ? 0.15 : 0.72)
          .setRestitution(p.shape === "ball" ? 0.3 : 0.07)
          .setCollisionGroups(layer.item),
        body,
      );
      g.props.push({
        id: p.id,
        label: p.label,
        body,
        collider,
        mass: p.mass,
        home: p.home,
        half: p.half,
        kind: p.metal
          ? "iron"
          : p.style === "beam"
            ? "beam"
            : p.shape === "ball"
              ? "stone"
              : "crate",
        material: p.metal || p.id === "block" ? "rock" : "oak",
        carryable: p.mass <= 25,
        min: p.mass,
        max: p.mass,
      });
    }
    this.cart = g.props.find((p) => p.id === "cart")!;
    this.cart.collider.setMass(76);
    const load = g.world.createCollider(
      R.ColliderDesc.cuboid(0.48, 0.27, 0.49)
        .setTranslation(0, 0.31, 0.05)
        .setMass(24)
        .setFriction(0.7)
        .setCollisionGroups(layer.item),
      this.cart.body,
    );
    this.cart.parts = [this.cart.collider, load];
    this.cart.body.setRotation(
      new Quaternion().setFromAxisAngle(new V(1, 0, 0), cartAngle),
      true,
    );
    this.vehicle = g.world.createVehicleController(this.cart.body);
    this.vehicle.indexUpAxis = 1;
    this.vehicle.setIndexForwardAxis = 2;
    wheels.forEach(([x, y, z], i) => {
      this.vehicle.addWheel(
        new V(x, y - 0.13, z),
        down,
        new V(-1, 0, 0),
        0.28,
        wheelRadius,
      );
      this.vehicle.setWheelSuspensionStiffness(i, 34);
      this.vehicle.setWheelSuspensionCompression(i, 4.5);
      this.vehicle.setWheelSuspensionRelaxation(i, 4.8);
      this.vehicle.setWheelMaxSuspensionTravel(i, 0.2);
      this.vehicle.setWheelFrictionSlip(i, 2.2);
      this.vehicle.setWheelBrake(i, 4);
    });
    const fixed = g.world.createRigidBody(
      R.RigidBodyDesc.fixed().setTranslation(12.1, 3.04, -13.5),
    );
    this.pendulum = g.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(12.1, 1.73, -14.2)
        .setCcdEnabled(true)
        .setAngularDamping(0.045),
    );
    const pendulumCollider = g.world.createCollider(
      R.ColliderDesc.ball(0.29).setMass(31).setCollisionGroups(layer.item),
      this.pendulum,
    );
    g.world.createImpulseJoint(
      R.JointData.rope(1.49, new V(), new V()),
      fixed,
      this.pendulum,
      true,
    );
    g.props.push({
      id: "pendulum",
      label: "Pendulum",
      body: this.pendulum,
      collider: pendulumCollider,
      mass: 31,
      home: [12.1, 1.73, -14.2],
      half: [0.29, 0.29, 0.29],
      kind: "iron",
      material: "rock",
      min: 31,
      max: 31,
      carryable: false,
    });
    this.power = new VectorOverride(g, (kind, at, id) =>
      this.emit(kind, at, id),
    );
    this.impacts = new Impacts(g);
  }
  private resident(id: string, a: number[], b: number[]): Resident {
    return {
      id,
      position: new V(...a),
      stops: [new V(...a), new V(...b)],
      goal: 1,
      facing: 0,
      mode: "working",
      until: 125,
    };
  }
  private emit(kind: string, at: V, id?: string) {
    this.events.push({ kind, at, id, tick: this.g.tick });
    if (this.events.length > 64) this.events.shift();
  }
  private get liftControl() {
    const { feet, platform } = this.g;
    const center = platform.translation();
    return (
      Math.hypot(feet.x - center.x, feet.z - center.z) < 2.15 &&
      Math.abs(feet.y - center.y) < 0.8
    );
  }
  get hint() {
    if (this.liftControl)
      return this.liftBlocked
        ? "Lift blocked · Clear the platform’s path"
        : this.liftUp
          ? "E  Lower service lift"
          : "E  Raise service lift";
    if (
      this.g.feet.distanceTo(new V(...cartHome)) < 7.5 &&
      this.cartState === "parked"
    )
      return "Cart brake · E release early";
    if (this.g.feet.distanceTo(new V(5.5, 3.2, -1.6)) < 1.5)
      return this.inspected
        ? "Roof discovery found"
        : "E  Inspect the rooftop compass";
    return "";
  }
  before(input: Commands, eye: V, look: V, use: boolean) {
    const g = this.g;
    if (!this.startAt && (g.speed > 0.5 || this.power.held))
      this.startAt = g.tick + 315;
    if (use && this.liftControl && !g.hands.held && !this.power.held) {
      this.liftUp = !this.liftUp;
      use = false;
    }
    if (
      (use &&
        !g.hands.held &&
        !this.power.held &&
        this.cartState === "parked" &&
        g.feet.distanceTo(new V(...cartHome)) < 7.5) ||
      (this.cartState === "parked" && this.startAt && g.tick >= this.startAt)
    ) {
      this.cartState = "rolling";
      if (
        this.cart.body.translation().z > 5.3 &&
        this.power.held !== this.cart &&
        this.power.captured !== this.cart &&
        !this.cartBraked
      )
        this.cart.body.applyImpulse(new V(0, -24, -127), true);
      this.emit("runaway", vec(this.cart.body.translation()), "cart");
      if (use) use = false;
    }
    if (use && g.feet.distanceTo(new V(5.5, 3.2, -1.6)) < 1.5) {
      this.inspected = true;
      this.resolved.add("Rooftop discovery");
      this.power.tell("You found a survey compass. Its needle points down.");
      use = false;
    }
    this.power.update(input, eye, look);
    if (
      this.power.held === this.cart ||
      vec(this.cart.body.linvel()).length() > 2.3
    )
      this.cartBraked = false;
    for (let i = 0; i < wheels.length; i++)
      this.vehicle.setWheelBrake(
        i,
        this.cartState === "parked" || this.cartBraked ? 5 : 0,
      );
    if (this.power.held !== this.cart && this.power.captured !== this.cart)
      this.vehicle.updateVehicle(dt, R.QueryFilterFlags.ONLY_FIXED);
    // A motor replenishes the pendulum's swing at reversals. The rope and
    // all transfers to loose objects remain ordinary Rapier contacts.
    if (
      g.tick % 120 === 3 &&
      this.power.held?.id !== "pendulum" &&
      this.power.captured?.id !== "pendulum"
    )
      this.pendulum.applyImpulse(
        new V(0, 0, this.pendulum.translation().z < -13.5 ? 66 : -66),
        true,
      );
    return use && !this.power.held;
  }
  liftDelta(riding: boolean) {
    const g = this.g;
    const pos = vec(g.platform.translation());
    const dy = Math.max(
      -0.035,
      Math.min(
        0.035,
        (this.liftUp ? roofHeight - 0.12 : platformHome[1]) - pos.y,
      ),
    );
    if (!dy) return 0;
    const motion = new V(0, dy, 0);
    const check = (origin: V, shape: R.Shape, skip: R.Collider) =>
      g.world.castShape(
        origin,
        identity,
        motion,
        shape,
        0,
        1,
        false,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        undefined,
        skip,
        undefined,
        (c) => c !== g.deck && c !== g.capsule,
      );
    const supported = g.props.filter((p) => {
      const b = p.body.translation();
      return (
        Math.abs(b.x - pos.x) < 1.5 &&
        Math.abs(b.z - pos.z) < 1.5 &&
        Math.abs(b.y - pos.y - 0.12 - (p.half?.[1] ?? 0.3)) < 0.2
      );
    });
    const feet = g.feet;
    const under =
      dy < 0 &&
      !riding &&
      Math.abs(feet.x - pos.x) < 1.78 &&
      Math.abs(feet.z - pos.z) < 1.78 &&
      feet.y < pos.y + 0.12 &&
      feet.y + 1.8 >= pos.y - 0.12 + dy;
    this.liftBlocked =
      under ||
      (riding &&
        !!check(vec(g.body.translation()), g.capsule.shape, g.capsule)) ||
      !!g.world.castShape(
        pos,
        identity,
        motion,
        g.deck.shape,
        0,
        1,
        false,
        undefined,
        undefined,
        g.deck,
        undefined,
        (c) => c !== g.capsule && !supported.some((p) => p.collider === c),
      ) ||
      supported.some(
        (p) => !!check(vec(p.body.translation()), p.collider.shape, p.collider),
      );
    if (this.liftBlocked) return 0;
    g.platform.setNextKinematicTranslation(pos.add(motion));
    return dy;
  }
  private countDelivery() {
    const g = this.g;
    const pending = new Set(
      g.props.filter((p) => {
        const at = p.body.translation();
        return (
          p !== g.hands.held &&
          p !== this.power.held &&
          p !== this.power.captured &&
          Math.abs(at.x + 12.4) < 2.65 &&
          Math.abs(at.z - 5.1) < 2.34 &&
          at.y > 1.2 &&
          at.y < 4 &&
          vec(p.body.linvel()).length() < 0.35 &&
          vec(p.body.angvel()).length() < 1.5
        );
      }),
    );
    const supports = [g.solids.get("loading-deck")!];
    let count = 0;
    for (const support of supports) {
      for (const p of pending) {
        const parts = p.parts ?? [p.collider];
        if (
          !parts.some(
            (part) =>
              (support.contactCollider(part, 0.012)?.normal1.y ?? 0) > 0.6,
          )
        )
          continue;
        pending.delete(p);
        supports.push(...parts);
        if (p.id.startsWith("parcel-")) count++;
      }
    }
    return count;
  }

  after() {
    const g = this.g;
    this.peak = Math.max(this.peak, g.feet.y);
    const cargo = this.countDelivery();
    if (cargo === 3 && this.delivered !== 3) {
      this.resolved.add("Impossible delivery");
      this.emit("delivery", new V(-12.4, 1.4, 5.1));
    }
    this.delivered = cargo;
    const cart = this.cart.body;
    for (const hit of this.impacts.sample()) {
      if (hit.strength < 1.25) continue;
      const at = vec(hit.position);
      this.emit(
        hit.strength > 3.1 ? "impact-heavy" : "impact",
        at,
        hit.object + ":" + hit.surface,
      );
    }
    if (this.cartState !== "parked") {
      const p = cart.translation();
      const stackMoved = g.props.some(
        (item) =>
          item.id.startsWith("goods-") &&
          vec(item.body.translation()).distanceTo(new V(...item.home)) > 0.43,
      );
      if (!this.observedCartImpact)
        g.world.contactPairsWith(this.cart.collider, (c) => {
          if (
            g.props.some(
              (item) =>
                item.collider === c &&
                (item.id === "barrier" || item.id.startsWith("goods-")),
            )
          )
            this.observedCartImpact = true;
        });
      const movedOffLane =
        Math.abs(p.x + 4.6) > 2.6 &&
        vec(cart.linvel()).length() < 1 &&
        this.power.held !== this.cart;
      this.clearTicks = movedOffLane ? this.clearTicks + 1 : 0;
      if (this.cartState !== "collision") {
        if (stackMoved && this.observedCartImpact && p.z < -4)
          this.cartState = "collision";
        else if (this.clearTicks >= 12 || p.z < -9.65) this.cartState = "safe";
        else if (
          this.power.captured === this.cart &&
          p.z > -5.85 &&
          this.cartState !== "safe"
        ) {
          this.cartState = "caught";
          if (vec(cart.linvel()).length() < 0.75) this.cartBraked = true;
        } else if (
          this.cartState === "caught" &&
          this.power.captured !== this.cart &&
          !this.cartBraked
        )
          this.cartState = "rolling";
      }
      if (this.cartState === "caught" || this.cartState === "safe")
        this.resolved.add("Runaway cart");
    }
    if (
      g.feet.y > roofHeight &&
      ((g.feet.x > 2 && g.feet.x < 10 && g.feet.z < 1.05 && g.feet.z > -8) ||
        (g.feet.x < -12.6 &&
          g.feet.x > -19 &&
          g.feet.z < 0.6 &&
          g.feet.z > -6.6)) &&
      g.grounded
    )
      this.resolved.add("Rooftop reached");
    if (
      g.motion === "land" &&
      !this.events.some((e) => e.kind === "land" && e.tick > g.tick - 10)
    )
      this.emit("land", g.feet);
    this.updateResidents();
  }
  private updateResidents() {
    const g = this.g;
    for (const person of this.people) {
      const eye = person.position.clone().addScaledVector(up, 1.45);
      const canSee = (point: V, range: number, body?: R.RigidBody) => {
        const direction = point.clone().sub(eye);
        const distance = direction.length();
        if (distance >= range) return false;
        if (distance < 0.5) return true;
        const hit = g.ray(
          eye,
          direction.normalize(),
          distance - (body ? 0 : 0.22),
        );
        return !hit || (!!body && hit.collider.parent() === body);
      };
      const nearby = this.events
        .slice(-12)
        .reverse()
        .find(
          (e) =>
            e.tick >= g.tick - 1 &&
            (e.kind === "leap" ||
              e.kind.startsWith("impact") ||
              e.kind === "delivery" ||
              e.kind === "grab") &&
            canSee(
              e.at,
              e.kind === "leap" ? 8 : e.kind === "delivery" ? 7 : 6,
              g.props.find((p) => p.id === e.id)?.body,
            ),
        );
      const floating = this.power.held ?? this.power.captured;
      const raised =
        floating &&
        vec(floating.body.translation()).distanceTo(eye) < 5 &&
        floating.body.translation().y > person.position.y + 1 &&
        canSee(vec(floating.body.translation()), 5, floating.body);
      if (
        (nearby && nearby.tick === g.tick) ||
        (!nearby && raised && person.until <= g.tick)
      ) {
        person.mode =
          nearby?.kind === "delivery"
            ? "appreciating"
            : nearby?.kind.startsWith("impact")
              ? "startled"
              : "watching";
        person.until = g.tick + 68;
        person.focus = nearby?.at ?? vec(floating!.body.translation());
        this.emit(
          "reaction",
          person.position.clone(),
          person.id + " · " + person.mode,
        );
      }
      if (person.focus && g.tick < person.until) {
        const diff = person.focus.clone().sub(person.position);
        person.facing = Math.atan2(-diff.x, -diff.z);
        continue;
      }
      if (g.tick < person.until) continue;
      person.focus = undefined;
      const to = person.stops[person.goal].clone().sub(person.position);
      if (to.length() < 0.09) {
        person.mode = "working";
        person.goal = 1 - person.goal;
        person.until = g.tick + 130;
        continue;
      }
      const f = to.normalize();
      const block = g.ray(
        person.position.clone().addScaledVector(up, 0.4),
        f,
        1,
      );
      if (block || g.feet.distanceTo(person.position) < 0.65) {
        person.mode = "avoiding";
        person.until = g.tick + 13;
        for (const sign of [-1, 1]) {
          const side = new V(-f.z * sign, 0, f.x * sign);
          const start = person.position.clone().addScaledVector(up, 0.44);
          if (g.ray(start, side, 0.8)) continue;
          const next = person.position.clone().addScaledVector(side, 0.27);
          const floor = g.ray(
            next.clone().addScaledVector(up, 0.25),
            down,
            0.43,
          );
          if (!floor || g.feet.distanceTo(next) < 0.62) continue;
          next.y += 0.25 - floor.timeOfImpact;
          if (Math.abs(next.y - person.position.y) > 0.17) continue;
          person.position.copy(next);
          person.facing = Math.atan2(-side.x, -side.z);
          break;
        }
        continue;
      }
      person.mode = "walking";
      person.facing = Math.atan2(-f.x, -f.z);
      person.position.addScaledVector(f, dt * 1.27);
    }
  }
  snapshot() {
    return {
      target: this.power.target?.id,
      held: this.power.held?.id,
      captured: this.power.captured?.id,
      charge: this.power.charge,
      cart: this.cartState,
      liftUp: this.liftUp,
      liftBlocked: this.liftBlocked,
      delivered: this.delivered,
      peak: this.peak,
      manipulated: [...this.power.manipulated],
      combinations: [...this.power.combinations],
      resolved: [...this.resolved],
      events: this.events,
      people: this.people.map(({ id, mode, position }) => ({
        id,
        mode,
        position,
      })),
    };
  }
}
