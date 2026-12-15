import { useEffect, type CSSProperties } from "react";
import { DAY_OPTIONS, TRAIN_DAYS, maxExercises } from "../data";
import { haptic } from "../hooks";
import { t } from "../i18n";

export const MINUTES = [20, 30, 45, 60];

// i18n-key
const WEEK = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];

const minutesMood = (m: number): string =>
  m <= 20 ? t("קצר וממוקד") : m <= 30 ? t("יעיל ומהיר") : m <= 45 ? t("מאוזן") : t("אימון מלא");
const daysMood = (d: number): string =>
  d === 2 ? t("התחלה רגועה") : d === 3 ? t("הנקודה המומלצת לרוב האנשים") : d === 4 ? t("מחויבות גבוהה") : t("אינטנסיבי: שימו לב להתאוששות");

function weekly(minutes: number, days: number): string {
  const total = minutes * days;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h === 0 ? t("{n} דקות", { n: m }) : m === 0 ? t("{h} שעות", { h }) : t("{h} שעות ו-{m} דקות", { h, m });
}

/** שלב הזמן בשאלון: גלגל דקות אינטראקטיבי, שבוע חי שמראה באילו ימים מתאמנים, וסיכום שבועי שמתעדכן מיד */
export default function TimeStep({
  minutes,
  days,
  onMinutes,
  onDays,
}: {
  minutes: number;
  days: number;
  onMinutes: (m: number) => void;
  onDays: (d: number) => void;
}) {
  // ערך שלא ברשימה (למשל 40 מהגדרות קודמות) מתיישר לקרוב ביותר
  const nearest = MINUTES.reduce((best, m) => (Math.abs(m - minutes) < Math.abs(best - minutes) ? m : best), MINUTES[0]);
  useEffect(() => {
    if (nearest !== minutes) onMinutes(nearest);
  }, [nearest, minutes, onMinutes]);
  const idx = MINUTES.indexOf(nearest);
  const trainDays = TRAIN_DAYS[days] ?? [];
  const setMinutes = (m: number) => {
    if (m !== minutes) haptic(10);
    onMinutes(m);
  };
  const setDays = (d: number) => {
    if (d < DAY_OPTIONS[0] || d > DAY_OPTIONS[DAY_OPTIONS.length - 1] || d === days) return;
    haptic(10);
    onDays(d);
  };

  return (
    <div className="time-step">
      <section className="time-card">
        <p className="eyebrow">{t("דקות לאימון")}</p>
        <div className="time-hero" aria-live="polite">
          <span key={minutes} className="time-number pop">
            {minutes}
          </span>
          <span className="time-unit">{t("דקות")}</span>
        </div>
        <p key={`mood-${minutes}`} className="time-mood pop">
          {minutesMood(minutes)} · {t("כ-{n} תרגילים באימון", { n: maxExercises(minutes) })}
        </p>
        <input
          className="range"
          dir="ltr"
          type="range"
          min={0}
          max={MINUTES.length - 1}
          step={1}
          value={idx}
          aria-label={t("דקות לאימון")}
          aria-valuetext={t("{n} דקות", { n: minutes })}
          style={{ "--fill": `${(idx / (MINUTES.length - 1)) * 100}%` } as CSSProperties}
          onChange={(e) => setMinutes(MINUTES[Number(e.target.value)])}
        />
        <div className="range-ticks" dir="ltr">
          {MINUTES.map((m) => (
            <button key={m} type="button" className={m === minutes ? "is-on" : ""} aria-pressed={m === minutes} onClick={() => setMinutes(m)}>
              {m}
            </button>
          ))}
        </div>
      </section>

      <section className="time-card">
        <p className="eyebrow">{t("ימי אימון בשבוע")}</p>
        <div className="days-stepper" dir="ltr">
          <button type="button" className="icon-btn" aria-label={t("הפחתת יום")} disabled={days <= DAY_OPTIONS[0]} onClick={() => setDays(days - 1)}>
            −
          </button>
          <span key={days} className="days-number pop" aria-live="polite">
            {days}
          </span>
          <button type="button" className="icon-btn" aria-label={t("הוספת יום")} disabled={days >= DAY_OPTIONS[DAY_OPTIONS.length - 1]} onClick={() => setDays(days + 1)}>
            +
          </button>
        </div>
        <p key={`dmood-${days}`} className="time-mood pop">
          {daysMood(days)}
        </p>
        <div className="week-pills" aria-hidden>
          {WEEK.map((d, i) => (
            <span key={i} className={trainDays.includes(i) ? "is-on" : ""} style={{ "--i": i } as CSSProperties}>
              {t(d)}
            </span>
          ))}
        </div>
      </section>

      <p className="time-summary" role="status">
        {t("{n} אימונים בשבוע × {m} דקות", { n: days, m: minutes })} = <strong>{weekly(minutes, days)}</strong> {t("בשבוע")}
      </p>
    </div>
  );
}
