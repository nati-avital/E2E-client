import { beforeEach, describe, expect, it } from "vitest";
import { library } from "../data";
import { addBodyWeight, getState, resetAll, setupPlan, suggestedWeight, hasWeightHistory } from "../store";
import { suggestWeight } from "../suggest";

const ex = (id: string) => library.find((e) => e.id === id)!;
const base = { bodyKg: 70, heightCm: 175, level: "beginner" as const };

describe("הצעת משקל התחלתי", () => {
  it("בלי משקל גוף אין הצעה", () => {
    expect(suggestWeight(ex("bench"), { ...base, bodyKg: 0 })).toBe(0);
    expect(suggestWeight(ex("bench"), { ...base, bodyKg: NaN })).toBe(0);
    expect(suggestWeight(ex("bench"), { ...base, bodyKg: 5 })).toBe(0);
  });

  it("תרגיל משקל גוף או שניות אין לו הצעה", () => {
    for (const e of library.filter((x) => x.unit !== "ק״ג")) expect(suggestWeight(e, base)).toBe(0);
  });

  it("כל תרגיל משקל בספרייה מקבל הצעה חיובית שמתחלקת בצעד שלו", () => {
    for (const e of library.filter((x) => x.unit === "ק״ג")) {
      const w = suggestWeight(e, base);
      expect(w, e.id).toBeGreaterThan(0);
      if (!["bench", "row", "deadlift", "squat", "rdl"].includes(e.id)) expect((w / e.step) % 1, e.id).toBeCloseTo(0, 5);
    }
  });

  it("תרגילי מוט לא יורדים ממשקל המוט הריק", () => {
    expect(suggestWeight(ex("bench"), { ...base, bodyKg: 45 })).toBe(20);
    expect(suggestWeight(ex("squat"), { ...base, bodyKg: 45 })).toBeGreaterThanOrEqual(20);
  });

  it("משקל גוף גבוה יותר נותן הצעה גבוהה או שווה", () => {
    expect(suggestWeight(ex("squat"), { ...base, bodyKg: 90, heightCm: 0 })).toBeGreaterThan(
      suggestWeight(ex("squat"), { ...base, bodyKg: 60, heightCm: 0 }),
    );
  });

  it("רמה גבוהה יותר נותנת הצעה גבוהה יותר", () => {
    const w = (level: "beginner" | "intermediate" | "advanced") => suggestWeight(ex("goblet"), { ...base, level });
    expect(w("intermediate")).toBeGreaterThan(w("beginner"));
    expect(w("advanced")).toBeGreaterThan(w("intermediate"));
  });

  it("משקל גוף גבוה ביחס לגובה: ההצעה שמרנית יותר", () => {
    const lean = suggestWeight(ex("squat"), { bodyKg: 100, heightCm: 195, level: "beginner" });
    const heavy = suggestWeight(ex("squat"), { bodyKg: 100, heightCm: 165, level: "beginner" });
    expect(heavy).toBeLessThan(lean);
  });

  it("גובה לא תקין לא משפיע ולא שובר", () => {
    expect(suggestWeight(ex("goblet"), { ...base, heightCm: 5 })).toBe(suggestWeight(ex("goblet"), { ...base, heightCm: 0 }));
  });

  it("ההצעה סבירה ושמרנית למתחילה במשקל 70 ק״ג", () => {
    expect(suggestWeight(ex("bench"), base)).toBeLessThanOrEqual(30);
    expect(suggestWeight(ex("squat"), base)).toBeLessThanOrEqual(40);
    expect(suggestWeight(ex("curl"), base)).toBeLessThanOrEqual(8);
    expect(suggestWeight(ex("lat_raise"), base)).toBeLessThanOrEqual(4);
  });

  it("אף הצעה לא עוברת 200 ק״ג", () => {
    for (const e of library) expect(suggestWeight(e, { bodyKg: 400, heightCm: 200, level: "advanced" })).toBeLessThanOrEqual(200);
  });
});

describe("הצעה במצב האפליקציה", () => {
  beforeEach(() => resetAll());

  it("משתמשת בשקילה האחרונה, בגובה ובדרגה מהפרופיל", () => {
    setupPlan({ name: "", address: "n", goal: "muscle", level: "beginner", equipment: "gym", minutes: 40, limits: [], consent: true, heightCm: 170 }, ["quads"], 3);
    expect(suggestedWeight(ex("squat"))).toBe(0);
    addBodyWeight(80);
    const first = suggestedWeight(ex("squat"));
    expect(first).toBeGreaterThan(0);
    addBodyWeight(60);
    expect(suggestedWeight(ex("squat"))).toBeLessThan(first);
    expect(getState().bodyWeights).toHaveLength(2);
  });

  it("hasWeightHistory: אין היסטוריה עד שמתועד תרגיל", () => {
    expect(hasWeightHistory("squat")).toBe(false);
  });
});
