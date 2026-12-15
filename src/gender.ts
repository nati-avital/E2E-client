import { getLang, t } from "./i18n";
import { useStore } from "./store";

/** לשון הפנייה למשתמש: נקבה, זכר, או ניטרלית (ברבים / ניסוח כללי) */
export type Address = "f" | "m" | "n";

export const ADDRESS_OPTIONS: { id: Address; title: string; example: string }[] = [
  { id: "f", title: "לשון נקבה", example: "למשל: בחרי, לחצי" }, // i18n-key
  { id: "m", title: "לשון זכר", example: "למשל: בחר, לחץ" }, // i18n-key
  { id: "n", title: "ניטרלית", example: "למשל: בחרו, לחצו" }, // i18n-key
];

export const pick = (a: Address, f: string, m: string, n: string = f): string => (a === "f" ? f : a === "m" ? m : n);

/** מחזיר פונקציה שבוחרת את הניסוח לפי לשון הפנייה ששמורה בפרופיל */
export function useG(): (f: string, m: string, n?: string) => string {
  const a = useStore().profile.address;
  // באנגלית אין לשון זכר/נקבה: משתמשים בניסוח הניטרלי
  return (f, m, n) => (getLang() === "en" ? t(n ?? f) : pick(a, f, m, n));
}
