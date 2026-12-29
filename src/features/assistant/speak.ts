/**
 * Reads an answer aloud, always in Spanish: with the device's own voice when it has a Spanish one
 * (instant and free), and otherwise with bria's, made by the server. Never with an English voice.
 */

const hasVoices = () => typeof window !== "undefined" && "speechSynthesis" in window;
/** Chrome loads its voices a moment after the page: asking too soon finds none. */
const VOICES_WAIT_MS = 700;
const LIKED = ["es-pe", "es-419", "es-mx", "es-us", "es-co", "es-ar"];

/** Each new answer, or silence, cancels whatever was being prepared or said before. */
let turn = 0;
let context: AudioContext | null = null;
let playing: AudioBufferSourceNode | null = null;
/** bria repeats itself («Abro Ventas.»): what was already read is not made again. */
const made = new Map<string, AudioBuffer>();

/** «S/ 1,250.50» is read «1250 soles con 50». */
export function spoken(text: string): string {
  return text
    .replace(/S\/ ([\d,]+)\.(\d{2})/g, (_, whole: string, cents: string) => {
      const n = whole.replace(/,/g, "");
      return `${n} ${n === "1" ? "sol" : "soles"}${cents === "00" ? "" : ` con ${Number(cents)}`}`;
    })
    .replace(/[«»]/g, "");
}

function spanishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((v) => /^es\b/i.test(v.lang.replace("_", "-")));
  const lang = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  return LIKED.map((l) => voices.find((v) => lang(v) === l)).find(Boolean) ?? voices[0] ?? null;
}

async function findVoice(): Promise<SpeechSynthesisVoice | null> {
  if (!hasVoices()) return null;
  if (!window.speechSynthesis.getVoices().length) {
    await new Promise<void>((done) => {
      window.speechSynthesis.addEventListener("voiceschanged", () => done(), { once: true });
      window.setTimeout(done, VOICES_WAIT_MS);
    });
  }
  return spanishVoice();
}

export function hush() {
  turn += 1;
  if (hasVoices()) window.speechSynthesis.cancel();
  playing?.stop();
  playing = null;
}

/** Phones only let a page make a sound after a tap: this is called from that tap. */
export function allowSpeech() {
  hush();
  if (hasVoices()) {
    window.speechSynthesis.getVoices(); // starts loading them
    const silent = new SpeechSynthesisUtterance(" ");
    silent.volume = 0;
    window.speechSynthesis.speak(silent);
  }
  if (typeof AudioContext !== "undefined") {
    context ??= new AudioContext();
    void context.resume();
  }
}

/** `make` brings bria's own voice from the server. Without any Spanish voice it stays quiet. */
export async function speak(text: string, make: (text: string) => Promise<ArrayBuffer>, onStart: () => void, onEnd: () => void) {
  hush();
  const mine = turn;
  const said = spoken(text);
  const voice = await findVoice();
  if (mine !== turn) return;
  if (voice) {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(said);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 1.05;
    utterance.onstart = () => mine === turn && onStart();
    utterance.onend = utterance.onerror = () => mine === turn && onEnd();
    window.speechSynthesis.speak(utterance);
    return;
  }
  try {
    if (!context) return;
    const sound = made.get(said) ?? (await context.decodeAudioData(await make(said)));
    if (made.size > 30) made.clear();
    made.set(said, sound);
    if (mine !== turn) return;
    playing = context.createBufferSource();
    playing.buffer = sound;
    playing.connect(context.destination);
    playing.onended = () => mine === turn && onEnd();
    playing.start();
    onStart();
  } catch {
    /* the answer is on the screen */
  }
}
