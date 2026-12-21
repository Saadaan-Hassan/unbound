import { Vector3 as V } from "three";
import type { Game } from "./game";
import type { Residents } from "./residents";
import { vec } from "./physics";

type Person = Residents["people"][number];
type Name = "Mara" | "Ivo" | "Esme";
const lines = {
  mill: "Forty-two kilos on the plate. Then pull the lever on the deck outside.",
  millAgain:
    "Two iron weights would do it. Or find a way to make the basket heavier.",
  ready:
    "There's the click. The lift is ready. Try the lever outside the east wall.",
  lookout: "You made it up! Did you see where my compass points?",
  dry: "Feel that dust? Check the grate by the shed. The beds are thirsty.",
  garden: "Set the fruit basket on my bench, please. Bruises show by morning.",
  water:
    "Listen. Water under the roots again. I'll leave the soil alone today.",
  delivery:
    "Fruit on the bench! Thank you. I'll keep the seeds from this batch.",
  path: "Something's in my path. I'll try the other side.",
  sky: "At dawn I counted three shadows in the tower. Nothing touched the floor.",
  skyAgain:
    "There's a field book under the cliff, east of the railings. Look for the sketch.",
  journal:
    "You found my sketch! The dotted line is where the stones ought to fall.",
  stones: "You saw them too? Three stones, hanging as still as stars.",
  MaraWeight: "The weight shifted. I saw it, and the pulley never turned.",
  IvoWeight: "Easy there. A heavy load will press the life out of this soil.",
  EsmeWeight: "For a moment, those two shared a single shadow.",
};
type Line = keyof typeof lines;
const greetings: Record<Name, [Line, Line]> = {
  Mara: ["mill", "millAgain"],
  Ivo: ["dry", "garden"],
  Esme: ["sky", "skyAgain"],
};
const surprise: Record<Name, Line> = {
  Mara: "MaraWeight",
  Ivo: "IvoWeight",
  Esme: "EsmeWeight",
};

export class Conversation {
  focus?: Name;
  speaker?: Name;
  line?: Line;
  until = 0;
  prompt = "";
  sawStones = false;
  private visits = { Mara: 0, Ivo: 0, Esme: 0 };
  private nextTalk = 0;
  private followUp(): [string, Line] | undefined {
    if (this.line === "sky") return ["Where was that?", "skyAgain"];
    if (this.line === "mill") return ["What could I use?", "millAgain"];
    if (this.line === "dry" || this.line === "water")
      return ["How can I help?", "garden"];
  }
  private nextReaction = 0;
  private heard = new Set<Line>();
  private previousReceiver?: string;
  private witnessed = new Set<Name>();

