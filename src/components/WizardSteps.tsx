import type { CSSProperties, ReactNode } from "react";
import { allMuscles, countForEquipment, countSkippedBy, restForGoal, type Equip, type Goal, type Level, type Limit } from "../data";
import { ADDRESS_OPTIONS, pick, type Address } from "../gender";
import { haptic, useCountUp } from "../hooks";
import { t } from "../i18n";
import { CheckIcon } from "./Icons";

/**
 * שלבי השאלון בסגנון אינטראקטיבי: כרטיסים שמגיבים בנגיעה, מדידות חיות (מספרים שעולים, עמודות שנמלאות)
 * ותצוגה מקדימה מיידית של מה שהבחירה משנה. כל המספרים נגזרים מהספרייה והתוכנית האמיתיות.
 */

function Card({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      className={`wz-card ${on ? "is-on" : ""}`}
      aria-pressed={on}
      onClick={() => {
        if (!on) haptic(10);
        onClick();
      }}
    >
      {children}
      <span className="wz-check" aria-hidden>
        {on && <CheckIcon size={16} />}
      </span>
    </button>
  );
}

const Bar = ({ label, value, on }: { label: string; value: number; on: boolean }) => (
  <span className="wz-bar">
    <span className="small">{label}</span>
    <span className="wz-track">
      <i style={{ width: on ? `${value}%` : "0%" }} />
    </span>
  </span>
);

/* ───────── לשון פנייה ───────── */

export function AddressStep({ value, onChange }: { value: Address; onChange: (a: Address) => void }) {
  // השלב מוצג רק בעברית, ולכן הדוגמה כאן תמיד בלשון הנבחרת
  const g = (f: string, m: string, n: string = f) => pick(value, f, m, n);
  return (
    <>
      {ADDRESS_OPTIONS.map((o) => (
        <Card key={o.id} on={value === o.id} onClick={() => onChange(o.id)}>
          <span className="wz-text">
            <strong>{t(o.title)}</strong>
            <span className="small">{t(o.example)}</span>
          </span>
        </Card>
      ))}
      <p key={value} className="wz-preview pop" role="status">
        {g("לחצי על התחל אימון כדי להתחיל.", "לחץ על התחל אימון כדי להתחיל.", "לחצו על התחל אימון כדי להתחיל.")}
      </p>
    </>
  );
}

/* ───────── מטרה ───────── */

// i18n-key
const GOALS: { id: Goal; title: string; sub: string; reps: number; load: number }[] = [
  { id: "muscle", title: "לבנות שריר וצורה", sub: "בין 8 ל-12 חזרות, נפח אימון גבוה", reps: 65, load: 65 },
  { id: "strength", title: "להתחזק", sub: "פחות חזרות ומשקלים כבדים יותר", reps: 35, load: 92 },
  { id: "health", title: "תנועתיות ובריאות כללית", sub: "יותר חזרות, עומס מתון", reps: 92, load: 40 },
];

export function GoalStep({ value, onChange }: { value: Goal | ""; onChange: (g: Goal) => void }) {
  return (
    <>
      {GOALS.map((o) => {
        const on = value === o.id;
        return (
          <Card key={o.id} on={on} onClick={() => onChange(o.id)}>
            <span className="wz-text">
              <strong>{t(o.title)}</strong>
              <span className="small">{t(o.sub)}</span>
              <span className="wz-bars">
                <Bar label={t("חזרות")} value={o.reps} on={on} />
                <Bar label={t("עומס")} value={o.load} on={on} />
              </span>
              <span className={`wz-more small ${on ? "is-open" : ""}`}>{t("מנוחה בין סטים: {n} שניות", { n: restForGoal(o.id) })}</span>
            </span>
          </Card>
        );
      })}
    </>
  );
}

/* ───────── רמה וציוד ───────── */

// i18n-key
const LEVEL_NAMES: { id: Level; bars: number }[] = [
  { id: "beginner", bars: 1 },
  { id: "intermediate", bars: 2 },
  { id: "advanced", bars: 3 },
];

function Ladder({ bars }: { bars: number }) {
  return (
    <span className="wz-ladder" aria-hidden>
      {[1, 2, 3].map((n) => (
        <i key={n} className={n <= bars ? "is-on" : ""} style={{ height: 8 + n * 6 }} />
      ))}
    </span>
  );
}

