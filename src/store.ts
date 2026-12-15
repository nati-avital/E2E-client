import { clearDraft } from "./draft";
import { t } from "./i18n";
import { locale } from "./labels";
import { suggestWeight } from "./suggest";
import { assessReadiness, dayKey, validCheckIn, type CheckIn } from "./readiness";
import { useSyncExternalStore } from "react";
import type { Address } from "./gender";
import {
  BALANCED_MUSCLES,
  categoryOfMuscle,
  TRAIN_DAYS,
  allExercises,
  buildProgram,
  candidates,
  defaultPlanOptions,
  findExercise,
  library,
  tune,
  type Equip,
  type Exercise,
  type Goal,
  type Level,
  type Limit,
  type PlanOptions,
  type Program,
  type ProgramWorkout,
} from "./data";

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
  /** משך האימון בשניות (נמדד באפליקציה) */
  durationSec?: number;
}

export interface BodyWeightEntry {
  date: string; // ISO
  kg: number;
}

/** הערת התאמה: טקסט עברי (מפתח תרגום) עם פרמטרים. מחרוזת פשוטה = הערה ישנה שנשמרה כטקסט */
export type NoteParam = string | number | { kg: number };
export type Note = string | { k: string; p?: Record<string, NoteParam> };

export interface State {
  workouts: WorkoutLog[];
  bodyWeights: BodyWeightEntry[];
  /** המשקלים המתוכננים לאימון הבא, לפי מזהה תרגיל */
  planWeights: Record<string, number>;
  profile: Profile;
  /** השרירים שהמשתמש בחר לחזק */
  muscles: string[];
  /** ימי אימון בשבוע */
  days: number;
  /** חזרות/שניות מתוכננות לתרגילי משקל גוף שהתקדמו */
  planReps: Record<string, number>;
  /** החלפות תרגיל: תרגיל מקורי ← תרגיל חלופי */
  swaps: Record<string, string>;
  /** כמה אימוני הורדת עומס נשארו */
  deloadLeft: number;
  /** כמה אימונים עברו מאז הורדת העומס האחרונה */
  sinceDeload: number;
  /** ההתאמות (עם הסבר) שנעשו אחרי האימון האחרון. נשמרות כמפתח ופרמטרים, כדי להיות מוצגות בשפה הנוכחית */
  notes: Note[];
  /** מזהי אימונים שנמחקו: כדי שהסנכרון לא יחזיר אותם ממכשיר אחר */
  deletedIds: string[];
  /** עברה את מסך הפתיחה (בלי להתחבר) */
  welcomed: boolean;
  /** בדיקות בוקר שהוזנו ידנית (שינה, דופק מנוחה, HRV, אנרגיה) */
  checkins: CheckIn[];
  /** היום (YYYY-MM-DD) שבו נבחר אימון קל. ריק = אין */
  lightDay: string;
}

export interface Profile {
  name: string;
  /** לשון הפנייה בטקסטים */
  address: Address;
  /** ריק = עוד לא מילאה את שאלון ההצטרפות */
  goal: Goal | "";
  level: Level;
  equipment: Equip;
  minutes: number;
  limits: Limit[];
  consent: boolean;
  /** גובה בס״מ. 0 = לא הוזן */
  heightCm: number;
}

const emptyProfile: Profile = { name: "", address: "n", goal: "", level: "beginner", equipment: "home", minutes: 40, limits: [], consent: false, heightCm: 0 };

/* ───────── שמירה ב-localStorage ───────── */

const KEY = "e2e:v2"; // v2: איפוס נתוני הבדיקה, וקטלוג שרירים חדש
const empty: State = {
  workouts: [],
  bodyWeights: [],
  planWeights: {},
  profile: emptyProfile,
  muscles: [],
  days: 3,
  planReps: {},
  swaps: {},
  deloadLeft: 0,
  sinceDeload: 0,
  notes: [],
  deletedIds: [],
  welcomed: false,
  checkins: [],
  lightDay: "",
};

const asRecord = (v: unknown): Record<string, number> =>
  v && typeof v === "object" ? (v as Record<string, number>) : {};
const asStrings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

