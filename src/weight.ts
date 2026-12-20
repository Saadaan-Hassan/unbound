import type { Vector3 as V } from "three";
import type { Commands, Game } from "./game";
import { vec } from "./physics";
import type { Interactable } from "./types";

const reach = 12;

function movable(p: Interactable) {
  return (
    p.body.isValid() &&
    p.collider.isValid() &&
    p.body.isEnabled() &&
    p.collider.isEnabled() &&
    p.body.isDynamic() &&
    p.body.numColliders() === 1 &&
    !p.collider.isSensor()
  );
}

function applyMass(p: Interactable, mass: number) {
  p.mass = mass;
  if (!p.body.isValid() || !p.collider.isValid()) return;
  // Only single-collider props qualify. Rapier derives inertia from that shape.
  // Recompute before hand impulses or character pushes use the new mass.
  p.collider.setMass(mass);
  p.body.recomputeMassPropertiesFromColliders();
  p.body.wakeUp();
}

export class Weight {
  source?: Interactable;
  receiver?: Interactable;
  target?: Interactable;
  preview = 0;

  constructor(private game: Game) {
    for (const p of game.props) p.baseMass ??= p.mass;
    game.hands.onRecover = (p) => {
      if (this.source === p || this.receiver === p) this.reset();
    };
  }

  reset() {
    const { source, receiver } = this;
    this.source = this.receiver = this.target = undefined;
    this.preview = 0;
    if (!source || !receiver) return;
    const hands = this.game.hands;
    if (hands.held === source || hands.held === receiver) {
      const held = hands.held;
      if (hands.canRelease(held)) hands.release(held);
      else hands.releaseLost(held);
    }
    applyMass(source, source.baseMass!);
    applyMass(receiver, receiver.baseMass!);
  }

  private amount(eye: V) {
    const { source, target } = this;
    if (!source || !target || source === target || this.receiver) return 0;
    const pos = vec(source.body.translation());
    if (
      pos.distanceTo(eye) > reach ||
      pos.distanceTo(target.body.translation()) > reach ||
      !this.game.hands.sight(eye, source)
    )
      return 0;
    return Math.max(
      0,
      Math.min(60, source.mass - source.min, target.max - target.mass),
    );
  }

  update(input: Commands, eye: V, look: V) {
    const { hands, props } = this.game;
    const mark = input.take("mark");
    const confirm = input.take("confirm");
    const cancel = input.take("cancel");
    for (const p of [this.source, this.receiver]) {
      if (p && (!props.includes(p) || !movable(p))) {
        this.reset();
        return;
      }
    }
    if (cancel) {
      const held = hands.held;
      if (
        held &&
        (held === this.source || held === this.receiver) &&
        !hands.canRelease(held)
      )
        return hands.warn("Blocked · Make room to restore");
      if (this.receiver) hands.warn("Weights restored");
      else if (this.source) hands.warn("Source cleared");
      this.reset();
      return;
    }

    const aim = hands.held ? undefined : hands.target(eye, look, reach);
    this.target = aim && movable(aim) ? aim : undefined;
    this.preview = this.amount(eye);
    if (!mark && !confirm) return;
    if (hands.held) return hands.warn("Drop the object first");
    if (this.receiver) return hands.warn("R  Restore weights first");
    const target = this.target;
    if (!target) return hands.warn("Aim at a loose object within 12 m");
    target.baseMass ??= target.mass;
    if (mark) {
      if (target.mass <= target.min)
        return hands.warn("Already at minimum weight");
      this.source = target;
      this.preview = 0;
      return;
    }
    const source = this.source;
    if (!source) return hands.warn("Q  Mark a source first");
    if (source === target) return hands.warn("Aim at a different object");
    if (!(this.preview > 0))
      return hands.warn(
        target.mass >= target.max
          ? "Receiver at capacity"
          : "Keep both objects visible and within 12 m",
      );
    applyMass(source, source.mass - this.preview);
    applyMass(target, target.mass + this.preview);
    this.receiver = target;
    this.preview = 0;
  }
}
