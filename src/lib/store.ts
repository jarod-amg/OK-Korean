/** App state and its persistence in localStorage. */
import { LEGACY_ORDER, BY_ID, REVIEW } from "../data/phrases";
import { cardFromLegacyLevel, type StoredCard } from "./srs";

export type Mode = "learn" | "listen" | "speak";

export interface Settings {
  rate: number;
  voice: string;
  rom: boolean;
  han: boolean;
  autoplay: boolean;
  free: boolean;
}

export interface State extends Settings {
  v: 2;
  unit: number;
  idx: number;
  mode: Mode;
  /** FSRS card per phrase id, once graded. */
  cards: Record<string, StoredCard>;
  /** Phrases the learner has played at least once (id -> ISO time). */
  seen: Record<string, string>;
  lifetime: { right: number; tries: number };
}

export const KEY = "ok-korean";
const LEGACY_KEY = "kbe";

export const defaults = (): State => ({
  v: 2,
  unit: 0,
  idx: 0,
  mode: "learn",
  rate: 0.85,
  voice: "",
  rom: true,
  han: true,
  autoplay: true,
  free: false,
  cards: {},
  seen: {},
  lifetime: { right: 0, tries: 0 },
});

const MODES: Mode[] = ["learn", "listen", "speak"];

/** Keep only known, well-typed fields so bad storage can't break the app. */
export function sanitize(raw: unknown): State {
  const d = defaults();
  if (!raw || typeof raw !== "object") return d;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown, lo: number, hi: number, f: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : f;
  const bool = (v: unknown, f: boolean) => (typeof v === "boolean" ? v : f);
  const cards: Record<string, StoredCard> = {};
  if (r.cards && typeof r.cards === "object")
    for (const [id, c] of Object.entries(r.cards as Record<string, StoredCard>))
      if (BY_ID.has(id) && c && typeof c.dueAt === "string") cards[id] = c;
  const seen: Record<string, string> = {};
  if (r.seen && typeof r.seen === "object")
    for (const [id, t] of Object.entries(r.seen as Record<string, string>)) if (BY_ID.has(id) && typeof t === "string") seen[id] = t;
  const lt = (r.lifetime ?? {}) as Record<string, unknown>;
  return {
    v: 2,
    unit: Math.round(num(r.unit, 0, REVIEW, 0)),
    idx: Math.round(num(r.idx, 0, 999, 0)),
    mode: MODES.includes(r.mode as Mode) ? (r.mode as Mode) : "learn",
    rate: num(r.rate, 0.5, 1.2, d.rate),
    voice: typeof r.voice === "string" ? r.voice : "",
    rom: bool(r.rom, d.rom),
    han: bool(r.han, d.han),
    autoplay: bool(r.autoplay, d.autoplay),
    free: bool(r.free, d.free),
    cards,
    seen,
    lifetime: { right: Math.round(num(lt.right, 0, 1e9, 0)), tries: Math.round(num(lt.tries, 0, 1e9, 0)) },
  };
}

/** Convert progress saved by the original single-file app ("kbe"). */
export function migrateLegacy(old: Record<string, unknown>, now = new Date()): State {
  const s = sanitize({ ...old, v: 2, cards: {}, seen: {}, lifetime: { right: old.right, tries: old.tries } });
  const prog = (old.prog ?? {}) as Record<string, number>;
  for (const [key, level] of Object.entries(prog)) {
    const [ui, pi] = key.split("-").map(Number);
    const id = LEGACY_ORDER[ui]?.[pi];
    if (!id || typeof level !== "number") continue;
    s.seen[id] = now.toISOString();
    const card = cardFromLegacyLevel(level, now);
    if (card) s.cards[id] = card;
  }
  return s;
}

export function load(storage: Storage = localStorage): State {
  try {
    const cur = storage.getItem(KEY);
    if (cur) return sanitize(JSON.parse(cur));
    const old = storage.getItem(LEGACY_KEY);
    if (old) {
      const s = migrateLegacy(JSON.parse(old));
      storage.setItem(KEY, JSON.stringify(s));
      return s;
    }
  } catch {
    /* fall through to defaults */
  }
  return defaults();
}

export function save(s: State, storage: Storage = localStorage): void {
  try {
    storage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage full or blocked: keep going in memory */
  }
}
