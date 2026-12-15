import { useState, type CSSProperties } from "react";
import { findExercise } from "../data";
import {
  addBodyWeight,
  averages,
  deleteWorkout,
  exerciseSeries,
  personalRecords,
  useStore,
  weekDetail,
  weeklyVolume as calcVolume,
  workoutCalendar,
  workoutCount,
  type CalendarDay,
  type WorkoutLog,
} from "../store";
import { BarChart, Sparkline } from "../components/Charts";
import { ChevronIcon, TrophyIcon, XIcon } from "../components/Icons";
import { haptic, useCountUp } from "../hooks";
import { t } from "../i18n";
import { locale, workoutTitle } from "../labels";

const RANGES = [4, 8, 12];

const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions) => d.toLocaleDateString(locale(), opts);

/** שלושה מספרים גדולים בראש המסך (הכול מחושב מהאימונים שתועדו) */
function SummaryTiles() {
  const store = useStore();
  const avg = averages(store);
  const n = Math.round(useCountUp(workoutCount(store), 800));
  const rpe = useCountUp(avg.rpe ?? 0, 800);
  const min = Math.round(useCountUp(avg.minutes ?? 0, 800));
  return (
    <div className="stat-tiles">
      <div className="stat-tile">
        <strong>{n}</strong>
        <span className="small">{t("אימונים בסך הכול")}</span>
      </div>
      <div className="stat-tile">
        <strong>{avg.rpe === null ? "—" : rpe.toFixed(1)}</strong>
        <span className="small">{t("מאמץ ממוצע (RPE)")}</span>
      </div>
      <div className="stat-tile">
        <strong>{avg.minutes === null ? "—" : min}</strong>
        <span className="small">{t("דקות באימון בממוצע")}</span>
      </div>
    </div>
  );
}

/** נפח שבועי: נוגעים בעמודה ורואים את פרטי אותו שבוע */
function VolumeCard() {
  const store = useStore();
  const [range, setRange] = useState(8);
  const data = calcVolume(store, new Date(), range);
  const [picked, setPicked] = useState<number | null>(null);
  const selected = picked !== null && picked < range ? picked : range - 1;
  const detail = weekDetail(store, range - 1 - selected);
  const shown = useCountUp(detail.volumeKg / 1000, 600);
  const first = data.find((d) => d.value > 0)?.value ?? 0;
  const last = data[data.length - 1].value;
  const growth = first > 0 ? Math.round(((last - first) / first) * 100) : null;
  const range_ = `${fmtDay(detail.start, { day: "numeric", month: "short" })} – ${fmtDay(detail.end, { day: "numeric", month: "short" })}`;
  return (
    <section className="card">
      <div className="card-head">
        <p className="eyebrow">{t("נפח אימון שבועי")}</p>
        <div className="range-switch" role="radiogroup" aria-label={t("טווח זמן")}>
          {RANGES.map((r) => (
            <button
              key={r}
              role="radio"
              aria-checked={range === r}
              className={range === r ? "is-on" : ""}
              onClick={() => {
                setRange(r);
                setPicked(null);
              }}
            >
              {r}
            </button>
          ))}
        </div>
      </div>
      <p className="muted small">{t("{n} שבועות", { n: range })}</p>
      <div key={selected} className="week-detail pop">
        <div>
          <p className="big-number">
            {shown.toFixed(1)} <span className="unit">{t("טון")}</span>
          </p>
          <p className="muted small">{range_}</p>
        </div>
        <div className="week-detail-meta small">
          <span>{t("{n} אימונים", { n: detail.workouts })}</span>
          <span>{t("{n} סטים", { n: detail.sets })}</span>
          {detail.seconds > 0 && <span>{t("{n} דק׳", { n: Math.round(detail.seconds / 60) })}</span>}
        </div>
      </div>
      <BarChart
        data={data}
        unit={t("טון")}
        selected={selected}
        onSelect={(i) => {
          haptic(8);
          setPicked(i);
        }}
      />
      {growth !== null && (
        <p className={`delta small ${growth >= 0 ? "up" : ""}`}>
          <bdi dir="ltr">
            {growth >= 0 ? "+" : ""}
            {growth}%
          </bdi>{" "}
          {t("מהשבוע הראשון")}
        </p>
      )}
      {workoutCount(store) === 0 && <p className="muted small">{t("עדיין אין אימונים. אחרי האימון הראשון הנפח יופיע כאן.")}</p>}
    </section>
  );
}

