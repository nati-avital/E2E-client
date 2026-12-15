import { hasDraft } from "../draft";
import CheckinCard from "../components/CheckinCard";
import ActivityRings from "../components/ActivityRings";
import { Sparkline } from "../components/Charts";
import { CheckIcon, ClockIcon, FlameIcon, PlayIcon, TrophyIcon } from "../components/Icons";
import Runner from "../components/Runner";
import { categoryOfMuscle } from "../data";
import { useCountUp, useReady } from "../hooks";
import {
  categorySets,
  getProgram,
  goalOf,
  isDeload,
  nextWorkout,
  personalRecords,
  plannedWeight,
  prepareWorkout,
  relativeDate,
  renderNote,
  totals,
  useStore,
  weekStats,
  weekStrip,
  weeklyStreak,
} from "../store";
import { locale, equipmentLabel, programName, workoutHeading, workoutTitle } from "../labels";
import { t } from "../i18n";

interface Props {
  completedToday: boolean;
  onStart: () => void;
  onEditPlan: () => void;
}

const COLORS = { workouts: "#c6ff3d", sets: "#38bdf8", volume: "#ff7a59" };
const DAY_LABELS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"]; // i18n-key

function fmtDuration(sec: number): string {
  const m = Math.round(sec / 60);
  return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : `${m}`;
}

