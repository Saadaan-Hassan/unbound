const defaultBindings: Record<string, string> = {
  KeyW: "forward",
  KeyS: "back",
  KeyA: "left",
  KeyD: "right",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
  KeyC: "crouch",
  Space: "jump",
  KeyE: "interact",
  Mouse2: "aim",
  Mouse0: "toss",
  KeyX: "rotate",
  KeyV: "lower",
  KeyB: "recover",
  KeyJ: "journal",
  KeyQ: "mark",
  KeyF: "confirm",
  KeyR: "cancel",
  Escape: "pause",
  ...(import.meta.env.DEV
    ? { Backquote: "reset", KeyH: "hud", F2: "court" }
    : {}),
};
// Reserved by the gameplay contract. No action emitted until a power exists.
export const reserved = {
  Digit1: "slot1",
  Digit2: "slot2",
  Digit3: "slot3",
  Digit4: "slot4",
};

const el = (id: string) => document.getElementById(id)!;
const input = (id: string) => el(id) as HTMLInputElement;

export class Input {
  yaw = 0;
  pitch = 0.39;
  fov = 64;
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  paused = false;
  private keys = new Set<string>();
  private edges = new Set<string>();
  private hint = el("hint");

  private bindings = defaultBindings;

  down(action: string) {
    for (const key of this.keys) if (this.bindings[key] === action) return true;
    return false;
  }
  take(action: string) {
    return this.edges.delete(action);
  }
  recenter(pitch: number) {
    this.yaw = 0;
    this.pitch = pitch;
    this.keys.clear();
    this.edges.clear();
  }
  prompt(text: string) {
    if (this.hint.textContent !== text) {
      this.hint.textContent = text;
      this.hint.hidden = !text;
    }
  }

  constructor(canvas: HTMLCanvasElement, street = false) {
    const bindings = (this.bindings = street
      ? {
          ...defaultBindings,
          Mouse0: "vector-grab",
          Mouse2: "vector-throw",
          KeyG: "vector-grab",
          KeyZ: "vector-tilt",
          KeyT: "vector-throw",
          KeyB: "scenario-reset",
          BracketLeft: "pull",
          BracketRight: "push",
        }
      : defaultBindings);
    const panel = document.querySelector("dialog")!;
    const sensitivity = input("sensitivity"),
      fov = input("fov"),
      invert = input("invert"),
      reduced = input("reduced");
    const dragLook = input("drag-look");
    reduced.checked = this.reduced;
    const update = () => {
      this.fov = fov.valueAsNumber;
      this.reduced = reduced.checked;
      el("gain").textContent = sensitivity.value + "×";
      el("angle").textContent = this.fov + "°";
    };
    panel.oninput = update;
    update();
    if (import.meta.env.DEV)
      document
        .querySelectorAll<HTMLElement>(".dev")
        .forEach((node) => (node.hidden = false));
    let dragging = false,
      travel = 0,
      locked = false;
    const pause = () => {
      this.keys.clear();
      this.edges.clear();
      dragging = false;
      this.paused = true;
      if (!panel.open) panel.showModal();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    };
    let dragOnly = typeof canvas.requestPointerLock !== "function";
    const fallback = () => {
      dragOnly = true;
      el("look").textContent = "Drag to look";
    };
    if (dragOnly) fallback();
    document.addEventListener("pointerlockerror", fallback);
    const lock = () => {
      if (
        dragOnly ||
        (street && dragLook.checked) ||
        document.pointerLockElement === canvas
      )
        return;
      try {
        canvas.requestPointerLock()?.catch(fallback);
      } catch {
        fallback();
      }
    };
    const resume = () => {
      panel.close();
      this.paused = false;
      canvas.focus();
    };
    el("options").onclick = pause;
    el("resume").onclick = () => {
      resume();
      lock();
    };
    panel.oncancel = (e) => {
      e.preventDefault();
      resume();
    };
    window.addEventListener("blur", pause);
    document.addEventListener("freeze", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) pause();
    });
    document.addEventListener("pointerlockchange", () => {
      const wasLocked = locked;
      locked = document.pointerLockElement === canvas;
      if (!locked && wasLocked && !this.paused) pause();
      if (locked && this.paused) document.exitPointerLock();
      el("look").textContent = locked
        ? "Mouse to look"
        : "Click or drag to look";
    });
    const press = (key: string) => {
      const action =
        street && key === "KeyF" && this.down("sprint")
          ? "confirm-self"
          : bindings[key];
      if (!this.down(action)) this.edges.add(action);
      this.keys.add(key);
      if (action === "forward" || action === "interact")
        el("intro").hidden = true;
    };
    window.addEventListener("keydown", (e) => {
      if (
        this.paused ||
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        !Object.hasOwn(bindings, e.code)
      )
        return;
      if (e.target instanceof HTMLButtonElement && e.code === "Space") return;
      e.preventDefault();
      if (e.repeat) return;
      if (bindings[e.code] === "pause") pause();
      else press(e.code);
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.code));
    canvas.oncontextmenu = (e) => e.preventDefault();
    canvas.onmousedown = (e) => {
      if (this.paused) return;
      if (e.button === 2) press("Mouse2");
      if (e.button !== 0) return;
      if (document.pointerLockElement === canvas) press("Mouse0");
      else {
        dragging = true;
        travel = 0;
      }
    };
    window.addEventListener("mouseup", (e) => {
      this.keys.delete("Mouse" + e.button);
      if (e.button === 0 && dragging) {
        dragging = false;
        if (travel < 4 && !this.paused) {
          if (dragOnly || street) this.edges.add(bindings.Mouse0);
          if (!dragOnly) lock();
        }
      }
    });
    window.addEventListener("mousemove", (e) => {
      if (this.paused || (!locked && !dragging)) return;
      travel += Math.abs(e.movementX) + Math.abs(e.movementY);
      const gain =
        0.0024 * sensitivity.valueAsNumber * (this.down("aim") ? 0.6 : 1);
      this.yaw += gain * e.movementX;
      this.pitch = Math.max(
        -1,
        Math.min(
          1.22,
          this.pitch + gain * e.movementY * (invert.checked ? -1 : 1),
        ),
      );
    });
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        if (!this.paused && e.deltaY !== 0)
          this.edges.add(street ? (e.deltaY > 0 ? "pull" : "push") : "rotate");
      },
      { passive: false },
    );
  }
}
