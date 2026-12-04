import { beforeAll, describe, expect, it } from "vitest";
import { ALL, REVIEW, type Phrase } from "../src/data/phrases";
import { pickNext, quizOptions, reviewPool, shuffle } from "../src/lib/deck";
import { grade, initSrs } from "../src/lib/srs";

beforeAll(initSrs);

const seeded = (s = 42) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const unit = (u: number) => ALL.filter((p) => p.unit === u);

describe("pickNext", () => {
  it("never repeats either of the last two phrases in a 9-phrase unit (2,000 rounds)", () => {
    const rand = seeded();
    const recent: string[] = [];
    for (let i = 0; i < 2000; i++) {
      const p = pickNext(unit(0), recent, {}, rand)!;
      expect(recent.slice(-2)).not.toContain(p.id);
      recent.push(p.id);
    }
  });

  it("still alternates with a two-phrase pool", () => {
    const pool = unit(0).slice(0, 2);
    const recent: string[] = [];
    for (let i = 0; i < 20; i++) {
      const p = pickNext(pool, recent, {}, seeded(i))!;
      expect(p.id).not.toBe(recent.at(-1));
      recent.push(p.id);
    }
  });

  it("serves due phrases first", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const past = new Date("2026-01-01T00:00:00Z");
    const target = unit(1)[4];
    const cards = { [target.id]: { ...grade(undefined, false, past) } };
    expect(pickNext(unit(1), [], cards, seeded(), now)!.id).toBe(target.id);
  });
});

describe("quizOptions", () => {
  it("never offers two answers that could both be right (5,000 rounds over every phrase)", () => {
    const rand = seeded(9);
    for (let i = 0; i < 5000; i++) {
      const t = ALL[i % ALL.length];
      const pool = i % 2 ? unit(t.unit) : ALL;
      const o = quizOptions(t, pool, rand);
      expect(o).toHaveLength(4);
      expect(o).toContain(t);
      expect(new Set(o.map((x) => x.en)).size).toBe(4);
      const groups = o.filter((x) => x.group).map((x) => x.group);
      expect(new Set(groups).size).toBe(groups.length);
    }
  });

  it("fills from the whole course when a pool is small", () => {
    const pool: Phrase[] = [ALL[0]];
    expect(quizOptions(ALL[0], pool, seeded())).toHaveLength(4);
  });
});

describe("reviewPool", () => {
  it("is empty before anything is played", () => {
    expect(reviewPool({}, {}).phrases).toEqual([]);
  });

  it("lists due phrases first and reports the real count", () => {
    const now = new Date("2026-06-01T00:00:00Z");
    const old = new Date("2026-01-01T00:00:00Z");
    const ids = ALL.slice(0, 20).map((p) => p.id);
    const cards = Object.fromEntries(ids.map((id) => [id, grade(undefined, true, old)]));
    const r = reviewPool(cards, {}, now);
    expect(r.due).toBe(20);
    expect(r.phrases).toHaveLength(15);
  });

  it("falls back to the least-remembered seen phrases when nothing is due", () => {
    const seen = Object.fromEntries(ALL.slice(0, 5).map((p) => [p.id, "2026-01-01T00:00:00Z"]));
    const r = reviewPool({}, seen);
    expect(r.due).toBe(0);
    expect(r.phrases.map((p) => p.id).sort()).toEqual(ALL.slice(0, 5).map((p) => p.id).sort());
  });
});

it("shuffle keeps every element", () => {
  expect(shuffle([1, 2, 3, 4, 5], seeded()).sort()).toEqual([1, 2, 3, 4, 5]);
  expect(REVIEW).toBe(8);
});
