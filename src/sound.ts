import { plankFloor, Impacts, surfaceAt, type Surface } from "./acoustics";
import { Mixer, type Levels, type Point } from "./mixer";
import type { Game } from "./game";

const wheel = { x: -31, y: 2, z: -15 },
  tower = { x: 0, y: 9, z: -43 },
  alcove = { x: 28, y: 2, z: -25 };
const timbres: Record<Surface, [number, number, number]> = {
  wood: [190, 950, 0.18],
  metal: [720, 3300, 0.36],
  stone: [330, 1800, 0.13],
  water: [460, 3100, 0.25],
  grass: [95, 4200, 0.16],
  mud: [76, 620, 0.23],
};
class Soundscape {
  mix = new Mixer();
  wind = this.mix.bed("environment", 320, true);
  leaves = this.mix.bed("environment", 2900, true);
  river = this.mix.bed("environment", 930, true);
  spill = this.mix.bed("environment", 2400, true);
  axle = this.mix.bed("environment", 70);
  tether = this.mix.bed("effects", 110);
  anomaly = this.mix.bed("environment", 131);
  harmony = this.mix.bed("music", 196);
  echo = this.mix.bed("music", 261.9);
  private held = "";
  private marked = "";
  private receiver = "";
  private snapped = 0;
  private tooth = 0;
  private lastAmbient = 0;
  private landed = false;
  private impacts?: Impacts;
  stats = {
    river: 0,
    axle: 0,
    tether: 0,
    steps: 0,
    landings: 0,
    hits: 0,
    pickups: 0,
    drops: 0,
    surface: "",
    inside: false,
  };
  constructor(private g: Game) {
    if (!g.street) this.impacts = new Impacts(g);
  }
  reset(g: Game) {
    this.g = g;
    this.held = this.marked = this.receiver = "";
    this.snapped = this.tooth = this.lastAmbient = 0;
    this.landed = false;
    this.impacts = g.street ? undefined : new Impacts(g);
    this.mix.stopTransient();
    Object.assign(this.stats, {
      river: 0,
      axle: 0,
      tether: 0,
      steps: 0,
      landings: 0,
      hits: 0,
      pickups: 0,
      drops: 0,
      surface: "",
      inside: false,
    });
  }
  private strike(
    p: Point,
    material: Surface,
    volume: number,
    pitch: number,
    object: Surface = material,
  ) {
    const [hz, , length] = timbres[object];
    const [, texture, decay] = timbres[material];
    this.mix.play(p, hz * pitch, hz * pitch * 0.57, length, volume);
    this.mix.play(
      p,
      texture,
      texture * (material === "water" ? 1.8 : 0.45),
      decay,
      volume * 1.9,
      true,
    );
  }
  step() {
    const g = this.g,
      m = this.mix,
      feet = g.feet;
    for (const event of g.street?.events.slice(-12) ?? []) {
      if (event.tick !== g.tick) continue;
      switch (event.kind) {
        case "runaway":
          m.play(event.at, 370, 260, 0.33, 0.16);
          break;
        case "grab":
          m.play(event.at, 240, 510, 0.17, 0.105);
          break;
        case "release":
          m.play(event.at, 280, 150, 0.15, 0.07);
          break;
        case "throw":
        case "redirect":
          m.play(event.at, 410, 78, 0.29, 0.15, true);
          break;
        case "capture":
          m.play(event.at, 570, 112, 0.44, 0.16);
          break;
        case "leap":
          m.play(event.at, 120, 470, 0.28, 0.15);
          break;
        case "delivery":
          m.play(event.at, 360, 720, 0.24, 0.085);
          break;
        case "impact":
        case "impact-heavy": {
          const [object, surface] = event.id!.split(":") as [Surface, Surface];
          this.strike(
            event.at,
            surface,
            event.kind === "impact-heavy" ? 0.125 : 0.055,
            1,
            object,
          );
          this.stats.hits++;
          break;
        }
      }
    }
    for (const hit of this.impacts?.sample() ?? []) {
      const weight = Math.cbrt(Math.max(1, hit.mass) / 12);
      this.strike(
        hit.position,
        hit.surface,
        Math.min(0.19, 0.016 * hit.strength * weight),
        1.35 / (0.5 + 0.85 * weight),
        hit.object,
      );
      this.stats.hits++;
    }
    if (g.motion === "land" && !this.landed) {
      this.strike(feet, surfaceAt(g, feet), 0.13, 0.7);
      this.stats.landings++;
    }
    this.landed = g.motion === "land";
    const held = g.hands.held?.id ?? "";
    if (held !== this.held) {
      if (held) this.stats.pickups++;
      else this.stats.drops++;
      m.play(
        g.hands.held?.body.translation() ?? feet,
        held ? 170 : 300,
        held ? 390 : 125,
        0.18,
        0.058,
      );
      this.held = held;
    }
    const { source, receiver } = g.weight;
    if (receiver && source && receiver.id !== this.receiver) {
      m.play(source.body.translation(), 86, 330, 0.55, 0.13);
      m.play(receiver.body.translation(), 660, 165, 0.79, 0.12);
      m.play(receiver.body.translation(), 332, 164, 0.88, 0.07);
    } else if (source && source.id !== this.marked)
      m.play(source.body.translation(), 440, 655, 0.16, 0.06);
    else if (!source && this.marked) m.play(feet, 330, 165, 0.24, 0.06);
    this.marked = source?.id ?? "";
    this.receiver = receiver?.id ?? "";
    const snaps = g.bridge?.snaps ?? 0;
    if (snaps > this.snapped) this.strike(feet, "wood", 0.15, 1.32);
    this.snapped = snaps;
  }
  render(yaw: number, contacts: number, levels: Levels) {
    const g = this.g,
      m = this.mix,
      v = g.valley,
      p = g.feet,
      t = g.tick / 60;
    const inside = p.y < 3.6 && plankFloor(p);
    const cave = p.distanceTo(alcove) < 3.2;
    const eerie = v?.lab ? Math.max(0, 1 - p.distanceTo(tower) / 12) : 0;
    this.stats.inside = !!v && (inside || cave || eerie > 0.45);
    m.listen(p, yaw, this.stats.inside, levels, !!g.conversation?.speaker);
    if (contacts && g.grounded) {
      const surface = surfaceAt(g, p);
      this.stats.surface = surface;
      this.strike(
        p,
        surface,
        0.04 + Math.min(g.speed, 7) * 0.006,
        1 + (this.stats.steps++ % 2 ? 0.06 : -0.06),
      );
    }
    const target = g.street?.power.held ?? g.weight.receiver;
    this.stats.tether = this.tether(
      target?.body ? 0.019 : 0,
      target?.body.translation(),
      7,
      110 + 2 * Math.sin(t * 3),
      0.025,
    );
    if (!v) return;
    this.wind(
      0.1 + 0.035 * Math.sin(t * 0.42),
      undefined,
      undefined,
      cave ? 155 : 340 + 75 * Math.sin(0.27 * t),
    );
    this.leaves(
      0.043 + 0.018 * Math.sin(t * 0.71),
      { x: -48, y: 3, z: 20 },
      21,
    );
    this.stats.river = this.river(0.26, { x: p.x, y: 0, z: 0 }, 8);
    this.spill(0.16 * v.flow, wheel, 7);
    const speed = v.speed < 0.025 ? 0 : v.speed;
    this.stats.axle = this.axle(speed * 0.025, wheel, 7, 62 + speed * 17, 0.04);
    const tooth = Math.floor((v.wheel * 12) / Math.PI);
    if (speed && tooth !== this.tooth) {
      m.play(wheel, 275, 115, 0.095, 0.049 * speed, false, "environment");
      if (tooth % 6 === 0)
        m.play(wheel, 182, 314, 0.43, 0.06 * speed, false, "environment");
    }
    this.tooth = tooth;
    this.anomaly(v.lab ? 0.06 : 0, tower, 5, 131 + Math.sin(t * 0.7));
    this.harmony(eerie * 0.038, undefined, undefined, 196, 1.3);
    this.echo(
      eerie * (0.021 + 0.012 * Math.sin(t * 0.78)),
      undefined,
      undefined,
      261.9,
      1.6,
    );
    // Tick crossings give sparse calls without timers that survive pause.
    const beat = Math.floor(g.tick / 105);
    if (beat !== this.lastAmbient) {
      this.lastAmbient = beat;
      if (beat % 7 === 1)
        m.play(
          { x: 9, y: 5, z: 29 },
          1650,
          2920,
          0.38,
          0.036,
          false,
          "environment",
        );
      if (beat % 5 === 2)
        m.play(
          { x: -18, y: 1, z: 7 },
          4900,
          5300,
          0.65,
          0.041,
          true,
          "environment",
        );
      if (beat % 11 === 3)
        m.play(
          { x: 32, y: 3, z: 22 },
          986,
          980,
          2,
          0.039,
          false,
          "environment",
        );
      if (cave) m.play(alcove, 880, 510, 0.6, 0.023, false, "environment");
    }
  }
}

