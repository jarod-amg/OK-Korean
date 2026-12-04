import { describe, expect, it } from "vitest";
import { ALL, UNITS, LEGACY_ORDER, alternatives } from "../src/data/phrases";

describe("course content", () => {
  it("has unique, file-safe ids", () => {
    const ids = ALL.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("keeps the original 8 units and 69 phrases in order, for progress migration", () => {
    expect(UNITS.length).toBe(8);
    expect(ALL.length).toBe(69);
    expect(LEGACY_ORDER.map((u) => u.length)).toEqual([9, 9, 8, 9, 9, 9, 8, 8]);
  });

  it("gives every phrase Korean, romanization and English", () => {
    for (const p of ALL) {
      expect(p.ko).toMatch(/[가-힣]/);
      expect(p.rom.length).toBeGreaterThan(0);
      expect(p.en.length).toBeGreaterThan(0);
    }
  });

  it("has distinct English meanings, so a quiz never has two right answers by wording", () => {
    const en = ALL.map((p) => p.en);
    expect(new Set(en).size).toBe(en.length);
  });

  it("puts every near-synonym group together with at least two members and a specific cue", () => {
    const groups = new Map<string, number>();
    for (const p of ALL) if (p.group) groups.set(p.group, (groups.get(p.group) ?? 0) + 1);
    for (const [, n] of groups) expect(n).toBeGreaterThanOrEqual(2);
    const thanks = ALL.find((p) => p.ko === "감사합니다")!;
    expect(alternatives(thanks).map((p) => p.ko)).toEqual(["고마워요"]);
  });

  it("has sounds-like hints for the tensed-consonant phrases flagged in QA", () => {
    for (const ko of ["지금 몇 시예요?", "몇 개요?", "이걸로 할게요"]) expect(ALL.find((p) => p.ko === ko)?.sounds).toBeTruthy();
  });
});
