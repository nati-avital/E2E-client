import { t } from "./i18n";

/** בדיקת בוקר שהמשתמשת מזינה בעצמה (אין חיבור לשעון באתר). כל השדות אופציונליים חוץ מהתאריך */
export interface CheckIn {
  /** יום (YYYY-MM-DD, שעון מקומי) */
  date: string;
  sleepH?: number;
  restingHr?: number;
  hrv?: number;
  /** אנרגיה 1–5 */
  energy?: number;
}

export interface Readiness {
  /** האם מומלץ אימון קל היום */
  light: boolean;
  reasons: string[];
}

export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const MIN_BASELINE = 4;

/** נקודת ייחוס אישית: חציון של עד 14 הבדיקות הקודמות. צריך לפחות 4, אחרת אין השוואה */
function baseline(history: CheckIn[], pick: (c: CheckIn) => number | undefined): number | null {
  const vals = history
    .map(pick)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v))
    .slice(-14);
  return vals.length >= MIN_BASELINE ? median(vals) : null;
}

/**
 * כללים שקופים ושמרניים: ישנת פחות מ-6 שעות, אנרגיה נמוכה, דופק מנוחה גבוה ב-7 פעימות ומעלה מהרגיל,
 * או HRV נמוך ב-20% ומעלה מהרגיל. זו המלצה בלבד, לא הערכה רפואית.
 */
export function assessReadiness(all: CheckIn[], today: CheckIn | undefined): Readiness {
  const reasons: string[] = [];
  if (!today) return { light: false, reasons };
  const history = all.filter((c) => c.date < today.date).sort((a, b) => a.date.localeCompare(b.date));
  if (today.sleepH !== undefined && today.sleepH < 6) reasons.push(t("ישנת {h} שעות, פחות מ-6", { h: +today.sleepH.toFixed(1) }));
  if (today.energy !== undefined && today.energy <= 2) reasons.push(t("האנרגיה שדיווחת נמוכה"));
  const hrBase = baseline(history, (c) => c.restingHr);
  if (today.restingHr !== undefined && hrBase !== null && today.restingHr - hrBase >= 7) {
    reasons.push(t("דופק המנוחה גבוה ב-{n} פעימות מהרגיל", { n: Math.round(today.restingHr - hrBase) }));
  }
  const hrvBase = baseline(history, (c) => c.hrv);
  if (today.hrv !== undefined && hrvBase !== null && today.hrv <= hrvBase * 0.8) {
    reasons.push(t("ה-HRV נמוך ב-{n}% מהרגיל", { n: Math.round((1 - today.hrv / hrvBase) * 100) }));
  }
  return { light: reasons.length > 0, reasons };
}

export const validCheckIn = (c: Partial<CheckIn>): boolean => {
  const ok = (v: number | undefined, lo: number, hi: number) => v === undefined || (Number.isFinite(v) && v >= lo && v <= hi);
  const any = [c.sleepH, c.restingHr, c.hrv, c.energy].some((v) => v !== undefined);
  return any && ok(c.sleepH, 0, 16) && ok(c.restingHr, 30, 140) && ok(c.hrv, 5, 300) && ok(c.energy, 1, 5);
};
