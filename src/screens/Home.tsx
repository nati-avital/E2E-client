import type { HomeLayout } from "../themes";
import { readiness, todayWorkout, user, week } from "../data";
import { Ring } from "../components/Charts";
import { CheckIcon, ClockIcon, FlameIcon, HeartIcon, MoonIcon, PlayIcon, PulseIcon, SparkIcon } from "../components/Icons";

interface Props {
  layout: HomeLayout;
  designId: string;
  completedToday: boolean;
  onStart: () => void;
  onAskCoach: () => void;
}

function WeekStrip({ completedToday }: { completedToday: boolean }) {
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

function Metrics() {
  return (
    <div className="metrics">
      <div className="metric">
        <MoonIcon size={18} />
        <strong>{readiness.sleep}</strong>
        <span>שינה</span>
      </div>
      <div className="metric">
        <PulseIcon size={18} />
        <strong>{readiness.hrv}</strong>
        <span>HRV (ms)</span>
      </div>
      <div className="metric">
        <HeartIcon size={18} />
        <strong>{readiness.restingHr}</strong>
        <span>דופק מנוחה</span>
      </div>
    </div>
  );
}

function WorkoutCard({ completedToday, onStart }: { completedToday: boolean; onStart: () => void }) {
  return (
    <section className="card workout-card">
      <div className="eyebrow">{completedToday ? "הושלם היום" : "האימון של היום"}</div>
      <h2 className="workout-title">{todayWorkout.title}</h2>
      <p className="muted small">{todayWorkout.subtitle}</p>
      <div className="chips">
        <span className="chip">
          <ClockIcon size={15} /> {todayWorkout.minutes} דק׳
        </span>
        <span className="chip">{todayWorkout.exercises.length} תרגילים</span>
        <span className="chip">{todayWorkout.equipment}</span>
      </div>
      <ol className="exercise-preview">
        {todayWorkout.exercises.slice(0, 3).map((e) => (
          <li key={e.id}>
            <span>{e.name}</span>
            <span className="muted">
              {e.sets}×{e.reps}
              {e.weight ? ` · ${e.weight} ${e.unit}` : ` ${e.unit}`}
            </span>
          </li>
        ))}
        <li className="muted small">ועוד {todayWorkout.exercises.length - 3} תרגילים</li>
      </ol>
      <button className="btn btn-primary btn-block" onClick={onStart}>
        {completedToday ? (
          <>
            <CheckIcon size={18} /> לחזור על האימון
          </>
        ) : (
          <>
            <PlayIcon size={18} /> התחל אימון
          </>
        )}
      </button>
    </section>
  );
}

function CoachNudge({ onAskCoach }: { onAskCoach: () => void }) {
  return (
    <button className="card coach-nudge" onClick={onAskCoach}>
      <span className="coach-nudge-icon">
        <SparkIcon size={18} />
      </span>
      <span>
        <strong>המאמן:</strong> ישנת טוב וה-HRV יציב – אפשר ללכת על המשקלים המלאים היום.
      </span>
    </button>
  );
}

export default function Home({ layout, designId, completedToday, onStart, onAskCoach }: Props) {
  const greeting = (
    <header className="home-header">
      <div>
        <p className="muted small">יום שלישי, 15 בדצמבר</p>
        <h1 className="greeting">בוקר טוב, {user.name}</h1>
      </div>
      <div className="streak" title="רצף ימים">
        <FlameIcon size={16} />
        {user.streakDays}
      </div>
    </header>
  );

  if (layout === "list") {
    return (
      <div className="screen-inner home home-list">
        {greeting}
        <section className="list-block">
          <div className="list-row">
            <span>מוכנות</span>
            <strong className="accent-text">{readiness.score} · {readiness.label}</strong>
          </div>
          <Metrics />
        </section>
        <WeekStrip completedToday={completedToday} />
        <WorkoutCard completedToday={completedToday} onStart={onStart} />
        <CoachNudge onAskCoach={onAskCoach} />
      </div>
    );
  }

  if (layout === "soft") {
    return (
      <div className="screen-inner home home-soft">
        {greeting}
        <section className="card soft-hero">
          <svg className="soft-blob" viewBox="0 0 200 200" aria-hidden>
            <path d="M44 -58C57 -47 67 -32 70 -15 73 2 69 21 59 36 49 51 33 62 14 68-5 74-27 75-43 65-59 55-69 34-72 13-75-8-71-29-59-43-47-57-27-64-8-66 11-68 30-69 44-58Z" transform="translate(100 100)" />
          </svg>
          <div className="soft-hero-text">
            <p className="eyebrow">המוכנות שלך היום</p>
            <p className="soft-score">
              {readiness.score}
              <span>/100</span>
            </p>
            <p className="muted">{readiness.label} · הגוף התאושש היטב</p>
          </div>
        </section>
        <Metrics />
        <WeekStrip completedToday={completedToday} />
        <WorkoutCard completedToday={completedToday} onStart={onStart} />
        <CoachNudge onAskCoach={onAskCoach} />
      </div>
    );
  }

  if (layout === "type") {
    return (
      <div className="screen-inner home home-type">
        {greeting}
        <section className="type-hero">
          <span className="type-hero-label">מוכנות</span>
          <span className="type-hero-number">{readiness.score}</span>
          <span className="type-hero-caption">{readiness.label.toUpperCase()}</span>
        </section>
        <Metrics />
        <WeekStrip completedToday={completedToday} />
        <WorkoutCard completedToday={completedToday} onStart={onStart} />
        <CoachNudge onAskCoach={onAskCoach} />
      </div>
    );
  }

  // ring
  return (
    <div className="screen-inner home home-ring">
      {greeting}
      <section className="card ring-hero">
        <Ring value={readiness.score} label="מוכנות" gradientId={`ring-${designId}`} />
        <div className="ring-side">
          <p className="eyebrow">{readiness.label}</p>
          <p className="muted small">שינה טובה ו-HRV יציב. העומס של היום: גבוה.</p>
        </div>
      </section>
      <Metrics />
      <WeekStrip completedToday={completedToday} />
      <WorkoutCard completedToday={completedToday} onStart={onStart} />
      <CoachNudge onAskCoach={onAskCoach} />
    </div>
  );
}
