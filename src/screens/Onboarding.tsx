import { useState, type ReactNode } from "react";
import { BALANCED_MUSCLES, DAY_OPTIONS, allMuscles, buildProgram, type Equip, type Goal, type Level, type Limit } from "../data";
import BodyMap from "../components/BodyMap";
import { CheckIcon, XIcon } from "../components/Icons";
import { ADDRESS_OPTIONS, pick } from "../gender";
import { addBodyWeight, planOptions, setupPlan, useStore, type Profile } from "../store";

interface Props {
  /** כשמעדכנים שאלון קיים אפשר לסגור */
  onClose?: () => void;
}

const goals: { id: Goal; title: string; sub: string }[] = [
  { id: "muscle", title: "לבנות שריר וצורה", sub: "בין 8 ל-12 חזרות, נפח אימון גבוה" },
  { id: "strength", title: "להתחזק", sub: "פחות חזרות ומשקלים כבדים יותר" },
  { id: "health", title: "תנועתיות ובריאות כללית", sub: "יותר חזרות, עומס מתון" },
];
const equipments: { id: Equip; title: string; sub: string }[] = [
  { id: "none", title: "ללא ציוד", sub: "רק משקל הגוף" },
  { id: "home", title: "בבית עם ציוד בסיסי", sub: "משקולות יד, גומיות, מתח" },
  { id: "gym", title: "חדר כושר", sub: "מוטות, כבלים ומכונות" },
];
const limitOptions: { id: Limit; title: string }[] = [
  { id: "knees", title: "ברכיים" },
  { id: "back", title: "גב" },
  { id: "shoulders", title: "כתפיים" },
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
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile>({ ...store.profile, goal: store.profile.goal || "muscle" });
  const [days, setDays] = useState(store.days);
  const lastWeight = store.bodyWeights[store.bodyWeights.length - 1]?.kg;
  const [heightStr, setHeightStr] = useState(store.profile.heightCm ? String(store.profile.heightCm) : "");
  const [weightStr, setWeightStr] = useState(lastWeight ? String(lastWeight) : "");
  const [muscles, setMuscles] = useState<string[]>(store.muscles);

  const g = (f: string, m: string, n: string = f) => pick(p.address, f, m, n);
  const levels: { id: Level; title: string; sub: string }[] = [
    { id: "beginner", title: g("מתחילה", "מתחיל", "מתחילים"), sub: "חדשים או חוזרים אחרי הפסקה. מתחילים בהדרגה" },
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
    <div className="picker" role="dialog" aria-label="שאלון הצטרפות">
      <header className="picker-head">
        <div className="dots" aria-label={`שלב ${step + 1} מתוך ${STEPS}`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <i key={i} className={i <= step ? "is-on" : ""} />
          ))}
        </div>
        {onClose && (
          <button className="icon-btn" onClick={onClose} aria-label="סגירה">
            <XIcon size={20} />
          </button>
        )}
      </header>

      <div className="picker-body">
        {step === 0 && (
          <Step title="איך לפנות אליך?" hint="נשתמש בזה בכל הטקסטים באפליקציה. אפשר לשנות בכל רגע בפרופיל.">
            {ADDRESS_OPTIONS.map((o) => (
              <Choice key={o.id} on={p.address === o.id} onClick={() => setP({ ...p, address: o.id })} title={o.title} sub={o.example} />
            ))}
          </Step>
        )}

        {step === 1 && (
          <Step title="מה המטרה שלך?" hint="נבנה תוכנית שמתאימה לה. זה לוקח כשתי דקות.">
            <input
              className="weight-input"
              placeholder="איך לקרוא לך? (לא חובה)"
              aria-label="שם"
              maxLength={40}
              value={p.name}
              onChange={(e) => setP({ ...p, name: e.target.value })}
            />
            {goals.map((g) => (
              <Choice key={g.id} on={p.goal === g.id} onClick={() => setP({ ...p, goal: g.id })} title={g.title} sub={g.sub} />
            ))}
          </Step>
        )}

        {step === 2 && (
          <Step title="רמה וציוד" hint="התוכנית תכלול רק תרגילים שאפשר לבצע עם מה שיש לך.">
            {levels.map((l) => (
              <Choice key={l.id} on={p.level === l.id} onClick={() => setP({ ...p, level: l.id })} title={l.title} sub={l.sub} />
            ))}
            <p className="eyebrow">איפה מתאמנים?</p>
            {equipments.map((e) => (
              <Choice key={e.id} on={p.equipment === e.id} onClick={() => setP({ ...p, equipment: e.id })} title={e.title} sub={e.sub} />
            ))}
          </Step>
        )}

        {step === 3 && (
          <Step title="כמה זמן יש לך?" hint="אפשר לשנות בכל רגע. אם אין זמן, האימון יכלול פחות תרגילים.">
            <p className="eyebrow">דקות לאימון</p>
            <div className="chips">
              {MINUTES.map((m) => (
                <button key={m} className={`muscle-chip ${p.minutes === m ? "is-on" : ""}`} aria-pressed={p.minutes === m} onClick={() => setP({ ...p, minutes: m })}>
                  {m}
                </button>
              ))}
            </div>
            <p className="eyebrow">ימי אימון בשבוע</p>
            <div className="segmented" role="radiogroup" aria-label="ימי אימון בשבוע">
              {DAY_OPTIONS.map((d) => (
                <button key={d} className={d === days ? "is-active" : ""} aria-pressed={d === days} onClick={() => setDays(d)}>
                  {d}
                </button>
              ))}
            </div>
          </Step>
        )}

        {step === 4 && (
          <Step title="מדדי גוף" hint="לא חובה. הגובה והמשקל נשמרים אצלך, והמשקל מתחיל את גרף ההתקדמות. אפשר לעדכן בכל רגע.">
            <label className="field">
              <span className="eyebrow">גובה (ס״מ)</span>
              <input
                className="weight-input"
                inputMode="decimal"
                placeholder="למשל 170"
                aria-label="גובה בסנטימטרים"
                value={heightStr}
                onChange={(e) => setHeightStr(e.target.value)}
              />
              {!heightOk(heightStr) && <span className="small field-error">{g("הזיני", "הזן", "הזינו")} גובה בין 100 ל-250 ס״מ.</span>}
            </label>
            <label className="field">
              <span className="eyebrow">משקל (ק״ג)</span>
              <input
                className="weight-input"
                inputMode="decimal"
                placeholder="למשל 68.5"
                aria-label="משקל בקילוגרמים"
                value={weightStr}
                onChange={(e) => setWeightStr(e.target.value)}
              />
              {!weightOk(weightStr) && <span className="small field-error">{g("הזיני", "הזן", "הזינו")} משקל בין 25 ל-300 ק״ג.</span>}
            </label>
          </Step>
        )}

        {step === 5 && (
          <Step title="מגבלות ובריאות" hint={`נימנע מתרגילים שעלולים להכביד על האזורים ש${g("תסמני", "תסמן", "תסמנו")}.`}>
            <div className="chips">
              {limitOptions.map((l) => (
                <button key={l.id} className={`muscle-chip ${p.limits.includes(l.id) ? "is-on" : ""}`} aria-pressed={p.limits.includes(l.id)} onClick={() => toggleLimit(l.id)}>
                  {l.title}
                </button>
              ))}
            </div>
            <label className="consent">
              <input type="checkbox" checked={p.consent} onChange={(e) => setP({ ...p, consent: e.target.checked })} />
              <span className="small">
                {g("אני מצהירה", "אני מצהיר", "אני מצהיר/ה")} שאין לי מגבלה רפואית שמונעת פעילות גופנית, או שנוועצתי ברופא. ידוע לי שהאפליקציה אינה מכשיר רפואי ואינה
                מספקת אבחון או טיפול, ושכאב, סחרחורת או לחץ בחזה מחייבים לעצור ולפנות לאיש מקצוע.
              </span>
            </label>
          </Step>
        )}

        {step === 6 && (
          <>
            <h1 className="screen-title">אילו שרירים לחזק?</h1>
            <p className="muted small">{g("לחצי", "לחץ", "לחצו")} על הגוף, או {g("בחרי", "בחר", "בחרו")} תוכנית מאוזנת לכל הגוף.</p>
            <button className="btn btn-secondary btn-block" onClick={() => setMuscles(BALANCED_MUSCLES)}>
              תוכנית מאוזנת לכל הגוף
            </button>
            <section className="card">
              <BodyMap selected={muscles} onToggle={toggleMuscle} />
            </section>
            {muscles.length > 0 && (
              <p className="muted small">
                נבחרו: {allMuscles.filter((m) => muscles.includes(m.id)).map((m) => m.name).join(", ")}
              </p>
            )}
            {muscles.length > 0 && (
              <p className="muted small">
                {preview.workouts.length ? `${preview.name}, כ-${preview.workouts[0].minutes} דקות לאימון.` : "אין תרגילים מתאימים לציוד ולמגבלות שבחרת."}
                {preview.trimmed.length > 0 && ` לא נכנסו, בגלל הזמן הזמין: ${preview.trimmed.join(", ")}.`}
                {preview.uncovered.length > 0 && ` אין תרגיל מתאים עבור: ${preview.uncovered.join(", ")}.`}
              </p>
            )}
          </>
        )}
      </div>

      <footer className="picker-foot wizard-foot">
        {step > 0 && (
          <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>
            הקודם
          </button>
        )}
        {step < STEPS - 1 ? (
          <button className="btn btn-primary btn-lg" disabled={!canNext} onClick={() => setStep(step + 1)}>
            {step === 5 && !p.consent ? "יש לאשר את ההצהרה" : "המשך"}
          </button>
        ) : (
          <button className="btn btn-primary btn-lg" disabled={!canNext || preview.workouts.length === 0} onClick={finish}>
            {muscles.length === 0 ? `${g("בחרי", "בחר", "בחרו")} שריר אחד לפחות` : "בניית התוכנית"}
          </button>
        )}
      </footer>
    </div>
  );
}
