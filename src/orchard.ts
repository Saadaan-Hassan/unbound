import R from "@dimforge/rapier3d-compat";
import { Quaternion, Vector3 as V } from "three";
import type { Game } from "./game";
import type { Interactable } from "./types";
import { identity, vec } from "./physics";

// The fruit sensor lives in basket-local space, independent of world orientation.
// Each berry belongs to one body, even when that body has several colliders.
export function basketFruit(
  props: Interactable[],
  held?: R.RigidBody,
): string[] {
  const basket = props.find((p) => p.kind === "basket");
  if (!basket?.body.isValid()) return [];
  const centre = basket.body.translation();
  const inverse = new Quaternion().copy(basket.body.rotation()).invert();
  const ids = new Set<string>();
  for (const fruit of props) {
    if (
      fruit.kind !== "berry" ||
      fruit.body === held ||
      !fruit.body.isValid() ||
      !fruit.body.isDynamic()
    )
      continue;
    const local = vec(fruit.body.translation())
      .sub(centre)
      .applyQuaternion(inverse);
    if (
      Math.abs(local.x) < 0.39 &&
      Math.abs(local.z) < 0.37 &&
      local.y > -0.16 &&
      local.y < 0.22
    )
      ids.add(fruit.id);
  }
  return [...ids];
}

export const grate = new V(-38.5, 0.09, 24);
export const bench = new V(-32, 1, 26);

export class Orchard {
  private readonly basket: Interactable;
  private readonly credits = new Set<string>();
  private readonly carried = new Set<string>();
  private readonly mouth = new R.Cuboid(0.175, 0.09, 0.15);
  private settling = 0;
  private fill = 0;
  fruitIds: string[] = [];
  blocked = true;
  hint = "";
  ready = false;
  onBench = false;
  constructor(private game: Game) {
    this.basket = game.props.find((p) => p.kind === "basket")!;
  }
  get delivered() {
    return this.credits.size;
  }
  get flow() {
    return this.fill / 45;
  }
  get water() {
    return this.fill === 45;
  }

  reset() {
    this.carried.clear();
    this.fruitIds = [];
    this.fill = this.settling = 0;
    this.blocked = true;
    this.ready = this.onBench = false;
    this.hint = "";
  }

  private irrigate() {
    const { world, props } = this.game;
    this.blocked = !!world.intersectionWithShape(
      grate,
      identity,
      this.mouth,
      R.QueryFilterFlags.ONLY_DYNAMIC,
      undefined,
      undefined,
      undefined,
      (c) => props.some((p) => p.body === c.parent() && p.kind !== "berry"),
    );
    // A low inlet drains immediately when obstructed, then refills over 3/4 s.
    this.fill = this.blocked ? 0 : Math.min(45, this.fill + 1);
  }

  private deliver() {
    const { hands, solids, props } = this.game;
    const { body, collider } = this.basket;
    this.fruitIds = basketFruit(props, hands.held?.body);
    const pos = body.translation();
    const aligned =
      Math.abs(pos.x - bench.x) < 0.74 && Math.abs(pos.z - bench.z) < 0.37;
    this.ready =
      hands.held === this.basket && aligned && pos.y >= bench.y + 0.28;
    this.onBench =
      hands.held !== this.basket &&
      aligned &&
      (solids.get("tools")!.contactCollider(collider, 0.01)?.normal1.y ?? 0) >
        0.8 &&
      vec(body.linvel()).lengthSq() < 0.02 &&
      vec(body.angvel()).lengthSq() < 0.04;
    if (hands.held === this.basket) {
      this.carried.clear();
      for (const id of this.fruitIds) this.carried.add(id);
    }
    if (!this.onBench) {
      this.settling = 0;
      return;
    }
    if (++this.settling !== 18) return;
    const before = this.delivered;
    for (const id of this.fruitIds)
      if (this.carried.has(id)) this.credits.add(id);
    this.carried.clear();
    if (this.delivered > before)
      hands.warn("Fruit delivered to Ivo · " + this.delivered);
  }

  update(_use: boolean) {
    this.irrigate();
    this.deliver();
    const { feet, hands } = this.game;
    this.hint = "";
    if (Math.hypot(feet.x - grate.x, feet.z - grate.z) < 3.5)
      this.hint = this.blocked
        ? "Irrigation blocked · Clear the brass grate"
        : this.water
          ? "Water reaches the lower beds"
          : "Channel filling…";
    else if (Math.hypot(feet.x - bench.x, feet.z - bench.z) < 5) {
      if (this.onBench && this.delivered)
        this.hint = "Ivo’s harvest · " + this.delivered + " delivered";
      else if (this.fruitIds.some((id) => !this.credits.has(id)))
        this.hint = this.ready
          ? "E  Set the basket on the bench"
          : "Carry the full basket to the brass-marked bench";
      else if (!this.delivered || hands.held?.kind === "berry")
        this.hint = "Ivo’s harvest · Drop fruit into the basket";
    }
    return false;
  }

  snapshot() {
    return {
      fruitIds: this.fruitIds,
      delivered: this.delivered,
      credited: [...this.credits],
      blocked: this.blocked,
      water: this.water,
      flow: this.flow,
      ready: this.ready,
      onBench: this.onBench,
    };
  }
}
