import { describe, expect, it } from "vitest";
import { assessReadiness, dayKey, validCheckIn, type CheckIn } from "../readiness";
import { buildIcs } from "../reminders";

const day = (n: number) => dayKey(new Date(2026, 11, n));
const hist = (hr: number[], hrv: number[] = []): CheckIn[] =>
  hr.map((v, i) => ({ date: day(1 + i), restingHr: v, hrv: hrv[i], sleepH: 7.5, energy: 4 }));

describe("מוכנות לאימון (כללים שקופים)", () => {
  it("בלי בדיקה היום אין המלצה", () => {
    expect(assessReadiness(hist([60, 60, 60, 60]), undefined)).toEqual({ light: false, reasons: [] });
  });

  it("שינה מתחת ל-6 שעות מציעה אימון קל, עם נימוק", () => {
    const r = assessReadiness([], { date: day(10), sleepH: 5 });
    expect(r.light).toBe(true);
    expect(r.reasons[0]).toContain("פחות מ-6");
  });

  it("שינה של 6 שעות או יותר ואנרגיה רגילה: אימון רגיל", () => {
    expect(assessReadiness([], { date: day(10), sleepH: 6, energy: 3 }).light).toBe(false);
  });

  it("אנרגיה 1 או 2 מציעה אימון קל", () => {
    expect(assessReadiness([], { date: day(10), energy: 2 }).light).toBe(true);
    expect(assessReadiness([], { date: day(10), energy: 3 }).light).toBe(false);
  });

  it("דופק מנוחה גבוה ב-7+ מהחציון האישי מציע אימון קל", () => {
    const h = hist([58, 60, 59, 61, 60]);
    expect(assessReadiness(h, { date: day(10), restingHr: 68 }).light).toBe(true);
    expect(assessReadiness(h, { date: day(10), restingHr: 64 }).light).toBe(false);
  });

  it("בלי מספיק היסטוריה (פחות מ-4) אין השוואת דופק", () => {
    expect(assessReadiness(hist([58, 60, 59]), { date: day(10), restingHr: 90 }).light).toBe(false);
  });

  it("HRV נמוך ב-20% ומעלה מהחציון מציע אימון קל", () => {
    const h = hist([60, 60, 60, 60], [50, 52, 48, 50]);
    expect(assessReadiness(h, { date: day(10), hrv: 38 }).light).toBe(true);
    expect(assessReadiness(h, { date: day(10), hrv: 45 }).light).toBe(false);
  });

  it("בדיקות של היום עצמו או של העתיד לא נכנסות לנקודת הייחוס", () => {
    const h = [...hist([60, 60, 60, 60]), { date: day(10), restingHr: 100 }, { date: day(12), restingHr: 100 }];
    expect(assessReadiness(h, { date: day(10), restingHr: 62 }).light).toBe(false);
  });

  it("ולידציה: ערכים לא סבירים או בדיקה ריקה נדחים", () => {
    expect(validCheckIn({})).toBe(false);
    expect(validCheckIn({ sleepH: 20 })).toBe(false);
    expect(validCheckIn({ restingHr: 10 })).toBe(false);
    expect(validCheckIn({ energy: 6 })).toBe(false);
    expect(validCheckIn({ sleepH: NaN })).toBe(false);
    expect(validCheckIn({ sleepH: 7.5 })).toBe(true);
    expect(validCheckIn({ restingHr: 55, energy: 4 })).toBe(true);
  });
});

