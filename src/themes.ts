import { useSyncExternalStore } from "react";

export interface Design {
  id: string;
}

export interface ThemeInfo {
  id: string;
  /** מפתח תרגום לשם העיצוב */
  name: string;
  dark: boolean;
  /** צבעי התצוגה המקדימה בבורר */
  bg: string;
  surface: string;
  accent: string;
  c2: string;
}

/** זכוכית נוזלית היא ברירת המחדל; השאר זמינים מהבורר בפרופיל ובמסך הפתיחה */
// i18n-key
export const THEMES: ThemeInfo[] = [
  { id: "glass", name: "זכוכית נוזלית", dark: true, bg: "#0a0a1f", surface: "#2a2f55", accent: "#8ad0ff", c2: "#c4b5fd" },
  { id: "violet", name: "סגול", dark: true, bg: "#0d0a16", surface: "#171227", accent: "#a78bfa", c2: "#5eead4" },
  { id: "energy", name: "אנרגיה", dark: true, bg: "#0b0d10", surface: "#15181d", accent: "#c6ff3d", c2: "#38bdf8" },
  { id: "ocean", name: "אוקיינוס", dark: true, bg: "#07131a", surface: "#0e202b", accent: "#2dd4ee", c2: "#a78bfa" },
  { id: "sunset", name: "שקיעה", dark: true, bg: "#130d0f", surface: "#1f1518", accent: "#ff7a45", c2: "#ff4d8d" },
  { id: "mint", name: "מנטה", dark: false, bg: "#f1f7f4", surface: "#ffffff", accent: "#12b76a", c2: "#2e90fa" },
  { id: "sky", name: "שמיים", dark: false, bg: "#f4f6fb", surface: "#ffffff", accent: "#3b6cff", c2: "#12b8a6" },
];

const KEY = "e2e:theme";

function initial(): string {
  try {
    const v = typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
    if (v && THEMES.some((t) => t.id === v)) return v;
  } catch {
    /* אחסון חסום */
  }
  return "glass";
}

let current = initial();
const listeners = new Set<() => void>();

export const getTheme = (): ThemeInfo => THEMES.find((t) => t.id === current) ?? THEMES[0];

/** צבע הרקע של העמוד והדפדפן, כדי שגם מחוץ לאפליקציה (שוליים, שורת הכתובת) יתאים */
function applyToDocument() {
  if (typeof document === "undefined") return;
  const th = getTheme();
  document.documentElement.style.setProperty("--shell-bg", th.bg);
  document.documentElement.style.colorScheme = th.dark ? "dark" : "light";
  document.documentElement.style.color = th.dark ? "#fff" : "#11231b";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", th.bg);
}

export function setTheme(id: string): void {
  if (id === current || !THEMES.some((t) => t.id === id)) return;
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* ignore */
  }
  applyToDocument();
  listeners.forEach((l) => l());
}

applyToDocument();

export function useTheme(): ThemeInfo {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
  return getTheme();
}
