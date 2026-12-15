import { useState } from "react";
import { addCheckin, isLightToday, readinessToday, setLightToday, todayCheckin, useStore } from "../store";

const ENERGY = [
  { v: 1, label: "נמוכה מאוד" },
  { v: 2, label: "נמוכה" },
  { v: 3, label: "רגילה" },
  { v: 4, label: "טובה" },
  { v: 5, label: "מעולה" },
];

const num = (s: string): number | undefined => {
  const n = parseFloat(s.replace(",", "."));
  return s.trim() !== "" && Number.isFinite(n) ? n : undefined;
};

/** בדיקת בוקר ידנית: שינה, אנרגיה ודופק מנוחה/HRV (אופציונלי). כללים שקופים מציעים אימון קל, והבחירה שלך */
export default function CheckinCard() {
  const store = useStore();
  const today = todayCheckin(store);
  const [editing, setEditing] = useState(false);
  const [sleep, setSleep] = useState("");
  const [hr, setHr] = useState("");
  const [hrv, setHrv] = useState("");
  const [energy, setEnergy] = useState<number | undefined>();
  const [error, setError] = useState<string | null>(null);

  if (today && !editing) {
    const r = readinessToday(store);
    const light = isLightToday(store);
    return (
      <section className="card checkin">
        <p className="eyebrow">בדיקת בוקר</p>
        <p className="checkin-line">
          {today.sleepH !== undefined && <span>שינה {today.sleepH} ש׳</span>}
          {today.energy !== undefined && <span>אנרגיה {ENERGY[today.energy - 1].label}</span>}
          {today.restingHr !== undefined && <span>דופק מנוחה {today.restingHr}</span>}
          {today.hrv !== undefined && <span>HRV {today.hrv}</span>}
        </p>
        {r.light ? (
          <div className="checkin-advice" role="status">
            <strong>מומלץ אימון קל היום.</strong>
            <ul>
              {r.reasons.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="muted small">אימון קל = משקלים קלים ב-10% וסט אחד פחות בכל תרגיל, בלי שינוי בתוכנית. זו המלצה כללית ולא הערכה רפואית.</p>
            <button className={`btn ${light ? "btn-secondary" : "btn-primary"} btn-block`} onClick={() => setLightToday(!light)}>
              {light ? "חזרה לאימון רגיל" : "אימון קל היום"}
            </button>
          </div>
        ) : (
          <p className="muted small">הכול נראה רגיל, אפשר להתאמן לפי התוכנית.</p>
        )}
        <button
          className="btn btn-ghost"
          onClick={() => {
            setSleep(today.sleepH?.toString() ?? "");
            setHr(today.restingHr?.toString() ?? "");
            setHrv(today.hrv?.toString() ?? "");
            setEnergy(today.energy);
            setEditing(true);
          }}
        >
          עדכון
        </button>
      </section>
    );
  }

  return (
    <section className="card checkin">
      <p className="eyebrow">בדיקת בוקר</p>
      <p className="muted small">כמה נתונים אופציונליים, כדי שנציע אימון קל כשצריך. הכול נשאר אצלך, ומסתנכרן רק אם התחברת.</p>
      <form
        className="checkin-form"
        onSubmit={(e) => {
          e.preventDefault();
          const ok = addCheckin({ sleepH: num(sleep), restingHr: num(hr), hrv: num(hrv), energy });
          if (!ok) {
            setError("יש למלא לפחות נתון אחד, בטווח הגיוני (שינה עד 16 שעות, דופק מנוחה 30–140, אנרגיה 1–5).");
            return;
          }
          setError(null);
          setEditing(false);
        }}
      >
        <label className="field">
          <span>כמה שעות ישנת?</span>
          <input className="weight-input" inputMode="decimal" placeholder="לדוגמה 7.5" value={sleep} onChange={(e) => setSleep(e.target.value)} />
        </label>
        <div className="field">
          <span>איך האנרגיה?</span>
          <div className="chips" role="group" aria-label="אנרגיה">
            {ENERGY.map((x) => (
              <button type="button" key={x.v} className={`muscle-chip ${energy === x.v ? "is-on" : ""}`} aria-pressed={energy === x.v} onClick={() => setEnergy(energy === x.v ? undefined : x.v)}>
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>דופק מנוחה (אם יש לך)</span>
          <input className="weight-input" inputMode="numeric" placeholder="לדוגמה 58" value={hr} onChange={(e) => setHr(e.target.value)} />
        </label>
        <label className="field">
          <span>HRV (אם יש לך שעון)</span>
          <input className="weight-input" inputMode="numeric" placeholder="לדוגמה 48" value={hrv} onChange={(e) => setHrv(e.target.value)} />
        </label>
        {error && (
          <p className="small field-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-block" type="submit">
          שמירה
        </button>
      </form>
    </section>
  );
}
