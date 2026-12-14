import { useEffect, useMemo, useRef, useState } from "react";
import type { ProgramWorkout } from "../data";
import { plannedWeight, prepareWorkout, saveWorkout, swapExercise } from "../store";
import type { Exercise } from "../data";
import { useG } from "../gender";
import { CheckIcon, MinusIcon, PlusIcon, SkipIcon, SparkIcon, XIcon } from "../components/Icons";

type Phase = "set" | "rest" | "rpe" | "summary";

const REST_SECONDS = 45;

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
  const startedAt = useRef(Date.now());
  const [exercises, setExercises] = useState<Exercise[]>(workout.exercises);
  const [summaryNotes, setSummaryNotes] = useState<string[]>([]);
  const [swapMsg, setSwapMsg] = useState<string | null>(null);
  const [exIndex, setExIndex] = useState(0);
  const [setIndex, setSetIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("set");
  const [rest, setRest] = useState(REST_SECONDS);
  const [rpe, setRpe] = useState<number | null>(null);
  const [weights, setWeights] = useState(() => exercises.map((e) => plannedWeight(e.id, 0)));
  const [reps, setReps] = useState(() => exercises.map((e) => e.reps));
  const [log, setLog] = useState<{ ex: number; weight: number; reps: number }[]>([]);

  const ex = exercises[exIndex];
  const totalSets = exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = log.length;

  useEffect(() => {
    if (phase !== "rest") return;
    if (rest <= 0) {
      setPhase("set");
      return;
    }
    const t = setTimeout(() => setRest((r) => r - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, rest]);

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
    setRest(REST_SECONDS);
    setPhase("rest");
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
    <div className="workout" role="dialog" aria-label="נגן אימון">
      <header className="workout-top">
        <button className="icon-btn" onClick={onClose} aria-label="סגירת האימון">
          <XIcon size={20} />
        </button>
        <div className="workout-top-title">
          <span className="small muted">{workout.title}</span>
          <div className="progress" aria-label={`התקדמות ${progress}%`}>
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
        </div>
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
            <span className="media-badge">וידאו הדגמה</span>
          </div>
          <p className="eyebrow">
            תרגיל {exIndex + 1} מתוך {exercises.length} · {ex.muscle}
          </p>
          <h2 className="exercise-name">{ex.name}</h2>
          <p className="set-label">
            סט {setIndex + 1} מתוך {ex.sets}
          </p>

          <div className="steppers">
            {ex.unit === "ק״ג" && (
              <div className="stepper">
                <span className="stepper-label">משקל (ק״ג)</span>
                <div className="stepper-row">
                  <button className="icon-btn" onClick={() => adjust("w", -2.5)} aria-label="הפחתת משקל">
                    <MinusIcon size={18} />
                  </button>
                  <span className="stepper-value">{weights[exIndex]}</span>
                  <button className="icon-btn" onClick={() => adjust("w", 2.5)} aria-label="הוספת משקל">
                    <PlusIcon size={18} />
                  </button>
                </div>
              </div>
            )}
            <div className="stepper">
              <span className="stepper-label">{ex.unit === "שניות" ? "שניות" : "חזרות"}</span>
              <div className="stepper-row">
                <button
                  className="icon-btn"
                  onClick={() => adjust("r", ex.unit === "שניות" ? -5 : -1)}
                  aria-label="הפחתה"
                >
                  <MinusIcon size={18} />
                </button>
                <span className="stepper-value">{reps[exIndex]}</span>
                <button
                  className="icon-btn"
                  onClick={() => adjust("r", ex.unit === "שניות" ? 5 : 1)}
                  aria-label="הוספה"
                >
                  <PlusIcon size={18} />
                </button>
              </div>
            </div>
          </div>

          {ex.unit === "ק״ג" && weights[exIndex] === 0 && (
            <p className="muted small">
              עוד לא תיעדת את התרגיל הזה. {g("התחילי", "התחל", "התחילו")} במשקל שמאפשר לסיים את כל החזרות ולהשאיר עוד 2 חזרות בכוח.
            </p>
          )}
          <p className="tip">
            <SparkIcon size={16} /> {ex.tip}
          </p>

          {swapMsg && (
            <p className="muted small" role="status">
              {swapMsg}
            </p>
          )}
          <div className="workout-actions">
            <button className="btn btn-primary btn-block btn-lg" onClick={completeSet}>
              <CheckIcon size={20} /> סיימתי את הסט
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                const next = swapExercise(ex.id, exercises.map((e) => e.id));
                if (!next) {
                  setSwapMsg("אין תרגיל חלופי מתאים לשריר הזה בציוד ובמגבלות שלך.");
                  return;
                }
                const prepared = prepareWorkout({ ...workout, exercises: [next] }).exercises[0];
                setExercises((list) => list.map((e, i) => (i === exIndex ? prepared : e)));
                setWeights((w) => w.map((v, i) => (i === exIndex ? plannedWeight(prepared.id, 0) : v)));
                setReps((r) => r.map((v, i) => (i === exIndex ? prepared.reps : v)));
                setSwapMsg(`הוחלף ל${prepared.name}. ההחלפה נשמרת לאימונים הבאים.`);
              }}
            >
              החלפת תרגיל
            </button>
            <button className="btn btn-ghost" onClick={skipExercise}>
              <SkipIcon size={16} className="flip" /> דלג על התרגיל
            </button>
          </div>
        </div>
      )}

      {phase === "rest" && (
        <div className="workout-body rest">
          <p className="eyebrow">מנוחה</p>
          <div className="rest-timer" aria-live="polite">
            {Math.floor(rest / 60)}:{String(rest % 60).padStart(2, "0")}
          </div>
          <p className="muted">
            הבא: {ex.name} · סט {setIndex + 1} מתוך {ex.sets}
          </p>
          <div className="rest-actions">
            <button className="btn btn-secondary" onClick={() => setRest((r) => r + 15)}>
              +15 שניות
            </button>
            <button className="btn btn-primary" onClick={() => setPhase("set")}>
              דלג על המנוחה
            </button>
          </div>
        </div>
      )}

      {phase === "rpe" && (
        <div className="workout-body">
          <p className="eyebrow">כל הכבוד! סיימת את כל הסטים</p>
          <h2 className="exercise-name">כמה קשה היה האימון?</h2>
          <p className="muted small">הדירוג (RPE) קובע איך נתאים את האימון הבא.</p>
          <div className="rpe-grid">
            {rpeScale.map((r) => (
              <button
                key={r.value}
                className={`rpe-option ${rpe === r.value ? "is-selected" : ""}`}
                onClick={() => setRpe(r.value)}
              >
                <strong>{r.value}</strong>
                <span>{r.label}</span>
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
              setSummaryNotes(notes);
              setPhase("summary");
              onComplete();
            }}
          >
            סיום ושמירה
          </button>
        </div>
      )}

      {phase === "summary" && (
        <div className="workout-body summary">
          <div className="summary-badge">
            <CheckIcon size={34} />
          </div>
          <h2 className="exercise-name">האימון נשמר</h2>
          <div className="summary-stats">
            <div>
              <strong>{doneSets}</strong>
              <span>סטים</span>
            </div>
            <div>
              <strong>{(volume / 1000).toFixed(1)}</strong>
              <span>טון נפח</span>
            </div>
            <div>
              <strong>{rpe}</strong>
              <span>RPE</span>
            </div>
          </div>
          <section className="card adjust-card">
            <p className="eyebrow">
              <SparkIcon size={15} /> התוכנית עודכנה
            </p>
            {summaryNotes.length === 0 ? (
              <p className="muted small">אין שינוי באימון הבא. נמשיך מאותה נקודה.</p>
            ) : (
              <ul>
                {summaryNotes.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            )}
          </section>
          <p className="muted small">האימון נשמר במכשיר הזה.</p>
          <button className="btn btn-primary btn-block btn-lg" onClick={onClose}>
            חזרה למסך הבית
          </button>
        </div>
      )}
    </div>
  );
}
