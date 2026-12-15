export interface Exercise {
  id: string;
  name: string;
  /** מזהה השריר הראשי (מתוך קטלוג השרירים) */
  muscle: string;
  sets: number;
  reps: number;
  /** ק״ג = משקל חיצוני, גוף = משקל גוף, שניות = החזקה */
  unit: "ק״ג" | "גוף" | "שניות";
  /** תוספת משקל (ק״ג) כשמעלים עומס. 0 = לא מעלים משקל */
  step: number;
  /** ציוד מינימלי: none = בלי ציוד, home = משקולות/גומייה/מתח, gym = חדר כושר */
  req: Equip;
  /** מגבלות שבהן כדאי להימנע מהתרגיל */
  risk?: Limit[];
  tip: string;
}

export interface ProgramWorkout {
  id: string;
  letter: string;
  title: string;
  minutes: number;
  equipment: string;
  exercises: Exercise[];
}

export interface Muscle {
  id: string;
  name: string;
}

export interface MuscleCategory {
  id: string;
  name: string;
  muscles: Muscle[];
}

/** קטלוג השרירים, מחולק לקטגוריות */
export const muscleCategories: MuscleCategory[] = [
  {
    id: "chest",
    name: "חזה",
    muscles: [
      { id: "chest_mid", name: "חזה אמצעי ותחתון" },
      { id: "chest_upper", name: "חזה עליון" },
    ],
  },
  {
    id: "back",
    name: "גב",
    muscles: [
      { id: "lats", name: "גב רחב" },
      { id: "midback", name: "אמצע הגב" },
      { id: "lowback", name: "גב תחתון" },
    ],
  },
  {
    id: "shoulders",
    name: "כתפיים",
    muscles: [
      { id: "delt_front", name: "כתף קדמית" },
      { id: "delt_side", name: "כתף אמצעית" },
      { id: "delt_rear", name: "כתף אחורית" },
    ],
  },
  {
    id: "arms",
    name: "זרועות",
    muscles: [
      { id: "biceps", name: "יד קדמית" },
      { id: "triceps", name: "יד אחורית" },
      { id: "forearms", name: "אמות" },
    ],
  },
  {
    id: "core",
    name: "בטן וליבה",
    muscles: [
      { id: "abs", name: "בטן" },
      { id: "obliques", name: "אלכסונים" },
    ],
  },
  {
    id: "legs",
    name: "רגליים",
    muscles: [
      { id: "quads", name: "ירך קדמית" },
      { id: "hamstrings", name: "ירך אחורית" },
      { id: "glutes", name: "ישבן" },
      { id: "calves", name: "תאומים" },
    ],
  },
];

export const categoryOfMuscle = (muscleId: string): MuscleCategory | undefined =>
  muscleCategories.find((c) => c.muscles.some((m) => m.id === muscleId));

export const allMuscles: Muscle[] = muscleCategories.flatMap((c) => c.muscles);

export type Equip = "none" | "home" | "gym";
export type Limit = "knees" | "back" | "shoulders";
export type Goal = "muscle" | "strength" | "health";
export type Level = "beginner" | "intermediate" | "advanced";

type Def = Omit<Exercise, "muscle">;
const ex = (muscle: string, defs: Def[]): Exercise[] => defs.map((d) => ({ ...d, muscle }));
const E = (id: string, name: string, sets: number, reps: number, unit: Exercise["unit"], step: number, req: Equip, tip: string, risk?: Limit[]): Def => ({
  id, name, sets, reps, unit, step, req, tip, ...(risk ? { risk } : {}),
});

