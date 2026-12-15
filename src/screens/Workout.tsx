import { useEffect, useMemo, useRef, useState } from "react";
import { allMuscles, type ProgramWorkout } from "../data";
import { getState, hasWeightHistory, plannedWeight, prepareWorkout, saveWorkout, suggestedWeight, swapExercise } from "../store";
import { haptic, useWakeLock } from "../hooks";
import { clearDraft, loadDraft, saveDraft } from "../draft";
import type { Exercise } from "../data";
import { useG } from "../gender";
import { CheckIcon, MinusIcon, PlusIcon, SkipIcon, SparkIcon, XIcon } from "../components/Icons";
import { t } from "../i18n";
import { workoutTitle } from "../labels";

type Phase = "set" | "rest" | "rpe" | "summary";

/** זמן מנוחה בין סטים לפי המטרה: כוח צריך התאוששות ארוכה יותר */
function restSeconds(): number {
  const goal = getState().profile.goal;
  return goal === "strength" ? 90 : goal === "muscle" ? 60 : 45;
}

const LARGE_KEY = "e2e:large-text";

// i18n-key
const rpeScale = [
  { value: 5, label: "קל" },
  { value: 6, label: "נוח" },
  { value: 7, label: "מאתגר" },
  { value: 8, label: "קשה" },
  { value: 9, label: "כמעט מקסימום" },
  { value: 10, label: "מקסימום" },
];

interface Props {
  workout: ProgramWorkout;
  onClose: () => void;
  onComplete: () => void;
}

