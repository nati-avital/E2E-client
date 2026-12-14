import { Ring } from "../components/Charts";
import { CheckIcon, ClockIcon, FlameIcon, PlayIcon } from "../components/Icons";
import { doneThisWeek, getProgram, goalOf, isDeload, nextWorkout, plannedWeight, prepareWorkout, useStore, weekStrip, weeklyStreak } from "../store";

interface Props {
  completedToday: boolean;
  onStart: () => void;
  onEditPlan: () => void;
}

function WeekStrip({ completedToday }: { completedToday: boolean }) {
  const week = weekStrip(useStore());
  return (
    <div className="week-strip" aria-label="השבוע שלך">
      {week.map((d) => {
        const status = d.status === "today" && completedToday ? "done" : d.status;
        return (
          <div key={d.day} className={`week-day is-${status}`}>
            <span className="week-day-name">{d.day}</span>
            <span className="week-day-dot">
              {status === "done" ? <CheckIcon size={14} /> : status === "today" ? "●" : ""}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function Home({ completedToday, onStart, onEditPlan }: Props) {
  const store = useStore();
  const next = nextWorkout(store);
  const workout = next ? prepareWorkout(next, store) : null;
  const program = getProgram(store);
  const done = doneThisWeek(store);
  const goal = goalOf(store);
  const now = new Date();
  const hour = now.getHours();
  const hello = hour < 5 ? "לילה טוב" : hour < 12 ? "בוקר טוב" : hour < 18 ? "צהריים טובים" : "ערב טוב";
  const dateText = now.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" });
  const name = store.profile.name;
  const streak = weeklyStreak(store);

  return (
    <div className="screen-inner home home-ring">
      <header className="home-header">
        <div>
          <p className="muted small">{dateText}</p>
          <h1 className="greeting">{name ? `${hello}, ${name}` : hello}</h1>
        </div>
        <div className="streak" title="רצף שבועות שבהם הושג יעד האימונים">
          <FlameIcon size={16} />
          {streak}
        </div>
      </header>

      <section className="card ring-hero">
        <Ring
          value={Math.min(100, Math.round((done / goal) * 100))}
          text={`${done}/${goal}`}
          label="אימונים השבוע"
          gradientId="ring-energy"
        />
        <div className="ring-side">
          <p className="eyebrow">{done >= goal ? "יעד השבוע הושג" : `עוד ${goal - done} להשגת היעד`}</p>
          <p className="muted small">
            {store.workouts.length === 0
              ? "האימון הראשון שלך מחכה למטה."
              : `${store.workouts.length} אימונים בסך הכול.`}
          </p>
        </div>
      </section>

      {isDeload(store) && (
        <section className="card notice">
          <p className="eyebrow">שבוע הורדת עומס</p>
          <p className="small">המשקלים קלים ב-10% ובכל תרגיל סט אחד פחות, כדי שהגוף יתאושש. אחר כך חוזרים להתקדם.</p>
        </section>
      )}

      <WeekStrip completedToday={completedToday} />

      {workout && (
      <section className="card workout-card">
        <div className="eyebrow">{completedToday ? "הושלם היום · האימון הבא" : "האימון של היום"}</div>
        <h2 className="workout-title">
          אימון {workout.letter} · {workout.title}
        </h2>
        <p className="muted small">{program.name}</p>
        <div className="chips">
          <span className="chip">
            <ClockIcon size={15} /> כ-{workout.minutes} דק׳
          </span>
          <span className="chip">{workout.exercises.length} תרגילים</span>
          <span className="chip">{workout.equipment}</span>
        </div>
        <ol className="exercise-preview">
          {workout.exercises.map((e) => {
            const w = plannedWeight(e.id, 0, store);
            return (
              <li key={e.id}>
                <span>{e.name}</span>
                <span className="muted">
                  {e.sets}×{e.reps}
                  {e.unit === "ק״ג" ? (w ? ` · ${w} ק״ג` : "") : e.unit === "שניות" ? " שניות" : ""}
                </span>
              </li>
            );
          })}
        </ol>
        <button className="btn btn-primary btn-block" onClick={onStart}>
          <PlayIcon size={18} /> {completedToday ? "אימון נוסף" : "התחל אימון"}
        </button>
        <button className="btn btn-ghost btn-block" onClick={onEditPlan}>
          שינוי השרירים והתוכנית
        </button>
      </section>
      )}

      {store.notes.length > 0 && (
        <section className="card">
          <p className="eyebrow">מה השתנה אחרי האימון האחרון</p>
          <ul className="notes-list">
            {store.notes.slice(0, 5).map((n) => (
              <li key={n} className="small">
                {n}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
