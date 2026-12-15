import { useState } from "react";
import { addCheckin, isLightToday, readinessToday, setLightToday, todayCheckin, useStore } from "../store";
import { t } from "../i18n";

const ENERGY = [
  { v: 1, label: "נמוכה מאוד" }, // i18n-key
  { v: 2, label: "נמוכה" }, // i18n-key
  { v: 3, label: "רגילה" }, // i18n-key
  { v: 4, label: "טובה" }, // i18n-key
  { v: 5, label: "מעולה" }, // i18n-key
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
        <p className="eyebrow">{t("בדיקת בוקר")}</p>
        <p className="checkin-line">
          {today.sleepH !== undefined && <span>{t("שינה {h} ש׳", { h: today.sleepH })}</span>}
          {today.energy !== undefined && <span>{t("אנרגיה: {level}", { level: t(ENERGY[today.energy - 1].label) })}</span>}
          {today.restingHr !== undefined && <span>{t("דופק מנוחה {hr}", { hr: today.restingHr })}</span>}
          {today.hrv !== undefined && <span>HRV {today.hrv}</span>}
        </p>
        {r.light ? (
          <div className="checkin-advice" role="status">
            <strong>{t("מומלץ אימון קל היום.")}</strong>
            <ul>
              {r.reasons.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="muted small">{t("אימון קל = משקלים קלים ב-10% וסט אחד פחות בכל תרגיל, בלי שינוי בתוכנית. זו המלצה כללית ולא הערכה רפואית.")}</p>
            <button className={`btn ${light ? "btn-secondary" : "btn-primary"} btn-block`} onClick={() => setLightToday(!light)}>
              {light ? t("חזרה לאימון רגיל") : t("אימון קל היום")}
            </button>
          </div>
        ) : (
          <p className="muted small">{t("הכול נראה רגיל, אפשר להתאמן לפי התוכנית.")}</p>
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
          {t("עדכון")}
        </button>
      </section>
    );
  }

  return (
    <section className="card checkin">
      <p className="eyebrow">{t("בדיקת בוקר")}</p>
      <p className="muted small">{t("כמה נתונים אופציונליים, כדי שנציע אימון קל כשצריך. הכול נשאר אצלך, ומסתנכרן רק אם התחברת.")}</p>
      <form
        className="checkin-form"
        onSubmit={(e) => {
          e.preventDefault();
          const ok = addCheckin({ sleepH: num(sleep), restingHr: num(hr), hrv: num(hrv), energy });
          if (!ok) {
            setError(t("יש למלא לפחות נתון אחד, בטווח הגיוני (שינה עד 16 שעות, דופק מנוחה 30–140, אנרגיה 1–5)."));
            return;
          }
          setError(null);
          setEditing(false);
        }}
      >
        <label className="field">
          <span>{t("כמה שעות ישנת?")}</span>
          <input className="weight-input" inputMode="decimal" placeholder={t("לדוגמה 7.5")} value={sleep} onChange={(e) => setSleep(e.target.value)} />
        </label>
        <div className="field">
          <span>{t("איך האנרגיה?")}</span>
          <div className="chips" role="group" aria-label={t("אנרגיה")}>
            {ENERGY.map((x) => (
              <button type="button" key={x.v} className={`muscle-chip ${energy === x.v ? "is-on" : ""}`} aria-pressed={energy === x.v} onClick={() => setEnergy(energy === x.v ? undefined : x.v)}>
                {t(x.label)}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>{t("דופק מנוחה (אם יש לך)")}</span>
          <input className="weight-input" inputMode="numeric" placeholder={t("לדוגמה 58")} value={hr} onChange={(e) => setHr(e.target.value)} />
        </label>
        <label className="field">
          <span>{t("HRV (אם יש לך שעון)")}</span>
          <input className="weight-input" inputMode="numeric" placeholder={t("לדוגמה 48")} value={hrv} onChange={(e) => setHrv(e.target.value)} />
        </label>
        {error && (
          <p className="small field-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary btn-block" type="submit">
          {t("שמירה")}
        </button>
      </form>
    </section>
  );
}
