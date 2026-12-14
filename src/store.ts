import { useSyncExternalStore } from "react";
import { todayWorkout, user } from "./data";

/* ───────── טיפוסים ───────── */

export interface SetLog {
  ex: string; // מזהה תרגיל
  weight: number;
  reps: number;
}

export interface WorkoutLog {
  id: string;
  date: string; // ISO
  title: string;
  sets: SetLog[];
  rpe: number;
  volumeKg: number;
}

export interface BodyWeightEntry {
  date: string; // ISO
  kg: number;
}

export interface State {
  workouts: WorkoutLog[];
  bodyWeights: BodyWeightEntry[];
  /** המשקלים המתוכננים לאימון הבא, לפי מזהה תרגיל */
  planWeights: Record<string, number>;
}

/* ───────── שמירה ב-localStorage ───────── */

const KEY = "e2e:v1";
const empty: State = { workouts: [], bodyWeights: [], planWeights: {} };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<State>;
    return {
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
      planWeights: parsed.planWeights && typeof parsed.planWeights === "object" ? parsed.planWeights : {},
    };
  } catch {
    return empty;
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* אחסון מלא או חסום – המצב נשאר בזיכרון בלבד */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// סנכרון בין לשוניות/חלונות
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

export const subscribeStore = subscribe;
export const getState = (): State => state;

/** מיזוג מצב מהענן: איחוד אימונים ושקילות לפי מזהה/תאריך, בלי למחוק נתונים מקומיים */
export function mergeRemote(remote: Partial<State>): void {
  const rw = Array.isArray(remote.workouts) ? remote.workouts : [];
  const rb = Array.isArray(remote.bodyWeights) ? remote.bodyWeights : [];
  const ids = new Set(state.workouts.map((w) => w.id));
  const dates = new Set(state.bodyWeights.map((b) => b.date));
  const workouts = [...state.workouts, ...rw.filter((w) => !ids.has(w.id))].sort((a, b) => a.date.localeCompare(b.date));
  const bodyWeights = [...state.bodyWeights, ...rb.filter((b) => !dates.has(b.date))].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const remoteWins = rw.length >= state.workouts.length && remote.planWeights;
  const planWeights = remoteWins ? { ...state.planWeights, ...remote.planWeights } : state.planWeights;
  if (workouts.length === state.workouts.length && bodyWeights.length === state.bodyWeights.length && !remoteWins) return;
  commit({ workouts, bodyWeights, planWeights });
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}

/* ───────── תאריכים ───────── */

const DAY = 86_400_000;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a: Date, b: Date) => startOfDay(a).getTime() === startOfDay(b).getTime();
/** תחילת השבוע הישראלי: יום ראשון */
const startOfWeek = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());

export function relativeDate(iso: string, now = new Date()): string {
  const days = Math.round((startOfDay(now).getTime() - startOfDay(new Date(iso)).getTime()) / DAY);
  if (days <= 0) return "היום";
  if (days === 1) return "אתמול";
  if (days < 7) return `לפני ${days} ימים`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "לפני שבוע";
  if (weeks < 5) return `לפני ${weeks} שבועות`;
  return new Date(iso).toLocaleDateString("he-IL", { day: "numeric", month: "long" });
}

/* ───────── התאמת האימון הבא ───────── */

export interface Adjustment {
  ex: string;
  delta: number;
  text: string;
}

/** מה משתנה באימון הבא, לפי דירוג המאמץ (RPE). אותה לוגיקה גם מוצגת וגם נשמרת. */
export function computeAdjustments(rpe: number): { changes: Adjustment[]; notes: string[] } {
  if (rpe <= 6) {
    return {
      changes: [
        { ex: "squat", delta: 5, text: "סקוואט עם מוט: +5 ק״ג באימון הבא (היה לך מרווח גדול)" },
        { ex: "rdl", delta: 2.5, text: "דדליפט רומני: +2.5 ק״ג באימון הבא" },
      ],
      notes: [],
    };
  }
  if (rpe <= 8) {
    return {
      changes: [{ ex: "squat", delta: 2.5, text: "סקוואט עם מוט: +2.5 ק״ג באימון הבא" }],
      notes: ["שאר התרגילים נשארים – מגדילים חזרות בהדרגה"],
    };
  }
  return {
    changes: [],
    notes: [
      "המשקלים נשארים כמו היום",
      "אם גם האימון הבא ידורג 9 ומעלה – כדאי להכניס שבוע הורדת עומס (Deload)",
    ],
  };
}

/** המשקל ההתחלתי של תרגיל באימון: מהתוכנית שנשמרה, ואחרת מברירת המחדל */
export function plannedWeight(exId: string, fallback: number, s: State = state): number {
  return s.planWeights[exId] ?? fallback;
}

/* ───────── פעולות ───────── */

