import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import { dt, identity, layer, vec, type Court } from "./physics";
import type { XYZ } from "./types";

const doors: [string, XYZ][] = [
  ["Orchard", [-35, 0, 22]],
  ["Workshop", [32, 0, 22]],
  ["Mill", [-26, 0, -16]],
  ["Observatory", [0, 7, -40]],
];
export const controls = {
  sluice: [-28, 1, -14],
  clutch: [-24, 1, -18],
  lights: [34.5, 1.25, 22.52],
  journal: [28, 1.13, -25.4],
  reset: [4, 7.2, 39],
  lab: [-2, 8, -42],
} satisfies Record<string, XYZ>;
export const anchors: Record<string, XYZ> = {
  Ridge: [0, 6, 38],
  Orchard: [-35, 0, 26],
  Village: [32, 0, 26],
  Bridge: [0, 0, 8],
  Ford: [42, 0, -6],
  Mill: [-26, 0, -12],
  Archive: [28, 0, -22],
  Observatory: [0, 7, -38],
};
type Control = keyof typeof controls;
export class Valley {
  checkpoint = "Ridge";
  prompt = "";
  journal = false;
  lights = false;
  sluice = false;
  clutch = true;
  flow = 0;
  wheel = 0;
  discharge = 0;
  speed = 0;
  lab = true;
  fruit = 0;
  doors;
  rocks;
  constructor(private court: Court) {
    const { world } = court;
    this.doors = doors.map(([name, [x, y, z]]) => {
      const base = new V(x, y + 1.27, z + 0.58);
      const body = world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(
          base.x,
          base.y,
          base.z,
        ),
      );
      const panel = world.createCollider(
        R.ColliderDesc.cuboid(1.19, 1.26, 0.09).setCollisionGroups(layer.solid),
        body,
      );
      return { name, base, body, panel, open: false, slide: 0 };
    });
    this.rocks = [0.22, 0.32, 0.18].map((radius, i) => {
      const home = new V(1.4 + i * 0.74, 8.3 + Math.sin(i * 4) * 0.42, -42.6);
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(home.x, home.y, home.z)
          .setLinearDamping(1.2),
      );
      world.createCollider(
        R.ColliderDesc.ball(radius).setMass(4).setCollisionGroups(layer.item),
        body,
      );
      return { body, home, radius };
    });
  }
  get spawn() {
    return new V(...anchors[this.checkpoint]).add(new V(0, 0.94, 0));
  }
  update(
    eye: V,
    look: V,
    player: R.Collider,
    held: R.RigidBody | undefined,
    available: boolean,
    use: boolean,
    reset: () => void,
    notice: (s: string) => void,
  ) {
    const { world, props } = this.court;
    for (const [name, p] of Object.entries(anchors)) {
      if (eye.distanceTo(new V(...p)) < 3 && name !== this.checkpoint) {
        this.checkpoint = name;
        notice(name + " · Checkpoint");
      }
    }
    this.prompt = "";
    if (Math.abs(eye.x) < 2.3 && eye.z > 2.5 && eye.z < 6 && look.z < -0.3)
      this.prompt = "Broken span · Follow the bank east to the ford";
    let key: Control | undefined;
    let door: (typeof this.doors)[number] | undefined;
    if (available) {
      let bestAlignment = 0.42;
      for (const control of Object.keys(controls) as Control[]) {
        if (control === "journal" && this.journal) continue;
        const offset = new V(...controls[control]).sub(eye);
        const range = offset.length();
        const alignment = look.dot(offset) / range;
        if (range >= 2.9 || !(alignment > bestAlignment)) continue;
        if (
          world.castRay(
            new R.Ray(eye, offset),
            0.97,
            true,
            undefined,
            undefined,
            player,
          )
        )
          continue;
        key = control;
        bestAlignment = alignment;
      }
      for (const candidate of this.doors) {
        const offset = candidate.base.clone().sub(eye);
        const range = offset.length();
        const alignment = look.dot(offset) / range;
        if (
          range >= 2.8 ||
          Math.abs(offset.x) >= 1.48 ||
          offset.z * look.z <= 0 ||
          !(alignment > bestAlignment)
        )
          continue;
        const ray = world.castRay(
          new R.Ray(eye, offset),
          1,
          true,
          undefined,
          undefined,
          player,
        );
        if (ray && ray.collider !== candidate.panel) continue;
        key = undefined;
        door = candidate;
        bestAlignment = alignment;
      }
    }
    if (key) {
      this.prompt =
        "E  " +
        {
          sluice: this.sluice ? "Close sluice" : "Open sluice",
          clutch: this.clutch ? "Disengage gears" : "Engage gears",
          lights: this.lights ? "Dim lamps" : "Light workshop",
          journal: "Read field journal",
          reset: "Return loose items",
          lab: this.lab ? "Ground the stones" : "Suspend the stones",
        }[key];
      if (use) {
        if (key === "reset") {
          reset();
          for (const { body, home } of this.rocks) {
            body.setLinvel(new V(), true);
            body.setAngvel(new V(), true);
            body.setTranslation(home, true);
          }
          notice("Loose items returned");
        } else if (key === "journal") {
          this.journal = true;
          notice("Field note · The river runs ankle-deep east of the village.");
        } else this[key] = !this[key];
      }
    }
    if (door) {
      this.prompt = "E  " + (door.open ? "Close" : "Open") + " · " + door.name;
      if (use) door.open = !door.open;
    }
    for (const d of this.doors) {
      if (d.slide === (d.open ? 1 : 0)) continue;
      const next = Math.max(
        0,
        Math.min(1, d.slide + (d.open ? 1 : -1) * dt * 1.65),
      );
      const dest = d.base.clone().add(new V(-2.45 * next, 0, 0));
      if (
        world.intersectionWithShape(
          dest,
          identity,
          new R.Cuboid(1.21, 1.25, 0.09),
          undefined,
          undefined,
          d.panel,
          undefined,
          (c) => !!c.parent(),
        )
      ) {
        d.open = !d.open;
        notice("Door blocked · Step clear");
      } else {
        d.slide = next;
        d.body.setNextKinematicTranslation(dest);
      }
    }
    this.flow += ((this.sluice ? 1 : 0) - this.flow) * dt * 2;
    this.discharge += this.flow * dt * 2;
    this.speed += ((this.clutch ? this.flow * 1.4 : 0) - this.speed) * dt * 3;
    this.wheel += this.speed * dt;
    for (const { body, home } of this.rocks) {
      const delta = home.clone().sub(body.translation());
      const inside = delta.length() < 2.2;
      const gravity = this.lab && inside ? 0 : 1;
      if (body.gravityScale() !== gravity) body.setGravityScale(gravity, true);
      if (gravity === 0 && delta.lengthSq() > 1e-10)
        body.applyImpulse(
          delta
            .multiplyScalar(12)
            .addScaledVector(body.linvel(), -4)
            .multiplyScalar(dt * 4),
          true,
        );
      if (!inside && body.translation().y < -3) body.setTranslation(home, true);
    }
    const basket = props.find((p) => p.kind === "basket");
    if (basket) {
      const inv = new Quaternion().copy(basket.body.rotation()).invert();
      const count = props.filter((p) => {
        if (p.body === held || p.kind !== "berry") return false;
        const local = vec(p.body.translation())
          .sub(basket.body.translation())
          .applyQuaternion(inv);
        return (
          Math.abs(local.x) < 0.39 &&
          Math.abs(local.z) < 0.37 &&
          local.y > -0.16 &&
          local.y < 0.22
        );
      }).length;
      if (count > this.fruit) notice("Fruit gathered · " + count);
      this.fruit = count;
    }
  }
}