const asNotes = (v: unknown): Note[] =>
  Array.isArray(v)
    ? v.filter((x): x is Note => typeof x === "string" || (!!x && typeof x === "object" && typeof (x as { k?: unknown }).k === "string"))
    : [];

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<State>;
    return {
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : [],
      bodyWeights: Array.isArray(parsed.bodyWeights) ? parsed.bodyWeights : [],
      planWeights: parsed.planWeights && typeof parsed.planWeights === "object" ? parsed.planWeights : {},
      profile: { ...emptyProfile, ...(parsed.profile ?? {}), limits: asStrings(parsed.profile?.limits) as Limit[] },
      muscles: asStrings(parsed.muscles),
      days: typeof parsed.days === "number" && parsed.days >= 2 && parsed.days <= 5 ? parsed.days : 3,
      planReps: asRecord(parsed.planReps),
      swaps: (parsed.swaps && typeof parsed.swaps === "object" ? parsed.swaps : {}) as Record<string, string>,
      deloadLeft: typeof parsed.deloadLeft === "number" ? parsed.deloadLeft : 0,
      sinceDeload: typeof parsed.sinceDeload === "number" ? parsed.sinceDeload : 0,
      notes: asNotes(parsed.notes),
      deletedIds: asStrings(parsed.deletedIds),
      welcomed: parsed.welcomed === true,
      checkins: Array.isArray(parsed.checkins) ? parsed.checkins.filter((c): c is CheckIn => !!c && typeof c.date === "string") : [],
      lightDay: typeof parsed.lightDay === "string" ? parsed.lightDay : "",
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
  const deletedIds = [...new Set([...state.deletedIds, ...asStrings(remote.deletedIds)])];
  const gone = new Set(deletedIds);
  const rw = (Array.isArray(remote.workouts) ? remote.workouts : []).filter((w) => !gone.has(w.id));
  const rb = Array.isArray(remote.bodyWeights) ? remote.bodyWeights : [];
  const ids = new Set(state.workouts.map((w) => w.id));
  const dates = new Set(state.bodyWeights.map((b) => b.date));
  const workouts = [...state.workouts.filter((w) => !gone.has(w.id)), ...rw.filter((w) => !ids.has(w.id))].sort((a, b) => a.date.localeCompare(b.date));
  const bodyWeights = [...state.bodyWeights, ...rb.filter((b) => !dates.has(b.date))].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const rc = Array.isArray(remote.checkins) ? remote.checkins : [];
  const cdates = new Set(state.checkins.map((c) => c.date));
  const checkins = [...state.checkins, ...rc.filter((c) => c && typeof c.date === "string" && !cdates.has(c.date))].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const remoteWins = rw.length >= state.workouts.length && remote.planWeights;
  const planWeights = remoteWins ? { ...state.planWeights, ...remote.planWeights } : state.planWeights;
  if (
    deletedIds.length === state.deletedIds.length &&
    workouts.length === state.workouts.length &&
    bodyWeights.length === state.bodyWeights.length &&
    checkins.length === state.checkins.length &&
    !remoteWins &&
    !(state.muscles.length === 0 && (remote.muscles?.length ?? 0) > 0)
  )
    return;
  const useRemotePlan = state.muscles.length === 0 && Array.isArray(remote.muscles) && remote.muscles.length > 0;
  commit({
    ...state,
    workouts,
    deletedIds,
    bodyWeights,
    checkins,
    planWeights,
    planReps: remoteWins ? { ...state.planReps, ...asRecord(remote.planReps) } : state.planReps,
    profile: useRemotePlan ? { ...emptyProfile, ...remote.profile, name: state.profile.name || remote.profile?.name || "" } : state.profile,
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
  if (days <= 0) return t("היום");
  if (days === 1) return t("אתמול");
  if (days < 7) return t("לפני {n} ימים", { n: days });
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return t("לפני שבוע");
  if (weeks < 5) return t("לפני {n} שבועות", { n: weeks });
  return new Date(iso).toLocaleDateString(locale(), { day: "numeric", month: "long" });
}

/* ───────── התאמת האימון הבא ───────── */

export const isDeload = (s: State): boolean => s.deloadLeft > 0;

/** האם נבחר אימון קל להיום (לפי בדיקת הבוקר) */
export const isLightToday = (s: State, now = new Date()): boolean => s.lightDay === dayKey(now);
const easy = (s: State): boolean => isDeload(s) || isLightToday(s);

/** המשקל ההתחלתי של תרגיל באימון: מהתוכנית שנשמרה, ואחרת מברירת המחדל. בשבוע הורדת עומס: 90% */
export function plannedWeight(exId: string, fallback: number, s: State = state): number {
  const base = s.planWeights[exId];
  if (base === undefined) return fallback;
  return easy(s) ? Math.round(base * 0.9 * 2) / 2 : base;
}

/** המשקל האחרון שהוזן (ק״ג), או 0 */
export const latestBodyKg = (s: State = state): number => s.bodyWeights[s.bodyWeights.length - 1]?.kg ?? 0;

/** משקל התחלתי מוצע לתרגיל שעוד לא תועד (לפי משקל הגוף, הגובה והרמה). 0 = אין הצעה */
export function suggestedWeight(ex: Exercise, s: State = state): number {
  return suggestWeight(ex, { bodyKg: latestBodyKg(s), heightCm: s.profile.heightCm, level: s.profile.level });
}

/** האם כבר יש היסטוריה לתרגיל (ולכן לא מציעים משקל התחלתי) */
export const hasWeightHistory = (exId: string, s: State = state): boolean => s.planWeights[exId] !== undefined;

/** מכין אימון לביצוע: חזרות שהתקדמו, וסט אחד פחות בשבוע הורדת עומס */
export function prepareWorkout(w: ProgramWorkout, s: State = state): ProgramWorkout {
  return {
    ...w,
    exercises: w.exercises.map((e) => ({
      ...e,
      reps: s.planReps[e.id] ?? e.reps,
      sets: easy(s) ? Math.max(2, e.sets - 1) : e.sets,
    })),
  };
}

interface Adaptation {
  weights: Record<string, number>;
  reps: Record<string, number>;
  notes: Note[];
}

const kg = (n: number) => t("{n} ק״ג", { n: +n.toFixed(1) });
const note = (k: string, p?: Record<string, NoteParam>): Note => (p ? { k, p } : { k });

/** מציג הערת התאמה בשפה הנוכחית: מחרוזות בפרמטרים מתורגמות (שמות תרגילים, יחידות), ו-{kg} מעוצב כמשקל */
export function renderNote(n: Note): string {
  if (typeof n === "string") return n;
  const params: Record<string, string | number> = {};
  for (const [key, v] of Object.entries(n.p ?? {})) {
    params[key] = typeof v === "object" ? kg(v.kg) : typeof v === "string" ? t(v) : v;
  }
  return t(n.k, params);
}

/** ההתאמה אחרי אימון: התקדמות כפולה (קודם חזרות, אחר כך משקל) לפי הביצוע ודירוג המאמץ, עם משפט הסבר לכל שינוי */
function adapt(workout: ProgramWorkout, sets: SetLog[], rpe: number): Adaptation {
  const out: Adaptation = { weights: {}, reps: {}, notes: [] };
  for (const ex of workout.exercises) {
    const logged = sets.filter((l) => l.ex === ex.id);
    if (logged.length === 0) continue;
    const complete = logged.length >= ex.sets && logged.every((l) => l.reps >= ex.reps);
    if (ex.unit === "ק״ג") {
      const top = Math.max(...logged.map((l) => l.weight));
      if (top <= 0) continue;
      if (!complete) {
        out.weights[ex.id] = top;
        out.notes.push(note("{name}: נשאר {w}, כי לא הגעת לכל החזרות בכל הסטים.", { name: ex.name, w: { kg: top } }));
      } else if (rpe >= 9) {
        out.weights[ex.id] = top;
        out.notes.push(note("{name}: נשאר {w}, כי המאמץ היה גבוה (RPE {rpe}).", { name: ex.name, w: { kg: top }, rpe }));
      } else {
        const inc = rpe <= 6 ? ex.step * 2 : ex.step;
        out.weights[ex.id] = +(top + inc).toFixed(1);
        out.notes.push(note("{name}: +{inc} ({from} ← {to}), כי סיימת את כל החזרות ב-RPE {rpe}.", { name: ex.name, inc: { kg: inc }, from: { kg: top }, to: { kg: top + inc }, rpe }));
      }
    } else if (complete && rpe <= 8) {
      const base = findExercise(ex.id)?.reps ?? ex.reps;
      const inc = ex.unit === "שניות" ? 5 : 1;
      const next = Math.min(ex.reps + inc, Math.round(base * 1.5));
      if (next > ex.reps) {
        out.reps[ex.id] = next;
        out.notes.push(note("{name}: {from} ← {to} {unit}, כי סיימת את כל הסטים ב-RPE {rpe}.", { name: ex.name, from: ex.reps, to: next, unit: ex.unit === "שניות" ? "שניות" : "חזרות", rpe }));
      }
    }
  }
  return out;
}

/* ───────── פעולות ───────── */

/** שומר אימון, מתאים את התוכנית ומחזיר את משפטי ההסבר להצגה */
export function saveWorkout(workout: ProgramWorkout, sets: SetLog[], rpe: number, durationSec?: number): string[] {
  const volumeKg = sets.reduce((sum, s) => (findExercise(s.ex)?.unit === "ק״ג" ? sum + s.weight * s.reps : sum), 0);
  const log: WorkoutLog = {
    id: `${Date.now()}`,
    date: new Date().toISOString(),
    workoutId: workout.id,
    title: workout.title,
    sets,
    rpe,
    volumeKg,
    ...(durationSec ? { durationSec } : {}),
  };

  const goal = goalOf(state);
  const planWeights = { ...state.planWeights };
  const planReps = { ...state.planReps };
  let notes: Note[] = [];
  let { deloadLeft, sinceDeload } = state;

  if (deloadLeft > 0) {
    // בשבוע הורדת עומס לא מעלים משקל
    deloadLeft -= 1;
    sinceDeload = 0;
    notes.push(
      deloadLeft > 0
        ? note("זה אימון הורדת עומס: משקלים קלים יותר כדי שהגוף יתאושש. נחזור להתקדמות בהמשך.")
        : note("סיימת את שבוע הורדת העומס. האימון הבא חוזר למשקלים הרגילים."),
    );
  } else if (isLightToday(state)) {
    // אימון קל לפי בדיקת הבוקר: לא משנים את התוכנית, כדי שהמשקלים הקלים לא יורידו אותה
    notes.push(note("זה היה אימון קל לפי בדיקת הבוקר, ולכן לא שינינו את המשקלים לאימון הבא."));
  } else {
    const a = adapt(workout, sets, rpe);
    Object.assign(planWeights, a.weights);
    Object.assign(planReps, a.reps);
    notes = a.notes;
    sinceDeload += 1;
    const prev = state.workouts[state.workouts.length - 1];
    const twoHard = rpe >= 9 && !!prev && prev.rpe >= 9;
    if (twoHard || sinceDeload >= goal * 5) {
      deloadLeft = goal;
      notes.push(
        twoHard
          ? note("שני אימונים ברצף ב-RPE 9 ומעלה, ולכן האימונים הבאים יהיו שבוע הורדת עומס.")
          : note("עברו כמה שבועות של התקדמות, ולכן האימונים הבאים יהיו שבוע הורדת עומס."),
      );
    }
  }

  commit({
    ...state,
    workouts: [...state.workouts, log],
    planWeights,
    planReps,
    deloadLeft,
    sinceDeload,
    notes,
  });
  return notes.map(renderNote);
}

/** מוחק אימון מההיסטוריה. המזהה נשמר, כדי שהסנכרון לא יחזיר אותו ממכשיר אחר */
export function deleteWorkout(id: string): void {
  if (!state.workouts.some((w) => w.id === id)) return;
  commit({ ...state, workouts: state.workouts.filter((w) => w.id !== id), deletedIds: [...new Set([...state.deletedIds, id])] });
}

export function setWelcomed(): void {
  commit({ ...state, welcomed: true });
}

export function setAddress(address: Address): void {
  commit({ ...state, profile: { ...state.profile, address } });
}

export function setName(name: string): void {
  commit({ ...state, profile: { ...state.profile, name: name.trim().slice(0, 40) } });
}

/** שמירת תוצאות השאלון והתוכנית. החלפות תרגיל קודמות מתאפסות */
export function setupPlan(profile: Profile, muscles: string[], days: number): void {
  clearDraft(); // טיוטה של תוכנית קודמת כבר לא רלוונטית
  commit({
    ...state,
    profile: { ...profile, name: profile.name.trim().slice(0, 40) },
    muscles: muscles.length ? muscles : BALANCED_MUSCLES,
    days,
    swaps: {},
  });
}

export const planOptions = (s: State): PlanOptions => ({
  ...defaultPlanOptions,
  equipment: s.profile.equipment,
  limits: s.profile.limits,
  minutes: s.profile.minutes,
  goal: s.profile.goal || "muscle",
  level: s.profile.level,
  swaps: s.swaps,
});

/** האם השאלון הושלם */
export const isOnboarded = (s: State): boolean => s.profile.goal !== "" && s.profile.consent && s.muscles.length > 0;

/**
 * מחליף תרגיל בתרגיל חלופי לאותו שריר (לפי ציוד ומגבלות), ושומר את ההחלפה לאימונים הבאים.
 * מחזיר את התרגיל החדש, או null אם אין חלופה.
 */
export function swapExercise(currentId: string, inWorkout: string[]): Exercise | null {
  const opts = planOptions(state);
  const current = library.find((e) => e.id === currentId);
  if (!current) return null;
  const options = candidates(current.muscle, opts).filter((e) => e.id === currentId || !inWorkout.includes(e.id));
  if (options.length < 2) return null;
  const next = options[(options.findIndex((e) => e.id === currentId) + 1) % options.length];
  const original = Object.keys(state.swaps).find((k) => state.swaps[k] === currentId) ?? currentId;
  const swaps = { ...state.swaps };
  if (next.id === original) delete swaps[original];
  else swaps[original] = next.id;
  commit({ ...state, swaps });
  return tune(next, opts);
}

let programCache: { key: string; value: Program } | null = null;
/** התוכנית הנוכחית, נגזרת מהשרירים שנבחרו */
export function getProgram(s: State): Program {
  const opts = planOptions(s);
  const key = `${s.days}|${s.muscles.join(",")}|${JSON.stringify(opts)}`;
  if (programCache?.key !== key) programCache = { key, value: buildProgram(s.muscles, s.days, opts) };
  return programCache.value;
}

/** יעד האימונים השבועי בפועל (התוכנית עשויה להקטין את מספר הימים) */
export const goalOf = (s: State): number => getProgram(s).weeklyGoal || s.days;

export function setPlan(muscles: string[], days: number): void {
  clearDraft();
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

/** בדיקת בוקר: מחליפה בדיקה קודמת של אותו יום. מחזירה false אם הערכים לא תקינים */
export function addCheckin(c: Omit<CheckIn, "date">, now = new Date()): boolean {
  if (!validCheckIn(c)) return false;
  const date = dayKey(now);
  const clean: CheckIn = { date, ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined)) };
  commit({ ...state, checkins: [...state.checkins.filter((x) => x.date !== date), clean].sort((a, b) => a.date.localeCompare(b.date)) });
  return true;
}

export const todayCheckin = (s: State, now = new Date()): CheckIn | undefined => s.checkins.find((c) => c.date === dayKey(now));

export const readinessToday = (s: State, now = new Date()) => assessReadiness(s.checkins, todayCheckin(s, now));

export function setLightToday(on: boolean, now = new Date()): void {
  commit({ ...state, lightDay: on ? dayKey(now) : "" });
}

export function resetAll(): void {
  clearDraft();
  commit(empty);
}

export function exportJson(): string {
  return JSON.stringify(state, null, 2);
}

/* ───────── נתונים נגזרים ───────── */

export type DayStatus = "done" | "rest" | "today" | "planned" | "optional";

const DAY_NAMES = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"]; // i18n-key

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
    return { day: t(day), status };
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
export function weeklyVolume(s: State, now = new Date(), weeks = 8): { label: string; value: number }[] {
  const thisWeek = startOfWeek(now);
  return Array.from({ length: weeks }, (_, i) => {
    const ws = new Date(thisWeek.getFullYear(), thisWeek.getMonth(), thisWeek.getDate() - (weeks - 1 - i) * 7);
    const kg = workoutsInWeek(s, ws).reduce((sum, w) => sum + w.volumeKg, 0);
    return { label: t("ש{n}", { n: i + 1 }), value: kg / 1000 };
  });
}

export interface RecordRow {
  id: string;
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
        id: ex.id,
        name: t(ex.name),
        value: t("{w} ק״ג × {r}", { w: best.weight, r: best.reps }),
        date: relativeDate(best.date, now),
        isNew: ageDays < 7,
        weight: best.weight,
      });
    }
  }
  return rows.sort((a, b) => b.weight - a.weight);
}

