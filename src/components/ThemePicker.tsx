import type { CSSProperties } from "react";
import { THEMES, setTheme, useTheme } from "../themes";
import { haptic } from "../hooks";
import { t } from "../i18n";

/** שורת נקודות צבע קטנה (למסך הפתיחה) */
export function ThemeDots() {
  const cur = useTheme();
  return (
    <div className="theme-dots" role="radiogroup" aria-label={t("עיצוב")}>
      {THEMES.map((th) => (
        <button
          key={th.id}
          type="button"
          role="radio"
          aria-checked={cur.id === th.id}
          aria-label={t(th.name)}
          className={`theme-dot ${cur.id === th.id ? "is-on" : ""}`}
          style={{ "--dot": `linear-gradient(135deg, ${th.accent} 50%, ${th.bg} 50%)` } as CSSProperties}
          onClick={() => {
            haptic(10);
            setTheme(th.id);
          }}
        />
      ))}
    </div>
  );
}

/** בורר עיצובים: כל כרטיס מציג את הצבעים של העיצוב, ובחירה מחליפה את כל האפליקציה מיד */
export default function ThemePicker() {
  const cur = useTheme();
  return (
    <div className="theme-picker" role="radiogroup" aria-label={t("עיצוב")}>
      {THEMES.map((th) => (
        <button
          key={th.id}
          type="button"
          role="radio"
          aria-checked={cur.id === th.id}
          className={`theme-swatch ${cur.id === th.id ? "is-on" : ""}`}
          style={{ "--sw-bg": th.bg, "--sw-surface": th.surface, "--sw-accent": th.accent, "--sw-c2": th.c2 } as CSSProperties}
          onClick={() => {
            haptic(10);
            setTheme(th.id);
          }}
        >
          <span className="sw-preview" aria-hidden>
            <i />
            <i />
            <i />
          </span>
          <strong>{t(th.name)}</strong>
          <span className="small muted">{th.dark ? t("כהה") : t("בהיר")}</span>
          {cur.id === th.id && (
            <span className="sw-check" aria-hidden>
              ✓
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
