import type { Game } from "./game";

// Only use voices the browser explicitly identifies as on-device. Dialogue
// lifetime always follows the simulation, regardless of speech availability.
export function voices(game: Game, volume: () => number) {
  const speech = document.getElementById("speech")!;
  const page = document.getElementById("page")!;
  const voice = document.querySelector<HTMLInputElement>("#voice")!;
  if (!game.valley) {
    document
      .querySelectorAll<HTMLElement>(".valley")
      .forEach((el) => (el.hidden = true));
    return () => {};
  }
  const synth = window.speechSynthesis;
  let local: SpeechSynthesisVoice[] = [];
  function refresh() {
    local = synth
      .getVoices()
      .filter((v) => v.localService && /^en(-|_)/i.test(v.lang));
    document.getElementById("voice-label")!.hidden = !local.length;
  }
  if (synth) {
    refresh();
    synth.addEventListener("voiceschanged", refresh);
  }
  let previous = 0;
  let speaking = false;
  const cancel = () => {
    if (speaking) synth.cancel();
    speaking = false;
  };
  window.addEventListener("blur", cancel);
  window.addEventListener("pagehide", cancel);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) cancel();
  });
  return (paused: boolean) => {
    const c = game.conversation!;
    page.hidden = !game.reading;
    const id = c.speaker ? c.until : 0;
    if (
      speaking &&
      (id !== previous || paused || !voice.checked || !volume())
    ) {
      cancel();
    }
    if (id === previous) return;
    previous = id;
    speech.hidden = !id;
    speech.querySelector("strong")!.textContent = c.speaker ?? "";
    speech.querySelector("span")!.textContent = c.text;
    if (!c.speaker || !voice.checked || !volume() || !local.length || paused)
      return;
    const utterance = new SpeechSynthesisUtterance(c.text);
    const index = { Mara: 0, Ivo: 1, Esme: 2 }[c.speaker];
    // Voice order can include novelty sound effects. Prefer ordinary
    // system narrators and fall back to the device default for English.
    const preferred = [
      /^(Moira|Karen|Microsoft Zira)/i,
      /^(Daniel|Rishi|Microsoft David)/i,
      /^(Samantha|Tessa|Microsoft Aria)/i,
    ];
    utterance.voice =
      local.find((v) => preferred[index].test(v.name)) ??
      local.find((v) => v.default) ??
      local[0];
    utterance.lang = utterance.voice.lang;
    utterance.pitch = [1, 0.83, 1.09][index];
    // Keep the short lines within the simulation’s five-second caption.
    utterance.rate = [1.16, 1.07, 1.12][index];
    utterance.volume = volume();
    synth.speak(utterance);
    speaking = true;
  };
}
