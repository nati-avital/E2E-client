import { useState } from "react";
import { addBodyWeight, deleteWorkout, personalRecords, useStore, weeklyVolume as calcVolume, workoutCount } from "../store";
import { BarChart, Sparkline } from "../components/Charts";
import { TrophyIcon, XIcon } from "../components/Icons";
import { t } from "../i18n";
import { locale, workoutTitle } from "../labels";

export default function Progress() {
  const store = useStore();
  const [input, setInput] = useState("");
  const weeklyVolume = calcVolume(store);
  const records = personalRecords(store);
  const recovery = store.checkins.slice(-14);
  const sleepData = recovery.map((c) => ({ label: c.date.slice(8), value: c.sleepH ?? 0 }));
  const hrValues = recovery.map((c) => c.restingHr).filter((v): v is number => typeof v === "number");
  const recent = [...store.workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  const bodyWeight = store.bodyWeights.map((b) => b.kg);
  const last = weeklyVolume[weeklyVolume.length - 1].value;
  const firstActive = weeklyVolume.find((w) => w.value > 0)?.value ?? 0;
  const growth = firstActive > 0 ? Math.round(((last - firstActive) / firstActive) * 100) : null;
  const wDelta = bodyWeight.length > 1 ? (bodyWeight[bodyWeight.length - 1] - bodyWeight[0]).toFixed(1) : null;
  const submitWeight = () => {
    const kg = parseFloat(input.replace(",", "."));
    if (Number.isFinite(kg)) {
      addBodyWeight(kg);
      setInput("");
    }
  };

  return (
    <div className="screen-inner">
      <header className="screen-header">
        <h1 className="screen-title">{t("התקדמות")}</h1>
        <span className="muted small">{t("8 השבועות האחרונים")}</span>
      </header>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">{t("נפח אימון שבועי")}</p>
            <p className="big-number">
              {last.toFixed(1)} <span className="unit">{t("טון")}</span>
            </p>
          </div>
          {growth !== null && (
            <span className={`delta ${growth >= 0 ? "up" : ""}`}>
              <bdi dir="ltr">
                {growth >= 0 ? "+" : ""}
                {growth}%
              </bdi>{" "}
              {t("מהשבוע הראשון")}
            </span>
          )}
        </div>
        <BarChart data={weeklyVolume} unit={t("טון")} />
        {workoutCount(store) === 0 && (
          <p className="muted small">{t("עדיין אין אימונים. אחרי האימון הראשון הנפח יופיע כאן.")}</p>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">{t("משקל גוף")}</p>
            <p className="big-number">
              {bodyWeight.length ? bodyWeight[bodyWeight.length - 1] : "—"} <span className="unit">{t("ק״ג")}</span>
            </p>
          </div>
          {wDelta !== null && (
            <span className="delta">
              {Number(wDelta) === 0
                ? t("ללא שינוי מאז השקילה הראשונה")
                : Number(wDelta) < 0
                  ? t("ירידה של {n} ק״ג מאז השקילה הראשונה", { n: Math.abs(Number(wDelta)) })
                  : t("עלייה של {n} ק״ג מאז השקילה הראשונה", { n: Math.abs(Number(wDelta)) })}
            </span>
          )}
        </div>
        {bodyWeight.length > 1 && <Sparkline values={bodyWeight} />}
        <form
          className="weight-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitWeight();
          }}
        >
          <input
            className="weight-input"
            inputMode="decimal"
            placeholder={t("משקל היום (ק״ג)")}
            aria-label={t("משקל גוף בק״ג")}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit">
            {t("הוספה")}
          </button>
        </form>
      </section>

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
            <li key={w.id}>
              <span className="history-main">
                <strong>{workoutTitle(w.title)}</strong>
                <span className="muted small">{new Date(w.date).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" })}</span>
              </span>
              <span className="history-meta small">
                {t("{n} סטים", { n: w.sets.length })} · RPE {w.rpe}
                {w.durationSec ? ` · ${t("{n} דק׳", { n: Math.max(1, Math.round(w.durationSec / 60)) })}` : ""}
              </span>
              <button
                className="icon-btn history-delete"
                aria-label={t("מחיקת האימון")}
                onClick={() => {
                  if (window.confirm(t("למחוק את האימון הזה מההיסטוריה? אי אפשר לשחזר."))) deleteWorkout(w.id);
                }}
              >
                <XIcon size={16} />
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <p className="eyebrow">{t("שיאים אישיים")}</p>
        {records.length === 0 && <p className="muted small">{t("שיאים יופיעו כאן אחרי האימון הראשון.")}</p>}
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
    </div>
  );
}
