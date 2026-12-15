import type { Exercise, Level } from "./data";

/**
 * משקל התחלתי מוצע לתרגיל שעוד לא תועד, לפי משקל הגוף, הרמה והגובה.
 *
 * זו נקודת פתיחה שמרנית בלבד, לא מדידה: יחס ממשקל הגוף לעומס שמתאים למתחילים ל-8–10 חזרות
 * עם עוד כ-2 חזרות בכוח. בהמשך ההתקדמות נקבעת לפי הביצוע בפועל ודירוג המאמץ.
 * במשקולות יד הערך הוא של כל משקולת.
 */
const RATIO: Record<string, number> = {
  bench: 0.35,
  incline_db: 0.12,
  lat_pulldown: 0.4,
  row: 0.35,
  dbrow: 0.15,
  deadlift: 0.5,
  ohp: 0.22,
  front_raise: 0.04,
  lat_raise: 0.04,
  arnold: 0.1,
  rear_fly: 0.035,
  face_pull: 0.15,
  curl: 0.08,
  hammer: 0.08,
  overhead_ext: 0.08,
  wrist_curl: 0.06,
  side_bend: 0.1,
  squat: 0.45,
  goblet: 0.2,
  rdl: 0.4,
  db_rdl: 0.15,
  leg_curl: 0.3,
  hip: 0.35,
  lunge: 0.1,
  calf_raise: 0.25,
};

/** תרגילי מוט: לא מציעים פחות ממשקל המוט הריק */
const BAR_KG = 20;
const BARBELL = new Set(["bench", "row", "deadlift", "squat", "rdl"]);

const LEVEL_FACTOR: Record<Level, number> = { beginner: 1, intermediate: 1.35, advanced: 1.7 };

export interface SuggestInput {
  /** משקל הגוף בק״ג. 0 או חסר = אין הצעה */
  bodyKg: number;
  /** גובה בס״מ. 0 או חסר = לא משפיע */
  heightCm?: number;
  level: Level;
}

/** משקל גוף גבוה ביחס לגובה: יחסי הכוח למשקל הגוף מנופחים (חלק מהמשקל אינו שריר), ולכן מקטינים את ההצעה */
function bmiFactor(bodyKg: number, heightCm?: number): number {
  if (!heightCm || heightCm < 100 || heightCm > 250) return 1;
  const m = heightCm / 100;
  const bmi = bodyKg / (m * m);
  return bmi > 26 ? Math.max(0.7, 26 / bmi) : 1;
}

export function suggestWeight(ex: Pick<Exercise, "id" | "unit" | "step">, input: SuggestInput): number {
  const ratio = RATIO[ex.id];
  if (ex.unit !== "ק״ג" || ratio === undefined) return 0;
  if (!Number.isFinite(input.bodyKg) || input.bodyKg < 20 || input.bodyKg > 400) return 0;
  const raw = input.bodyKg * ratio * LEVEL_FACTOR[input.level] * bmiFactor(input.bodyKg, input.heightCm);
  const step = ex.step > 0 ? ex.step : 1;
  let w = Math.max(step, Math.round(raw / step) * step);
  if (BARBELL.has(ex.id)) w = Math.max(BAR_KG, w);
  return +Math.min(w, 200).toFixed(1);
}
