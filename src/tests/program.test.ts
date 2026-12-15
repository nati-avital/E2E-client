import { describe, expect, it } from "vitest";
import { buildProgram, defaultPlanOptions, library, type PlanOptions } from "../data";

const opts = (o: Partial<PlanOptions> = {}): PlanOptions => ({ ...defaultPlanOptions, ...o });
const ALL = ["chest_mid", "chest_upper", "lats", "midback", "delt_front", "biceps", "triceps", "abs", "quads", "hamstrings", "glutes", "calves"];
const flat = (p: ReturnType<typeof buildProgram>) => p.workouts.flatMap((w) => w.exercises);
const rank = { none: 0, home: 1, gym: 2 } as const;

describe("buildProgram", () => {
  it("בלי שרירים נבחרים אין תוכנית", () => {
    const p = buildProgram([], 3, opts());
    expect(p.workouts).toEqual([]);
    expect(p.weeklyGoal).toBe(0);
  });

  it("ללא ציוד: רק תרגילים שאפשר לבצע בלי ציוד", () => {
    const p = buildProgram(ALL, 4, opts({ equipment: "none" }));
    expect(flat(p).length).toBeGreaterThan(0);
    expect(flat(p).every((e) => rank[e.req] <= rank.none)).toBe(true);
  });

  it("ציוד ביתי לא כולל תרגילי חדר כושר", () => {
    const p = buildProgram(ALL, 4, opts({ equipment: "home" }));
    expect(flat(p).every((e) => e.req !== "gym")).toBe(true);
  });

  it("מגבלת ברכיים: אין תרגיל שמסומן כמעמיס על הברכיים", () => {
    const p = buildProgram(ALL, 4, opts({ equipment: "gym", limits: ["knees"] }));
    expect(flat(p).every((e) => !(library.find((x) => x.id === e.id)?.risk ?? []).includes("knees"))).toBe(true);
  });

  it("אותו תרגיל לא מופיע פעמיים בתוכנית", () => {
    const ids = flat(buildProgram(ALL, 5, opts({ equipment: "gym" }))).map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("הזמן הזמין מגביל את מספר התרגילים בכל אימון", () => {
    const short = buildProgram(ALL, 2, opts({ equipment: "gym", minutes: 20 }));
    const long = buildProgram(ALL, 2, opts({ equipment: "gym", minutes: 60 }));
    expect(Math.max(...short.workouts.map((w) => w.exercises.length))).toBeLessThanOrEqual(3);
    expect(Math.max(...long.workouts.map((w) => w.exercises.length))).toBeGreaterThan(3);
    expect(short.trimmed.length).toBeGreaterThan(0);
  });

  it("בחירה קטנה מקטינה את מספר הימים, ולא מייצרת אימונים ריקים", () => {
    const p = buildProgram(["biceps", "triceps"], 5, opts({ equipment: "gym" }));
    expect(p.weeklyGoal).toBeLessThan(5);
    expect(p.workouts.length).toBe(p.weeklyGoal);
    expect(p.workouts.every((w) => w.exercises.length >= 1)).toBe(true);
  });

  it("כל שריר שנבחר מקבל לפחות תרגיל אחד כשיש מספיק מקום", () => {
    const sel = ["lats", "quads", "abs"];
    const muscles = new Set(flat(buildProgram(sel, 3, opts({ equipment: "gym" }))).map((e) => e.muscle));
    for (const m of sel) expect(muscles.has(m)).toBe(true);
  });

  it("החלפת תרגיל נשמרת בתוכנית", () => {
    const base = buildProgram(["lats"], 2, opts({ equipment: "gym" }));
    const first = flat(base)[0];
    const alt = library.find((e) => e.muscle === "lats" && e.id !== first.id && rank[e.req] <= rank.gym)!;
    const swapped = buildProgram(["lats"], 2, opts({ equipment: "gym", swaps: { [first.id]: alt.id } }));
    expect(flat(swapped).some((e) => e.id === alt.id)).toBe(true);
    expect(flat(swapped).some((e) => e.id === first.id)).toBe(false);
  });

  it("כל תרגיל בתוכנית תקין: סטים וחזרות חיוביים, שם וטיפ", () => {
    for (const e of flat(buildProgram(ALL, 5, opts({ equipment: "gym" })))) {
      expect(e.sets).toBeGreaterThan(0);
      expect(e.reps).toBeGreaterThan(0);
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.tip.length).toBeGreaterThan(0);
    }
  });

  it("הספרייה: מזהים ייחודיים וכל שריר מכוסה גם בלי ציוד או בתרגיל אחר", () => {
    const ids = library.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    const muscles = new Set(library.map((e) => e.muscle));
    for (const m of ALL) {
      expect(muscles.has(m)).toBe(true);
      expect(library.some((e) => e.muscle === m && e.req === "none")).toBe(true);
    }
  });
});