describe("תזכורות ביומן (ICS)", () => {
  const now = new Date(2026, 11, 16, 9, 0); // יום רביעי
  it("אירוע שבועי לכל יום אימון, עם התראה לפני", () => {
    const ics = buildIcs([0, 2, 4], "18:30", now)!;
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(3);
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=SU");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TU");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=TH");
    expect(ics).toContain("TRIGGER:-PT15M");
    expect(ics).toContain("\r\n");
  });

  it("האירוע הראשון הוא ביום הנכון הקרוב, בשעה שנבחרה", () => {
    const ics = buildIcs([4], "07:05", now)!; // חמישי = 17.12
    expect(ics).toContain("DTSTART:20261217T070500");
    expect(buildIcs([3], "07:05", now)!).toContain("DTSTART:20261216T070500"); // היום עצמו
  });

  it("קלט לא תקין מחזיר null", () => {
    expect(buildIcs([], "18:00", now)).toBeNull();
    expect(buildIcs([1], "25:00", now)).toBeNull();
    expect(buildIcs([1], "abc", now)).toBeNull();
  });
});

import { beforeEach } from "vitest";
import { addCheckin, getProgram, getState, isLightToday, mergeRemote, plannedWeight, prepareWorkout, readinessToday, resetAll, saveWorkout, setLightToday, setupPlan, todayCheckin } from "../store";

describe("בדיקת בוקר ואימון קל במצב האפליקציה", () => {
  beforeEach(() => resetAll());
  const setup = () => {
    setupPlan({ name: "", address: "n", goal: "muscle", level: "beginner", equipment: "gym", minutes: 60, limits: [], consent: true, heightCm: 0 }, ["quads", "abs", "chest_mid"], 3);
    return getProgram(getState()).workouts.find((w) => w.exercises.some((e) => e.unit === "ק״ג"))!;
  };

  it("בדיקה לא תקינה נדחית, ובדיקה באותו יום מחליפה את הקודמת", () => {
    expect(addCheckin({})).toBe(false);
    expect(addCheckin({ sleepH: 99 })).toBe(false);
    expect(addCheckin({ sleepH: 7 })).toBe(true);
    expect(addCheckin({ sleepH: 5, energy: 2 })).toBe(true);
    expect(getState().checkins).toHaveLength(1);
    expect(todayCheckin(getState())?.sleepH).toBe(5);
    expect(readinessToday(getState()).light).toBe(true);
  });

  it("אימון קל: משקלים 90% וסט אחד פחות, ובסיום לא משנים את התוכנית", () => {
    const w = setup();
    const ex = w.exercises.find((e) => e.unit === "ק״ג")!;
    saveWorkout(w, Array.from({ length: ex.sets }, () => ({ ex: ex.id, weight: 40, reps: ex.reps })), 7);
    const planned = plannedWeight(ex.id, 0);
    setLightToday(true);
    expect(isLightToday(getState())).toBe(true);
    expect(plannedWeight(ex.id, 0)).toBe(Math.round(planned * 0.9 * 2) / 2);
    expect(prepareWorkout(w).exercises.find((e) => e.id === ex.id)!.sets).toBe(Math.max(2, ex.sets - 1));
    const sinceBefore = getState().sinceDeload;
    const notes = saveWorkout(w, [{ ex: ex.id, weight: 30, reps: ex.reps }], 5);
    expect(notes.join(" ")).toContain("אימון קל");
    expect(getState().planWeights[ex.id]).toBe(planned);
    expect(getState().sinceDeload).toBe(sinceBefore);
    setLightToday(false);
    expect(plannedWeight(ex.id, 0)).toBe(planned);
  });

  it("יום קל של אתמול לא חל היום", () => {
    setup();
    setLightToday(true, new Date(2026, 0, 1));
    expect(isLightToday(getState(), new Date(2026, 0, 2))).toBe(false);
  });

  it("מיזוג מהענן מאחד בדיקות בוקר לפי תאריך", () => {
    addCheckin({ sleepH: 7 }, new Date(2026, 5, 1));
    mergeRemote({ checkins: [{ date: "2026-06-01", sleepH: 4 }, { date: "2026-06-02", sleepH: 8 }] });
    expect(getState().checkins.map((c) => c.date)).toEqual(["2026-06-01", "2026-06-02"]);
    expect(getState().checkins[0].sleepH).toBe(7);
  });
});
