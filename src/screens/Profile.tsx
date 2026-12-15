import { useState } from "react";
import { allMuscles, TRAIN_DAYS } from "../data";
import { ADDRESS_OPTIONS, useG } from "../gender";
import { exportJson, getProgram, goalOf, resetAll, setAddress, setName, useStore } from "../store";
import { buildIcs } from "../reminders";
import { deleteCloudData, signInWithEmail, signInWithGoogle, signOut, syncEnabled, useSync } from "../sync";
import { ChevronIcon } from "../components/Icons";
import { getLang, t } from "../i18n";
import { programName, workoutTitle } from "../labels";
import LanguageSwitch from "../components/LanguageSwitch";

function SyncCard() {
  const g = useG();
  const sync = useSync();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (!syncEnabled) return null;
  const labels = { off: "", loading: "", "signed-out": t("לא מחובר"), syncing: t("מסנכרן…"), synced: t("מסונכרן"), error: t("שגיאת סנכרון") };
  return (
    <section className="card">
      <p className="eyebrow">{t("סנכרון בין מכשירים")} · {labels[sync.status]}</p>
      {sync.email ? (
        <>
          <p className="small">{t("מחובר כ-{email}. האימונים והמשקל נשמרים גם בענן.", { email: sync.email })}</p>
          {sync.message && <p className="small muted">{sync.message}</p>}
          <button className="btn btn-secondary btn-block" onClick={() => void signOut()}>
            {t("התנתקות")}
          </button>
        </>
      ) : (
        <>
        <button
          className="btn btn-google btn-block"
          onClick={async () => {
            const err = await signInWithGoogle();
            if (err) setMsg(err);
          }}
        >
          {t("התחברות עם Google")}
        </button>
        <form
          className="weight-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await signInWithEmail(email.trim());
            setMsg(err ?? t("שלחנו קישור כניסה למייל. {verb} אותו במכשיר הזה.", { verb: g("פתחי", "פתח", "פתחו") }));
          }}
        >
          <input
            className="weight-input"
            type="email"
            required
            dir="ltr"
            placeholder={t("אימייל")}
            aria-label={t("אימייל")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit">
            {t("שליחת קישור")}
          </button>
        </form>
        </>
      )}
      {msg && !sync.email && <p className="small muted">{msg}</p>}
    </section>
  );
}

// i18n-key
const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

/** תזכורות דרך היומן של הטלפון: אין באתר שליחת התראות כשהאפליקציה סגורה, אבל היומן עושה את זה */
function RemindersCard() {
  const store = useStore();
  const [time, setTime] = useState("18:00");
  const [msg, setMsg] = useState<string | null>(null);
  const days = TRAIN_DAYS[goalOf(store)] ?? [];
  return (
    <section className="card">
      <p className="eyebrow">{t("תזכורות לאימון")}</p>
      <p className="muted small">
        {t("קובץ ליומן של הטלפון, עם אירוע שבועי בימי האימון ({days}) והתראה 15 דקות לפני.", { days: days.map((d) => t(WEEKDAYS[d])).join(", ") })}
      </p>
      <form
        className="weight-form"
        onSubmit={(e) => {
          e.preventDefault();
          const ics = buildIcs(days, time);
          if (!ics) {
            setMsg(t("השעה לא תקינה."));
            return;
          }
          const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = "e2e-workouts.ics";
          a.click();
          URL.revokeObjectURL(url);
          setMsg(t("הקובץ ירד. פותחים אותו כדי להוסיף את האירועים ליומן."));
        }}
      >
        <input className="weight-input" type="time" required value={time} onChange={(e) => setTime(e.target.value)} aria-label={t("שעת האימון")} />
        <button className="btn btn-secondary" type="submit">
          {t("הוספה ליומן")}
        </button>
      </form>
      {msg && (
        <p className="small muted" role="status">
          {msg}
        </p>
      )}
    </section>
  );
}