function Count({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const v = useCountUp(value);
  return <>{decimals ? v.toFixed(decimals) : Math.round(v)}</>;
}

export default function Home({ completedToday, onStart, onEditPlan }: Props) {
  const store = useStore();
  const ready = useReady(200);
  const next = nextWorkout(store);
  const resumable = next ? hasDraft(next.id) : false;
  const workout = next ? prepareWorkout(next, store) : null;
  const program = getProgram(store);
  const goal = goalOf(store);
  const stats = weekStats(store);
  const all = totals(store);
  const week = weekStrip(store);
  const cats = categorySets(store);
  const records = personalRecords(store).slice(0, 3);
  const streak = weeklyStreak(store);
  const now = new Date();
  const hour = now.getHours();
  const hello = hour < 5 ? t("לילה טוב") : hour < 12 ? t("בוקר טוב") : hour < 18 ? t("צהריים טובים") : t("ערב טוב");
  const dateText = now.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
  const name = store.profile.name;
  const last = store.workouts[store.workouts.length - 1];

  const volPct = stats.lastWeekVolumeKg > 0 ? stats.volumeKg / stats.lastWeekVolumeKg : stats.volumeKg > 0 ? 1 : 0;
  const rings = [
    { pct: stats.workouts / goal, color: COLORS.workouts },
    { pct: stats.plannedSets ? stats.sets / stats.plannedSets : 0, color: COLORS.sets },
    { pct: volPct, color: COLORS.volume },
  ];

  const maxDay = Math.max(...stats.daily, 1);
  const maxCat = Math.max(...cats.map((c) => c.sets), 1);
  const bodyWeights = store.bodyWeights.map((b) => b.kg);

  // תובנות: רק ממה שנמדד
  const insights: string[] = [];
  if (stats.lastWeekVolumeKg > 0 && stats.volumeKg > 0) {
    const diff = Math.round(((stats.volumeKg - stats.lastWeekVolumeKg) / stats.lastWeekVolumeKg) * 100);
    insights.push(
      diff === 0
        ? t("הנפח השבוע זהה לשבוע שעבר.")
        : diff > 0
          ? t("הנפח השבוע גבוה ב-{n}% משבוע שעבר.", { n: Math.abs(diff) })
          : t("הנפח השבוע נמוך ב-{n}% משבוע שעבר.", { n: Math.abs(diff) }),
    );
  }
  if (store.workouts.length > 0) {
    const planned = new Set(program.workouts.flatMap((w) => w.exercises.map((e) => (categoryOfMuscle(e.muscle) ? t(categoryOfMuscle(e.muscle)!.name) : ""))));
    const trained = new Set(cats.map((c) => c.name));
    const missing = [...planned].filter((n) => n && !trained.has(n));
    if (missing.length) insights.push(t("בחודש האחרון עוד לא התאמנת על: {list}.", { list: missing.join(", ") }));
  }

  let idx = 0;
  const reveal = () => ({ className: "reveal", style: { "--i": idx++ } as React.CSSProperties });

  return (
    <div className="screen-inner home home-ring">
      <header className="home-header reveal" style={{ "--i": idx++ } as React.CSSProperties}>
        <div>
          <p className="muted small">{dateText}</p>
          <h1 className="greeting">{name ? `${hello}, ${name}` : hello}</h1>
        </div>
        <div className="streak streak-live" title={t("רצף שבועות שבהם הושג יעד האימונים")} aria-label={t("רצף של {n} שבועות", { n: streak })}>
          <FlameIcon size={16} />
          {streak}
        </div>
      </header>

      {workout && (
        <section {...reveal()} className="card workout-card hero-workout reveal">
          <Runner />
          <div className="eyebrow">{completedToday ? t("הושלם היום · האימון הבא") : t("האימון של היום")}</div>
          <h2 className="workout-title">
            {workoutHeading(workout.letter, workout.title)}
          </h2>
          <div className="chips">
            <span className="chip">
              <ClockIcon size={15} /> {t("כ-{n} דק׳", { n: workout.minutes })}
            </span>
            <span className="chip">{t("{n} תרגילים", { n: workout.exercises.length })}</span>
            <span className="chip">{equipmentLabel(workout.equipment)}</span>
          </div>

          <button className="btn btn-primary btn-block btn-lg btn-pulse" onClick={onStart}>
            <PlayIcon size={20} /> {resumable ? t("המשך אימון") : completedToday ? t("אימון נוסף") : t("התחל אימון")}
          </button>

          <ol className="exercise-preview">
            {workout.exercises.map((e) => {
              const w = plannedWeight(e.id, 0, store);
              return (
                <li key={e.id}>
                  <span>{t(e.name)}</span>
                  <span className="muted">
                    {e.sets}×{e.reps}
                    {e.unit === "ק״ג" ? (w ? ` · ${w} ${t("ק״ג")}` : "") : e.unit === "שניות" ? ` ${t("שניות")}` : ""}
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {isDeload(store) && (
        <section {...reveal()} className="card notice reveal">
          <p className="eyebrow">{t("שבוע הורדת עומס")}</p>
          <p className="small">{t("המשקלים קלים ב-10% ובכל תרגיל סט אחד פחות, כדי שהגוף יתאושש. אחר כך חוזרים להתקדם.")}</p>
        </section>
      )}

      <section {...reveal()} className="card reveal">
        <p className="eyebrow">{t("השבוע שלך")}</p>
        <div className="rings-row">
          <ActivityRings rings={rings} />
          <ul className="rings-legend">
            <li>
              <i style={{ background: COLORS.workouts }} />
              <span>{t("אימונים")}</span>
              <strong>
                <Count value={stats.workouts} />/{goal}
              </strong>
            </li>
            <li>
              <i style={{ background: COLORS.sets }} />
              <span>{t("סטים")}</span>
              <strong>
                <Count value={stats.sets} />/{stats.plannedSets}
              </strong>
            </li>
            <li>
              <i style={{ background: COLORS.volume }} />
              <span>{t("נפח (טון)")}</span>
              <strong>
                <Count value={stats.volumeKg / 1000} decimals={1} />
              </strong>
            </li>
          </ul>
        </div>
        <div className="week-strip" aria-label={t("השבוע שלך")}>
          {week.map((d) => {
            const status = d.status === "today" && completedToday ? "done" : d.status;
            return (
              <div key={d.day} className={`week-day is-${status}`}>
                <span className="week-day-name">{d.day}</span>
                <span className="week-day-dot">{status === "done" ? <CheckIcon size={14} /> : status === "today" ? "●" : ""}</span>
              </div>
            );
          })}
        </div>
        <p className="muted small">
          {stats.workouts >= goal
            ? t("יעד השבוע הושג. כל הכבוד!")
            : goal - stats.workouts === 1
              ? t("עוד אימון אחד להשגת היעד.")
              : t("עוד {n} אימונים להשגת היעד.", { n: goal - stats.workouts })}
          {last && ` ${t("האימון האחרון: {title}, {when}.", { title: workoutTitle(last.title), when: relativeDate(last.date) })}`}
        </p>
      </section>

      <CheckinCard />

      <section {...reveal()} className="stat-tiles reveal">
        <div className="stat-tile">
          <strong>
            <Count value={all.workouts} />
          </strong>
          <span>{t("אימונים בסך הכול")}</span>
        </div>
        <div className="stat-tile">
          <strong>
            <Count value={all.volumeKg / 1000} decimals={all.volumeKg >= 10_000 ? 0 : 1} />
          </strong>
          <span>{t("טון הועמסו")}</span>
        </div>
        <div className="stat-tile">
          <strong>{all.seconds > 0 ? fmtDuration(all.seconds) : <Count value={all.sets} />}</strong>
          <span>{all.seconds > 0 ? (all.seconds >= 3600 ? t("שעות אימון") : t("דקות אימון")) : t("סטים בסך הכול")}</span>
        </div>
      </section>

      {stats.volumeKg > 0 && (
        <section {...reveal()} className="card reveal">
          <p className="eyebrow">{t("נפח לפי יום, השבוע")}</p>
          <div className="day-bars" role="img" aria-label={t("נפח אימון לפי יום בשבוע")}>
            {stats.daily.map((v, i) => (
              <div key={i} className="day-bar">
                <div className="day-bar-track">
                  <div className="day-bar-fill" style={{ height: ready ? `${(v / maxDay) * 100}%` : "0%" }} />
                </div>
                <span>{t(DAY_LABELS[i])}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {cats.length > 0 && (
        <section {...reveal()} className="card reveal">
          <p className="eyebrow">{t("על מה התאמנת ב-4 השבועות האחרונים")}</p>
          <ul className="cat-bars">
            {cats.map((c, i) => (
              <li key={c.id}>
                <span>{c.name}</span>
                <div className="cat-track">
                  <div className="cat-fill" style={{ width: ready ? `${(c.sets / maxCat) * 100}%` : "0%", transitionDelay: `${i * 90}ms` }} />
                </div>
                <strong>{t("{n} סטים", { n: c.sets })}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      {records.length > 0 && (
        <section {...reveal()} className="card reveal">
          <p className="eyebrow">{t("שיאים אישיים")}</p>
          <ul className="records">
            {records.map((r) => (
              <li key={r.name}>
                <span className="record-icon">
                  <TrophyIcon size={18} />
                </span>
                <span className="record-main">
                  <strong>{r.name}</strong>
                  <span className="muted small">{r.date}</span>
                </span>
                <span className="record-value">
                  {r.value}
                  {r.isNew && <span className="badge">{t("חדש")}</span>}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {bodyWeights.length > 0 && (
        <section {...reveal()} className="card reveal">
          <div className="card-head">
            <div>
              <p className="eyebrow">{t("משקל גוף")}</p>
              <p className="big-number">
                {bodyWeights[bodyWeights.length - 1]} <span className="unit">{t("ק״ג")}</span>
              </p>
            </div>
            {bodyWeights.length > 1 && (
              <span className="delta">
                <bdi dir="ltr">{(bodyWeights[bodyWeights.length - 1] - bodyWeights[0]).toFixed(1)}</bdi> {t("ק״ג מהשקילה הראשונה")}
              </span>
            )}
          </div>
          {bodyWeights.length > 1 && <Sparkline values={bodyWeights} />}
        </section>
      )}

      {insights.length > 0 && (
        <section {...reveal()} className="card reveal">
          <p className="eyebrow">{t("תובנות")}</p>
          <ul className="notes-list">
            {insights.map((n) => (
              <li key={n} className="small">
                {n}
              </li>
            ))}
          </ul>
        </section>
      )}

      {store.notes.length > 0 && (
        <section {...reveal()} className="card reveal">
          <p className="eyebrow">{t("מה השתנה אחרי האימון האחרון")}</p>
          <ul className="notes-list">
            {store.notes.slice(0, 5).map((n, i) => (
              <li key={i} className="small">
                {renderNote(n)}
              </li>
            ))}
          </ul>
        </section>
      )}

      <button className="btn btn-ghost btn-block" onClick={onEditPlan}>
        {programName(program) || t("שינוי התוכנית")} · {t("שינוי השרירים והימים")}
      </button>
    </div>
  );
}
