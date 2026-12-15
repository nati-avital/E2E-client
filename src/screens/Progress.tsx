import { useState } from "react";
import { addBodyWeight, personalRecords, useStore, weeklyVolume as calcVolume, workoutCount } from "../store";
import { BarChart, Sparkline } from "../components/Charts";
import { TrophyIcon } from "../components/Icons";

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
        <h1 className="screen-title">התקדמות</h1>
        <span className="muted small">8 השבועות האחרונים</span>
      </header>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">נפח אימון שבועי</p>
            <p className="big-number">
              {last.toFixed(1)} <span className="unit">טון</span>
            </p>
          </div>
          {growth !== null && (
            <span className={`delta ${growth >= 0 ? "up" : ""}`}>
              <bdi dir="ltr">
                {growth >= 0 ? "+" : ""}
                {growth}%
              </bdi>{" "}
              מהשבוע הראשון
            </span>
          )}
        </div>
        <BarChart data={weeklyVolume} unit="טון" />
        {workoutCount(store) === 0 && (
          <p className="muted small">עדיין אין אימונים. אחרי האימון הראשון הנפח יופיע כאן.</p>
        )}
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">משקל גוף</p>
            <p className="big-number">
              {bodyWeight.length ? bodyWeight[bodyWeight.length - 1] : "—"} <span className="unit">ק״ג</span>
            </p>
          </div>
          {wDelta !== null && (
            <span className="delta">
              {Number(wDelta) === 0 ? "ללא שינוי" : `${Number(wDelta) < 0 ? "ירידה" : "עלייה"} של ${Math.abs(Number(wDelta))} ק״ג`} מאז השקילה הראשונה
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
            placeholder="משקל היום (ק״ג)"
            aria-label="משקל גוף בק״ג"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit">
            הוספה
          </button>
        </form>
      </section>

      {recovery.length > 0 && (
        <section className="card">
          <p className="eyebrow">שינה ודופק מנוחה (בדיקות הבוקר)</p>
          {sleepData.some((d) => d.value > 0) && <BarChart data={sleepData} unit="שעות" />}
          {hrValues.length > 1 && (
            <>
              <p className="muted small">דופק מנוחה: {hrValues[hrValues.length - 1]} (הראשון: {hrValues[0]})</p>
              <Sparkline values={hrValues} />
            </>
          )}
        </section>
      )}

      <section className="card">
        <p className="eyebrow">היסטוריית אימונים</p>
        {recent.length === 0 && <p className="muted small">אימונים שהושלמו יופיעו כאן.</p>}
        <ul className="history">
          {recent.map((w) => (
            <li key={w.id}>
              <span className="history-main">
                <strong>{w.title}</strong>
                <span className="muted small">{new Date(w.date).toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long" })}</span>
              </span>
              <span className="history-meta small">
                {w.sets.length} סטים · RPE {w.rpe}
                {w.durationSec ? ` · ${Math.max(1, Math.round(w.durationSec / 60))} דק׳` : ""}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <p className="eyebrow">שיאים אישיים</p>
        {records.length === 0 && <p className="muted small">שיאים יופיעו כאן אחרי האימון הראשון.</p>}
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
                {r.isNew && <span className="badge">חדש</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