export default function Workout({ workout, onClose, onComplete }: Props) {
  const g = useG();
  const [draft] = useState(() => loadDraft(workout.id));
  const [resumed, setResumed] = useState(() => draft !== null && (draft.log.length > 0 || draft.done));
  const startedAt = useRef(draft?.startedAt ?? Date.now());
  const [exercises, setExercises] = useState<Exercise[]>(draft?.exercises ?? workout.exercises);
  const [summaryNotes, setSummaryNotes] = useState<string[]>([]);
  const [swapMsg, setSwapMsg] = useState<string | null>(null);
  const [exIndex, setExIndex] = useState(draft?.exIndex ?? 0);
  const [setIndex, setSetIndex] = useState(draft?.setIndex ?? 0);
  const [phase, setPhase] = useState<Phase>(draft?.done ? "rpe" : "set");
  const [restEnd, setRestEnd] = useState(0);
  const [rest, setRest] = useState(0);
  const [large, setLarge] = useState(() => localStorage.getItem(LARGE_KEY) === "1");
  const [rpe, setRpe] = useState<number | null>(null);
  const [weights, setWeights] = useState(() => draft?.weights ?? exercises.map((e) => plannedWeight(e.id, suggestedWeight(e))));
  const [reps, setReps] = useState(() => draft?.reps ?? exercises.map((e) => e.reps));
  const [log, setLog] = useState<{ ex: number; weight: number; reps: number }[]>(draft?.log ?? []);

  const ex = exercises[exIndex];
  const totalSets = exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = log.length;

  useWakeLock(phase !== "summary");

  // טיוטה: נשמרת אחרי כל שינוי, ונמחקת כשהאימון נשמר או מתחילים מחדש
  useEffect(() => {
    if (phase === "summary" || (log.length === 0 && phase !== "rpe")) return;
    saveDraft({
      workoutId: workout.id,
      startedAt: startedAt.current,
      exercises,
      exIndex,
      setIndex,
      log,
      weights,
      reps,
      done: phase === "rpe",
    });
  }, [phase, log, exercises, exIndex, setIndex, weights, reps, workout.id]);

  const restart = () => {
    clearDraft();
    startedAt.current = Date.now();
    setExercises(workout.exercises);
    setExIndex(0);
    setSetIndex(0);
    setLog([]);
    setWeights(workout.exercises.map((e) => plannedWeight(e.id, suggestedWeight(e))));
    setReps(workout.exercises.map((e) => e.reps));
    setRpe(null);
    setPhase("set");
    setResumed(false);
  };

  // הטיימר נמדד לפי שעת סיום ולא לפי ספירה, כדי שיהיה מדויק גם כשהמסך כבוי או הלשונית ברקע
  useEffect(() => {
    if (phase !== "rest") return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((restEnd - Date.now()) / 1000));
      setRest(left);
      if (left <= 0) {
        haptic([200, 100, 200]);
        setPhase("set");
      }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
  }, [phase, restEnd]);

  const startRest = () => {
    setRestEnd(Date.now() + restSeconds() * 1000);
    setPhase("rest");
  };

  const undoLastSet = () => {
    const last = log[log.length - 1];
    if (!last) return;
    setLog((l) => l.slice(0, -1));
    setExIndex(last.ex);
    setSetIndex(log.slice(0, -1).filter((s) => s.ex === last.ex).length);
    setWeights((w) => w.map((v, i) => (i === last.ex ? last.weight : v)));
    setReps((r) => r.map((v, i) => (i === last.ex ? last.reps : v)));
    setPhase("set");
  };

  const requestClose = () => {
    onClose(); // הסטים נשמרים בטיוטה, ואפשר להמשיך מאוחר יותר
  };

  const toggleLarge = () =>
    setLarge((v) => {
      localStorage.setItem(LARGE_KEY, v ? "0" : "1");
      return !v;
    });

  const completeSet = () => {
    setLog((l) => [...l, { ex: exIndex, weight: weights[exIndex], reps: reps[exIndex] }]);
    const lastSetOfEx = setIndex + 1 >= ex.sets;
    const lastEx = exIndex + 1 >= exercises.length;
    if (lastSetOfEx && lastEx) {
      setPhase("rpe");
      return;
    }
    if (lastSetOfEx) {
      setExIndex((i) => i + 1);
      setSetIndex(0);
    } else {
      setSetIndex((s) => s + 1);
    }
    startRest();
  };

  const skipExercise = () => {
    if (exIndex + 1 >= exercises.length) {
      setPhase("rpe");
      return;
    }
    setExIndex((i) => i + 1);
    setSetIndex(0);
    setPhase("set");
  };

  const adjust = (kind: "w" | "r", delta: number) => {
    const setter = kind === "w" ? setWeights : setReps;
    setter((arr) => arr.map((v, i) => (i === exIndex ? Math.max(0, +(v + delta).toFixed(1)) : v)));
  };

  const volume = useMemo(
    () => log.filter((s) => exercises[s.ex].unit === "ק״ג").reduce((sum, s) => sum + s.weight * s.reps, 0),
    [log, exercises],
  );

  const progress = Math.round((doneSets / totalSets) * 100);

  return (
    <div className={`workout${large ? " workout--large" : ""}`} role="dialog" aria-label={t("נגן אימון")}>
      <header className="workout-top">
        <button className="icon-btn" onClick={requestClose} aria-label={t("סגירת האימון")}>
          <XIcon size={20} />
        </button>
        <div className="workout-top-title">
          <span className="small muted">{workoutTitle(workout.title)}</span>
          <div className="progress" aria-label={t("התקדמות {n}%", { n: progress })}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <button
          className={`icon-btn text-size-btn ${large ? "is-on" : ""}`}
          onClick={toggleLarge}
          aria-pressed={large}
          aria-label={t("טקסט גדול באימון")}
        >
          A+
        </button>
        <span className="small muted workout-count">
          {doneSets}/{totalSets}
        </span>
      </header>

      {phase === "set" && (
        <div className="workout-body">
          <div className="exercise-media" aria-hidden>
            <div className="exercise-figure">
              <span className="figure-head" />
              <span className="figure-body" />
              <span className="figure-bar" />
            </div>
          </div>
          {resumed && (
            <div className="resume-note" role="status">
              <span>{t("המשכנו מאימון שלא הסתיים ({n} סטים כבר תועדו).", { n: doneSets })}</span>
              <button className="btn btn-ghost" onClick={restart}>
                {t("התחלה מחדש")}
              </button>
            </div>
          )}
          <p className="eyebrow">
            {t("תרגיל {i} מתוך {total}", { i: exIndex + 1, total: exercises.length })} · {t(allMuscles.find((m) => m.id === ex.muscle)?.name ?? ex.muscle)}
          </p>
          <h2 className="exercise-name">{t(ex.name)}</h2>
          <a
            className="demo-link"
            href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${t(ex.name)} ${t("הדגמה")}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("צפייה בהדגמה (נפתח ביוטיוב)")}
          </a>
          <p className="set-label">
            {t("סט {i} מתוך {total}", { i: setIndex + 1, total: ex.sets })}
          </p>

          <div className="steppers">
            {ex.unit === "ק״ג" && (
              <div className="stepper">
                <span className="stepper-label">{t("משקל (ק״ג)")}</span>
                <div className="stepper-row">
                  <button className="icon-btn" onClick={() => adjust("w", -2.5)} aria-label={t("הפחתת משקל")}>
                    <MinusIcon size={18} />
                  </button>
                  <span className="stepper-value">{weights[exIndex]}</span>
                  <button className="icon-btn" onClick={() => adjust("w", 2.5)} aria-label={t("הוספת משקל")}>
                    <PlusIcon size={18} />
                  </button>
                </div>
              </div>
            )}
            <div className="stepper">
              <span className="stepper-label">{ex.unit === "שניות" ? t("שניות") : t("חזרות")}</span>
              <div className="stepper-row">
                <button
                  className="icon-btn"
                  onClick={() => adjust("r", ex.unit === "שניות" ? -5 : -1)}
                  aria-label={t("הפחתה")}
                >
                  <MinusIcon size={18} />
                </button>
                <span className="stepper-value">{reps[exIndex]}</span>
                <button
                  className="icon-btn"
                  onClick={() => adjust("r", ex.unit === "שניות" ? 5 : 1)}
                  aria-label={t("הוספה")}
                >
                  <PlusIcon size={18} />
                </button>
              </div>
            </div>
          </div>

          {ex.unit === "ק״ג" && weights[exIndex] === 0 && (
            <p className="muted small">
              {t("עוד לא תיעדת את התרגיל הזה. {verb} במשקל שמאפשר לסיים את כל החזרות ולהשאיר עוד 2 חזרות בכוח.", { verb: g("התחילי", "התחל", "התחילו") })}
            </p>
          )}
          {ex.unit === "ק״ג" && weights[exIndex] > 0 && !hasWeightHistory(ex.id) && weights[exIndex] === suggestedWeight(ex) && (
            <p className="muted small">
              {t("הצענו {w} ק״ג לפי משקל הגוף והרמה שלך. זו נקודת פתיחה בלבד: אם קל או כבד מדי, {verb} אותו עם הכפתורים.", { w: weights[exIndex], verb: g("שני", "שנה", "שנו") })}{" "}
              {t("במשקולות יד זה המשקל של כל משקולת.")}
            </p>
          )}
          <p className="tip">
            <SparkIcon size={16} /> {t(ex.tip)}
          </p>

          {swapMsg && (
            <p className="muted small" role="status">
              {swapMsg}
            </p>
          )}
          <div className="cta-bar">
            <button className="btn btn-primary btn-block btn-lg" onClick={completeSet}>
              <CheckIcon size={20} /> {t("סיימתי את הסט")}
            </button>
          </div>
          <div className="workout-actions">
            <button
              className="btn btn-ghost"
              onClick={() => {
                const next = swapExercise(ex.id, exercises.map((e) => e.id));
                if (!next) {
                  setSwapMsg(t("אין תרגיל חלופי מתאים לשריר הזה בציוד ובמגבלות שלך."));
                  return;
                }
                const prepared = prepareWorkout({ ...workout, exercises: [next] }).exercises[0];
                setExercises((list) => list.map((e, i) => (i === exIndex ? prepared : e)));
                setWeights((w) => w.map((v, i) => (i === exIndex ? plannedWeight(prepared.id, suggestedWeight(prepared)) : v)));
                setReps((r) => r.map((v, i) => (i === exIndex ? prepared.reps : v)));
                setSwapMsg(t("הוחלף ל{name}. ההחלפה נשמרת לאימונים הבאים.", { name: t(prepared.name) }));
              }}
            >
              {t("החלפת תרגיל")}
            </button>
            <button className="btn btn-ghost" onClick={skipExercise}>
              <SkipIcon size={16} className="flip" /> {t("דלג על התרגיל")}
            </button>
            {log.length > 0 && (
              <button className="btn btn-ghost" onClick={undoLastSet}>
                {t("ביטול הסט האחרון")}
              </button>
            )}
          </div>
        </div>
      )}

      {phase === "rest" && (
        <div className="workout-body rest">
          <p className="eyebrow">{t("מנוחה")}</p>
          <div className="rest-timer" aria-live="polite">
            {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}
          </div>
          <p className="muted">
            {t("הבא: {name}", { name: t(ex.name) })} · {t("סט {i} מתוך {total}", { i: setIndex + 1, total: ex.sets })}
          </p>
          <div className="rest-actions">
            <button className="btn btn-secondary" onClick={() => setRestEnd((t) => t + 15000)}>
              {t("+15 שניות")}
            </button>
            <button className="btn btn-primary" onClick={() => setPhase("set")}>
              {t("דלג על המנוחה")}
            </button>
          </div>
        </div>
      )}

      {phase === "rpe" && (
        <div className="workout-body">
          <p className="eyebrow">{t("כל הכבוד! סיימת את כל הסטים")}</p>
          <h2 className="exercise-name">{t("כמה קשה היה האימון?")}</h2>
          <p className="muted small">{t("הדירוג (RPE) קובע איך נתאים את האימון הבא.")}</p>
          <div className="rpe-grid">
            {rpeScale.map((r) => (
              <button
                key={r.value}
                className={`rpe-option ${rpe === r.value ? "is-selected" : ""}`}
                aria-pressed={rpe === r.value}
                onClick={() => setRpe(r.value)}
              >
                <strong>{r.value}</strong>
                <span>{t(r.label)}</span>
              </button>
            ))}
          </div>
          <button
            className="btn btn-primary btn-block btn-lg"
            disabled={rpe === null}
            onClick={() => {
              if (rpe === null) return;
              const notes = saveWorkout(
                { ...workout, exercises },
                log.map((l) => ({ ex: exercises[l.ex].id, weight: l.weight, reps: l.reps })),
                rpe,
                Math.round((Date.now() - startedAt.current) / 1000),
              );
              clearDraft();
              setSummaryNotes(notes);
              setPhase("summary");
              onComplete();
            }}
          >
            {t("סיום ושמירה")}
          </button>
        </div>
      )}

      {phase === "summary" && (
        <div className="workout-body summary">
          <div className="summary-badge">
            <CheckIcon size={34} />
          </div>
          <h2 className="exercise-name">{t("האימון נשמר")}</h2>
          <div className="summary-stats">
            <div>
              <strong>{doneSets}</strong>
              <span>{t("סטים")}</span>
            </div>
            <div>
              <strong>{(volume / 1000).toFixed(1)}</strong>
              <span>{t("טון נפח")}</span>
            </div>
            <div>
              <strong>{rpe}</strong>
              <span>RPE</span>
            </div>
          </div>
          <section className="card adjust-card">
            <p className="eyebrow">
              <SparkIcon size={15} /> {t("התוכנית עודכנה")}
            </p>
            {summaryNotes.length === 0 ? (
              <p className="muted small">{t("אין שינוי באימון הבא. נמשיך מאותה נקודה.")}</p>
            ) : (
              <ul>
                {summaryNotes.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </section>
          <p className="muted small">{t("האימון נשמר במכשיר הזה, ומסתנכרן לענן אם התחברת.")}</p>
          <button className="btn btn-primary btn-block btn-lg" onClick={onClose}>
            {t("חזרה למסך הבית")}
          </button>
        </div>
      )}
    </div>
  );
}