export default function Profile({ onEditPlan, onEditQuiz }: { onEditPlan: () => void; onEditQuiz: () => void }) {
  const store = useStore();
  const sync = useSync();
  const program = getProgram(store);
  const g = useG();
  const [name, setNameInput] = useState(store.profile.name);
  const saved = name.trim() === store.profile.name;

  return (
    <div className="screen-inner">
      <header className="profile-head">
        <div className="avatar" aria-hidden>
          {store.profile.name ? store.profile.name[0] : "E"}
        </div>
        <div>
          <h1 className="screen-title">{store.profile.name || t("הפרופיל שלי")}</h1>
          <p className="muted small">{programName(program)}</p>
        </div>
      </header>

      <section className="card">
        <p className="eyebrow">{t("שם")}</p>
        <form
          className="weight-form"
          onSubmit={(e) => {
            e.preventDefault();
            setName(name);
          }}
        >
          <input
            className="weight-input"
            placeholder={t("איך לקרוא לך?")}
            aria-label={t("שם")}
            maxLength={40}
            value={name}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit" disabled={saved}>
            {t("שמירה")}
          </button>
        </form>
      </section>

      <section className="card">
        <p className="eyebrow">{t("שפה")}</p>
        <LanguageSwitch />
      </section>

      {getLang() === "he" && (
      <section className="card">
        <p className="eyebrow">{t("לשון הפנייה")}</p>
        <div className="segmented" role="radiogroup" aria-label={t("לשון הפנייה")}>
          {ADDRESS_OPTIONS.map((o) => (
            <button
              key={o.id}
              className={store.profile.address === o.id ? "is-active" : ""}
              aria-pressed={store.profile.address === o.id}
              onClick={() => setAddress(o.id)}
            >
              {t(o.title)}
            </button>
          ))}
        </div>
      </section>
      )}

      <section className="card">
        <p className="eyebrow">{t("התוכנית שלי")}</p>
        <ul className="settings">
          {program.workouts.map((w) => (
            <li key={w.id}>
              <span>
                <strong>
                  {t("אימון {letter}", { letter: w.letter })} · {workoutTitle(w.title)}
                </strong>
                <span className="muted small">{w.exercises.map((e) => t(e.name)).join(" · ")}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="eyebrow">{t("השרירים שבחרתי")}</p>
        <div className="chips">
          {allMuscles
            .filter((m) => store.muscles.includes(m.id))
            .map((m) => (
              <span key={m.id} className="chip">
                {t(m.name)}
              </span>
            ))}
        </div>
        <p className="muted small">
          {t("האימונים רצים בסבב. אחרי כל אימון המשקלים מתעדכנים לפי דירוג המאמץ שלך.")}
        </p>
        <p className="muted small">
          {store.profile.heightCm > 0 && `${t("גובה {n} ס״מ", { n: store.profile.heightCm })} · `}
          {store.bodyWeights.length > 0 && `${t("משקל {n} ק״ג", { n: store.bodyWeights[store.bodyWeights.length - 1].kg })} · `}
          {{ muscle: t("בניית שריר"), strength: t("התחזקות"), health: t("בריאות ותנועתיות"), "": "" }[store.profile.goal]} ·{" "}
          {{ beginner: g("מתחילה", "מתחיל", "מתחילים"), intermediate: g("בינונית", "בינוני", "רמה בינונית"), advanced: g("מתקדמת", "מתקדם", "רמה מתקדמת") }[store.profile.level]} ·{" "}
          {{ none: t("ללא ציוד"), home: t("ציוד ביתי"), gym: t("חדר כושר") }[store.profile.equipment]} · {t("{n} דקות", { n: store.profile.minutes })}
        </p>
        <button className="btn btn-secondary btn-block" onClick={onEditPlan}>
          {t("שינוי השרירים והימים")}
        </button>
        <button className="btn btn-ghost btn-block" onClick={onEditQuiz}>
          {t("עדכון השאלון (מטרה, ציוד, זמן, מגבלות)")}
        </button>
      </section>

      <SyncCard />

      <RemindersCard />

      <section className="card">
        <p className="eyebrow">{t("הנתונים שלי")}</p>
        <div className="link-rows">
          <button
            className="link-row"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([exportJson()], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = "e2e-data.json";
              a.click();
              URL.revokeObjectURL(url);
            }}
          >
            {t("הורדת כל הנתונים שלי")} <ChevronIcon size={16} />
          </button>
          <button
            className="link-row danger"
            onClick={async () => {
              const cloud = Boolean(sync.email);
              const text = cloud
                ? t("למחוק את כל האימונים והמשקלים, גם מהענן וגם מהמכשיר הזה? אי אפשר לשחזר.")
                : t("למחוק את כל האימונים והמשקלים השמורים במכשיר?");
              if (!window.confirm(text)) return;
              if (cloud) {
                // קודם הענן: אחרת הסנכרון היה מחזיר את הנתונים למכשיר
                const err = await deleteCloudData();
                if (err) {
                  window.alert(t("המחיקה מהענן נכשלה, ולכן לא נמחק כלום: {err}", { err }));
                  return;
                }
              }
              resetAll();
            }}
          >
            {sync.email ? t("מחיקת הנתונים (ענן + מכשיר)") : t("מחיקת הנתונים השמורים")} <ChevronIcon size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}
