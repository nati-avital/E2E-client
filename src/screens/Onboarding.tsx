import { useState, type ReactNode } from "react";
import { BALANCED_MUSCLES, DAY_OPTIONS, allMuscles, buildProgram, type Equip, type Goal, type Level, type Limit } from "../data";
import BodyMap from "../components/BodyMap";
import { CheckIcon, XIcon } from "../components/Icons";
import { ADDRESS_OPTIONS, pick } from "../gender";
import { getLang } from "../i18n";
import { programName } from "../labels";
import { addBodyWeight, planOptions, setupPlan, useStore, type Profile } from "../store";
import { t } from "../i18n";

interface Props {
  /** כשמעדכנים שאלון קיים אפשר לסגור */
  onClose?: () => void;
}

const goals: { id: Goal; title: string; sub: string }[] = [
  { id: "muscle", title: "לבנות שריר וצורה", sub: "בין 8 ל-12 חזרות, נפח אימון גבוה" }, // i18n-key
  { id: "strength", title: "להתחזק", sub: "פחות חזרות ומשקלים כבדים יותר" }, // i18n-key
  { id: "health", title: "תנועתיות ובריאות כללית", sub: "יותר חזרות, עומס מתון" }, // i18n-key
];
const equipments: { id: Equip; title: string; sub: string }[] = [
  { id: "none", title: "ללא ציוד", sub: "רק משקל הגוף" }, // i18n-key
  { id: "home", title: "בבית עם ציוד בסיסי", sub: "משקולות יד, גומיות, מתח" }, // i18n-key
  { id: "gym", title: "חדר כושר", sub: "מוטות, כבלים ומכונות" }, // i18n-key
];
const limitOptions: { id: Limit; title: string }[] = [
  { id: "knees", title: "ברכיים" }, // i18n-key
  { id: "back", title: "גב" }, // i18n-key
  { id: "shoulders", title: "כתפיים" }, // i18n-key
];
const MINUTES = [20, 30, 45, 60];

const parseNum = (v: string): number => parseFloat(v.replace(",", "."));
const heightOk = (v: string) => v.trim() === "" || (parseNum(v) >= 100 && parseNum(v) <= 250);
const weightOk = (v: string) => v.trim() === "" || (parseNum(v) >= 25 && parseNum(v) <= 300);
const STEPS = 7;

function Choice({ on, onClick, title, sub }: { on: boolean; onClick: () => void; title: string; sub?: string }) {
  return (
    <button className={`choice ${on ? "is-on" : ""}`} aria-pressed={on} onClick={onClick}>
      <span className="choice-text">
        <strong>{title}</strong>
        {sub && <span className="small">{sub}</span>}
      </span>
      {on && <CheckIcon size={18} />}
    </button>
  );
}

function Step({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <>
      <h1 className="screen-title">{title}</h1>
      {hint && <p className="muted small">{hint}</p>}
      <div className="choices">{children}</div>
    </>
  );
}

