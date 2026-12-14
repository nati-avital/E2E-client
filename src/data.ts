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

export const allMuscles: Muscle[] = muscleCategories.flatMap((c) => c.muscles);

type Def = Omit<Exercise, "muscle">;
const ex = (muscle: string, defs: Def[]): Exercise[] => defs.map((d) => ({ ...d, muscle }));

/** ספריית תרגילים: לכל שריר שני תרגילים, הראשון הוא העיקרי */
export const library: Exercise[] = [
  ...ex("chest_mid", [
    { id: "bench", name: "לחיצת חזה עם מוט", sets: 4, reps: 8, unit: "ק״ג", step: 2.5, tip: "שכמות צמודות לספסל, המוט יורד לאמצע החזה, מרפקים בזווית של כ-45 מעלות." },
    { id: "pushup", name: "שכיבות סמיכה", sets: 3, reps: 10, unit: "גוף", step: 0, tip: "גוף ישר מהראש לעקבים, החזה יורד כמעט עד הרצפה. אפשר לבצע על הברכיים." },
  ]),
  ...ex("chest_upper", [
    { id: "incline_db", name: "לחיצת חזה בשיפוע עם משקולות", sets: 3, reps: 10, unit: "ק״ג", step: 2, tip: "ספסל בשיפוע של כ-30 מעלות. המשקל הוא של כל משקולת." },
    { id: "incline_pushup", name: "שכיבות סמיכה בשיפוע", sets: 3, reps: 10, unit: "גוף", step: 0, tip: "הרגליים על ספסל או כיסא: ככל שהן גבוהות יותר, המאמץ בחזה העליון גדול יותר." },
  ]),
  ...ex("lats", [
    { id: "pullup", name: "מתח או משיכה עליונה", sets: 3, reps: 8, unit: "גוף", step: 0, tip: "מתחילים מתלייה מלאה ומושכים עד שהסנטר מעל המוט. אפשר להשתמש בגומייה לעזרה." },
    { id: "lat_pulldown", name: "משיכת מוט עליון בכבל", sets: 3, reps: 10, unit: "ק״ג", step: 5, tip: "חזה בולט, מושכים את המוט לעצם הבריח, מרפקים כלפי מטה." },
  ]),
  ...ex("midback", [
    { id: "row", name: "חתירה עם מוט", sets: 4, reps: 8, unit: "ק״ג", step: 2.5, tip: "גו נטוי קדימה, גב ישר, מושכים את המוט לבטן התחתונה." },
    { id: "dbrow", name: "חתירה במשקולת יד", sets: 3, reps: 10, unit: "ק״ג", step: 2, tip: "יד וברך אחת על הספסל, מושכים את המשקולת לכיוון המותן. לכל צד." },
  ]),
  ...ex("lowback", [
    { id: "deadlift", name: "דדליפט", sets: 3, reps: 5, unit: "ק״ג", step: 5, tip: "המוט מעל אמצע כף הרגל, גב ניטרלי, דוחפים את הרצפה עם הרגליים." },
    { id: "back_ext", name: "היפראקסטנשן", sets: 3, reps: 12, unit: "גוף", step: 0, tip: "מעלים את הגו עד קו ישר עם הרגליים, בלי להגזים בקשת. אפשר גם בשכיבה על הרצפה." },
  ]),
  ...ex("delt_front", [
    { id: "ohp", name: "לחיצת כתפיים בעמידה", sets: 3, reps: 10, unit: "ק״ג", step: 2, tip: "בטן ועכוז מכווצים, המוט עולה בקו ישר מעל הראש. אפשר גם במשקולות יד." },
    { id: "front_raise", name: "הרמה קדמית עם משקולות", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "מרימים עד גובה הכתף בזרועות כמעט ישרות, בלי להניף את הגוף." },
  ]),
  ...ex("delt_side", [
    { id: "lat_raise", name: "הרמות צד עם משקולות", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "מרפקים כפופים מעט, מרימים לצדדים עד גובה הכתף. משקל קל ותנועה מבוקרת." },
    { id: "arnold", name: "לחיצת ארנולד", sets: 3, reps: 10, unit: "ק״ג", step: 2, tip: "מתחילים עם כפות הידיים אליך וסובבים תוך כדי הלחיצה מעלה." },
  ]),
  ...ex("delt_rear", [
    { id: "rear_fly", name: "פרפר הפוך עם משקולות", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "גו נטוי קדימה, פותחים את הידיים לצדדים ומקרבים את השכמות." },
    { id: "face_pull", name: "משיכה לפנים בכבל או בגומייה", sets: 3, reps: 15, unit: "ק״ג", step: 2.5, tip: "מושכים לכיוון הפנים עם מרפקים גבוהים, ומסובבים את הידיים החוצה בסוף התנועה." },
  ]),
  ...ex("biceps", [
    { id: "curl", name: "כפיפת מרפקים", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "מרפקים צמודים לגוף, בלי להניף את הגב. המשקל הוא של כל משקולת." },
    { id: "hammer", name: "כפיפת פטישים", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "כפות הידיים פונות זו לזו לאורך כל התנועה." },
  ]),
  ...ex("triceps", [
    { id: "dips", name: "דיפס על ספסל", sets: 3, reps: 10, unit: "גוף", step: 0, tip: "ידיים על הספסל מאחור, יורדים עד זווית של 90 מעלות במרפקים." },
    { id: "overhead_ext", name: "פשיטת מרפקים מעל הראש", sets: 3, reps: 12, unit: "ק״ג", step: 1, tip: "משקולת אחת בשתי הידיים, מרפקים קרובים לראש, יורדים לאחור ועולים בשליטה." },
  ]),
  ...ex("forearms", [
    { id: "wrist_curl", name: "כפיפת מפרק כף יד", sets: 3, reps: 15, unit: "ק״ג", step: 1, tip: "האמות על הספסל, מורידים ומעלים את המשקולת רק עם מפרק כף היד." },
    { id: "dead_hang", name: "תלייה במתח", sets: 3, reps: 30, unit: "שניות", step: 0, tip: "אחיזה חזקה, כתפיים פעילות, תולים כמה שיותר זמן בלי להניף." },
  ]),
  ...ex("abs", [
    { id: "plank", name: "פלאנק", sets: 3, reps: 40, unit: "שניות", step: 0, tip: "קו ישר מהכתפיים לעקבים, בטן אסופה, נשימה רגועה." },
    { id: "leg_raise", name: "הרמות רגליים בשכיבה", sets: 3, reps: 12, unit: "גוף", step: 0, tip: "גב תחתון צמוד לרצפה, מורידים לאט בלי לגעת ברצפה." },
  ]),
  ...ex("obliques", [
    { id: "side_plank", name: "פלאנק צד", sets: 3, reps: 30, unit: "שניות", step: 0, tip: "קו ישר מהכתף לקרסול, האגן גבוה. לכל צד." },
    { id: "side_bend", name: "הטיות צד עם משקולת", sets: 3, reps: 12, unit: "ק״ג", step: 2, tip: "משקולת ביד אחת, נוטים לצד בשליטה וחוזרים. לכל צד." },
  ]),
  ...ex("quads", [
    { id: "squat", name: "סקוואט עם מוט", sets: 4, reps: 8, unit: "ק״ג", step: 2.5, tip: "ברכיים בכיוון האצבעות, גב ניטרלי, ירידה עד שהירך מקבילה לרצפה." },
    { id: "goblet", name: "סקוואט גביע", sets: 3, reps: 12, unit: "ק״ג", step: 2, tip: "משקולת צמודה לחזה, ברכיים החוצה, גו זקוף לאורך הירידה." },
  ]),
  ...ex("hamstrings", [
    { id: "rdl", name: "דדליפט רומני", sets: 3, reps: 10, unit: "ק״ג", step: 2.5, tip: "דוחפים את האגן לאחור, המוט צמוד לרגליים, ברכיים כפופות מעט." },
    { id: "leg_curl", name: "כפיפת ברכיים במכונה", sets: 3, reps: 12, unit: "ק״ג", step: 2.5, tip: "תנועה איטית בירידה, בלי להרים את האגן מהספסל." },
  ]),
  ...ex("glutes", [
    { id: "hip", name: "גשר ירכיים", sets: 3, reps: 12, unit: "ק״ג", step: 5, tip: "סנטר לחזה, דחיפה דרך העקבים, עצירה של שנייה למעלה." },
    { id: "lunge", name: "מכרע הליכה", sets: 3, reps: 12, unit: "ק״ג", step: 2, tip: "צעד ארוך, ברך אחורית יורדת לכיוון הרצפה, גו זקוף. המשקל הוא של כל משקולת." },
  ]),
  ...ex("calves", [
    { id: "calf_raise", name: "הרמות עקבים בעמידה", sets: 3, reps: 15, unit: "ק״ג", step: 5, tip: "עולים עד הסוף, עוצרים שנייה למעלה, יורדים לאט עד מתיחה." },
    { id: "calf_raise_single", name: "הרמות עקבים על רגל אחת", sets: 3, reps: 12, unit: "גוף", step: 0, tip: "אוחזים בקיר לשיווי משקל. לכל רגל." },
  ]),
];

