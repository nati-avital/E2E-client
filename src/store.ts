import { useSyncExternalStore } from "react";
import { TRAIN_DAYS, allExercises, buildProgram, findExercise, type Program, type ProgramWorkout } from "./data";

/* ───────── טיפוסים ───────── */

export interface SetLog {
  ex: string; // מזהה תרגיל
  weight: number;
  reps: number;
}

export interface WorkoutLog {
  id: string;
  date: string; // ISO
  workoutId: string;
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
  profile: { name: string };
  /** השרירים שהמשתמש בחר לחזק */
  muscles: string[];
  /** ימי אימון בשבוע */
  days: number;
}

/* ───────── שמירה ב-localStorage ───────── */

const KEY = "e2e:v2"; // v2: איפוס נתוני הבדיקה, וקטלוג שרירים חדש
const empty: State = { workouts: [], bodyWeights: [], planWeights: {}, profile: { name: "" }, muscles: [], days: 3 };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<State>;
    return {
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
      planWeights: parsed.planWeights && typeof parsed.planWeights === "object" ? parsed.planWeights : {},
      profile: { name: typeof parsed.profile?.name === "string" ? parsed.profile.name : "" },
      muscles: Array.isArray(parsed.muscles) ? parsed.muscles.filter((m) => typeof m === "string") : [],
      days: typeof parsed.days === "number" && parsed.days >= 2 && parsed.days <= 5 ? parsed.days : 3,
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
  if (
    workouts.length === state.workouts.length &&
    bodyWeights.length === state.bodyWeights.length &&
    !remoteWins &&
    !(state.muscles.length === 0 && (remote.muscles?.length ?? 0) > 0) &&
    (state.profile.name || !remote.profile?.name) === state.profile.name
  )
    return;
  const name = state.profile.name || (typeof remote.profile?.name === "string" ? remote.profile.name : "");
  const useRemotePlan = state.muscles.length === 0 && Array.isArray(remote.muscles) && remote.muscles.length > 0;
  commit({
    workouts,
    bodyWeights,
    planWeights,
    profile: { name },
    muscles: useRemotePlan ? (remote.muscles as string[]) : state.muscles,
    days: useRemotePlan && typeof remote.days === "number" ? remote.days : state.days,
  });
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
export function computeAdjustments(rpe: number, workout: ProgramWorkout): { changes: Adjustment[]; notes: string[] } {
  const loaded = workout.exercises.filter((e) => e.unit === "ק״ג" && e.step > 0);
  const label = (e: (typeof loaded)[number], mult: number) => {
    const delta = +(e.step * mult).toFixed(1);
    return { ex: e.id, delta, text: `${e.name}: +${delta} ק״ג באימון הבא` };
  };
  if (rpe <= 6) {
    return { changes: loaded.map((e) => label(e, 2)), notes: ["האימון היה קל, אז מעלים בכל התרגילים עם משקל."] };
  }
  if (rpe <= 8) {
    return {
      changes: loaded.slice(0, 1).map((e) => label(e, 1)),
      notes: ["שאר התרגילים נשארים באותו משקל. כדאי להוסיף חזרות לפני שמעלים."],
    };
  }
  return {
    changes: [],
    notes: [
      "המשקלים נשארים כמו היום.",
      "אם גם האימון הבא ידורג 9 ומעלה, כדאי לשקול שבוע קל יותר.",
    ],
  };
}

/** המשקל ההתחלתי של תרגיל באימון: מהתוכנית שנשמרה, ואחרת מברירת המחדל */
export function plannedWeight(exId: string, fallback: number, s: State = state): number {
  return s.planWeights[exId] ?? fallback;
}

/* ───────── פעולות ───────── */

export function saveWorkout(workout: ProgramWorkout, sets: SetLog[], rpe: number): void {
  const volumeKg = sets.reduce((sum, s) => (findExercise(s.ex)?.unit === "ק״ג" ? sum + s.weight * s.reps : sum), 0);

  const log: WorkoutLog = {
    id: `${Date.now()}`,
    date: new Date().toISOString(),
    workoutId: workout.id,
    title: workout.title,
    sets,
    rpe,
    volumeKg,
  };

  // המשקל שהתבצע בפועל (הגבוה ביותר לכל תרגיל) + ההתאמה לפי RPE
  const done: Record<string, number> = {};
  for (const s of sets) done[s.ex] = Math.max(done[s.ex] ?? 0, s.weight);
  const planWeights = { ...state.planWeights };
  for (const ex of workout.exercises) {
    if (ex.unit === "ק״ג" && done[ex.id] !== undefined) planWeights[ex.id] = done[ex.id];
  }
  for (const c of computeAdjustments(rpe, workout).changes) {
    if (planWeights[c.ex] !== undefined && planWeights[c.ex] > 0) {
      planWeights[c.ex] = +(planWeights[c.ex] + c.delta).toFixed(1);
    }
  }

  commit({ ...state, workouts: [...state.workouts, log], planWeights });
}

export function setName(name: string): void {
  commit({ ...state, profile: { name: name.trim().slice(0, 40) } });
}

let programCache: { key: string; value: Program } | null = null;
/** התוכנית הנוכחית, נגזרת מהשרירים שנבחרו */
export function getProgram(s: State): Program {
  const key = `${s.days}|${s.muscles.join(",")}`;
  if (programCache?.key !== key) programCache = { key, value: buildProgram(s.muscles, s.days) };
  return programCache.value;
}

/** יעד האימונים השבועי בפועל (התוכנית עשויה להקטין את מספר הימים) */
export const goalOf = (s: State): number => getProgram(s).weeklyGoal || s.days;

export function setPlan(muscles: string[], days: number): void {
  commit({ ...state, muscles, days });
}

/** האימון הבא בסבב, לפי מספר האימונים שבוצעו */
export function nextWorkout(s: State): ProgramWorkout | null {
  const { workouts } = getProgram(s);
  return workouts.length ? workouts[s.workouts.length % workouts.length] : null;
}

/** כמה אימונים בוצעו בשבוע הנוכחי */
export function doneThisWeek(s: State, now = new Date()): number {
  return workoutsInWeek(s, startOfWeek(now)).length;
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
    else status = (TRAIN_DAYS[goalOf(s)] ?? []).includes(i) ? "planned" : i === 6 ? "optional" : "rest";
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
  if (workoutsInWeek(s, weekStart).length >= goalOf(s)) streak++;
  for (let i = 1; i < 520; i++) {
    weekStart = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() - 7);
    if (workoutsInWeek(s, weekStart).length >= goalOf(s)) streak++;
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
  for (const ex of allExercises) {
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