/** סיכום שבוע: weeksBack = 0 הוא השבוע הנוכחי */
export interface WeekDetail {
  start: Date;
  end: Date;
  workouts: number;
  sets: number;
  volumeKg: number;
  seconds: number;
}

export function weekDetail(s: State, weeksBack: number, now = new Date()): WeekDetail {
  const t0 = startOfWeek(now);
  const start = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate() - weeksBack * 7);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const list = workoutsInWeek(s, start);
  return {
    start,
    end,
    workouts: list.length,
    sets: list.reduce((n, w) => n + w.sets.length, 0),
    volumeKg: list.reduce((n, w) => n + w.volumeKg, 0),
    seconds: list.reduce((n, w) => n + (w.durationSec ?? 0), 0),
  };
}

export interface CalendarDay {
  date: Date;
  future: boolean;
  workouts: WorkoutLog[];
}

/** לוח אימונים: weeks שבועות שנגמרים בשבוע הנוכחי, מיום ראשון עד שבת */
export function workoutCalendar(s: State, weeks = 5, now = new Date()): CalendarDay[] {
  const first = startOfWeek(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (weeks - 1) * 7));
  const today = startOfDay(now).getTime();
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const date = new Date(first.getFullYear(), first.getMonth(), first.getDate() + i);
    return { date, future: date.getTime() > today, workouts: s.workouts.filter((w) => sameDay(new Date(w.date), date)) };
  });
}

