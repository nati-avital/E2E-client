import { useStore } from "./store";

/** לשון הפנייה למשתמש: נקבה, זכר, או ניטרלית (ברבים / ניסוח כללי) */
export type Address = "f" | "m" | "n";

export const ADDRESS_OPTIONS: { id: Address; title: string; example: string }[] = [
  { id: "f", title: "לשון נקבה", example: "למשל: בחרי, לחצי" },
  { id: "m", title: "לשון זכר", example: "למשל: בחר, לחץ" },
  { id: "n", title: "ניטרלית", example: "למשל: בחרו, לחצו" },
];

export const pick = (a: Address, f: string, m: string, n: string = f): string => (a === "f" ? f : a === "m" ? m : n);

/** מחזיר פונקציה שבוחרת את הניסוח לפי לשון הפנייה ששמורה בפרופיל */
export function useG(): (f: string, m: string, n?: string) => string {
  const a = useStore().profile.address;
  return (f, m, n) => pick(a, f, m, n);
}