export function LevelStep({
  value,
  onChange,
  titles,
  subs,
}: {
  value: Level;
  onChange: (l: Level) => void;
  titles: Record<Level, string>;
  subs: Record<Level, string>;
}) {
  return (
    <>
      {LEVEL_NAMES.map((l) => (
        <Card key={l.id} on={value === l.id} onClick={() => onChange(l.id)}>
          <Ladder bars={l.bars} />
          <span className="wz-text">
            <strong>{titles[l.id]}</strong>
            <span className="small">{subs[l.id]}</span>
          </span>
        </Card>
      ))}
    </>
  );
}

const EquipIcon = ({ kind }: { kind: Equip }) => (
  <svg viewBox="0 0 48 32" width="44" height="30" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {kind === "none" && (
      <>
        <circle cx="24" cy="7" r="4" />
        <path d="M24 11v10M24 14l-8 5M24 14l8 5M24 21l-6 8M24 21l6 8" />
      </>
    )}
    {kind === "home" && (
      <>
        <path d="M14 16h20" />
        <rect x="8" y="9" width="6" height="14" rx="2" />
        <rect x="34" y="9" width="6" height="14" rx="2" />
        <path d="M4 13v6M44 13v6" />
      </>
    )}
    {kind === "gym" && (
      <>
        <path d="M6 16h36" />
        <rect x="10" y="6" width="4" height="20" rx="1.5" />
        <rect x="34" y="6" width="4" height="20" rx="1.5" />
        <rect x="16" y="9" width="3" height="14" rx="1" />
        <rect x="29" y="9" width="3" height="14" rx="1" />
      </>
    )}
  </svg>
);

// i18n-key
const EQUIPMENTS: { id: Equip; title: string; sub: string }[] = [
  { id: "none", title: "ללא ציוד", sub: "רק משקל הגוף" },
  { id: "home", title: "בבית עם ציוד בסיסי", sub: "משקולות יד, גומיות, מתח" },
  { id: "gym", title: "חדר כושר", sub: "מוטות, כבלים ומכונות" },
];

function CountBadge({ n, on }: { n: number; on: boolean }) {
  const shown = Math.round(useCountUp(n, 700));
  return <span className={`wz-badge ${on ? "is-on" : ""}`}>{t("{n} תרגילים זמינים", { n: shown })}</span>;
}

export function EquipmentStep({ value, onChange }: { value: Equip; onChange: (e: Equip) => void }) {
  return (
    <>
      {EQUIPMENTS.map((e) => (
        <Card key={e.id} on={value === e.id} onClick={() => onChange(e.id)}>
          <span className="wz-icon">
            <EquipIcon kind={e.id} />
          </span>
          <span className="wz-text">
            <strong>{t(e.title)}</strong>
            <span className="small">{t(e.sub)}</span>
            <CountBadge n={countForEquipment(e.id)} on={value === e.id} />
          </span>
        </Card>
      ))}
    </>
  );
}

/* ───────── מדדי גוף ───────── */

function Dial({
  label,
  unit,
  value,
  min,
  max,
  step,
  fallback,
  onChange,
}: {
  label: string;
  unit: string;
  /** ריק = לא הוגדר */
  value: string;
  min: number;
  max: number;
  step: number;
  /** איפה העוגן עומד כשעוד אין ערך */
  fallback: number;
  onChange: (v: string) => void;
}) {
  const num = parseFloat(value.replace(",", "."));
  const set = Number.isFinite(num);
  const shown = set ? num : fallback;
  const clamped = Math.min(max, Math.max(min, shown));
  const fmt = (n: number) => String(+n.toFixed(1));
  const apply = (n: number) => {
    const v = Math.min(max, Math.max(min, n));
    if (v !== num) haptic(8);
    onChange(fmt(v));
  };
  return (
    <section className={`time-card ${set ? "" : "is-unset"}`}>
      <p className="eyebrow">{label}</p>
      <div className="dial-row" dir="ltr">
        <button type="button" className="icon-btn" aria-label={t("הפחתה")} disabled={set && num <= min} onClick={() => apply(shown - step)}>
          −
        </button>
        <span key={set ? fmt(num) : "unset"} className="dial-value pop" aria-live="polite">
          {set ? fmt(num) : "—"}
          {set && <small>{unit}</small>}
        </span>
        <button type="button" className="icon-btn" aria-label={t("הוספה")} disabled={set && num >= max} onClick={() => apply(shown + step)}>
          +
        </button>
      </div>
      <input
        className="range"
        dir="ltr"
        type="range"
        min={min}
        max={max}
        step={step}
        value={clamped}
        aria-label={label}
        style={{ "--fill": `${((clamped - min) / (max - min)) * 100}%` } as CSSProperties}
        onChange={(e) => apply(Number(e.target.value))}
      />
      {set ? (
        <button type="button" className="dial-clear small" onClick={() => onChange("")}>
          {t("ניקוי")}
        </button>
      ) : (
        <p className="small muted dial-hint">{t("לא הוגדר. החליקו או הקישו על פלוס כדי להגדיר.")}</p>
      )}
    </section>
  );
}