export function sound(g: Game, paused: () => boolean) {
  const input = (id: string) =>
    document.querySelector<HTMLInputElement>("#" + id)!;
  const enabled = input("sound");
  const levels: Levels = {
    master: 0,
    environment: 0,
    effects: 0,
    music: 0,
    dialogue: 0,
  };
  let audio: Soundscape | undefined;
  let unavailable = false;
  const update = () => {
    for (const key of Object.keys(levels) as (keyof Levels)[]) {
      const slider = input(key);
      levels[key] = (slider.valueAsNumber / 100) ** 2;
      slider.nextElementSibling!.textContent = slider.value + "%";
    }
    if (!enabled.checked) levels.master = 0;
  };
  update();
  document.querySelector("dialog")!.addEventListener("input", update);
  function unlock(e: Event) {
    if (
      unavailable ||
      !e.isTrusted ||
      !levels.master ||
      !window.AudioContext ||
      document.hidden
    )
      return;
    try {
      audio ??= new Soundscape(g);
    } catch {
      unavailable = true;
      console.warn("Audio unavailable. Subtitles remain enabled.");
      return;
    }
    if (audio.mix.context.state === "suspended")
      void audio.mix.context.resume().catch(() => {});
  }
  for (const type of ["keydown", "pointerdown", "change"])
    window.addEventListener(type, unlock);
  function quiet() {
    if (audio && (paused() || document.hidden || !levels.master)) {
      audio.mix.masterMute();
    }
  }
  document.addEventListener("visibilitychange", quiet);
  window.addEventListener("blur", quiet);
  window.addEventListener("pagehide", (e) => {
    if (!e.persisted && audio) void audio.mix.context.close();
  });
  return {
    reset: (next: Game) => {
      g = next;
      audio?.reset(next);
    },
    quiet,
    step: () => {
      audio?.step();
    },
    render: (yaw: number, contacts: number) =>
      audio?.render(yaw, contacts, levels),
    voice: () => levels.dialogue * levels.master,
    snapshot: () =>
      audio ? { ...audio.stats, ...audio.mix.snapshot() } : { state: "locked" },
  };
}
