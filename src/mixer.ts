// Synthetic, mono sources with equal-power stereo placement. The listener is
// at the traveller, so camera obstruction cannot make a river suddenly louder.
export type Point = { x: number; y: number; z: number };
type Bus = "music" | "environment" | "effects";
export type Levels = Record<Bus | "master" | "dialogue", number>;
export class Mixer {
  readonly context = new AudioContext();
  private master = this.context.createGain();
  private air = this.context.createBiquadFilter();
  private buses = {
    music: this.context.createGain(),
    environment: this.context.createGain(),
    effects: this.context.createGain(),
  };
  private noise = this.context.createBuffer(
    1,
    this.context.sampleRate * 4,
    this.context.sampleRate,
  );
  private listener: Point = { x: 0, y: 0, z: 0 };
  private yaw = 0;
  private active = new Set<AudioScheduledSourceNode>();
  stopTransient() {
    for (const node of this.active) node.stop();
  }
  private meter = import.meta.env.DEV
    ? this.context.createAnalyser()
    : undefined;
  private samples = new Float32Array(512);
  constructor() {
    const data = this.noise.getChannelData(0);
    let seed = 9182;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    this.master.gain.value = 0;
    this.master.connect(this.context.destination);
    if (this.meter) this.master.connect(this.meter);
    this.buses.environment.connect(this.air).connect(this.master);
    this.buses.music.connect(this.master);
    this.buses.effects.connect(this.master);
  }
  private muted = true;
  masterMute() {
    if (this.muted) return;
    this.muted = true;
    this.master.gain.cancelScheduledValues(0);
    this.master.gain.setValueAtTime(0, this.context.currentTime);
  }
  snapshot() {
    this.meter?.getFloatTimeDomainData(this.samples);
    return {
      state: this.context.state,
      live: this.active.size,
      master: this.master.gain.value,
      rms: Math.sqrt(
        this.samples.reduce((sum, v) => sum + v * v, 0) / this.samples.length,
      ),
    };
  }
  smooth(param: AudioParam, value: number, tau = 0.04) {
    param.setTargetAtTime(value, this.context.currentTime, tau);
  }
  listen(
    pos: Point,
    yaw: number,
    inside: boolean,
    levels: Levels,
    talking: boolean,
  ) {
    this.listener = pos;
    this.yaw = yaw;
    this.smooth(this.air.frequency, inside ? 850 : 16500, 0.12);
    if (levels.master) {
      this.muted = false;
      this.smooth(this.master.gain, levels.master, 0.012);
    } else this.masterMute();
    this.smooth(
      this.buses.environment.gain,
      levels.environment * (inside ? 0.45 : 1) * (talking ? 0.65 : 1),
    );
    this.smooth(this.buses.effects.gain, levels.effects);
    this.smooth(
      this.buses.music.gain,
      levels.music * (talking ? 0.25 : 1),
      0.25,
    );
  }
  private space(p?: Point, range = 6) {
    if (!p) return { pan: 0, gain: 1 };
    const x = p.x - this.listener.x,
      z = p.z - this.listener.z,
      d = Math.hypot(x, p.y - this.listener.y, z);
    return {
      pan:
        (0.9 * (x * Math.cos(this.yaw) + z * Math.sin(this.yaw))) /
        Math.max(1, d),
      gain: 1 / (1 + (d / range) ** 2),
    };
  }
  private source(hz: number, noise: boolean) {
    const c = this.context;
    if (!noise) {
      const node = c.createOscillator();
      node.type = "triangle";
      node.frequency.value = hz;
      return { node, out: node, freq: node.frequency };
    }
    const node = c.createBufferSource(),
      filter = c.createBiquadFilter();
    node.buffer = this.noise;
    node.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = hz;
    node.connect(filter);
    return { node, out: filter, freq: filter.frequency };
  }
  // Allocate one persistent path per continuous bed. Never respawn on approach.
  bed(bus: Bus, hz: number, noise = false) {
    const c = this.context,
      s = this.source(hz, noise),
      amp = c.createGain(),
      pan = c.createStereoPanner();
    amp.gain.value = 0;
    s.out.connect(amp).connect(pan).connect(this.buses[bus]);
    s.node.start();
    return (
      volume: number,
      p?: Point,
      range?: number,
      pitch = hz,
      tau = 0.1,
    ) => {
      const spatial = this.space(p, range);
      this.smooth(amp.gain, volume * spatial.gain, tau);
      this.smooth(pan.pan, spatial.pan);
      this.smooth(s.freq, pitch);
      return amp.gain.value;
    };
  }
  play(
    p: Point,
    from: number,
    to: number,
    length: number,
    level: number,
    noise = false,
    bus: Bus = "effects",
  ) {
    const { gain, pan } = this.space(p, bus === "environment" ? 16 : 6);
    if (this.active.size >= 24 || gain * level < 0.0005) return;
    const c = this.context,
      s = this.source(from, noise),
      amp = c.createGain(),
      side = c.createStereoPanner(),
      t = c.currentTime;
    side.pan.value = pan;
    s.freq.exponentialRampToValueAtTime(to, t + length);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level * gain, t + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.00001, t + length);
    s.out.connect(amp).connect(side).connect(this.buses[bus]);
    this.active.add(s.node);
    s.node.onended = () => {
      this.active.delete(s.node);
      s.node.disconnect();
      s.out.disconnect();
      amp.disconnect();
      side.disconnect();
    };
    s.node.start(t);
    s.node.stop(t + length);
  }
}