/** לוח אימונים: חמישה שבועות, נוגעים ביום ורואים מה נעשה בו */
function CalendarCard() {
  const store = useStore();
  const days = workoutCalendar(store, 5);
  const todayIdx = days.filter((d) => !d.future).length - 1;
  const [sel, setSel] = useState<number | null>(null);
  const idx = sel ?? (todayIdx >= 0 ? todayIdx : days.length - 1);
  const day: CalendarDay = days[idx];
  const heads = days.slice(0, 7).map((d) => fmtDay(d.date, { weekday: "narrow" }));
  const total = days.reduce((n, d) => n + d.workouts.length, 0);
  return (
    <section className="card">
      <p className="eyebrow">{t("לוח אימונים")}</p>
      <p className="muted small">{t("{n} אימונים ב-5 השבועות האחרונים", { n: total })}</p>
      <div className="cal" role="grid">
        {heads.map((h, i) => (
          <span key={`h${i}`} className="cal-head" aria-hidden>
            {h}
          </span>
        ))}
        {days.map((d, i) => {
          const n = d.workouts.length;
          return (
            <button
              key={i}
              type="button"
              disabled={d.future}
              className={`cal-day ${n ? `lvl-${Math.min(n, 2)}` : ""} ${i === idx ? "is-sel" : ""} ${i === todayIdx ? "is-today" : ""}`}
              aria-pressed={i === idx}
              aria-label={fmtDay(d.date, { weekday: "long", day: "numeric", month: "long" }) + (n ? ` · ${t("{n} אימונים", { n })}` : "")}
              style={{ "--i": i } as CSSProperties}
              onClick={() => {
                haptic(8);
                setSel(i);
              }}
            >
              {d.date.getDate()}
            </button>
          );
        })}
      </div>
      <div key={idx} className="cal-detail pop" role="status">
        <strong>{fmtDay(day.date, { weekday: "long", day: "numeric", month: "long" })}</strong>
        {day.workouts.length === 0 ? (
          <span className="muted small">{day.future ? t("עוד לא הגיע") : t("יום מנוחה")}</span>
        ) : (
          day.workouts.map((w) => (
            <span key={w.id} className="small">
              {workoutTitle(w.title)} · {t("{n} סטים", { n: w.sets.length })} · RPE {w.rpe}
            </span>
          ))
        )}
      </div>
    </section>
  );
}

/** משקל גוף: נוגעים בנקודה בגרף, ומוסיפים שקילה עם פלוס ומינוס */
function BodyWeightCard() {
  const store = useStore();
  const entries = store.bodyWeights;
  const values = entries.map((b) => b.kg);
  const lastKg = values.length ? values[values.length - 1] : 70;
  const [kg, setKg] = useState(lastKg);
  const [picked, setPicked] = useState<number | null>(null);
  const sel = picked !== null && picked < values.length ? picked : values.length - 1;
  const delta = values.length > 1 ? +(values[values.length - 1] - values[0]).toFixed(1) : null;
  const step = (d: number) => {
    haptic(8);
    setKg((v) => Math.min(300, Math.max(25, +(v + d).toFixed(1))));
  };
  return (
    <section className="card">
      <div className="card-head">
        <div>
          <p className="eyebrow">{t("משקל גוף")}</p>
          <p key={sel} className="big-number pop">
            {values.length ? values[sel] : "—"} <span className="unit">{t("ק״ג")}</span>
          </p>
          {values.length > 0 && <p className="muted small">{fmtDay(new Date(entries[sel].date), { day: "numeric", month: "long" })}</p>}
        </div>
        {delta !== null && (
          <span className="delta">
            {delta === 0
              ? t("ללא שינוי מאז השקילה הראשונה")
              : delta < 0
                ? t("ירידה של {n} ק״ג מאז השקילה הראשונה", { n: Math.abs(delta) })
                : t("עלייה של {n} ק״ג מאז השקילה הראשונה", { n: Math.abs(delta) })}
          </span>
        )}
      </div>
      {values.length > 1 && <Sparkline values={values} selected={sel} onSelect={(i) => setPicked(i)} />}
      <div className="log-weight" dir="ltr">
        <button type="button" className="icon-btn" aria-label={t("הפחתה")} onClick={() => step(-0.5)}>
          −
        </button>
        <span className="log-weight-value" aria-live="polite">
          {kg} <small>{t("ק״ג")}</small>
        </span>
        <button type="button" className="icon-btn" aria-label={t("הוספה")} onClick={() => step(0.5)}>
          +
        </button>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            addBodyWeight(kg);
            setPicked(null);
          }}
        >
          {t("שמירת שקילה")}
        </button>
      </div>
    </section>
  );
}

