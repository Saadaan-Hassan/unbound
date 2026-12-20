import type R from "@dimforge/rapier3d-compat";
export type XYZ = [number, number, number];
export interface Block {
  id: string;
  center: XYZ;
  size: XYZ;
  tilt?: number;
}
export interface PhysicsEntity {
  id: string;
  body: R.RigidBody;
  collider: R.Collider;
}
export interface Interactable extends PhysicsEntity {
  material: "oak" | "rock";
  home: XYZ;
  mass: number;
  min: number;
  max: number;
  carryable: boolean;
}
export type Motion =
  "idle" | "walk" | "run" | "jump" | "fall" | "land" | "crouch";