/** ספריית תרגילים. הסדר בתוך כל שריר הוא סדר העדיפות; מסננים לפי ציוד ומגבלות */
export const library: Exercise[] = [
  ...ex("chest_mid", [
    E("bench", "לחיצת חזה עם מוט", 4, 8, "ק״ג", 2.5, "gym", "שכמות צמודות לספסל, המוט יורד לאמצע החזה, מרפקים בזווית של כ-45 מעלות.", ["shoulders"]),
    E("pushup", "שכיבות סמיכה", 3, 10, "גוף", 0, "none", "גוף ישר מהראש לעקבים, החזה יורד כמעט עד הרצפה. אפשר לבצע על הברכיים."),
  ]),
  ...ex("chest_upper", [
    E("incline_db", "לחיצת חזה בשיפוע עם משקולות", 3, 10, "ק״ג", 2, "home", "ספסל בשיפוע של כ-30 מעלות. המשקל הוא של כל משקולת.", ["shoulders"]),
    E("incline_pushup", "שכיבות סמיכה עם רגליים מורמות", 3, 10, "גוף", 0, "none", "הרגליים על ספסל או כיסא: ככל שהן גבוהות יותר, המאמץ בחזה העליון גדול יותר.", ["shoulders"]),
  ]),
  ...ex("lats", [
    E("pullup", "מתח או משיכה עליונה", 3, 8, "גוף", 0, "home", "מתחילים מתלייה מלאה ומושכים עד שהסנטר מעל המוט. אפשר להשתמש בגומייה לעזרה."),
    E("lat_pulldown", "משיכת מוט עליון בכבל", 3, 10, "ק״ג", 5, "gym", "חזה בולט, מושכים את המוט לעצם הבריח, מרפקים כלפי מטה."),
    E("superman_pull", "סופרמן עם משיכת מרפקים", 3, 12, "גוף", 0, "none", "שוכבים על הבטן, ידיים קדימה, מושכים את המרפקים לצדי הגוף ומקרבים שכמות."),
  ]),
  ...ex("midback", [
    E("row", "חתירה עם מוט", 4, 8, "ק״ג", 2.5, "gym", "גו נטוי קדימה, גב ישר, מושכים את המוט לבטן התחתונה.", ["back"]),
    E("dbrow", "חתירה במשקולת יד", 3, 10, "ק״ג", 2, "home", "יד וברך אחת על הספסל, מושכים את המשקולת לכיוון המותן. לכל צד."),
    E("inverted_row", "חתירה הפוכה מתחת לשולחן יציב", 3, 10, "גוף", 0, "none", "שוכבים מתחת לשולחן, אוחזים בקצהו ומושכים את החזה אליו. הגוף ישר."),
  ]),
  ...ex("lowback", [
    E("deadlift", "דדליפט", 3, 5, "ק״ג", 5, "gym", "המוט מעל אמצע כף הרגל, גב ניטרלי, דוחפים את הרצפה עם הרגליים.", ["back"]),
    E("back_ext", "היפראקסטנשן", 3, 12, "גוף", 0, "none", "מעלים את הגו עד קו ישר עם הרגליים, בלי להגזים בקשת. אפשר גם בשכיבה על הרצפה."),
  ]),
  ...ex("delt_front", [
    E("ohp", "לחיצת כתפיים בעמידה", 3, 10, "ק״ג", 2, "gym", "בטן ועכוז מכווצים, המוט עולה בקו ישר מעל הראש. אפשר גם במשקולות יד.", ["shoulders"]),
    E("front_raise", "הרמה קדמית עם משקולות", 3, 12, "ק״ג", 1, "home", "מרימים עד גובה הכתף בזרועות כמעט ישרות, בלי להניף את הגוף.", ["shoulders"]),
    E("pike", "שכיבות סמיכה בעמידת V", 3, 8, "גוף", 0, "none", "האגן גבוה, הראש יורד בין הידיים. מכוונים את הלחץ לכתפיים.", ["shoulders"]),
  ]),
  ...ex("delt_side", [
    E("lat_raise", "הרמות צד עם משקולות", 3, 12, "ק״ג", 1, "home", "מרפקים כפופים מעט, מרימים לצדדים עד גובה הכתף. משקל קל ותנועה מבוקרת."),
    E("arnold", "לחיצת ארנולד", 3, 10, "ק״ג", 2, "home", "מתחילים עם כפות הידיים אליך וסובבים תוך כדי הלחיצה מעלה.", ["shoulders"]),
    E("bottle_raise", "הרמות צד עם בקבוקי מים", 3, 15, "גוף", 0, "none", "בקבוק מלא בכל יד, מרימים לצדדים עד גובה הכתף ויורדים לאט."),
  ]),
  ...ex("delt_rear", [
    E("rear_fly", "פרפר הפוך עם משקולות", 3, 12, "ק״ג", 1, "home", "גו נטוי קדימה, פותחים את הידיים לצדדים ומקרבים את השכמות."),
    E("face_pull", "משיכה לפנים בכבל או בגומייה", 3, 15, "ק״ג", 2.5, "home", "מושכים לכיוון הפנים עם מרפקים גבוהים, ומסובבים את הידיים החוצה בסוף התנועה."),
    E("prone_y", "הרמות זרועות בשכיבה על הבטן", 3, 12, "גוף", 0, "none", "שוכבים על הבטן, מרימים את הידיים בצורת Y ומקרבים את השכמות."),
  ]),
  ...ex("biceps", [
    E("curl", "כפיפת מרפקים", 3, 12, "ק״ג", 1, "home", "מרפקים צמודים לגוף, בלי להניף את הגב. המשקל הוא של כל משקולת."),
    E("hammer", "כפיפת פטישים", 3, 12, "ק״ג", 1, "home", "כפות הידיים פונות זו לזו לאורך כל התנועה."),
    E("self_curl", "כפיפת מרפקים בהתנגדות עצמית", 3, 10, "גוף", 0, "none", "יד אחת לוחצת מלמעלה על השנייה בזמן הכפיפה. לכל צד."),
  ]),
  ...ex("triceps", [
    E("dips", "דיפס על ספסל", 3, 10, "גוף", 0, "none", "ידיים על הספסל מאחור, יורדים עד זווית של 90 מעלות במרפקים.", ["shoulders"]),
    E("overhead_ext", "פשיטת מרפקים מעל הראש", 3, 12, "ק״ג", 1, "home", "משקולת אחת בשתי הידיים, מרפקים קרובים לראש, יורדים לאחור ועולים בשליטה."),
    E("close_pushup", "שכיבות סמיכה צרות", 3, 8, "גוף", 0, "none", "הידיים קרובות זו לזו מתחת לחזה, מרפקים צמודים לגוף."),
  ]),
  ...ex("forearms", [
    E("wrist_curl", "כפיפת מפרק כף יד", 3, 15, "ק״ג", 1, "home", "האמות על הספסל, מורידים ומעלים את המשקולת רק עם מפרק כף היד."),
    E("dead_hang", "תלייה במתח", 3, 30, "שניות", 0, "home", "אחיזה חזקה, כתפיים פעילות, תולים כמה שיותר זמן בלי להניף."),
    E("towel_wring", "סחיטת מגבת", 3, 15, "גוף", 0, "none", "מגבת רטובה בשתי הידיים, סוחטים בכוח לשני הכיוונים."),
  ]),
  ...ex("abs", [
    E("plank", "פלאנק", 3, 40, "שניות", 0, "none", "קו ישר מהכתפיים לעקבים, בטן אסופה, נשימה רגועה."),
    E("leg_raise", "הרמות רגליים בשכיבה", 3, 12, "גוף", 0, "none", "גב תחתון צמוד לרצפה, מורידים לאט בלי לגעת ברצפה.", ["back"]),
    E("deadbug", "דד באג", 3, 10, "גוף", 0, "none", "גב תחתון צמוד לרצפה, מושיטים יד ורגל נגדיות לאט."),
  ]),
  ...ex("obliques", [
    E("side_plank", "פלאנק צד", 3, 30, "שניות", 0, "none", "קו ישר מהכתף לקרסול, האגן גבוה. לכל צד."),
    E("side_bend", "הטיות צד עם משקולת", 3, 12, "ק״ג", 2, "home", "משקולת ביד אחת, נוטים לצד בשליטה וחוזרים. לכל צד."),
    E("bicycle", "אופניים בשכיבה", 3, 16, "גוף", 0, "none", "מקרבים מרפק לברך הנגדית לסירוגין, בלי למשוך את הצוואר."),
  ]),
  ...ex("quads", [
    E("squat", "סקוואט עם מוט", 4, 8, "ק״ג", 2.5, "gym", "ברכיים בכיוון האצבעות, גב ניטרלי, ירידה עד שהירך מקבילה לרצפה.", ["knees", "back"]),
    E("goblet", "סקוואט גביע", 3, 12, "ק״ג", 2, "home", "משקולת צמודה לחזה, ברכיים החוצה, גו זקוף לאורך הירידה.", ["knees"]),
    E("bw_squat", "סקוואט משקל גוף", 3, 15, "גוף", 0, "none", "רגליים ברוחב הכתפיים, ירידה עד שהירך מקבילה לרצפה.", ["knees"]),
    E("wall_sit", "ישיבת קיר", 3, 30, "שניות", 0, "none", "גב צמוד לקיר, ברכיים בזווית של 90 מעלות, מחזיקים."),
  ]),
  ...ex("hamstrings", [
    E("rdl", "דדליפט רומני", 3, 10, "ק״ג", 2.5, "gym", "דוחפים את האגן לאחור, המוט צמוד לרגליים, ברכיים כפופות מעט.", ["back"]),
    E("db_rdl", "דדליפט רומני עם משקולות", 3, 10, "ק״ג", 2, "home", "משקולות צמודות לרגליים, אגן אחורה, גב ישר.", ["back"]),
    E("leg_curl", "כפיפת ברכיים במכונה", 3, 12, "ק״ג", 2.5, "gym", "תנועה איטית בירידה, בלי להרים את האגן מהספסל."),
    E("sl_bridge", "גשר ירכיים על רגל אחת", 3, 10, "גוף", 0, "none", "רגל אחת באוויר, דוחפים דרך העקב. לכל רגל."),
  ]),
  ...ex("glutes", [
    E("hip", "גשר ירכיים עם משקל", 3, 12, "ק״ג", 5, "home", "משקולת על האגן, סנטר לחזה, דחיפה דרך העקבים, עצירה של שנייה למעלה."),
    E("bridge", "גשר ירכיים", 3, 15, "גוף", 0, "none", "שוכבים על הגב, דוחפים דרך העקבים, עצירה של שנייה למעלה."),
    E("lunge", "מכרע הליכה", 3, 12, "ק״ג", 2, "home", "צעד ארוך, ברך אחורית יורדת לכיוון הרצפה, גו זקוף. המשקל הוא של כל משקולת.", ["knees"]),
  ]),
  ...ex("calves", [
    E("calf_raise", "הרמות עקבים בעמידה", 3, 15, "ק״ג", 5, "home", "עולים עד הסוף, עוצרים שנייה למעלה, יורדים לאט עד מתיחה."),
    E("calf_raise_single", "הרמות עקבים על רגל אחת", 3, 12, "גוף", 0, "none", "אוחזים בקיר לשיווי משקל. לכל רגל."),
  ]),
];

