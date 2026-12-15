import { useState } from "react";
import { DAY_OPTIONS, allMuscles, buildProgram, muscleCategories } from "../data";
import { CheckIcon, XIcon } from "../components/Icons";
import { setPlan, useStore } from "../store";
import BodyMap from "../components/BodyMap";
import { useG } from "../gender";
import { programName } from "../labels";
import { t } from "../i18n";

interface Props {
  /** כשחסר, אי אפשר לסגור (בחירה ראשונה) */
  onClose?: () => void;
}

export default function MusclePicker({ onClose }: Props) {
  const store = useStore();
  const g = useG();
  const [selected, setSelected] = useState<string[]>(store.muscles);
  const [days, setDays] = useState(store.days);

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const toggleCategory = (ids: string[]) =>
    setSelected((s) => (ids.every((id) => s.includes(id)) ? s.filter((x) => !ids.includes(x)) : [...new Set([...s, ...ids])]));

  const preview = buildProgram(selected, days);

  return (
    <div className="picker" role="dialog" aria-label={t("בחירת שרירים")}>
      <header className="picker-head">
        <div>
          <h1 className="screen-title">{t("אילו שרירים לחזק?")}</h1>
          <p className="muted small">{g("בחרי", "בחר", "בחרו")} {t("מכל קטגוריה. נבנה לך תוכנית אימונים לפי הבחירה.")}</p>
        </div>
        {onClose && (
          <button className="icon-btn" onClick={onClose} aria-label={t("סגירה")}>
            <XIcon size={20} />
          </button>
        )}
      </header>

      <div className="picker-body">
        <section className="card">
          <BodyMap selected={selected} onToggle={toggle} />
        </section>
        <p className="eyebrow">{t("או לפי קטגוריות")}</p>
        {muscleCategories.map((cat) => {
          const ids = cat.muscles.map((m) => m.id);
          const count = ids.filter((id) => selected.includes(id)).length;
          return (
            <section key={cat.id} className="card picker-cat">
              <div className="picker-cat-head">
                <p className="eyebrow">
                  {t(cat.name)} {count > 0 && <span className="badge">{count}</span>}
                </p>
                <button className="link-btn" onClick={() => toggleCategory(ids)}>
                  {count === ids.length ? t("ביטול הכל") : t("בחירת הכל")}
                </button>
              </div>
              <div className="chips">
                {cat.muscles.map((m) => {
                  const on = selected.includes(m.id);
                  return (
                    <button
                      key={m.id}
                      className={`muscle-chip ${on ? "is-on" : ""}`}
                      aria-pressed={on}
                      onClick={() => toggle(m.id)}
                    >
                      {on && <CheckIcon size={14} />} {t(m.name)}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}

        <section className="card">
          <p className="eyebrow">{t("כמה ימים בשבוע?")}</p>
          <div className="segmented" role="radiogroup" aria-label={t("ימי אימון בשבוע")}>
            {DAY_OPTIONS.map((d) => (
              <button key={d} className={d === days ? "is-active" : ""} aria-pressed={d === days} onClick={() => setDays(d)}>
                {d}
              </button>
            ))}
          </div>
          {selected.length > 0 && (
            <p className="muted small">
              {preview.workouts.length < days
                ? `${t("עם הבחירה הזו נבנו {n} אימונים בשבוע.", { n: preview.workouts.length })} ${g("בחרי", "בחר", "בחרו")} ${t("עוד שרירים כדי להגיע ל-{days}.", { days })}`
                : t("{name}, בערך {n} תרגילים באימון.", { name: programName(preview), n: preview.workouts[0].exercises.length })}
            </p>
          )}
        </section>
      </div>

      <footer className="picker-foot">
        <button
          className="btn btn-primary btn-block btn-lg"
          disabled={selected.length === 0}
          onClick={() => {
            setPlan(allMuscles.filter((m) => selected.includes(m.id)).map((m) => m.id), days);
            onClose?.();
          }}
        >
          {selected.length === 0 ? `${g("בחרי", "בחר", "בחרו")} ${t("שריר אחד לפחות")}` : t("בניית תוכנית ({n} שרירים)", { n: selected.length })}
        </button>
      </footer>
    </div>
  );
}
