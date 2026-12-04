/**
 * Audio: recorded clips first, the device's speech engine as a fallback.
 *
 * Recorded clips live in public/audio and are listed in
 * public/audio/manifest.json (built by scripts/audio-manifest.mjs):
 *   <id>.mp3       normal speed
 *   <id>.slow.mp3  slow, natural speech (optional; otherwise the normal clip is slowed)
 *   <id>.en.mp3    English drill cue (optional; otherwise the device's English voice)
 * Clips play as ordinary media, so they keep going when a phone locks.
 */

export type Variant = "n" | "s" | "e";
export type Manifest = Record<string, Variant[]>;
export type VoiceStatus = "checking" | "ok" | "no-engine" | "no-voices" | "no-korean";

/** Slow is a share of the chosen speed, so it is always slower than Play. */
export const slowRate = (rate: number) => Math.max(0.4, Math.round(rate * 0.65 * 100) / 100);

const BASE = import.meta.env.BASE_URL + "audio/";

let manifest: Manifest = {};
let voices: SpeechSynthesisVoice[] = [];
let status: VoiceStatus = "checking";
let token = 0;
const el = typeof Audio !== "undefined" ? new Audio() : null;
/** Chrome can garbage-collect an utterance mid-phrase and never fire `end`; holding it prevents that. */
const live = new Set<SpeechSynthesisUtterance>();
const syn: SpeechSynthesis | null = typeof speechSynthesis !== "undefined" ? speechSynthesis : null;

type Listener = () => void;
const listeners = { voices: new Set<Listener>(), speaking: new Set<(on: boolean) => void>() };
export const onVoices = (f: Listener) => listeners.voices.add(f);
export const onSpeaking = (f: (on: boolean) => void) => listeners.speaking.add(f);
const speaking = (on: boolean) => listeners.speaking.forEach((f) => f(on));

export const koreanVoices = () => voices.filter((v) => /^ko/i.test(v.lang));
export const voiceStatus = () => status;
export const hasClip = (id: string, v: Variant = "n") => !!manifest[id]?.includes(v);
export const clipCount = () => Object.keys(manifest).length;

export async function initAudio(): Promise<void> {
  try {
    const r = await fetch(BASE + "manifest.json", { cache: "no-cache" });
    if (r.ok) manifest = (await r.json()) as Manifest;
  } catch {
    /* offline with no cache yet: speech engine only */
  }
  if (el) el.preload = "auto";
  if (!syn) {
    status = "no-engine";
    listeners.voices.forEach((f) => f());
    return;
  }
  const load = () => {
    voices = syn.getVoices();
    if (voices.length) status = koreanVoices().length ? "ok" : "no-korean";
    listeners.voices.forEach((f) => f());
  };
  load();
  syn.addEventListener?.("voiceschanged", load);
  // Some browsers never fire voiceschanged when there are no voices at all.
  setTimeout(() => {
    if (status === "checking") {
      status = "no-voices";
      listeners.voices.forEach((f) => f());
    }
  }, 2000);
}

export interface PlayOpts {
  rate: number;
  voice?: string;
  slow?: boolean;
  /** Called once sound actually starts. */
  onStart?: () => void;
}

/** Result of a play request: finished normally, was interrupted, or could not play. */
export type PlayResult = "done" | "stopped" | "failed";

/** Stop whatever is playing. Any pending play() resolves "stopped". */
export function stop(): void {
  token++;
  if (el && !el.paused) el.pause();
  // Cancelling an idle engine can swallow the next utterance in some Safari/Chrome versions.
  if (syn && (syn.speaking || syn.pending)) syn.cancel();
  speaking(false);
}

export function wait(ms: number): Promise<boolean> {
  const t = token;
  return new Promise((res) => setTimeout(() => res(t === token), ms));
}

/** Play a phrase: its recording if there is one, else the speech engine. */
export function playPhrase(id: string, ko: string, o: PlayOpts): Promise<PlayResult> {
  stop();
  if (o.slow && hasClip(id, "s")) return playClip(`${id}.slow.mp3`, o.rate, o.onStart);
  if (hasClip(id, "n")) return playClip(`${id}.mp3`, o.slow ? slowRate(o.rate) : o.rate, o.onStart);
  return speak(ko, "ko-KR", o.slow ? slowRate(o.rate) : o.rate, o.voice, o.onStart);
}

/** Play loose Korean text (a single tapped word): always the speech engine. */
export function playText(ko: string, o: PlayOpts): Promise<PlayResult> {
  stop();
  return speak(ko, "ko-KR", o.slow ? slowRate(o.rate) : o.rate, o.voice, o.onStart);
}

/** The English cue for the drill. */
export function playCue(id: string, en: string): Promise<PlayResult> {
  stop();
  if (hasClip(id, "e")) return playClip(`${id}.en.mp3`, 1);
  return speak(en, "en-US", 1);
}

function playClip(file: string, rate: number, onStart?: () => void): Promise<PlayResult> {
  const t = token;
  return new Promise((res) => {
    if (!el) return res("failed");
    const end = (r: PlayResult) => {
      el.onended = el.onerror = el.onplaying = el.onpause = null;
      speaking(false);
      res(t === token ? r : "stopped");
    };
    el.src = BASE + file;
    el.preservesPitch = true;
    el.defaultPlaybackRate = el.playbackRate = rate;
    el.onplaying = () => {
      speaking(true);
      onStart?.();
    };
    el.onended = () => end("done");
    el.onerror = () => end("failed");
    el.onpause = () => {
      if (t !== token) end("stopped");
    };
    el.play().catch(() => end("failed"));
    setMediaSession(file);
  });
}

function speak(text: string, lang: string, rate: number, voiceName?: string, onStart?: () => void): Promise<PlayResult> {
  const t = token;
  return new Promise((res) => {
    if (!syn || status === "no-voices" || status === "no-engine") return res("failed");
    const ko = lang.startsWith("ko");
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = rate;
    const kv = koreanVoices();
    const v = ko
      ? kv.find((x) => x.name === voiceName) ?? kv[0]
      : voices.find((x) => /^en[-_]US/i.test(x.lang)) ?? voices.find((x) => /^en/i.test(x.lang));
    if (v) u.voice = v;
    let started = false;
    // Backstop in case the engine never reports the end of speech.
    const guard = setTimeout(() => finish(started ? "done" : "failed"), Math.max(4000, (text.length * 400) / rate));
    function finish(r: PlayResult) {
      clearTimeout(guard);
      live.delete(u);
      if (ko) speaking(false);
      res(t === token ? r : "stopped");
    }
    u.onstart = () => {
      started = true;
      if (ko) speaking(true);
      onStart?.();
    };
    u.onend = () => finish("done");
    u.onerror = (e) => finish(e.error === "interrupted" || e.error === "canceled" ? "stopped" : "failed");
    live.add(u);
    // A short gap after a cancel avoids the new utterance being dropped.
    setTimeout(() => {
      if (t === token) syn.speak(u);
      else finish("stopped");
    }, 30);
  });
}

function setMediaSession(file: string) {
  if (!("mediaSession" in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: file.replace(/\..*$/, "").replace(/-/g, " "), artist: "OK Korean" });
  } catch {
    /* not supported */
  }
}

/** True when every phrase has a normal-speed recording. */
export const fullyRecorded = (ids: string[]) => ids.length > 0 && ids.every((id) => hasClip(id, "n"));

/** Test hook. */
export const _setManifest = (m: Manifest) => (manifest = m);