export const allExercises: Exercise[] = library;
export const findExercise = (id: string) => library.find((e) => e.id === id);

export const DAY_OPTIONS = [2, 3, 4, 5] as const;

/** כמה תרגילים נכנסים לאימון לפי הזמן הזמין */
export const maxExercises = (minutes: number): number => Math.max(3, Math.min(8, Math.floor(minutes / 7)));

/** ימי האימון בשבוע (0 = ראשון) לפי מספר הימים שנבחר */
export const TRAIN_DAYS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
};

export interface Program {
  /** כמה שרירים נבחרו (לתצוגת שם התוכנית, ראו labels.ts) */
  muscleCount: number;
  weeklyGoal: number;
  workouts: ProgramWorkout[];
  /** שרירים שלא נכנסו לתוכנית בגלל הזמן הזמין */
  trimmed: string[];
  /** שרירים שאין להם תרגיל מתאים לציוד ולמגבלות */
  uncovered: string[];
}

export interface PlanOptions {
  equipment: Equip;
  limits: Limit[];
  minutes: number;
  goal: Goal;
  level: Level;
  swaps: Record<string, string>;
}

export const defaultPlanOptions: PlanOptions = {
  equipment: "home",
  limits: [],
  minutes: 40,
  goal: "muscle",
  level: "beginner",
  swaps: {},
};