export default function Onboarding({ onClose }: Props) {
  const store = useStore();
  // באנגלית אין לשון זכר/נקבה, ולכן מדלגים על שאלת לשון הפנייה
  const first = getLang() === "en" ? 1 : 0;
  const [step, setStep] = useState(first);
  const [p, setP] = useState<Profile>({ ...store.profile, goal: store.profile.goal || "muscle" });
  const [days, setDays] = useState(store.days);
  const lastWeight = store.bodyWeights[store.bodyWeights.length - 1]?.kg;
  const [heightStr, setHeightStr] = useState(store.profile.heightCm ? String(store.profile.heightCm) : "");
  const [weightStr, setWeightStr] = useState(lastWeight ? String(lastWeight) : "");
  const [muscles, setMuscles] = useState<string[]>(store.muscles);

  const g = (f: string, m: string, n: string = f) => (getLang() === "en" ? t(n) : pick(p.address, f, m, n));
  const levels: { id: Level; title: string; sub: string }[] = [
    { id: "beginner", title: g("מתחילה", "מתחיל", "מתחילים"), sub: t("חדשים או חוזרים אחרי הפסקה. מתחילים בהדרגה") },
    { id: "intermediate", title: g("בינונית", "בינוני", "רמה בינונית"), sub: g("מתאמנת באופן קבוע חצי שנה ויותר", "מתאמן באופן קבוע חצי שנה ויותר", "מתאמנים באופן קבוע חצי שנה ויותר") },
    { id: "advanced", title: g("מתקדמת", "מתקדם", "רמה מתקדמת"), sub: g("מתאמנת שנים ומכירה את התרגילים", "מתאמן שנים ומכיר את התרגילים", "מתאמנים שנים ומכירים את התרגילים") },
  ];
  const toggleLimit = (l: Limit) =>
    setP((x) => ({ ...x, limits: x.limits.includes(l) ? x.limits.filter((v) => v !== l) : [...x.limits, l] }));
  const toggleMuscle = (id: string) =>
    setMuscles((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const preview = buildProgram(muscles, days, { ...planOptions(store), equipment: p.equipment, limits: p.limits, minutes: p.minutes, goal: p.goal || "muscle", level: p.level, swaps: {} });
  const canNext =
    step === 4 ? heightOk(heightStr) && weightOk(weightStr) : step === 5 ? p.consent : step === 6 ? muscles.length > 0 : true;

  const finish = () => {
    const height = parseNum(heightStr);
    setupPlan({ ...p, heightCm: height >= 100 && height <= 250 ? Math.round(height) : 0 }, muscles, days);
    const weight = parseNum(weightStr);
    if (weight >= 25 && weight <= 300 && weight !== lastWeight) addBodyWeight(+weight.toFixed(1));
    onClose?.();
  };

  return (
    <div className="picker" role="dialog" aria-label={t("שאלון הצטרפות")}>
      <header className="picker-head">
        <div className="dots" aria-label={t("שלב {n} מתוך {total}", { n: step - first + 1, total: STEPS - first })}>
          {Array.from({ length: STEPS - first }, (_, i) => (
            <i key={i} className={i + first <= step ? "is-on" : ""} />
          ))}
        </div>
        {onClose && (
          <button className="icon-btn" onClick={onClose} aria-label={t("סגירה")}>
            <XIcon size={20} />
          </button>
        )}
      </header>

      <div className="picker-body">
        {step === 0 && (
          <Step title={t("איך לפנות אליך?")} hint={t("נשתמש בזה בכל הטקסטים באפליקציה. אפשר לשנות בכל רגע בפרופיל.")}>
            {ADDRESS_OPTIONS.map((o) => (
              <Choice key={o.id} on={p.address === o.id} onClick={() => setP({ ...p, address: o.id })} title={t(o.title)} sub={t(o.example)} />
            ))}
          </Step>
        )}

        {step === 1 && (
          <Step title={t("מה המטרה שלך?")} hint={t("נבנה תוכנית שמתאימה לה. זה לוקח כשתי דקות.")}>
            <input
              className="weight-input"
              placeholder={t("איך לקרוא לך? (לא חובה)")}
              aria-label={t("שם")}
              maxLength={40}
              value={p.name}
              onChange={(e) => setP({ ...p, name: e.target.value })}
            />
            {goals.map((g) => (
              <Choice key={g.id} on={p.goal === g.id} onClick={() => setP({ ...p, goal: g.id })} title={t(g.title)} sub={t(g.sub)} />
            ))}
          </Step>
        )}

        {step === 2 && (
          <Step title={t("רמה וציוד")} hint={t("התוכנית תכלול רק תרגילים שאפשר לבצע עם מה שיש לך.")}>
            {levels.map((l) => (
              <Choice key={l.id} on={p.level === l.id} onClick={() => setP({ ...p, level: l.id })} title={l.title} sub={l.sub} />
            ))}
            <p className="eyebrow">{t("איפה מתאמנים?")}</p>
            {equipments.map((e) => (
              <Choice key={e.id} on={p.equipment === e.id} onClick={() => setP({ ...p, equipment: e.id })} title={t(e.title)} sub={t(e.sub)} />
            ))}
          </Step>
        )}

        {step === 3 && (
          <Step title={t("כמה זמן יש לך?")} hint={t("אפשר לשנות בכל רגע. אם אין זמן, האימון יכלול פחות תרגילים.")}>
            <p className="eyebrow">{t("דקות לאימון")}</p>
            <div className="chips">
              {MINUTES.map((m) => (
                <button key={m} className={`muscle-chip ${p.minutes === m ? "is-on" : ""}`} aria-pressed={p.minutes === m} onClick={() => setP({ ...p, minutes: m })}>
                  {m}
                </button>
              ))}
            </div>
            <p className="eyebrow">{t("ימי אימון בשבוע")}</p>
            <div className="segmented" role="radiogroup" aria-label={t("ימי אימון בשבוע")}>
              {DAY_OPTIONS.map((d) => (
                <button key={d} className={d === days ? "is-active" : ""} aria-pressed={d === days} onClick={() => setDays(d)}>
                  {d}
                </button>
              ))}
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step title={t("מדדי גוף")} hint={t("לא חובה. הגובה והמשקל נשמרים אצלך, והמשקל מתחיל את גרף ההתקדמות. אפשר לעדכן בכל רגע.")}>
            <label className="field">
              <span className="eyebrow">{t("גובה (ס״מ)")}</span>
              <input
                className="weight-input"
                inputMode="decimal"
                placeholder={t("למשל 170")}
                aria-label={t("גובה בסנטימטרים")}
                value={heightStr}
                onChange={(e) => setHeightStr(e.target.value)}
              />
              {!heightOk(heightStr) && <span className="small field-error">{g("הזיני", "הזן", "הזינו")} {t("גובה בין 100 ל-250 ס״מ.")}</span>}
            </label>
            <label className="field">
              <span className="eyebrow">{t("משקל (ק״ג)")}</span>
              <input
                className="weight-input"
                inputMode="decimal"
                placeholder={t("למשל 68.5")}
                aria-label={t("משקל בקילוגרמים")}
                value={weightStr}
                onChange={(e) => setWeightStr(e.target.value)}
              />
              {!weightOk(weightStr) && <span className="small field-error">{g("הזיני", "הזן", "הזינו")} {t("משקל בין 25 ל-300 ק״ג.")}</span>}
            </label>
          </Step>
        )}

        {step === 5 && (
          <Step title={t("מגבלות ובריאות")} hint={t("נימנע מתרגילים שעלולים להכביד על האזורים ש{verb}.", { verb: g("תסמני", "תסמן", "תסמנו") })}>
            <div className="chips">
              {limitOptions.map((l) => (
                <button key={l.id} className={`muscle-chip ${p.limits.includes(l.id) ? "is-on" : ""}`} aria-pressed={p.limits.includes(l.id)} onClick={() => toggleLimit(l.id)}>
                  {t(l.title)}
                </button>
              ))}
            </div>
            <label className="consent">
              <input type="checkbox" checked={p.consent} onChange={(e) => setP({ ...p, consent: e.target.checked })} />
              <span className="small">
                {g("אני מצהירה", "אני מצהיר", "אני מצהיר/ה")}{" "}
                {t("שאין לי מגבלה רפואית שמונעת פעילות גופנית, או שנוועצתי ברופא. ידוע לי שהאפליקציה אינה מכשיר רפואי ואינה מספקת אבחון או טיפול, ושכאב, סחרחורת או לחץ בחזה מחייבים לעצור ולפנות לאיש מקצוע.")}
              </span>
            </label>
          </Step>
        )}

        {step === 6 && (
          <>
            <h1 className="screen-title">{t("אילו שרירים לחזק?")}</h1>
            <p className="muted small">{g("לחצי", "לחץ", "לחצו")} {t("על הגוף, או")} {g("בחרי", "בחר", "בחרו").toLowerCase()} {t("תוכנית מאוזנת לכל הגוף.")}</p>
            <button className="btn btn-secondary btn-block" onClick={() => setMuscles(BALANCED_MUSCLES)}>
              {t("תוכנית מאוזנת לכל הגוף")}
            </button>
            <section className="card">
              <BodyMap selected={muscles} onToggle={toggleMuscle} />
            </section>
            {muscles.length > 0 && (
              <p className="muted small">
                {t("נבחרו: {list}", { list: allMuscles.filter((m) => muscles.includes(m.id)).map((m) => t(m.name)).join(", ") })}
              </p>
            )}
            {muscles.length > 0 && (
              <p className="muted small">
                {preview.workouts.length ? t("{name}, כ-{n} דקות לאימון.", { name: programName(preview), n: preview.workouts[0].minutes }) : t("אין תרגילים מתאימים לציוד ולמגבלות שבחרת.")}
                {preview.trimmed.length > 0 && ` ${t("לא נכנסו, בגלל הזמן הזמין: {list}.", { list: preview.trimmed.map((n) => t(n)).join(", ") })}`}
                {preview.uncovered.length > 0 && ` ${t("אין תרגיל מתאים עבור: {list}.", { list: preview.uncovered.map((n) => t(n)).join(", ") })}`}
              </p>
            )}
          </>
        )}
      </div>

      <footer className="picker-foot wizard-foot">
        {step > first && (
          <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
            {t("הקודם")}
          </button>
        )}
        {step < STEPS - 1 ? (
          <button className="btn btn-primary btn-lg" disabled={!canNext} onClick={() => setStep(step + 1)}>
            {step === 5 && !p.consent ? t("יש לאשר את ההצהרה") : t("המשך")}
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" disabled={!canNext || preview.workouts.length === 0} onClick={finish}>
            {muscles.length === 0 ? `${g("בחרי", "בחר", "בחרו")} ${t("שריר אחד לפחות")}` : t("בניית התוכנית")}
          </button>
        )}
      </footer>
    </div>
  );
}