/** המשקל הגבוה ביותר בכל אימון עבור תרגיל, מהישן לחדש */
export function exerciseSeries(s: State, exerciseId: string): number[] {
  return [...s.workouts]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => Math.max(0, ...w.sets.filter((x) => x.ex === exerciseId).map((x) => x.weight)))
    .filter((v) => v > 0);
}

/** ממוצעים על כל האימונים שתועדו: מאמץ (RPE) ומשך. null = אין נתונים */
export function averages(s: State): { rpe: number | null; minutes: number | null } {
  const rpes = s.workouts.map((w) => w.rpe).filter((v) => v > 0);
  const secs = s.workouts.map((w) => w.durationSec).filter((v): v is number => typeof v === "number" && v > 0);
  return {
    rpe: rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null,
    minutes: secs.length ? secs.reduce((a, b) => a + b, 0) / secs.length / 60 : null,
  };
}

export function workoutCount(s: State): number {
  return s.workouts.length;
}

/* ───────── סטטיסטיקות למסך הבית (הכול מחושב מהאימונים שתועדו) ───────── */

export interface WeekStats {
  workouts: number;
  sets: number;
  volumeKg: number;
  lastWeekVolumeKg: number;
  plannedSets: number;
  /** נפח לכל יום בשבוע (ק״ג), א׳–ש׳ */
  daily: number[];
}