/** תוכנית מאוזנת לכל הגוף, כשלא נבחרו שרירים */
export const BALANCED_MUSCLES = ["chest_mid", "lats", "midback", "delt_front", "quads", "hamstrings", "glutes", "abs"];

const EQUIP_RANK: Record<Equip, number> = { none: 0, home: 1, gym: 2 };

/** מנוחה בין סטים בשניות: כוח צריך התאוששות ארוכה יותר */
export const restForGoal = (goal: Goal | ""): number => (goal === "strength" ? 90 : goal === "muscle" ? 60 : 45);

/** כמה תרגילים בספרייה אפשר לבצע עם הציוד שנבחר (ובלי מגבלות) */
export const countForEquipment = (equipment: Equip): number => library.filter((e) => EQUIP_RANK[e.req] <= EQUIP_RANK[equipment]).length;

/** כמה תרגילים בספרייה נדלגים בגלל מגבלות שסומנו */
export const countSkippedBy = (limits: Limit[]): number => library.filter((e) => (e.risk ?? []).some((r) => limits.includes(r))).length;

export const isAllowed = (e: Exercise, o: PlanOptions): boolean =>
  EQUIP_RANK[e.req] <= EQUIP_RANK[o.equipment] && !(e.risk ?? []).some((r) => o.limits.includes(r));