export function BodyStep({
  heightStr,
  weightStr,
  onHeight,
  onWeight,
}: {
  heightStr: string;
  weightStr: string;
  onHeight: (v: string) => void;
  onWeight: (v: string) => void;
}) {
  return (
    <div className="time-step">
      <Dial label={t("גובה (ס״מ)")} unit={t("ס״מ")} value={heightStr} min={120} max={220} step={1} fallback={170} onChange={onHeight} />
      <Dial label={t("משקל (ק״ג)")} unit={t("ק״ג")} value={weightStr} min={35} max={160} step={0.5} fallback={70} onChange={onWeight} />
    </div>
  );
}

/* ───────── מגבלות ───────── */

const BodyDot = ({ at, on }: { at: number; on: boolean }) => (
  <svg viewBox="0 0 40 64" width="34" height="54" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <circle cx="20" cy="7" r="5" />
    <path d="M20 12v22M20 16l-11 9M20 16l11 9M20 34l-7 24M20 34l7 24" />
    <circle cx="20" cy={at} r={on ? 7 : 4} className={`wz-dot ${on ? "is-on" : ""}`} />
  </svg>
);

// i18n-key
const LIMITS: { id: Limit; title: string; at: number }[] = [
  { id: "knees", title: "ברכיים", at: 46 },
  { id: "back", title: "גב", at: 24 },
  { id: "shoulders", title: "כתפיים", at: 16 },
];

export function LimitsStep({ value, onToggle }: { value: Limit[]; onToggle: (l: Limit) => void }) {
  const skipped = countSkippedBy(value);
  return (
    <>
      <div className="wz-grid">
        {LIMITS.map((l) => {
          const on = value.includes(l.id);
          return (
            <button
              key={l.id}
              type="button"
              className={`wz-tile ${on ? "is-on" : ""}`}
              aria-pressed={on}
              onClick={() => {
                haptic(10);
                onToggle(l.id);
              }}
            >
              <BodyDot at={l.at} on={on} />
              <strong>{t(l.title)}</strong>
            </button>
          );
        })}
      </div>
      <p key={skipped} className="wz-preview pop" role="status">
        {value.length === 0 ? t("לא סומנו מגבלות. כל התרגילים זמינים.") : t("נדלג על {n} תרגילים שעלולים להכביד על האזורים שסומנו.", { n: skipped })}
      </p>
    </>
  );
}

/* ───────── שרירים שנבחרו ───────── */

export function SelectedChips({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  if (ids.length === 0) return null;
  return (
    <div className="chips selected-chips" aria-label={t("השרירים שבחרתי")}>
      {allMuscles
        .filter((m) => ids.includes(m.id))
        .map((m) => (
          <button key={m.id} type="button" className="muscle-chip is-on pop" aria-label={`${t(m.name)}: ${t("הסרה")}`} onClick={() => onRemove(m.id)}>
            {t(m.name)} <span aria-hidden>×</span>
          </button>
        ))}
    </div>
  );
}


/** הטקסטים של הרמות, בלשון הפנייה של המשתמש (g מגיע מהשאלון או מהפרופיל) */
export function levelTexts(g: (f: string, m: string, n?: string) => string): { titles: Record<Level, string>; subs: Record<Level, string> } {
  return {
    titles: {
      beginner: g("מתחילה", "מתחיל", "מתחילים"),
      intermediate: g("בינונית", "בינוני", "רמה בינונית"),
      advanced: g("מתקדמת", "מתקדם", "רמה מתקדמת"),
    },
    subs: {
      beginner: t("חדשים או חוזרים אחרי הפסקה. מתחילים בהדרגה"),
      intermediate: g("מתאמנת באופן קבוע חצי שנה ויותר", "מתאמן באופן קבוע חצי שנה ויותר", "מתאמנים באופן קבוע חצי שנה ויותר"),
      advanced: g("מתאמנת שנים ומכירה את התרגילים", "מתאמן שנים ומכיר את התרגילים", "מתאמנים שנים ומכירים את התרגילים"),
    },
  };
}
