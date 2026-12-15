import { beforeEach, describe, expect, it } from "vitest";
import { findExercise, library } from "../data";
import {
  addBodyWeight,
  doneThisWeek,
  getProgram,
  getState,
  mergeRemote,
  nextWorkout,
  plannedWeight,
  prepareWorkout,
  resetAll,
  saveWorkout,
  setupPlan,
  weeklyStreak,
  type Profile,
  type WorkoutLog,
} from "../store";

const profile = (p: Partial<Profile> = {}): Profile => ({
  name: "",
  address: "n",
  goal: "muscle",
  level: "beginner",
  equipment: "gym",
  minutes: 60,
  limits: [],
  consent: true,
  heightCm: 0,
  ...p,
});

/** מכין אימון עם תרגיל משקל אחד (סקוואט) ותרגיל משקל גוף, ומחזיר את האימון */
function setup(p: Partial<Profile> = {}) {
  resetAll();
  setupPlan(profile(p), ["quads", "abs", "chest_mid"], 3);
  const workouts = getProgram(getState()).workouts;
  // בלי ציוד אין תרגילי משקל, ולכן לוקחים את האימון הראשון
  return workouts.find((w) => w.exercises.some((e) => e.unit === "ק״ג")) ?? workouts[0];
}
const done = (workout: ReturnType<typeof setup>, exId: string, weight: number, repsDelta = 0) => {
  const ex = workout.exercises.find((e) => e.id === exId)!;
  return Array.from({ length: ex.sets }, () => ({ ex: exId, weight, reps: ex.reps + repsDelta }));
};
const heavy = (w: ReturnType<typeof setup>) => w.exercises.find((e) => e.unit === "ק״ג")!;

describe("התאמה אחרי אימון (התקדמות כפולה)", () => {
  beforeEach(() => resetAll());

  it("סיום כל החזרות ב-RPE 7: מעלים משקל לפי הצעד, ומסבירים", () => {
    const w = setup();
    const ex = heavy(w);
    const notes = saveWorkout(w, done(w, ex.id, 40), 7);
    expect(plannedWeight(ex.id, 0)).toBe(40 + ex.step);
    expect(notes.join(" ")).toContain(ex.name);
    expect(notes.join(" ")).toContain("RPE 7");
  });

  it("RPE 6 ומטה: מעלים פי שניים", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 6);
    expect(plannedWeight(ex.id, 0)).toBe(40 + ex.step * 2);
  });

  it("RPE 9: המשקל נשאר", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 9);
    expect(plannedWeight(ex.id, 0)).toBe(40);
  });

  it("לא הגעת לכל החזרות: המשקל נשאר גם ב-RPE נמוך", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40, -2), 6);
    expect(plannedWeight(ex.id, 0)).toBe(40);
  });

  it("דילוג על סטים נחשב כלא הושלם", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40).slice(0, 1), 6);
    expect(plannedWeight(ex.id, 0)).toBe(40);
  });

  it("תרגיל שלא תועד (משקל 0) לא משנה את התוכנית", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 0), 6);
    expect(getState().planWeights[ex.id]).toBeUndefined();
  });

  it("משקל גוף: מוסיפים חזרות, עד תקרה של 150% מהבסיס", () => {
    const w = setup({ equipment: "none" });
    const ex = w.exercises.find((e) => e.unit === "גוף")!;
    const base = findExercise(ex.id)!.reps;
    saveWorkout(w, done(w, ex.id, 0), 7);
    expect(getState().planReps[ex.id]).toBe(ex.reps + 1);
    for (let i = 0; i < 40; i++) {
      const cur = prepareWorkout(w).exercises.find((e) => e.id === ex.id)!;
      saveWorkout({ ...w, exercises: w.exercises.map((e) => (e.id === ex.id ? cur : e)) }, done({ ...w, exercises: [cur] }, ex.id, 0), 5);
    }
    expect(getState().planReps[ex.id]).toBeLessThanOrEqual(Math.round(base * 1.5));
  });

  it("האימון נשמר עם נפח נכון (משקל × חזרות, רק לתרגילי משקל)", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, [{ ex: ex.id, weight: 50, reps: 8 }, { ex: ex.id, weight: 50, reps: 6 }], 8, 1800);
    const last = getState().workouts.at(-1)!;
    expect(last.volumeKg).toBe(50 * 8 + 50 * 6);
    expect(last.durationSec).toBe(1800);
    expect(last.rpe).toBe(8);
  });
});

