import type { Exercise } from "./data";

/** טיוטת אימון שלא הסתיים: נשמרת אחרי כל שינוי, כדי שסגירה בטעות, רענון או קריסה לא יאבדו סטים */
export interface Draft {
  workoutId: string;
  /** מתי נשמרה לאחרונה (ms) */
  savedAt: number;
  /** מתי האימון התחיל (ms), לחישוב משך האימון */
  startedAt: number;
  /** התרגילים בפועל, כולל החלפות וערכים שהותאמו */
  exercises: Exercise[];
  exIndex: number;
  setIndex: number;
  log: { ex: number; weight: number; reps: number }[];
  weights: number[];
  reps: number[];
  /** כל הסטים בוצעו וממתינים לדירוג המאמץ */
  done: boolean;
}

const KEY = "e2e:draft";
/** טיוטה ישנה מזה כבר לא רלוונטית (למשל אימון שננטש אתמול) */
export const DRAFT_MAX_AGE_MS = 12 * 60 * 60 * 1000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const defaultStore = (): Store | null => (typeof localStorage === "undefined" ? null : localStorage);

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function valid(d: unknown): d is Draft {
  if (!d || typeof d !== "object") return false;
  const x = d as Draft;
  if (typeof x.workoutId !== "string" || !isNum(x.savedAt) || !isNum(x.startedAt)) return false;
  if (!Array.isArray(x.exercises) || x.exercises.length === 0) return false;
  if (!x.exercises.every((e) => e && typeof e.id === "string" && isNum(e.sets) && isNum(e.reps))) return false;
  const n = x.exercises.length;
  if (!isNum(x.exIndex) || x.exIndex < 0 || x.exIndex >= n) return false;
  if (!isNum(x.setIndex) || x.setIndex < 0 || x.setIndex >= x.exercises[x.exIndex].sets) return false;
  if (!Array.isArray(x.weights) || x.weights.length !== n || !x.weights.every(isNum)) return false;
  if (!Array.isArray(x.reps) || x.reps.length !== n || !x.reps.every(isNum)) return false;
  if (!Array.isArray(x.log) || !x.log.every((l) => l && isNum(l.ex) && l.ex >= 0 && l.ex < n && isNum(l.weight) && isNum(l.reps))) return false;
  return typeof x.done === "boolean";
}

export function saveDraft(d: Omit<Draft, "savedAt">, now = Date.now(), store: Store | null = defaultStore()): void {
  try {
    store?.setItem(KEY, JSON.stringify({ ...d, savedAt: now }));
  } catch {
    /* אחסון מלא או חסום: האימון ממשיך לעבוד, רק בלי טיוטה */
  }
}

export function clearDraft(store: Store | null = defaultStore()): void {
  try {
    store?.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** מחזיר את הטיוטה רק אם היא תקינה, שייכת לאימון הזה, ולא ישנה מדי. אחרת מוחק אותה */
export function loadDraft(workoutId: string, now = Date.now(), store: Store | null = defaultStore()): Draft | null {
  if (!store) return null;
  let raw: string | null;
  try {
    raw = store.getItem(KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    clearDraft(store);
    return null;
  }
  if (!valid(parsed) || now - parsed.savedAt > DRAFT_MAX_AGE_MS || parsed.savedAt > now + 60_000) {
    clearDraft(store);
    return null;
  }
  return parsed.workoutId === workoutId ? parsed : null;
}

/** האם יש טיוטה שאפשר להמשיך (לתצוגה במסך הבית) */
export const hasDraft = (workoutId: string, now = Date.now(), store: Store | null = defaultStore()): boolean => {
  const d = loadDraft(workoutId, now, store);
  return d !== null && (d.log.length > 0 || d.done);
};
