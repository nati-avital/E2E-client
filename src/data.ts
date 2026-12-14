export interface Exercise {
  id: string;
  name: string;
  muscle: string;
  sets: number;
  reps: number;
  weight: number;
  unit: "ק״ג" | "שניות";
  tip: string;
}

export const user = {
  name: "נועה",
  streakDays: 12,
  weeklyGoal: 3,
  plan: "כוח ותנועתיות · 3 אימונים בשבוע",
};

export const readiness = {
  score: 82,
  label: "מוכנה לאימון",
  sleep: "7:24",
  hrv: 58,
  restingHr: 54,
};

export const week = [
  { day: "א׳", status: "done" as const },
  { day: "ב׳", status: "rest" as const },
  { day: "ג׳", status: "today" as const },
  { day: "ד׳", status: "rest" as const },
  { day: "ה׳", status: "planned" as const },
  { day: "ו׳", status: "rest" as const },
  { day: "ש׳", status: "optional" as const },
];

export const todayWorkout = {
  title: "כוח – פלג גוף תחתון",
  subtitle: "שבוע 3 מתוך 8 · אימון B",
  minutes: 32,
  equipment: "משקולות יד, מוט",
  exercises: [
    {
      id: "squat",
      name: "סקוואט עם מוט",
      muscle: "ירכיים וישבן",
      sets: 4,
      reps: 8,
      weight: 40,
      unit: "ק״ג",
      tip: "ברכיים בכיוון האצבעות, גב ניטרלי, ירידה עד שהירך מקבילה לרצפה.",
    },
    {
      id: "rdl",
      name: "דדליפט רומני",
      muscle: "ירך אחורית",
      sets: 3,
      reps: 10,
      weight: 30,
      unit: "ק״ג",
      tip: "דוחפים את האגן לאחור, המוט צמוד לרגליים, ברכיים כפופות מעט.",
    },
    {
      id: "lunge",
      name: "מכרע הליכה",
      muscle: "ירכיים וישבן",
      sets: 3,
      reps: 12,
      weight: 8,
      unit: "ק״ג",
      tip: "צעד ארוך, ברך אחורית יורדת לכיוון הרצפה, גו זקוף.",
    },
    {
      id: "hip",
      name: "גשר ירכיים",
      muscle: "ישבן",
      sets: 3,
      reps: 12,
      weight: 20,
      unit: "ק״ג",
      tip: "סנטר לחזה, דחיפה דרך העקבים, עצירה של שנייה למעלה.",
    },
    {
      id: "plank",
      name: "פלאנק",
      muscle: "ליבה",
      sets: 3,
      reps: 40,
      weight: 0,
      unit: "שניות",
      tip: "קו ישר מהכתפיים לעקבים, בטן אסופה, נשימה רגועה.",
    },
  ] as Exercise[],
};

export const weeklyVolume = [
  { label: "ש1", value: 5.1 },
  { label: "ש2", value: 5.8 },
  { label: "ש3", value: 6.2 },
  { label: "ש4", value: 4.3 },
  { label: "ש5", value: 6.6 },
  { label: "ש6", value: 7.1 },
  { label: "ש7", value: 7.4 },
  { label: "ש8", value: 7.9 },
];

export const records = [
  { name: "סקוואט", value: "45 ק״ג × 6", date: "לפני 3 ימים", isNew: true },
  { name: "דדליפט רומני", value: "35 ק״ג × 8", date: "לפני שבוע", isNew: false },
  { name: "לחיצת חזה", value: "30 ק״ג × 8", date: "לפני שבועיים", isNew: false },
  { name: "ריצה 5 ק״מ", value: "29:40 דק׳", date: "לפני 10 ימים", isNew: false },
];

export const bodyWeight = [68.4, 68.1, 67.9, 68.0, 67.6, 67.3, 67.4, 67.0];

export const coachPrompts = [
  "יש לי רק 20 דקות היום",
  "ישנתי רע, להתאמן?",
  "מה לאכול אחרי אימון?",
  "למה העליתם לי משקל?",
];

export const coachReplies: Record<string, string> = {
  "יש לי רק 20 דקות היום":
    "אין בעיה. קיצרתי את אימון היום ל-20 דקות: סקוואט 3×8, דדליפט רומני 3×10 ופלאנק 2×40 שניות. המכרעים וגשר הירכיים עוברים לאימון של יום חמישי.",
  "ישנתי רע, להתאמן?":
    "לפי השעון ישנת 5:10 שעות וה-HRV נמוך ב-18% מהממוצע שלך. הצעה: אותו אימון בעצימות מופחתת (RPE 6 במקום 8), או 25 דקות הליכה ומתיחות. מה מתאים לך?",
  "מה לאכול אחרי אימון?":
    "כלל אצבע טוב: ארוחה עם חלבון ופחמימה בשעתיים שאחרי האימון. למשל יוגורט עם גרנולה ופרי, או חביתה עם לחם מלא וסלט. לתוכנית תזונה אישית כדאי להתייעץ עם דיאטנית.",
  "למה העליתם לי משקל?":
    "בסקוואט באימון הקודם השלמת את כל 4 הסטים ודירגת את המאמץ RPE 7. זה סימן שיש מרווח, אז העליתי 2.5 ק״ג. אם זה מרגיש כבד מדי, דרגי RPE 9 והמשקל יחזור.",
};

export const coachFallback =
  "בדמו הזה המאמן עונה על השאלות המוכנות למטה. בגרסה המלאה הוא מחובר להיסטוריית האימונים, לשעון ולמטרות שלך, ועונה בעברית חופשית.";
