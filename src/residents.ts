import R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import type { Game } from "./game";
import { dt, identity, layer } from "./physics";
import { height } from "./terrain";

type Name = "Mara" | "Ivo" | "Esme";
type Job =
  | "inspect"
  | "demonstrate"
  | "rest"
  | "sort"
  | "irrigate"
  | "tend"
  | "observe"
  | "visit"
  | "walk";
type Stop = { at: V; job: Job; seconds: number; facing: number };
const ground = (x: number, z: number) => new V(x, height(x, z), z);
function stop(
  x: number,
  z: number,
  job: Job = "walk",
  seconds = 0,
  facing = 0,
): Stop {
  return { at: ground(x, z), job, seconds, facing };
}

// Work circuits stay on one bank and outside the moving lift and door tracks.
// Each stop specifies how long to work there and which way the work faces.
const routes: Record<Name, Stop[]> = {
  Mara: [
    stop(-28, -13.15, "inspect", 6),
    stop(-24.3, -14.42, "demonstrate", 7),
    stop(-21.6, -13.55, "inspect", 5, -0.36),
    stop(-24, -10.9, "rest", 6, Math.PI),
    stop(-27, -11.25),
  ],
  Ivo: [
    stop(-33.65, 26, "sort", 6, -Math.PI / 2),
    stop(-36.8, 26.7),
    stop(-39.45, 26.7),
    stop(-39.6, 25, "irrigate", 7, -1),
    stop(-42.5, 23, "tend", 6, Math.PI),
    stop(-39.6, 25),
    stop(-39.45, 26.7),
    stop(-36.8, 26.7),
  ],
  Esme: [
    stop(2, 36.8, "observe", 15, 0.035),
    stop(15, 27.2),
    stop(25, 26.5, "visit", 12, -1),
    stop(15, 27.2),
  ],
};
const clearance = new R.Capsule(0.54, 0.3);
const up = new V(0, 0.86, 0);

export class Resident {
  readonly position: V;
  heading: number;
  headTurn = 0;
  talking = false;
  blocked = false;
  walking = false;
  detours = 0;
  distance = 0;
  private destination = 0;
  private stay: number;
  private bypass: V[] = [];
  private retry = 0;
  private stalled = 0;
  private readonly route: Stop[];
  constructor(
    readonly name: Name,
    private readonly game: Game,
  ) {
    this.route = routes[name];
    this.position = this.goal.clone();
    this.stay = this.route[0].seconds;
    this.heading = this.route[0].facing;
  }
  get goal() {
    return this.route[this.destination].at;
  }
  get task(): Job {
    return this.stay > 0 ? this.route[this.destination].job : "walk";
  }
  private next() {
    this.destination = (this.destination + 1) % this.route.length;
    this.stay = this.retry = this.stalled = 0;
    this.bypass = [];
  }
  private clear(from: V, to: V) {
    // Sweep the same body envelope against scenery, player, loose and held
    // objects. Ignore the sampled terrain, which supplies the feet height.
    if (
      Math.abs(to.z) < 6 ||
      (Math.abs(to.x + 20) < 1.8 && Math.abs(to.z + 19.5) < 1.8)
    )
      return false;
    return !this.game.world.castShape(
      from.clone().add(up),
      identity,
      to.clone().sub(from),
      clearance,
      0.015,
      1,
      false,
      R.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      this.game.solids.get("terrain"),
    );
  }
  private detour(direction: V) {
    const side = new V(direction.z, 0, -direction.x).normalize();
    for (const width of [1.1, -1.1, 1.9, -1.9]) {
      const corner = this.position.clone().addScaledVector(side, width);
      corner.y = height(corner.x, corner.z);
      const exit = corner
        .clone()
        .addScaledVector(
          direction,
          Math.min(2.45, this.position.distanceTo(this.goal)),
        );
      exit.y = height(exit.x, exit.z);
      if (
        this.clear(this.position, corner) &&
        this.clear(corner, exit) &&
        this.clear(exit, this.goal)
      ) {
        this.bypass = [corner, exit];
        this.detours++;
        return;
      }
    }
  }
  private walk() {
    if (this.retry > 0) {
      this.retry--;
      return;
    }
    const target = this.bypass[0] ?? this.goal;
    const delta = target.clone().sub(this.position);
    const length = delta.length();
    if (length < 0.025) {
      if (this.bypass.length) this.bypass.shift();
      else {
        const stop = this.route[this.destination];
        this.stay = stop.seconds;
        this.heading = stop.facing;
        if (!this.stay) this.next();
      }
      return;
    }
    delta.normalize();
    const ahead = this.position
      .clone()
      .addScaledVector(delta, Math.min(length, 1.05));
    if (!this.clear(this.position, ahead)) {
      this.blocked = true;
      this.retry = 15;
      if (!this.bypass.length) this.detour(delta);
      // Try an occupied station again next round. No warp to a new target.
      if (++this.stalled > 12) this.next();
      return;
    }
    this.blocked = false;
    this.stalled = 0;
    this.walking = true;
    this.heading = Math.atan2(-delta.x, -delta.z);
    const step = Math.min(length, dt * (this.name === "Ivo" ? 1.18 : 1.52));
    this.position.addScaledVector(delta, step);
    this.position.y = height(this.position.x, this.position.z);
    this.distance += step;
  }
  update(talking: boolean, demonstrate: () => void) {
    this.talking = talking;
    this.walking = false;
    const player = this.game.feet.sub(this.position);
    const toward = Math.atan2(-player.x, -player.z);
    if (talking) this.heading = toward;
    else if (this.stay > 0) {
      this.heading = this.route[this.destination].facing;
      if (this.task === "demonstrate" && this.stay > 5 && this.stay - dt <= 5)
        demonstrate();
      this.stay -= dt;
      if (this.stay <= 0) this.next();
    } else this.walk();
    const dx = toward - this.heading;
    this.headTurn =
      player.length() < 3
        ? Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(dx), Math.cos(dx))))
        : 0;
  }
}

