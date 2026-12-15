import { beforeEach, describe, expect, it } from "vitest";
import type { Exercise } from "../data";
import { clearDraft, DRAFT_MAX_AGE_MS, hasDraft, loadDraft, saveDraft } from "../draft";

const mem = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    raw: m,
  };
};
const ex = (id: string, sets = 3): Exercise =>
  ({ id, name: id, muscle: "quads", sets, reps: 8, unit: "ק״ג", step: 2.5, req: "gym", tip: "t" }) as Exercise;
const base = () => ({
  workoutId: "w1",
  startedAt: 1000,
  exercises: [ex("a"), ex("b")],
  exIndex: 1,
  setIndex: 1,
  log: [{ ex: 0, weight: 40, reps: 8 }],
  weights: [40, 20],
  reps: [8, 8],
  done: false,
});

describe("טיוטת אימון", () => {
  let s: ReturnType<typeof mem>;
  beforeEach(() => (s = mem()));

  it("שמירה וטעינה מחזירות את אותו מצב", () => {
    saveDraft(base(), 5000, s);
    const d = loadDraft("w1", 6000, s)!;
    expect(d.log).toEqual(base().log);
    expect(d.exIndex).toBe(1);
    expect(d.setIndex).toBe(1);
    expect(d.weights).toEqual([40, 20]);
    expect(d.exercises.map((e) => e.id)).toEqual(["a", "b"]);
  });

  it("טיוטה של אימון אחר לא נטענת, אבל לא נמחקת", () => {
    saveDraft(base(), 5000, s);
    expect(loadDraft("w2", 6000, s)).toBeNull();
    expect(loadDraft("w1", 6000, s)).not.toBeNull();
  });

  it("טיוטה ישנה נמחקת", () => {
    saveDraft(base(), 5000, s);
    expect(loadDraft("w1", 5000 + DRAFT_MAX_AGE_MS + 1, s)).toBeNull();
    expect(s.raw.size).toBe(0);
  });

  it("JSON שבור או מבנה לא תקין נמחקים בלי לקרוס", () => {
    s.setItem("e2e:draft", "{not json");
    expect(loadDraft("w1", 1, s)).toBeNull();
    expect(s.raw.size).toBe(0);
    saveDraft({ ...base(), exIndex: 7 }, 5000, s);
    expect(loadDraft("w1", 6000, s)).toBeNull();
    saveDraft({ ...base(), weights: [1] }, 5000, s);
    expect(loadDraft("w1", 6000, s)).toBeNull();
    saveDraft({ ...base(), log: [{ ex: 9, weight: 1, reps: 1 }] }, 5000, s);
    expect(loadDraft("w1", 6000, s)).toBeNull();
    saveDraft({ ...base(), setIndex: 3 }, 5000, s);
    expect(loadDraft("w1", 6000, s)).toBeNull();
  });

  it("שעון שקדם לעתיד הרחוק נדחה", () => {
    saveDraft(base(), 10_000_000, s);
    expect(loadDraft("w1", 1000, s)).toBeNull();
  });

  it("clearDraft מוחק", () => {
    saveDraft(base(), 5000, s);
    clearDraft(s);
    expect(loadDraft("w1", 6000, s)).toBeNull();
  });

  it("hasDraft: רק כשיש סטים שתועדו או שהאימון ממתין לדירוג", () => {
    saveDraft({ ...base(), log: [] }, 5000, s);
    expect(hasDraft("w1", 6000, s)).toBe(false);
    saveDraft({ ...base(), log: [], done: true }, 5000, s);
    expect(hasDraft("w1", 6000, s)).toBe(true);
    saveDraft(base(), 5000, s);
    expect(hasDraft("w1", 6000, s)).toBe(true);
  });

  it("אחסון חסום לא זורק שגיאה", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("full");
      },
      removeItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => saveDraft(base(), 1, broken)).not.toThrow();
    expect(loadDraft("w1", 1, broken)).toBeNull();
    expect(() => clearDraft(broken)).not.toThrow();
  });
});