export const allExercises: Exercise[] = library;
export const findExercise = (id: string) => library.find((e) => e.id === id);

export const DAY_OPTIONS = [2, 3, 4, 5] as const;

/** ימי האימון בשבוע (0 = ראשון) לפי מספר הימים שנבחר */
export const TRAIN_DAYS: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
  5: [0, 1, 2, 3, 4],
};

export interface Program {
  name: string;
  weeklyGoal: number;
  workouts: ProgramWorkout[];
}

const LETTERS = ["A", "B", "C", "D", "E"];

/** בונה תוכנית מהשרירים שנבחרו: כל שריר מקבל 1–2 תרגילים, ואלה מתחלקים לימי האימון לפי סדר הקטגוריות */
export function buildProgram(muscleIds: string[], daysWanted: number): Program {
  const selected = allMuscles.filter((m) => muscleIds.includes(m.id));
  if (selected.length === 0) return { name: "", weeklyGoal: 0, workouts: [] };

  const perMuscle = Math.max(1, Math.min(2, Math.round((daysWanted * 5) / selected.length)));
  const picked = selected.flatMap((m) => library.filter((e) => e.muscle === m.id).slice(0, perMuscle));
  const days = Math.max(1, Math.min(daysWanted, Math.floor(picked.length / 2)));

  const catOf = (muscleId: string) => muscleCategories.find((c) => c.muscles.some((m) => m.id === muscleId))!;
  const base = Math.floor(picked.length / days);
  const extra = picked.length % days;
  const workouts: ProgramWorkout[] = [];
  let cursor = 0;
  for (let i = 0; i < days; i++) {
    const size = base + (i < extra ? 1 : 0);
    const exercises = picked.slice(cursor, cursor + size);
    cursor += size;
    const cats = [...new Set(exercises.map((e) => catOf(e.muscle).name))];
    const title = cats.length <= 2 ? cats.join(" ו") : `${cats[0]}, ${cats[1]} ועוד`;
    const sets = exercises.reduce((s, e) => s + e.sets, 0);
    const equipmentNeeded = exercises.some((e) => e.unit === "ק״ג");
    workouts.push({
      id: `w${i + 1}`,
      letter: LETTERS[i],
      title,
      minutes: Math.max(15, Math.round((sets * 2.5) / 5) * 5),
      equipment: equipmentNeeded ? "משקולות" : "ללא ציוד",
      exercises,
    });
  }
  return {
    name: `${selected.length === 1 ? "שריר אחד" : `${selected.length} שרירים`} · ${days === 1 ? "אימון אחד" : `${days} אימונים`} בשבוע`,
    weeklyGoal: days,
    workouts,
  };
}
