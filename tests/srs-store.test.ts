import { beforeAll, describe, expect, it } from "vitest";
import { grade, initSrs, isDue, strength, recall } from "../src/lib/srs";
import { KEY, load, migrateLegacy, sanitize } from "../src/lib/store";
import { slowRate } from "../src/lib/audio";

beforeAll(initSrs);

describe("srs", () => {
  const t0 = new Date("2026-01-01T00:00:00Z");
  const days = (n: number) => new Date(t0.getTime() + n * 864e5);

  it("schedules a correct answer into the future and a miss soon", () => {
    const good = grade(undefined, true, t0);
    const miss = grade(undefined, false, t0);
    expect(Date.parse(good.dueAt)).toBeGreaterThan(Date.parse(miss.dueAt));
    expect(isDue(good, t0)).toBe(false);
  });

  it("grows strength with repeated success and fades it once overdue", () => {
    let c = grade(undefined, true, t0);
    const s1 = strength(c, t0);
    let t = t0;
    for (let i = 0; i < 4; i++) {
      t = new Date(c.dueAt);
      c = grade(c, true, t);
    }
    const s5 = strength(c, t);
    expect(s5).toBeGreaterThan(s1);
    expect(strength(c, days(2000))).toBe(s5 - 1);
    expect(recall(c, days(2000))).toBeLessThan(recall(c, t));
  });

  it("round-trips through JSON", () => {
    const c = JSON.parse(JSON.stringify(grade(undefined, true, t0)));
    expect(() => grade(c, true, days(5))).not.toThrow();
  });
});

describe("store", () => {
  it("drops unknown or malformed fields", () => {
    const s = sanitize({ unit: 99, rate: 9, mode: "nope", cards: { bogus: {}, hello: { dueAt: 5 } }, seen: { hello: "x", nope: "y" } });
    expect(s.unit).toBe(8);
    expect(s.rate).toBe(1.2);
    expect(s.mode).toBe("learn");
    expect(s.cards).toEqual({});
    expect(s.seen).toEqual({ hello: "x" });
  });

  it("migrates progress from the original single-file app", () => {
    const now = new Date("2026-12-01T00:00:00Z");
    const s = migrateLegacy({ unit: 2, mode: "listen", rate: 0.7, prog: { "0-0": 3, "0-1": 0, "2-2": 5, "9-9": 4 }, right: 12, tries: 20 }, now);
    expect(s.unit).toBe(2);
    expect(s.mode).toBe("listen");
    expect(s.lifetime).toEqual({ right: 12, tries: 20 });
    expect(Object.keys(s.seen).sort()).toEqual(["for-here", "hello", "thank-you"]);
    expect(Object.keys(s.cards).sort()).toEqual(["for-here", "hello"]);
    expect(isDue(s.cards.hello, now)).toBe(true);
    expect(strength(s.cards["for-here"], new Date(now.getTime() - 1))).toBeGreaterThan(0);
  });

  it("loads legacy storage once and saves it under the new key", () => {
    const mem = new Map<string, string>([["kbe", JSON.stringify({ prog: { "0-0": 2 } })]]);
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) } as Storage;
    const s = load(storage);
    expect(s.seen.hello).toBeTruthy();
    expect(mem.has(KEY)).toBe(true);
  });
});

describe("audio", () => {
  it("keeps Slow slower than Play at every speed", () => {
    for (let r = 0.5; r <= 1.2; r += 0.05) expect(slowRate(r)).toBeLessThan(r);
    expect(slowRate(0.5)).toBe(0.4);
  });
});
