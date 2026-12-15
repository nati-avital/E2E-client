import { useState } from "react";
import { allMuscles, TRAIN_DAYS } from "../data";
import { ADDRESS_OPTIONS, useG } from "../gender";
import { exportJson, getProgram, goalOf, resetAll, setAddress, setName, useStore } from "../store";
import { buildIcs } from "../reminders";
import { deleteCloudData, signInWithEmail, signInWithGoogle, signOut, syncEnabled, useSync } from "../sync";
import { ChevronIcon } from "../components/Icons";

function SyncCard() {
  const g = useG();
  const sync = useSync();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (!syncEnabled) return null;
  const labels = { off: "", loading: "", "signed-out": "לא מחובר", syncing: "מסנכרן…", synced: "מסונכרן", error: "שגיאת סנכרון" };
  return (
    <section className="card">
      <p className="eyebrow">סנכרון בין מכשירים · {labels[sync.status]}</p>
      {sync.email ? (
        <>
          <p className="small">מחובר כ-{sync.email}. האימונים והמשקל נשמרים גם בענן.</p>
          {sync.message && <p className="small muted">{sync.message}</p>}
          <button className="btn btn-secondary btn-block" onClick={() => void signOut()}>
            התנתקות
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
          התחברות עם Google
        </button>
        <form
          className="weight-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await signInWithEmail(email.trim());
            setMsg(err ?? `שלחנו קישור כניסה למייל. ${g("פתחי", "פתח", "פתחו")} אותו במכשיר הזה.`);
          }}
        >
          <input
            className="weight-input"
            type="email"
            required
            dir="ltr"
            placeholder="אימייל"
            aria-label="אימייל"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit">
            שליחת קישור
          </button>
        </form>
        </>
      )}
      {msg && !sync.email && <p className="small muted">{msg}</p>}
    </section>
  );
}

const WEEKDAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

/** תזכורות דרך היומן של הטלפון: אין באתר שליחת התראות כשהאפליקציה סגורה, אבל היומן עושה את זה */
function RemindersCard() {
  const store = useStore();
  const [time, setTime] = useState("18:00");
  const [msg, setMsg] = useState<string | null>(null);
  const days = TRAIN_DAYS[goalOf(store)] ?? [];
  return (
    <section className="card">
      <p className="eyebrow">תזכורות לאימון</p>
      <p className="muted small">
        קובץ ליומן של הטלפון, עם אירוע שבועי בימי האימון ({days.map((d) => WEEKDAYS[d]).join(", ")}) והתראה 15 דקות לפני.
      </p>
      <form
        className="weight-form"
        onSubmit={(e) => {
          e.preventDefault();
          const ics = buildIcs(days, time);
          if (!ics) {
            setMsg("השעה לא תקינה.");
            return;
          }
          const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = "e2e-workouts.ics";
          a.click();
          URL.revokeObjectURL(url);
          setMsg("הקובץ ירד. פותחים אותו כדי להוסיף את האירועים ליומן.");
        }}
      >
        <input className="weight-input" type="time" required value={time} onChange={(e) => setTime(e.target.value)} aria-label="שעת האימון" />
        <button className="btn btn-secondary" type="submit">
          הוספה ליומן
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
          <h1 className="screen-title">{store.profile.name || "הפרופיל שלי"}</h1>
          <p className="muted small">{program.name}</p>
        </div>
      </header>

      <section className="card">
        <p className="eyebrow">שם</p>
        <form
          className="weight-form"
          onSubmit={(e) => {
            e.preventDefault();
            setName(name);
          }}
        >
          <input
            className="weight-input"
            placeholder="איך לקרוא לך?"
            aria-label="שם"
            maxLength={40}
            value={name}
            onChange={(e) => setNameInput(e.target.value)}
          />
          <button className="btn btn-secondary" type="submit" disabled={saved}>
            שמירה
          </button>
        </form>
      </section>

      <section className="card">
        <p className="eyebrow">לשון הפנייה</p>
        <div className="segmented" role="radiogroup" aria-label="לשון הפנייה">
          {ADDRESS_OPTIONS.map((o) => (
            <button
              key={o.id}
              className={store.profile.address === o.id ? "is-active" : ""}
              aria-pressed={store.profile.address === o.id}
              onClick={() => setAddress(o.id)}
            >
              {o.title}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <p className="eyebrow">התוכנית שלי</p>
        <ul className="settings">
          {program.workouts.map((w) => (
            <li key={w.id}>
              <span>
                <strong>
                  אימון {w.letter} · {w.title}
                </strong>
                <span className="muted small">{w.exercises.map((e) => e.name).join(" · ")}</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="eyebrow">השרירים שבחרתי</p>
        <div className="chips">
          {allMuscles
            .filter((m) => store.muscles.includes(m.id))
            .map((m) => (
              <span key={m.id} className="chip">
                {m.name}
              </span>
            ))}
        </div>
        <p className="muted small">
          האימונים רצים בסבב. אחרי כל אימון המשקלים מתעדכנים לפי דירוג המאמץ שלך.
        </p>
        <p className="muted small">
          {store.profile.heightCm > 0 && `גובה ${store.profile.heightCm} ס״מ · `}
          {store.bodyWeights.length > 0 && `משקל ${store.bodyWeights[store.bodyWeights.length - 1].kg} ק״ג · `}
          {{ muscle: "בניית שריר", strength: "התחזקות", health: "בריאות ותנועתיות", "": "" }[store.profile.goal]} ·{" "}
          {{ beginner: g("מתחילה", "מתחיל", "מתחילים"), intermediate: g("בינונית", "בינוני", "רמה בינונית"), advanced: g("מתקדמת", "מתקדם", "רמה מתקדמת") }[store.profile.level]} ·{" "}
          {{ none: "ללא ציוד", home: "ציוד ביתי", gym: "חדר כושר" }[store.profile.equipment]} · {store.profile.minutes} דקות
        </p>
        <button className="btn btn-secondary btn-block" onClick={onEditPlan}>
          שינוי השרירים והימים
        </button>
        <button className="btn btn-ghost btn-block" onClick={onEditQuiz}>
          עדכון השאלון (מטרה, ציוד, זמן, מגבלות)
        </button>
      </section>

      <SyncCard />

      <RemindersCard />

      <section className="card">
        <p className="eyebrow">הנתונים שלי</p>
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
            הורדת כל הנתונים שלי <ChevronIcon size={16} />
          </button>
          <button
            className="link-row danger"
            onClick={async () => {
              const cloud = Boolean(sync.email);
              const text = cloud
                ? "למחוק את כל האימונים והמשקלים, גם מהענן וגם מהמכשיר הזה? אי אפשר לשחזר."
                : "למחוק את כל האימונים והמשקלים השמורים במכשיר?";
              if (!window.confirm(text)) return;
              if (cloud) {
                // קודם הענן: אחרת הסנכרון היה מחזיר את הנתונים למכשיר
                const err = await deleteCloudData();
                if (err) {
                  window.alert("המחיקה מהענן נכשלה, ולכן לא נמחק כלום: " + err);
                  return;
                }
              }
              resetAll();
            }}
          >
            {sync.email ? "מחיקת הנתונים (ענן + מכשיר)" : "מחיקת הנתונים השמורים"} <ChevronIcon size={16} />
          </button>
        </div>
      </section>
    </div>
  );
}
