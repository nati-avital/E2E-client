import { useSyncExternalStore } from "react";
import { en } from "./en";

/**
 * שתי שפות: עברית (ברירת מחדל, RTL) ואנגלית (LTR).
 * הטקסט בקוד הוא בעברית והוא המפתח: t("שלום") מחזיר "Hello" באנגלית.
 * חסר תרגום? מוצג הטקסט העברי (ובדיקה אוטומטית נכשלת, כך שזה לא מגיע לפרסום).
 */
export type Lang = "he" | "en";

const KEY = "e2e:lang";

function initial(): Lang {
  try {
    const v = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
    if (v === "he" || v === "en") return v;
  } catch {
    /* אחסון חסום */
  }
  return "he";
}

let lang: Lang = initial();
const listeners = new Set<() => void>();

export const getLang = (): Lang => lang;
export const isRtl = (): boolean => lang === "he";

export function t(he: string, params?: Record<string, string | number>): string {
  let s = lang === "en" ? (en[he] ?? he) : he;
  if (params) s = s.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k]) : m));
  return s;
}

function applyToDocument() {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  document.title = t("E2E – אפליקציית כושר");
}

export function setLang(next: Lang): void {
  if (next === lang) return;
  lang = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  applyToDocument();
  listeners.forEach((l) => l());
}

/** מרנדר מחדש את הרכיב כשהשפה משתנה */
export function useLang(): Lang {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => lang,
  );
}

applyToDocument();