export function weekStats(s: State, now = new Date()): WeekStats {
  const start = startOfWeek(now);
  const prevStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 7);
  const thisWeek = workoutsInWeek(s, start);
  const lastWeek = workoutsInWeek(s, prevStart);
  const daily = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return thisWeek.filter((w) => sameDay(new Date(w.date), d)).reduce((sum, w) => sum + w.volumeKg, 0);
  });
  const plannedSets = getProgram(s).workouts.reduce(
    (sum, w) => sum + w.exercises.reduce((n, e) => n + e.sets, 0),
    0,
  );
  return {
    workouts: thisWeek.length,
    sets: thisWeek.reduce((sum, w) => sum + w.sets.length, 0),
    volumeKg: thisWeek.reduce((sum, w) => sum + w.volumeKg, 0),
    lastWeekVolumeKg: lastWeek.reduce((sum, w) => sum + w.volumeKg, 0),
    plannedSets,
    daily,
  };
}

export interface Totals {
  workouts: number;
  sets: number;
  volumeKg: number;
  /** סך זמן האימונים שנמדד (שניות) */
  seconds: number;
}

export function totals(s: State): Totals {
  return {
    workouts: s.workouts.length,
    sets: s.workouts.reduce((n, w) => n + w.sets.length, 0),
    volumeKg: s.workouts.reduce((n, w) => n + w.volumeKg, 0),
    seconds: s.workouts.reduce((n, w) => n + (w.durationSec ?? 0), 0),
  };
}

/** כמה סטים בוצעו בכל קטגוריית שרירים ב-28 הימים האחרונים */
export function categorySets(s: State, now = new Date()): { id: string; name: string; sets: number }[] {
  const since = now.getTime() - 28 * DAY;
  const counts = new Map<string, { name: string; sets: number }>();
  for (const w of s.workouts) {
    if (new Date(w.date).getTime() < since) continue;
    for (const set of w.sets) {
      const cat = categoryOfMuscle(findExercise(set.ex)?.muscle ?? "");
      if (cat) counts.set(cat.id, { name: t(cat.name), sets: (counts.get(cat.id)?.sets ?? 0) + 1 });
    }
  }
  return [...counts.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.sets - a.sets);
}
