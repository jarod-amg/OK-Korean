/**
 * Spaced repetition on top of ts-fsrs (FSRS-7).
 * A phrase gets a card the first time it is graded in the Listen quiz or
 * Speak drill. Cards are stored as plain JSON (dates as ISO strings).
 */
import { DefaultScheduler, Rating, type DefaultSchedulerCard } from "ts-fsrs";

type Scheduler = Awaited<ReturnType<typeof DefaultScheduler>>;
export type Card = DefaultSchedulerCard;
/** A card as saved in localStorage. */
export type StoredCard = Omit<Card, "dueAt" | "lastReviewAt"> & { dueAt: string; lastReviewAt: string | null };

let scheduler: Scheduler | null = null;

export async function initSrs(): Promise<void> {
  scheduler ??= await DefaultScheduler({ desiredRetention: 0.9, enableFuzz: true, maximumInterval: 365 });
}

const sched = (): Scheduler => {
  if (!scheduler) throw new Error("initSrs() has not finished");
  return scheduler;
};

export const toStored = (c: Card): StoredCard => ({
  ...c,
  dueAt: c.dueAt.toISOString(),
  lastReviewAt: c.lastReviewAt ? c.lastReviewAt.toISOString() : null,
});

export const fromStored = (s: StoredCard): Card =>
  ({ ...s, dueAt: new Date(s.dueAt), lastReviewAt: s.lastReviewAt ? new Date(s.lastReviewAt) : null }) as Card;

/** Record a review. correct=false is FSRS "Again", true is "Good". */
export function grade(stored: StoredCard | undefined, correct: boolean, now = new Date()): StoredCard {
  const s = sched();
  const card = stored ? fromStored(stored) : (s.newCard({ now }) as Card);
  return toStored(s.review({ card, grade: correct ? Rating.Good : Rating.Again, now }).card as Card);
}

export const isDue = (c: StoredCard | undefined, now = new Date()): boolean =>
  !!c && new Date(c.dueAt).getTime() <= now.getTime();

/** Estimated chance of recalling the phrase now, 0..1 (0 for never graded). */
export function recall(c: StoredCard | undefined, now = new Date()): number {
  if (!c || !c.lastReviewAt) return 0;
  const days = Math.max(0, (now.getTime() - new Date(c.lastReviewAt).getTime()) / 864e5);
  return sched().model.forgettingCurve(fromStored(c), days);
}

/** Stability thresholds (days) for the five strength bars. */
const STEPS = [1, 3, 7, 21, 60];

/**
 * Strength 0..5 for the bars. It grows with FSRS stability and drops a bar
 * once the phrase is overdue, so strength fades when you stop practising.
 */
export function strength(c: StoredCard | undefined, now = new Date()): number {
  if (!c || !c.lastReviewAt) return 0;
  if (c.lapses > 0 && c.stability < STEPS[0]) return 1;
  let n = STEPS.filter((d) => c.stability >= d).length;
  if (n === 0) n = 1;
  if (isDue(c, now)) n -= 1;
  return Math.max(0, n);
}

/**
 * Turn a 0..5 strength from the old app into a card, so earlier work counts.
 * Level 0 means "seen but never right": no card. Higher levels get a card
 * graded "Good" that many times, spaced by its own intervals.
 */
export function cardFromLegacyLevel(level: number, now = new Date()): StoredCard | undefined {
  if (level <= 0) return undefined;
  const s = sched();
  let card = s.newCard({ now: new Date(now.getTime() - 400 * 864e5) }) as Card;
  let t = card.dueAt;
  for (let i = 0; i < Math.min(level, 5); i++) {
    card = s.review({ card, grade: Rating.Good, now: t }).card as Card;
    t = card.dueAt.getTime() > now.getTime() ? now : card.dueAt;
  }
  // Due now so the migrated phrases surface in Review first.
  return { ...toStored(card), dueAt: now.toISOString() };
}
