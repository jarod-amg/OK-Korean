/** Choosing which phrases to practise and which answers to offer. */
import { ALL, REVIEW, type Phrase } from "../data/phrases";
import { isDue, recall, strength, type StoredCard } from "./srs";

export type Cards = Record<string, StoredCard>;
export type Rand = () => number;

export const REVIEW_SIZE = 15;

export function shuffle<T>(a: readonly T[], rand: Rand = Math.random): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/**
 * The Review stop: phrases that are due, oldest due first. When nothing is
 * due, the least-remembered phrases you have met, up to REVIEW_SIZE.
 */
export function reviewPool(cards: Cards, seen: Record<string, string>, now = new Date()): { phrases: Phrase[]; due: number } {
  const met = ALL.filter((p) => p.id in seen || p.id in cards);
  const due = met
    .filter((p) => isDue(cards[p.id], now))
    .sort((a, b) => Date.parse(cards[a.id].dueAt) - Date.parse(cards[b.id].dueAt));
  if (due.length) return { phrases: due.slice(0, REVIEW_SIZE), due: due.length };
  const weakest = met
    .slice()
    .sort((a, b) => recall(cards[a.id], now) - recall(cards[b.id], now))
    .slice(0, REVIEW_SIZE);
  return { phrases: weakest, due: 0 };
}

export function unitPool(unit: number, cards: Cards, seen: Record<string, string>, now = new Date()): Phrase[] {
  return unit < REVIEW ? ALL.filter((p) => p.unit === unit) : reviewPool(cards, seen, now).phrases;
}

/**
 * Next phrase to quiz. Never one of the last `avoid` phrases (when the pool
 * allows it). Due phrases come first; otherwise weaker phrases are more likely.
 */
export function pickNext(pool: Phrase[], recent: string[], cards: Cards, rand: Rand = Math.random, now = new Date()): Phrase | null {
  if (!pool.length) return null;
  const avoid = Math.min(2, pool.length - 1);
  const block = new Set(recent.slice(-avoid));
  const open = pool.filter((p) => !block.has(p.id));
  const due = open.filter((p) => isDue(cards[p.id], now));
  if (due.length) return due[0];
  const w = open.map((p) => 6 - strength(cards[p.id], now));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < open.length; i++) {
    r -= w[i];
    if (r <= 0) return open[i];
  }
  return open[open.length - 1];
}

const clash = (a: Phrase, b: Phrase) => a.id === b.id || a.en === b.en || (!!a.group && a.group === b.group);

/**
 * Four answer choices for the Listen quiz: the target plus three that can't
 * also be right. Distractors come from the same unit first, then the course.
 */
export function quizOptions(target: Phrase, pool: Phrase[], rand: Rand = Math.random, n = 4): Phrase[] {
  const picked: Phrase[] = [target];
  const take = (from: Phrase[]) => {
    for (const p of shuffle(from, rand)) {
      if (picked.length >= n) return;
      if (!picked.some((q) => clash(p, q))) picked.push(p);
    }
  };
  take(pool);
  take(ALL);
  return shuffle(picked, rand);
}
