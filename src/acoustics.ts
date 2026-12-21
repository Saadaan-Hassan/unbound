import type R from "@dimforge/rapier3d-compat";
import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { Interactable } from "./types";

export type Surface = "wood" | "stone" | "grass" | "mud" | "water" | "metal";
type Point = { x: number; y: number; z: number };
type Impact = {
  position: Point;
  object: Surface;
  surface: Surface;
  strength: number;
  mass: number;
};

function material(p: Interactable): Surface {
  if (
    p.kind === "iron" ||
    p.kind === "weight" ||
    p.kind === "lantern" ||
    p.id === "work-spindle-brass"
  )
    return "metal";
  return p.material === "rock" ? "stone" : "wood";
}

export function surfaceAt(game: Game, position: Point): Surface {
  const hit = game.ray(
    new V(position.x, position.y + 0.25, position.z),
    new V(0, -1, 0),
    0.85,
  );
  const y = hit ? position.y + 0.25 - hit.timeOfImpact : position.y;
  return contactSurface(game, hit?.collider, {
    x: position.x,
    y,
    z: position.z,
  });
}

// These thin finish layers in structures.ts share the terrain collider.
export function plankFloor({ x, z }: Point) {
  return (
    (Math.abs(x - 32) < 3.8 && z < 22 && z > 15) ||
    (Math.abs(x + 26) < 3.8 && z < -16 && z > -23) ||
    (Math.abs(x + 35) < 2.8 && z < 22 && z > 17)
  );
}

function contactSurface(
  game: Game,
  c: R.Collider | undefined,
  p: Point,
): Surface {
  if (!c || c === game.solids.get("terrain")) {
    if (game.valley) {
      if (Math.abs(p.z) < 5.15) return p.y < -0.15 ? "water" : "mud";
      if (plankFloor(p)) return "wood";
      if (
        (p.x > 25.5 && p.x < 39.5 && Math.abs(p.z - 25) < 2.5) ||
        (Math.abs(p.x) < 4.5 && p.z < -40 && p.z > -47.25)
      )
        return "stone";
    }
    return "grass";
  }
  if (c === game.solids.get("grass")) return "grass";
  if (c === game.deck && game.street) return "metal";
  if (
    c === game.deck ||
    c === game.solids.get("sluice.2") ||
    c === game.mill?.lift.collider ||
    c === game.mill?.lookout
  )
    return "wood";
  if (
    c === game.mill?.plate.surface.collider ||
    c === game.mill?.free.surface.collider
  )
    return "metal";
  const body = c.parent();
  const prop = body && game.props.find((p) => p.body === body);
  return prop ? material(prop) : "stone";
}

// Rapier has already resolved the collision by the time the mixer samples it.
// Keep the last tick's linear and angular motion to estimate approach at each point.
class Motion {
  linear = new V();
  angular = new V();
  center = new V();
  constructor(readonly prop: Interactable) {
    this.capture();
  }
  capture() {
    const { body } = this.prop;
    body.linvel(this.linear);
    body.angvel(this.angular);
    body.worldCom(this.center);
  }
  velocity(point: Point) {
    return new V()
      .copy(point)
      .sub(this.center)
      .cross(this.angular)
      .negate()
      .add(this.linear);
  }
}

export class Impacts {
  private motions = new Map<R.RigidBody, Motion>();
  private cooldown = new Map<Interactable, number>();
  constructor(private game: Game) {
    for (const p of game.props) this.motions.set(p.body, new Motion(p));
  }

  sample(): Impact[] {
    const { world, tick } = this.game;
    const candidates: {
      first: Interactable;
      other?: Interactable;
      event: Impact;
    }[] = [];
    for (const [body, motion] of this.motions) {
      const p = motion.prop;
      if (!body.isValid()) {
        this.motions.delete(body);
        this.cooldown.delete(p);
        continue;
      }
      if (!body.isDynamic() || body.isSleeping() || !body.isEnabled()) continue;
      for (const part of p.parts ?? [p.collider]) {
        world.contactPairsWith(part, (c) => {
          const parent = c.parent();
          const other = parent ? this.motions.get(parent) : undefined;
          if (
            other &&
            other.prop.body.isDynamic() &&
            !other.prop.body.isSleeping() &&
            p.id > other.prop.id
          )
            return;
          world.contactPair(part, c, (m, flipped) => {
            let impulse = 0;
            for (let i = 0; i < m.numContacts(); i++)
              impulse += m.contactImpulse(i);
            if (impulse <= 0) return;
            const normal = m.normal();
            for (let i = 0; i < m.numSolverContacts(); i++) {
              const point = m.solverContactPoint(i);
              if (!point) continue;
              const a = motion.velocity(point).dot(normal);
              const b = other
                ? other.velocity(point).dot(normal)
                : parent
                  ? new V().copy(parent.velocityAtPoint(point)).dot(normal)
                  : 0;
              const strength = (a - b) * (flipped ? -1 : 1);
              if (strength < 0.85) continue;
              const source =
                other && Math.abs(b) > Math.abs(a) ? other.prop : p;
              candidates.push({
                first: p,
                other: other?.prop,
                event: {
                  position: { x: point.x, y: point.y, z: point.z },
                  object: material(source),
                  surface:
                    source === p
                      ? contactSurface(this.game, c, point)
                      : material(p),
                  strength,
                  mass: source.mass,
                },
              });
            }
          });
        });
      }
    }
    for (const motion of this.motions.values()) motion.capture();
    const events: Impact[] = [];
    candidates.sort((a, b) => b.event.strength - a.event.strength);
    for (const { first, other, event } of candidates) {
      if (
        (this.cooldown.get(first) ?? 0) > tick ||
        (other && (this.cooldown.get(other) ?? 0) > tick)
      )
        continue;
      this.cooldown.set(first, tick + 8);
      if (other) this.cooldown.set(other, tick + 8);
      events.push(event);
      if (events.length === 3) break;
    }
    return events;
  }
}
