import { beforeEach, describe, expect, it } from "vitest";
import { getProgram, getState, deleteWorkout, mergeRemote, renderNote, resetAll, saveWorkout, setupPlan, type Profile, type WorkoutLog } from "../store";
import { setLang } from "../i18n";

const profile: Profile = {
  name: "",
  address: "n",
  goal: "muscle",
  level: "beginner",
  equipment: "gym",
  minutes: 60,
  limits: [],
  consent: true,
  heightCm: 0,
};

const log = (id: string, date: string): WorkoutLog => ({ id, date, workoutId: "w0", title: "אימון A · רגליים", sets: [], rpe: 7, volumeKg: 0 });

beforeEach(() => {
  setLang("he");
  resetAll();
});

describe("מחיקת אימון והסנכרון", () => {
  it("אימון שנמחק לא חוזר כשהענן עדיין מחזיק אותו", () => {
    setupPlan(profile, ["quads", "abs"], 3);
    mergeRemote({ workouts: [log("a", "2026-01-01T10:00:00Z"), log("b", "2026-01-02T10:00:00Z")] });
    expect(getState().workouts.map((w) => w.id)).toEqual(["a", "b"]);
    deleteWorkout("a");
    expect(getState().workouts.map((w) => w.id)).toEqual(["b"]);
    // מכשיר אחר עדיין שולח את האימון שנמחק
    mergeRemote({ workouts: [log("a", "2026-01-01T10:00:00Z"), log("b", "2026-01-02T10:00:00Z")] });
    expect(getState().workouts.map((w) => w.id)).toEqual(["b"]);
  });

  it("מחיקה במכשיר אחר מגיעה אלינו דרך deletedIds", () => {
    setupPlan(profile, ["quads", "abs"], 3);
    mergeRemote({ workouts: [log("a", "2026-01-01T10:00:00Z"), log("b", "2026-01-02T10:00:00Z")] });
    mergeRemote({ workouts: [log("b", "2026-01-02T10:00:00Z")], deletedIds: ["a"] });
    expect(getState().workouts.map((w) => w.id)).toEqual(["b"]);
    expect(getState().deletedIds).toContain("a");
  });

  it("מחיקה של מזהה לא קיים לא משנה כלום", () => {
    const before = getState();
    deleteWorkout("nope");
    expect(getState()).toBe(before);
  });
});

describe("הערות התאמה בשתי שפות", () => {
  it("הערה שנשמרה בעברית מוצגת באנגלית אחרי החלפת שפה", () => {
    setupPlan(profile, ["quads", "abs"], 3);
    const workout = getProgram(getState()).workouts.find((w) => w.exercises.some((e) => e.unit === "ק״ג"))!;
    const ex = workout.exercises.find((e) => e.unit === "ק״ג")!;
    const sets = Array.from({ length: ex.sets }, () => ({ ex: ex.id, weight: 40, reps: ex.reps }));
    const shown = saveWorkout(workout, sets, 7);
    expect(shown[0]).toMatch(/[\u0590-\u05ff]/);
    const stored = getState().notes[0];
    expect(typeof stored).toBe("object");
    setLang("en");
    const en = renderNote(stored);
    expect(en).not.toMatch(/[\u0590-\u05ff]/);
    expect(en).toContain("kg");
    expect(en).toContain("RPE 7");
  });

  it("הערה ישנה שנשמרה כטקסט מוצגת כמו שהיא", () => {
    expect(renderNote("סקוואט: +2.5 ק״ג")).toBe("סקוואט: +2.5 ק״ג");
  });
});
