export interface Exercise {
  id: string;
  name: string;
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

/** תוכנית כוח לשלושה ימים בשבוע, בסבב קבוע: A ← B ← C ← A. */
export const program = {
  name: "כוח · 3 אימונים בשבוע",
  weeklyGoal: 3,
  workouts: [
    {
      id: "a",
      letter: "A",
      title: "פלג גוף תחתון",
      minutes: 45,
      equipment: "מוט, משקולות יד",
      exercises: [
        {
          id: "squat",
          name: "סקוואט עם מוט",
          muscle: "ירכיים וישבן",
          sets: 4,
          reps: 8,
          unit: "ק״ג",
          step: 2.5,
          tip: "ברכיים בכיוון האצבעות, גב ניטרלי, ירידה עד שהירך מקבילה לרצפה.",
        },
        {
          id: "rdl",
          name: "דדליפט רומני",
          muscle: "ירך אחורית",
          sets: 3,
          reps: 10,
          unit: "ק״ג",
          step: 2.5,
          tip: "דוחפים את האגן לאחור, המוט צמוד לרגליים, ברכיים כפופות מעט.",
        },
        {
          id: "lunge",
          name: "מכרע הליכה",
          muscle: "ירכיים וישבן",
          sets: 3,
          reps: 12,
          unit: "ק״ג",
          step: 2,
          tip: "צעד ארוך, ברך אחורית יורדת לכיוון הרצפה, גו זקוף. המשקל הוא של כל משקולת.",
        },
        {
          id: "hip",
          name: "גשר ירכיים",
          muscle: "ישבן",
          sets: 3,
          reps: 12,
          unit: "ק״ג",
          step: 5,
          tip: "סנטר לחזה, דחיפה דרך העקבים, עצירה של שנייה למעלה.",
        },
        {
          id: "plank",
          name: "פלאנק",
          muscle: "ליבה",
          sets: 3,
          reps: 40,
          unit: "שניות",
          step: 0,
          tip: "קו ישר מהכתפיים לעקבים, בטן אסופה, נשימה רגועה.",
        },
      ],
    },
    {
      id: "b",
      letter: "B",
      title: "פלג גוף עליון",
      minutes: 45,
      equipment: "מוט, משקולות יד, מתח",
      exercises: [
        {
          id: "bench",
          name: "לחיצת חזה עם מוט",
          muscle: "חזה",
          sets: 4,
          reps: 8,
          unit: "ק״ג",
          step: 2.5,
          tip: "שכמות צמודות לספסל, המוט יורד לאמצע החזה, מרפקים בזווית של כ-45 מעלות.",
        },
        {
          id: "row",
          name: "חתירה עם מוט",
          muscle: "גב",
          sets: 4,
          reps: 8,
          unit: "ק״ג",
          step: 2.5,
          tip: "גו נטוי קדימה, גב ישר, מושכים את המוט לבטן התחתונה.",
        },
        {
          id: "ohp",
          name: "לחיצת כתפיים בעמידה",
          muscle: "כתפיים",
          sets: 3,
          reps: 10,
          unit: "ק״ג",
          step: 2,
          tip: "בטן ועכוז מכווצים, המוט עולה בקו ישר מעל הראש. אפשר גם במשקולות יד.",
        },
        {
          id: "pullup",
          name: "מתח או משיכה עליונה",
          muscle: "גב",
          sets: 3,
          reps: 8,
          unit: "גוף",
          step: 0,
          tip: "מתחילים מתלייה מלאה ומושכים עד שהסנטר מעל המוט. אפשר להשתמש בגומייה לעזרה.",
        },
        {
          id: "curl",
          name: "כפיפת מרפקים",
          muscle: "יד קדמית",
          sets: 2,
          reps: 12,
          unit: "ק״ג",
          step: 1,
          tip: "מרפקים צמודים לגוף, בלי להניף את הגב. המשקל הוא של כל משקולת.",
        },
      ],
    },
    {
      id: "c",
      letter: "C",
      title: "גוף מלא",
      minutes: 40,
      equipment: "מוט, משקולות יד",
      exercises: [
        {
          id: "deadlift",
          name: "דדליפט",
          muscle: "גב תחתון ורגליים",
          sets: 3,
          reps: 5,
          unit: "ק״ג",
          step: 5,
          tip: "המוט מעל אמצע כף הרגל, גב ניטרלי, דוחפים את הרצפה עם הרגליים.",
        },
        {
          id: "pushup",
          name: "שכיבות סמיכה",
          muscle: "חזה וידיים",
          sets: 3,
          reps: 10,
          unit: "גוף",
          step: 0,
          tip: "גוף ישר מהראש לעקבים, חזה יורד עד כמעט הרצפה. אפשר לבצע על הברכיים.",
        },
        {
          id: "goblet",
          name: "סקוואט גביע",
          muscle: "ירכיים",
          sets: 3,
          reps: 12,
          unit: "ק״ג",
          step: 2,
          tip: "משקולת צמודה לחזה, ברכיים החוצה, גו זקוף לאורך הירידה.",
        },
        {
          id: "dbrow",
          name: "חתירה במשקולת יד",
          muscle: "גב",
          sets: 3,
          reps: 10,
          unit: "ק״ג",
          step: 2,
          tip: "יד וברך אחת על הספסל, מושכים את המשקולת לכיוון המותן. לכל צד.",
        },
        {
          id: "deadbug",
          name: "דד באג",
          muscle: "ליבה",
          sets: 3,
          reps: 10,
          unit: "גוף",
          step: 0,
          tip: "גב תחתון צמוד לרצפה, מושיטים יד ורגל נגדיות לאט. כל חזרה היא שני צדדים.",
        },
      ],
    },
  ] as ProgramWorkout[],
};

export const allExercises: Exercise[] = program.workouts.flatMap((w) => w.exercises);
export const findExercise = (id: string) => allExercises.find((e) => e.id === id);
