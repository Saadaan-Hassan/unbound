import R from "@dimforge/rapier3d-compat";
import { layer } from "./physics";
import type { Interactable, XYZ } from "./types";

type Kind = Exclude<
  NonNullable<Interactable["kind"]>,
  "beam" | "stone" | "iron" | "spindle"
>;
const sizes: Record<Kind, XYZ> = {
  cart: [0.89, 0.6, 1.1],
  crate: [0.35, 0.35, 0.35],
  sack: [0.31, 0.42, 0.3],
  berry: [0.14, 0.14, 0.14],
  weight: [0.3, 0.3, 0.3],
  log: [1.15, 0.23, 0.23],
  basket: [0.57, 0.29, 0.55],
  lantern: [0.18, 0.32, 0.18],
};

const box = R.ColliderDesc.cuboid;
function shapes(kind: Kind) {
  switch (kind) {
    case "basket":
      return [
        box(0.57, 0.04, 0.55).setTranslation(0, -0.25, 0),
        ...[-1, 1].flatMap((s) => [
          box(0.04, 0.25, 0.55).setTranslation(s * 0.53, 0.04, 0),
          box(0.49, 0.25, 0.04).setTranslation(0, 0.04, s * 0.51),
        ]),
      ];
    case "berry":
      return [R.ColliderDesc.ball(0.14)];
    case "log":
      return [
        R.ColliderDesc.cylinder(1.15, 0.23).setRotation({
          x: 0,
          y: 0,
          z: Math.SQRT1_2,
          w: Math.SQRT1_2,
        }),
      ];
    case "sack":
      return [R.ColliderDesc.roundCuboid(0.17, 0.28, 0.16, 0.14)];
    case "weight":
      return [R.ColliderDesc.cylinder(0.3, 0.3)];
    case "cart":
      return [
        box(0.71, 0.32, 1.1).setTranslation(0, 0.28, 0),
        ...[-1, 1].flatMap((s) =>
          [-1, 1].map((t) =>
            box(0.08, 0.32, 0.32).setTranslation(s * 0.81, -0.28, t * 0.72),
          ),
        ),
      ];
    default:
      return [box(...sizes[kind])];
  }
}

export function cargo(world: R.World): Interactable[] {
  const items: Interactable[] = [];
  function place(
    id: string,
    kind: Kind,
    mass: number,
    x: number,
    z: number,
    y = 0,
    onBranch = false,
  ) {
    const half = sizes[kind];
    const home: XYZ = [x, y + half[1] + 0.015, z];
    const cart = kind === "cart";
    const body = world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(...home)
        .setCcdEnabled(!cart)
        .enabledRotations(!cart, true, !cart)
        .setAngularDamping(kind === "berry" ? 4 : 1.6)
        .setLinearDamping(cart ? 1 : 0.35),
    );
    if (onBranch) body.setBodyType(R.RigidBodyType.Fixed, true);
    const ds = shapes(kind);
    const parts = ds.map((d) =>
      world.createCollider(
        d
          .setCollisionGroups(layer.item)
          .setMass(mass / ds.length)
          .setFriction(cart ? 0.13 : 0.68)
          .setRestitution(0.015),
        body,
      ),
    );
    const item = {
      id,
      kind,
      onBranch,
      home,
      half,
      body,
      parts,
      collider: parts[0],
      mass,
      min: Math.min(5, mass),
      max: 150,
      carryable: !cart,
      material: kind === "weight" ? ("rock" as const) : ("oak" as const),
    };
    items.push(item);
  }
  place("cart", "cart", 39, -5, 38, 6);
  place("weight", "weight", 21, 4, 37, 6);
  place("log-west", "log", 18, -5, 6);
  place("log-east", "log", 18, 5, 6);
  place("log-orchard", "log", 18, -38, 24);
  place("basket", "basket", 5, -30, 24);
  place("berry", "berry", 0.8, -30, 25.45);
  place("berry-east", "berry", 0.8, -28.8, 25);
  place("sack", "sack", 10, -38, 25.7);
  place("lantern", "lantern", 3, 34, 23.5);
  place("crate-a", "crate", 11, 29, 23.5);
  place("crate-b", "crate", 11, 29, 24.6);
  place("crate-mill", "crate", 12, -22, -15);
  place("crate-orchard", "crate", 11, -36.3, 24.3);
  // Reachable low fruit is distinct from the distant clusters in the canopy.
  for (let i = 0; i < 5; i++)
    place("low-berry-" + i, "berry", 0.8, -55 + 3.1 * i, 25.1, 1.17, true);
  return items;
}