describe("שבוע הורדת עומס", () => {
  it("שני אימונים ברצף ב-RPE 9 מפעילים הורדת עומס, עם הסבר", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 9);
    expect(getState().deloadLeft).toBe(0);
    const notes = saveWorkout(w, done(w, ex.id, 40), 9);
    expect(getState().deloadLeft).toBeGreaterThan(0);
    expect(notes.join(" ")).toContain("הורדת עומס");
  });

  it("בהורדת עומס: משקלים ב-90%, סט אחד פחות, ולא מעלים משקל", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 9);
    saveWorkout(w, done(w, ex.id, 40), 9);
    expect(plannedWeight(ex.id, 0)).toBe(36);
    const prepared = prepareWorkout(w).exercises.find((e) => e.id === ex.id)!;
    expect(prepared.sets).toBe(Math.max(2, ex.sets - 1));
    const before = getState().deloadLeft;
    saveWorkout(w, done(w, ex.id, 36), 5);
    expect(getState().planWeights[ex.id]).toBe(40);
    expect(getState().deloadLeft).toBe(before - 1);
  });

  it("בסיום ההורדה חוזרים למשקלים הרגילים", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 9);
    saveWorkout(w, done(w, ex.id, 40), 9);
    for (let i = 0; i < 10 && getState().deloadLeft > 0; i++) saveWorkout(w, done(w, ex.id, 36), 6);
    expect(getState().deloadLeft).toBe(0);
    expect(plannedWeight(ex.id, 0)).toBe(40);
  });

  it("אימון קשה אחד אחרי אימון קל לא מפעיל הורדה", () => {
    const w = setup();
    const ex = heavy(w);
    saveWorkout(w, done(w, ex.id, 40), 7);
    saveWorkout(w, done(w, ex.id, 40), 9);
    expect(getState().deloadLeft).toBe(0);
  });
});

describe("מצב, מיזוג ונתונים נגזרים", () => {
  beforeEach(() => resetAll());

  const log = (id: string, daysAgo: number, now: Date, extra: Partial<WorkoutLog> = {}): WorkoutLog => ({
    id,
    date: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(),
    workoutId: "w1",
    title: "t",
    sets: [],
    rpe: 7,
    volumeKg: 1000,
    ...extra,
  });

  it("האימון הבא מתחלף בסבב לפי מספר האימונים שבוצעו", () => {
    const w = setup();
    const program = getProgram(getState()).workouts;
    expect(nextWorkout(getState())!.id).toBe(program[0].id);
    saveWorkout(w, [], 7);
    expect(nextWorkout(getState())!.id).toBe(program[1 % program.length].id);
  });

  it("מיזוג מהענן מאחד אימונים לפי מזהה, בלי כפילויות ובלי מחיקה", () => {
    const now = new Date();
    setup();
    mergeRemote({ workouts: [log("a", 3, now)] });
    mergeRemote({ workouts: [log("a", 3, now), log("b", 1, now)] });
    const ids = getState().workouts.map((x) => x.id).sort();
    expect(ids).toEqual(["a", "b"]);
    mergeRemote({ workouts: [] });
    expect(getState().workouts).toHaveLength(2);
  });

  it("מיזוג לתוך מכשיר ריק מביא גם את הבחירות מהענן", () => {
    mergeRemote({ workouts: [], muscles: ["lats", "quads"], days: 4, profile: profile({ goal: "strength" }) });
    expect(getState().muscles).toEqual(["lats", "quads"]);
    expect(getState().days).toBe(4);
    expect(getState().profile.goal).toBe("strength");
  });

  it("מיזוג לא דורס בחירות קיימות במכשיר", () => {
    setup();
    const mine = getState().muscles;
    mergeRemote({ workouts: [], muscles: ["calves"], days: 5 });
    expect(getState().muscles).toEqual(mine);
  });

  it("משקל גוף: מקבלים רק ערכים סבירים", () => {
    addBodyWeight(10);
    addBodyWeight(500);
    addBodyWeight(NaN);
    expect(getState().bodyWeights).toHaveLength(0);
    addBodyWeight(70.5);
    expect(getState().bodyWeights.map((b) => b.kg)).toEqual([70.5]);
  });

  it("ספירת אימונים בשבוע הנוכחי (שבוע מתחיל ביום ראשון)", () => {
    setup();
    const now = new Date(2026, 11, 16, 12); // יום ד׳
    mergeRemote({ workouts: [log("w-new", 1, now), log("w-sun", 3, now), log("w-old", 4, now)] });
    expect(doneThisWeek(getState(), now)).toBe(2);
  });

  it("רצף שבועות: נספר רק כשהיעד הושג, ונשבר בשבוע שפוספס", () => {
    setup();
    const goal = getProgram(getState()).weeklyGoal;
    const now = new Date(2026, 11, 16, 12);
    const week = (weeksAgo: number) => Array.from({ length: goal }, (_, i) => log(`s${weeksAgo}-${i}`, weeksAgo * 7 + 3 + i * 0.01, now));
    expect(weeklyStreak(getState(), now)).toBe(0);
    mergeRemote({ workouts: [...week(1), ...week(2)] });
    expect(weeklyStreak(getState(), now)).toBe(2);
    mergeRemote({ workouts: week(4) });
    expect(weeklyStreak(getState(), now)).toBe(2);
  });

  it("בחירת שרירים ריקה מתחלפת בתוכנית מאוזנת", () => {
    resetAll();
    setupPlan(profile(), [], 3);
    expect(getState().muscles.length).toBeGreaterThan(0);
    expect(getProgram(getState()).workouts.length).toBeGreaterThan(0);
  });

  it("כל תרגיל בספרייה מקבל משקל התחלתי 0 כשאין היסטוריה", () => {
    resetAll();
    for (const e of library) expect(plannedWeight(e.id, 0)).toBe(0);
  });
});
