import * as T from "three";
import type { Game } from "./game";
import type { Interactable } from "./types";

function name(p: Interactable) {
  if (p.kind === "iron") return "Iron basket";
  if (p.kind === "stone" || p.id === "boulder") return "Stone";
  const label = p.kind ?? "crate";
  return label[0].toUpperCase() + label.slice(1);
}
function label(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value;
  el.hidden = !value;
}

export function weightArt(scene: T.Scene, game: Game) {
  const balance = document.getElementById("balance")!;
  const area = document.getElementById("area")!;
  const reticle = document.getElementById("reticle")!;
  const segments = 32;
  const positions = new T.BufferAttribute(
    new Float32Array((segments + 1) * 3),
    3,
  );
  const colors = new T.BufferAttribute(new Float32Array((segments + 1) * 3), 3);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", positions);
  geometry.setAttribute("color", colors);
  const thread = new T.Line(
    geometry,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  thread.frustumCulled = false;
  const gold = new T.Color(0xffc36b),
    ice = new T.Color(0x86fbf4);
  for (let i = 0; i <= segments; i++) {
    const c = gold.clone().lerp(ice, i / segments);
    colors.setXYZ(i, c.r, c.g, c.b);
  }
  const seal = (color: T.Color) =>
    new T.Mesh(
      new T.OctahedronGeometry(0.085),
      new T.MeshBasicMaterial({ color, toneMapped: false }),
    );
  const start = seal(gold),
    end = seal(ice);
  scene.add(thread, start, end);
  function anchor(marker: typeof start, p?: Interactable) {
    marker.visible = !!p;
    if (!p) return;
    marker.position.copy(p.body.translation());
    marker.position.y +=
      (p.half?.[1] ?? (p.id === "boulder" ? 0.55 : 0.35)) + 0.2;
  }
  return (reduced: boolean, areaHint = "") => {
    const { weight, hands } = game;
    const { source, receiver, target, preview } = weight;
    const candidate =
      source && target !== source && preview > 0 ? target : undefined;
    const destination = receiver ?? candidate;
    anchor(start, source);
    anchor(end, destination);
    thread.visible = !!(source && destination);
    if (thread.visible) {
      const a = start.position,
        b = end.position;
      const arc = Math.min(0.8, a.distanceTo(b) * 0.16);
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        positions.setXYZ(
          i,
          a.x + (b.x - a.x) * u,
          a.y + (b.y - a.y) * u + 4 * arc * u * (1 - u),
          a.z + (b.z - a.z) * u,
        );
      }
      positions.needsUpdate = true;
      if (!reduced) {
        const u = (game.tick % 78) / 78;
        end.scale.setScalar(1 + 0.2 * Math.sin(2 * Math.PI * u));
      } else end.scale.setScalar(1);
    }
    const kg = (p: Interactable) => name(p) + " " + p.mass + " kg";
    let text = "";
    if (source && receiver)
      text = kg(source) + "  →  " + kg(receiver) + "     R  Restore";
    else if (source && candidate)
      text =
        "F  Transfer " +
        preview +
        " kg    " +
        name(source) +
        " " +
        (source.mass - preview) +
        "  →  " +
        name(candidate) +
        " " +
        (candidate.mass + preview) +
        " kg";
    else if (source)
      text = kg(source) + "   ·   Aim at a receiver   ·   R  Cancel";
    else if (target && !hands.held)
      text =
        kg(target) +
        (target.mass > target.min
          ? "   ·   Q  Mark source"
          : "   ·   Receiver only");
    label(balance, text);
    reticle.dataset.mode = source ? "receiver" : target ? "source" : "";
    label(area, areaHint);
  };
}
