import { useEffect, useState } from "react";
import { CheckIcon, ChevronIcon, SparkIcon, XIcon } from "../components/Icons";

interface Props {
  onClose: () => void;
}

const goals = ["בניית כוח ושריר", "ירידה במשקל", "סבולת וריצה", "תנועתיות ובריאות"];
const daysOptions = [2, 3, 4, 5];
const minutesOptions = [20, 30, 45];
const equipmentOptions = ["בבית, בלי ציוד", "משקולות יד בבית", "חדר כושר מלא"];

export default function Onboarding({ onClose }: Props) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<string | null>(null);
  const [days, setDays] = useState(3);
  const [minutes, setMinutes] = useState(30);
  const [equipment, setEquipment] = useState<string | null>(null);

  useEffect(() => {
    if (step !== 3) return;
    const t = window.setTimeout(() => setStep(4), 1600);
    return () => window.clearTimeout(t);
  }, [step]);

  const canNext = (step === 0 && goal) || step === 1 || (step === 2 && equipment);
  const totalSteps = 3;

  return (
    <div className="onboarding" role="dialog" aria-label="הצטרפות">
      <header className="workout-top">
        {step > 0 && step < 3 ? (
          <button className="icon-btn" onClick={() => setStep((s) => s - 1)} aria-label="חזרה">
            <ChevronIcon size={20} className="flip" />
          </button>
        ) : (
          <button className="icon-btn" onClick={onClose} aria-label="סגירה">
            <XIcon size={20} />
          </button>
        )}
        <div className="workout-top-title">
          <div className="progress">
            <div className="progress-fill" style={{ width: `${Math.min(step, totalSteps) * (100 / totalSteps)}%` }} />
          </div>
        </div>
        <span className="small muted workout-count">{Math.min(step + 1, totalSteps)}/{totalSteps}</span>
      </header>

      <div className="workout-body onboarding-body">
        {step === 0 && (
          <>
            <h2 className="exercise-name">מה המטרה העיקרית שלך?</h2>
            <p className="muted small">אפשר לשנות בכל רגע מההגדרות.</p>
            <div className="option-list">
              {goals.map((g) => (
                <button key={g} className={`option ${goal === g ? "is-selected" : ""}`} onClick={() => setGoal(g)}>
                  {g}
                  {goal === g && <CheckIcon size={18} />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className="exercise-name">כמה זמן יש לך?</h2>
            <p className="eyebrow">אימונים בשבוע</p>
            <div className="option-row">
              {daysOptions.map((d) => (
                <button key={d} className={`option option-sm ${days === d ? "is-selected" : ""}`} onClick={() => setDays(d)}>
                  {d}
                </button>
              ))}
            </div>
            <p className="eyebrow">דקות לאימון</p>
            <div className="option-row">
              {minutesOptions.map((m) => (
                <button
                  key={m}
                  className={`option option-sm ${minutes === m ? "is-selected" : ""}`}
                  onClick={() => setMinutes(m)}
                >
                  {m}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className="exercise-name">איפה ועם מה מתאמנים?</h2>
            <div className="option-list">
              {equipmentOptions.map((e) => (
                <button
                  key={e}
                  className={`option ${equipment === e ? "is-selected" : ""}`}
                  onClick={() => setEquipment(e)}
                >
                  {e}
                  {equipment === e && <CheckIcon size={18} />}
                </button>
              ))}
            </div>
          </>
        )}

        {step === 3 && (
          <div className="building">
            <div className="spinner" aria-hidden />
            <h2 className="exercise-name">בונים לך תוכנית…</h2>
            <p className="muted small">מתאימים תרגילים, עומסים וימי מנוחה</p>
          </div>
        )}

        {step === 4 && (
          <>
            <p className="eyebrow">
              <SparkIcon size={15} /> התוכנית שלך מוכנה
            </p>
            <h2 className="exercise-name">{goal}</h2>
            <section className="card plan-preview">
              <div className="list-row">
                <span>משך התוכנית</span>
                <strong>8 שבועות</strong>
              </div>
              <div className="list-row">
                <span>תדירות</span>
                <strong>
                  {days} אימונים × {minutes} דק׳
                </strong>
              </div>
              <div className="list-row">
                <span>ציוד</span>
                <strong>{equipment}</strong>
              </div>
              <div className="list-row">
                <span>שבוע הורדת עומס</span>
                <strong>שבוע 4</strong>
              </div>
            </section>
            <p className="muted small">התוכנית תתעדכן אחרי כל אימון לפי הביצועים והדירוג שלך.</p>
          </>
        )}
      </div>

      <div className="onboarding-footer">
        {step < 3 && (
          <button className="btn btn-primary btn-block btn-lg" disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
            {step === 2 ? "בנו לי תוכנית" : "המשך"}
          </button>
        )}
        {step === 4 && (
          <button className="btn btn-primary btn-block btn-lg" onClick={onClose}>
            יאללה, מתחילים
          </button>
        )}
      </div>
    </div>
  );
}