/** שורת היסטוריה שנפתחת בנגיעה ומראה את כל הסטים */
function HistoryRow({ w }: { w: WorkoutLog }) {
  const [open, setOpen] = useState(false);
  const groups = new Map<string, WorkoutLog["sets"]>();
  for (const s of w.sets) groups.set(s.ex, [...(groups.get(s.ex) ?? []), s]);
  return (
    <li className={open ? "is-open" : ""}>
      <button className="history-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="history-main">
          <strong>{workoutTitle(w.title)}</strong>
          <span className="muted small">{fmtDay(new Date(w.date), { weekday: "long", day: "numeric", month: "long" })}</span>
        </span>
        <span className="history-meta small">
          {t("{n} סטים", { n: w.sets.length })} · RPE {w.rpe}
          {w.durationSec ? ` · ${t("{n} דק׳", { n: Math.max(1, Math.round(w.durationSec / 60)) })}` : ""}
        </span>
        <span className="history-chevron" aria-hidden>
          <ChevronIcon size={16} />
        </span>
      </button>
      {open && (
        <div className="history-body pop">
          {[...groups.entries()].map(([id, sets]) => {
            const ex = findExercise(id);
            return (
              <p key={id} className="small">
                <strong>{ex ? t(ex.name) : id}</strong>
                <span className="muted">
                  {" "}
                  {sets.map((s) => (s.weight > 0 ? `${s.weight}×${s.reps}` : `${s.reps}`)).join(" · ")}
                </span>
              </p>
            );
          })}
          <button
            className="btn btn-ghost history-delete-btn"
            onClick={() => {
              if (window.confirm(t("למחוק את האימון הזה מההיסטוריה? אי אפשר לשחזר."))) deleteWorkout(w.id);
            }}
          >
            <XIcon size={14} /> {t("מחיקת האימון")}
          </button>
        </div>
      )}
    </li>
  );
}

/** שיא אישי שנפתח בנגיעה ומראה את ההתקדמות בתרגיל לאורך האימונים */
function RecordRowView({ r }: { r: ReturnType<typeof personalRecords>[number] }) {
  const store = useStore();
  const [open, setOpen] = useState(false);
  const series = exerciseSeries(store, r.id);
  return (
    <li className={open ? "is-open" : ""}>
      <button className="record-head" aria-expanded={open} onClick={() => setOpen(!open)}>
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
      </button>
      {open && (
        <div className="record-body pop">
          {series.length > 1 ? (
            <>
              <p className="muted small">{t("המשקל הגבוה בכל אימון ({n} אימונים)", { n: series.length })}</p>
              <Sparkline values={series} />
            </>
          ) : (
            <p className="muted small">{t("עד עכשיו התרגיל בוצע באימון אחד. אחרי עוד אימון יופיע כאן גרף התקדמות.")}</p>
          )}
        </div>
      )}
    </li>
  );
}

export default function Progress() {
  const store = useStore();
  const records = personalRecords(store);
  const recovery = store.checkins.slice(-14);
  const sleepData = recovery.map((c) => ({ label: c.date.slice(8), value: c.sleepH ?? 0 }));
  const hrValues = recovery.map((c) => c.restingHr).filter((v): v is number => typeof v === "number");
  const recent = [...store.workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);

  return (
    <div className="screen-inner">
      <header className="screen-header">
        <h1 className="screen-title">{t("התקדמות")}</h1>
      </header>

      <SummaryTiles />
      <VolumeCard />
      <CalendarCard />
      <BodyWeightCard />

      {recovery.length > 0 && (
        <section className="card">
          <p className="eyebrow">{t("שינה ודופק מנוחה (בדיקות הבוקר)")}</p>
          {sleepData.some((d) => d.value > 0) && <BarChart data={sleepData} unit={t("שעות")} />}
          {hrValues.length > 1 && (
            <>
              <p className="muted small">{t("דופק מנוחה: {last} (הראשון: {first})", { last: hrValues[hrValues.length - 1], first: hrValues[0] })}</p>
              <Sparkline values={hrValues} />
            </>
          )}
        </section>
      )}

      <section className="card">
        <p className="eyebrow">{t("היסטוריית אימונים")}</p>
        {recent.length === 0 && <p className="muted small">{t("אימונים שהושלמו יופיעו כאן.")}</p>}
        <ul className="history">
          {recent.map((w) => (
            <HistoryRow key={w.id} w={w} />
          ))}
        </ul>
      </section>

      <section className="card">
        <p className="eyebrow">{t("שיאים אישיים")}</p>
        {records.length === 0 && <p className="muted small">{t("שיאים יופיעו כאן אחרי האימון הראשון.")}</p>}
        <ul className="records">
          {records.map((r) => (
            <RecordRowView key={r.id} r={r} />
          ))}
        </ul>
      </section>
    </div>
  );
}