export const candidates = (muscleId: string, o: PlanOptions): Exercise[] =>
  library.filter((e) => e.muscle === muscleId && isAllowed(e, o));

/** התאמת סטים וחזרות למטרה ולרמה */
export function tune(e: Exercise, o: PlanOptions): Exercise {
  let { sets, reps } = e;
  if (o.level === "beginner") sets = Math.max(2, sets - 1);
  if (o.goal === "strength" && e.unit === "ק״ג" && e.step >= 2.5) reps = Math.max(5, Math.round(reps * 0.65));
  if (o.goal === "health" && e.unit !== "שניות") reps += 2;
  return { ...e, sets, reps };
}

const LETTERS = ["A", "B", "C", "D", "E"];

/**
 * בונה תוכנית: תרגיל ראשי אחד לכל שריר שנבחר, ותרגיל שני כשיש מקום (לפי הזמן הזמין),
 * מסנן לפי ציוד ומגבלות, ומחלק לימי האימון לפי סדר הקטגוריות.
 */
export function buildProgram(muscleIds: string[], daysWanted: number, o: PlanOptions = defaultPlanOptions): Program {
  const empty: Program = { muscleCount: 0, weeklyGoal: 0, workouts: [], trimmed: [], uncovered: [] };
  const selected = allMuscles.filter((m) => muscleIds.includes(m.id));
  if (selected.length === 0) return empty;

  const firsts: Exercise[] = [];
  const seconds: Exercise[] = [];
  const uncovered: string[] = [];
  for (const m of selected) {
    const c = candidates(m.id, o);
    if (c.length === 0) {
      uncovered.push(m.name);
      continue;
    }
    firsts.push(c[0]);
    if (c[1]) seconds.push(c[1]);
  }
  if (firsts.length === 0) return { ...empty, uncovered };

  const maxEx = maxExercises(o.minutes);
  let days = Math.min(Math.max(daysWanted, 1), 5);
  const cap = days * maxEx;
  const trimmed = firsts.slice(cap).map((e) => allMuscles.find((m) => m.id === e.muscle)!.name);
  let picked = firsts.slice(0, cap);
  for (const e of seconds) {
    if (picked.length >= cap || picked.length >= days * 5) break;
    picked.push(e);
  }
  const order = (e: Exercise) => allMuscles.findIndex((m) => m.id === e.muscle);
  picked = picked
    .map((e, i) => ({ e, i }))
    .sort((a, b) => order(a.e) - order(b.e) || a.i - b.i)
    .map(({ e }) => e);

  // החלפות שהמשתמש ביצע (מקורי ← חלופי)
  picked = picked.map((e) => {
    const rep = library.find((x) => x.id === o.swaps[e.id]);
    return rep && isAllowed(rep, o) ? rep : e;
  });

  days = Math.max(1, Math.min(days, Math.floor(picked.length / 2)));
  const catOf = (muscleId: string) => muscleCategories.find((c) => c.muscles.some((m) => m.id === muscleId))!;
  const base = Math.floor(picked.length / days);
  const extra = picked.length % days;
  const workouts: ProgramWorkout[] = [];
  let cursor = 0;
  for (let i = 0; i < days; i++) {
    const size = base + (i < extra ? 1 : 0);
    const exercises = picked.slice(cursor, cursor + size).map((e) => tune(e, o));
    cursor += size;
    const cats = [...new Set(exercises.map((e) => catOf(e.muscle).name))];
    const title = cats.length <= 2 ? cats.join(" ו") : `${cats[0]}, ${cats[1]} ועוד`;
    const sets = exercises.reduce((s, e) => s + e.sets, 0);
    workouts.push({
      id: `w${i + 1}`,
      letter: LETTERS[i],
      title,
      minutes: Math.max(15, Math.round((sets * 2.5) / 5) * 5),
      equipment: exercises.some((e) => e.unit === "ק״ג") ? "משקולות" : "ללא ציוד",
      exercises,
    });
  }
  return {
    muscleCount: selected.length,
    weeklyGoal: days,
    workouts,
    trimmed,
    uncovered,
  };
}