export function saveWorkout(sets: SetLog[], rpe: number): void {
  const volumeKg = sets.reduce((sum, s) => {
    const ex = todayWorkout.exercises.find((e) => e.id === s.ex);
    return ex?.unit === "ק״ג" ? sum + s.weight * s.reps : sum;
  }, 0);

  const workout: WorkoutLog = {
    id: `${Date.now()}`,
    date: new Date().toISOString(),
    title: todayWorkout.title,
    sets,
    rpe,
    volumeKg,
  };

  // המשקל שהתבצע בפועל (הגבוה ביותר לכל תרגיל) + ההתאמה לפי RPE
  const done: Record<string, number> = {};
  for (const s of sets) done[s.ex] = Math.max(done[s.ex] ?? 0, s.weight);
  const planWeights = { ...state.planWeights };
  for (const ex of todayWorkout.exercises) {
    if (ex.unit === "ק״ג" && done[ex.id] !== undefined) planWeights[ex.id] = done[ex.id];
  }
  for (const c of computeAdjustments(rpe).changes) {
    if (planWeights[c.ex] !== undefined) planWeights[c.ex] = +(planWeights[c.ex] + c.delta).toFixed(1);
  }

  commit({ ...state, workouts: [...state.workouts, workout], planWeights });
}

export function addBodyWeight(kg: number): void {
  if (!Number.isFinite(kg) || kg < 20 || kg > 400) return;
  commit({ ...state, bodyWeights: [...state.bodyWeights, { date: new Date().toISOString(), kg }] });
}

export function resetAll(): void {
  commit(empty);
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2);
}

/* ───────── נתונים נגזרים ───────── */

export type DayStatus = "done" | "rest" | "today" | "planned" | "optional";

/** ימי האימון בשבוע: א׳, ג׳, ה׳ (שבת – אופציונלי) */
const TRAIN_DAYS = [0, 2, 4];
const DAY_NAMES = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

export function weekStrip(s: State, now = new Date()): { day: string; status: DayStatus }[] {
  const start = startOfWeek(now);
  return DAY_NAMES.map((day, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    const trained = s.workouts.some((w) => sameDay(new Date(w.date), d));
    let status: DayStatus;
    if (trained) status = "done";
    else if (sameDay(d, now)) status = "today";
    else if (d < startOfDay(now)) status = "rest";
    else status = TRAIN_DAYS.includes(i) ? "planned" : i === 6 ? "optional" : "rest";
    return { day, status };
  });
}

export function trainedToday(s: State, now = new Date()): boolean {
  return s.workouts.some((w) => sameDay(new Date(w.date), now));
}

function workoutsInWeek(s: State, weekStart: Date): WorkoutLog[] {
  const end = weekStart.getTime() + 7 * DAY;
  return s.workouts.filter((w) => {
    const t = new Date(w.date).getTime();
    return t >= weekStart.getTime() && t < end;
  });
}

/** רצף שבועות רצופים שבהם הושג יעד האימונים. השבוע הנוכחי נספר רק אם היעד כבר הושג. */
export function weeklyStreak(s: State, now = new Date()): number {
  let weekStart = startOfWeek(now);
  let streak = 0;
  if (workoutsInWeek(s, weekStart).length >= user.weeklyGoal) streak++;
  for (let i = 1; i < 520; i++) {
    weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
    if (workoutsInWeek(s, weekStart).length >= user.weeklyGoal) streak++;
    else break;
  }
  return streak;
}

/** נפח אימון (בטונות) ב-8 השבועות האחרונים, מהישן לחדש */
export function weeklyVolume(s: State, now = new Date()): { label: string; value: number }[] {
  const thisWeek = startOfWeek(now);
  return Array.from({ length: 8 }, (_, i) => {
    const ws = new Date(thisWeek.getFullYear(), thisWeek.getMonth(), thisWeek.getDate() - (7 - i) * 7);
    const kg = workoutsInWeek(s, ws).reduce((sum, w) => sum + w.volumeKg, 0);
    return { label: `ש${i + 1}`, value: kg / 1000 };
  });
}

export interface RecordRow {
  name: string;
  value: string;
  date: string;
  isNew: boolean;
}

/** שיא אישי לכל תרגיל עם משקל: המשקל הגבוה ביותר (ובשוויון – יותר חזרות) */
export function personalRecords(s: State, now = new Date()): RecordRow[] {
  const rows: (RecordRow & { weight: number })[] = [];
  for (const ex of todayWorkout.exercises) {
    if (ex.unit !== "ק״ג") continue;
    let best: { weight: number; reps: number; date: string } | null = null;
    for (const w of s.workouts) {
      for (const set of w.sets) {
        if (set.ex !== ex.id || set.weight <= 0) continue;
        if (!best || set.weight > best.weight || (set.weight === best.weight && set.reps > best.reps)) {
          best = { weight: set.weight, reps: set.reps, date: w.date };
        }
      }
    }
    if (best) {
      const ageDays = (now.getTime() - new Date(best.date).getTime()) / DAY;
      rows.push({
        name: ex.name,
        value: `${best.weight} ק״ג × ${best.reps}`,
        date: relativeDate(best.date, now),
        isNew: ageDays < 7,
        weight: best.weight,
      });
    }
  }
  return rows.sort((a, b) => b.weight - a.weight);
}

export function workoutCount(s: State): number {
  return s.workouts.length;
}