export class Residents {
  readonly people: Resident[];
  readonly lever = new V(-24.3, 1.25, -15.25);
  leverDown = false;
  governor = 0;
  constructor(game: Game) {
    this.people = (["Mara", "Ivo", "Esme"] as const).map(
      (name) => new Resident(name, game),
    );
    // A small test rig and a well apron outside the working mill lane.
    game.world.createCollider(
      R.ColliderDesc.cuboid(1.04, 0.47, 0.38)
        .setTranslation(this.lever.x, 0.47, this.lever.z)
        .setCollisionGroups(layer.solid),
    );
    game.world.createCollider(
      R.ColliderDesc.cylinder(0.43, 0.7)
        .setTranslation(-24, 0.43, -9.5)
        .setCollisionGroups(layer.solid),
    );
  }
  // Reserve a small footprint without making residents push cargo or operate
  // pressure plates. Preserve lateral movement and leave escape paths open.
  separate(feet: V, delta: V) {
    for (const { position } of this.people) {
      if (Math.abs(feet.y - position.y) > 1.65) continue;
      const dx = feet.x - position.x,
        dz = feet.z - position.z;
      const d = Math.hypot(dx, dz);
      if (d < 1e-5 || d > 0.8) continue;
      const inward = -(dx * delta.x + dz * delta.z) / d;
      const excess = inward - Math.max(0, d - 0.58);
      if (excess > 0) {
        delta.x += (dx / d) * excess;
        delta.z += (dz / d) * excess;
      }
    }
  }
  pullLever() {
    this.leverDown = !this.leverDown;
  }
  update(talking?: string) {
    for (const p of this.people)
      p.update(talking === p.name, () => this.pullLever());
    if (this.leverDown) this.governor += dt * 3;
  }
  snapshot() {
    return this.people.map(
      ({
        name,
        position,
        task,
        walking,
        talking,
        blocked,
        detours,
        goal,
        heading,
      }) => ({
        name,
        position,
        task,
        walking,
        talking,
        blocked,
        detours,
        goal,
        heading,
      }),
    );
  }
}