  constructor(
    private g: Game,
    private residents: Residents,
  ) {}
  get text() {
    return this.line ? lines[this.line] : "";
  }
  snapshot() {
    return {
      focus: this.focus,
      speaker: this.speaker,
      line: this.line,
      text: this.text,
      sawStones: this.sawStones,
      heard: [...this.heard],
      prompt: this.prompt,
    };
  }
  private clear() {
    this.speaker = undefined;
    this.line = undefined;
  }
  private say(name: Name, line: Line) {
    this.line = line;
    this.speaker = name;
    this.heard.add(line);
    this.witnessed.delete(name);
    this.until = this.g.tick + 300;
    this.nextTalk = this.g.tick + 60;
    this.nextReaction = this.g.tick + 420;
  }
  private topic(p: Person): Line | undefined {
    const { mill, orchard, valley } = this.g;
    if (p.name === "Mara") {
      if (mill?.discovered) return "lookout";
      if (mill?.plate.active) return "ready";
    }
    if (p.name === "Ivo") {
      if (orchard?.delivered && !this.heard.has("delivery")) return "delivery";
      if (orchard?.water && !this.heard.has("water")) return "water";
      if (p.blocked) return "path";
    }
    if (p.name === "Esme") {
      if (this.sawStones) return "stones";
      if (valley?.journal) return "journal";
    }
    if (this.witnessed.has(p.name)) return surprise[p.name];
  }
  private reply(p: Person): Line {
    const topic = this.topic(p);
    if (topic) return topic;
    if (p.name === "Ivo" && this.g.orchard?.water)
      return this.visits.Ivo++ % 2 ? "water" : "garden";
    return greetings[p.name][this.visits[p.name]++ % 2];
  }
  // A precise head aim takes precedence over the wide assist cone on doors
  // and switches. Looking down past the speaker still operates the controls.
  aimedAtFace(look: V) {
    const eye = this.g.eye;
    return this.residents.people.some((p) => {
      const offset = p.position
        .clone()
        .add(new V(0, 1.42, 0))
        .sub(eye);
      const range = offset.length();
      return (
        range < 3.1 &&
        look.dot(offset) > 0.995 * range &&
        !this.g.ray(eye, offset, 0.98)
      );
    });
  }
  update(look: V, available: boolean, use: boolean) {
    const { g, residents } = this,
      eye = g.eye;
    const visible = (point: V) => !g.ray(eye, point.clone().sub(eye), 0.98);
    const rocks = g.valley!.rocks;
    if (!this.sawStones && g.valley!.lab && eye.z < -39 && g.tick % 6 === 0) {
      this.sawStones = rocks.some(({ body }) => {
        const to = vec(body.translation()).sub(eye);
        return (
          to.length() < 6 &&
          body.translation().y > 7.8 &&
          look.dot(to) > 0.77 * to.length() &&
          g.ray(eye, to, 1)?.collider.parent() === body
        );
      });
    }
    const receiver = g.weight.receiver;
    const changed = receiver && receiver.id !== this.previousReceiver;
    this.previousReceiver = receiver?.id;
    if (
      g.tick >= this.until ||
      (this.line === "ready" && !g.mill?.plate.active) ||
      ((this.line === "mill" || this.line === "millAgain") &&
        g.mill?.plate.active) ||
      (this.line === "water" && !g.orchard?.water) ||
      (this.line === "dry" && g.orchard?.water) ||
      (this.line === "lookout" && !g.mill?.discovered)
    )
      this.clear();
    this.focus = undefined;
    this.prompt = "";
    let score = 0.69,
      close: Person | undefined,
      reaction: Person | undefined;
    for (const p of residents.people) {
      const head = p.position.clone().add(new V(0, 1.42, 0));
      const to = head.clone().sub(eye),
        range = to.length();
      if (this.speaker === p.name && (range > 4.6 || !visible(head)))
        this.clear();
      if (changed) {
        const ray = vec(receiver.body.translation()).sub(head);
        if (
          ray.length() < 8 &&
          g.ray(head, ray, 1)?.collider.parent() === receiver.body
        )
          this.witnessed.add(p.name);
      }
      if (range > 4.4) continue;
      const alignment = look.dot(to) / Math.max(0.01, range);
      if (available && range < 3.1 && alignment > score && visible(head)) {
        close = p;
        this.focus = p.name;
        score = alignment;
      }
      if (!this.speaker && g.tick >= this.nextReaction) {
        const topic = this.topic(p);
        if (topic && !this.heard.has(topic) && visible(head)) reaction = p;
      }
    }
    let consumed = false;
    if (available) {
      const lever = residents.lever.clone().sub(eye);
      if (
        lever.length() < 2.45 &&
        look.dot(lever) > score * lever.length() &&
        visible(residents.lever)
      ) {
        this.focus = undefined;
        this.prompt = "E  Try the governor lever";
        if (use) {
          residents.pullLever();
          consumed = true;
        }
      } else if (close) {
        const follow =
          this.speaker === close.name ? this.followUp() : undefined;
        if (g.tick >= this.nextTalk) {
          if (!this.speaker) this.prompt = "E  Talk to " + close.name;
          else if (follow) this.prompt = "E  " + follow[0];
        }
        if (use) {
          if (!this.speaker && g.tick >= this.nextTalk)
            this.say(close.name, this.reply(close));
          else if (follow && g.tick >= this.nextTalk)
            this.say(close.name, follow[1]);
          consumed = true;
        }
      }
    }
    if (!this.speaker && reaction)
      this.say(reaction.name, this.topic(reaction)!);
    residents.update(this.speaker);
    return consumed;
  }
}
