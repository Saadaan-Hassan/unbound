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
  label?: string;
  kind?:
    | "cart"
    | "crate"
    | "weight"
    | "log"
    | "sack"
    | "basket"
    | "beam"
    | "spindle"
    | "stone"
    | "iron"
    | "berry"
    | "lantern";
  onBranch?: boolean;
  half?: XYZ;
  parts?: R.Collider[];
  material: "oak" | "rock";
  home: XYZ;
  homeYaw?: number;
  baseMass?: number;
  mass: number;
  min: number;
  max: number;
  carryable: boolean;
  carryLimit?: number;
}
export type Motion =
  "idle" | "walk" | "run" | "jump" | "fall" | "land" | "crouch";

// Stable identifiers for serialized ability and encounter records.
export interface AbilityTarget {
  id: string;
  position: XYZ;
}
export interface AbilityContext {
  tick: number;
  sourceId?: string;
  target: AbilityTarget;
}
export interface EnvironmentalVolume {
  id: string;
  center: XYZ;
  size: XYZ;
}
export interface WorldEvent {
  tick: number;
  kind: string;
  entityIds: string[];
}
export interface EncounterState {
  id: string;
  discoveries: string[];
}
export interface SaveState {
  version: 1;
  configVersion: number;
  playerFeet: XYZ;
  entities: {
    id: string;
    position: XYZ;
    orientation: [number, number, number, number];
  }[];
  encounters: EncounterState[];
}
