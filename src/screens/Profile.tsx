import { useState } from "react";
import { user } from "../data";
import { exportJson, resetAll } from "../store";
import { signInWithEmail, signOut, syncEnabled, useSync } from "../sync";
import { ChevronIcon, ShieldIcon, SparkIcon, WatchIcon } from "../components/Icons";

interface Props {
  onOnboarding: () => void;
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      className={`toggle ${on ? "is-on" : ""}`}
      onClick={() => onChange(!on)}
    >
      <span className="toggle-knob" />
    </button>
  );
}

function SyncCard() {
  const sync = useSync();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  if (!syncEnabled) return null;
  const labels = { off: "", "signed-out": "לא מחובר", syncing: "מסנכרן…", synced: "מסונכרן", error: "שגיאת סנכרון" };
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
        <form
          className="weight-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await signInWithEmail(email.trim());
            setMsg(err ?? "שלחנו קישור כניסה למייל. פתחי אותו במכשיר הזה.");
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
      )}
      {msg && !sync.email && <p className="small muted">{msg}</p>}
    </section>
  );
}

export default function Profile({ onOnboarding }: Props) {
  const [devices, setDevices] = useState({ health: true, garmin: false, watch: false });
  const [privacy, setPrivacy] = useState({ sleep: true, hr: true, coachData: true, analytics: false });

  return (
    <div className="screen-inner">
      <header className="profile-head">
        <div className="avatar" aria-hidden>
          נ
        </div>
        <div>
          <h1 className="screen-title">{user.name} כהן</h1>
          <p className="muted small">{user.plan}</p>
        </div>
      </header>

      <SyncCard />

      <section className="card premium-card">
        <div>
          <p className="eyebrow">
            <SparkIcon size={15} /> Premium · ניסיון
          </p>
          <p className="premium-title">נותרו 5 ימים לתקופת הניסיון</p>
          <p className="small premium-sub">אחר כך ₪39.90 לחודש או ₪249 לשנה. ביטול בכל רגע.</p>
        </div>
        <button className="btn btn-on-accent">ניהול מנוי</button>
      </section>

      <section className="card">
        <p className="eyebrow">
          <WatchIcon size={15} /> מכשירים ואפליקציות
        </p>
        <ul className="settings">
          <li>
            <span>
              <strong>Apple Health / Health Connect</strong>
              <span className="muted small">אימונים, דופק, שינה וצעדים</span>
            </span>
            <Toggle on={devices.health} onChange={(v) => setDevices({ ...devices, health: v })} label="Apple Health" />
          </li>
          <li>
            <span>
              <strong>Garmin Connect</strong>
              <span className="muted small">ריצות ו-HRV</span>
            </span>
            <Toggle on={devices.garmin} onChange={(v) => setDevices({ ...devices, garmin: v })} label="Garmin" />
          </li>
          <li>
            <span>
              <strong>אפליקציית שעון</strong>
              <span className="muted small">Apple Watch ו-Wear OS · בקרוב</span>
            </span>
            <Toggle on={devices.watch} onChange={(v) => setDevices({ ...devices, watch: v })} label="אפליקציית שעון" />
          </li>
        </ul>
      </section>

      <section className="card">
        <p className="eyebrow">
          <ShieldIcon size={15} /> פרטיות ונתונים
        </p>
        <ul className="settings">
          <li>
            <span>
              <strong>שימוש בנתוני שינה להתאמת אימונים</strong>
            </span>
            <Toggle on={privacy.sleep} onChange={(v) => setPrivacy({ ...privacy, sleep: v })} label="נתוני שינה" />
          </li>
          <li>
            <span>
              <strong>שימוש בדופק וב-HRV</strong>
            </span>
            <Toggle on={privacy.hr} onChange={(v) => setPrivacy({ ...privacy, hr: v })} label="דופק ו-HRV" />
          </li>
          <li>
            <span>
              <strong>המאמן רשאי לקרוא את הנתונים שלי</strong>
            </span>
            <Toggle
              on={privacy.coachData}
              onChange={(v) => setPrivacy({ ...privacy, coachData: v })}
              label="גישת המאמן לנתונים"
            />
          </li>
          <li>
            <span>
              <strong>שיתוף נתוני שימוש אנונימיים</strong>
            </span>
            <Toggle
              on={privacy.analytics}
              onChange={(v) => setPrivacy({ ...privacy, analytics: v })}
              label="נתוני שימוש"
            />
          </li>
        </ul>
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
            onClick={() => {
              if (window.confirm("למחוק את כל האימונים והמשקלים השמורים במכשיר?")) resetAll();
            }}
          >
            מחיקת הנתונים השמורים <ChevronIcon size={16} />
          </button>
        </div>
      </section>

      <button className="btn btn-secondary btn-block" onClick={onOnboarding}>
        הצגת תהליך ההצטרפות (אונבורדינג)
      </button>
      <p className="muted small center">E2E 0.2 · אימונים, התקדמות ומשקל נשמרים במכשיר ומסתנכרנים כשמתחברים. נתוני שינה, HRV ומוכנות יתחברו לשעון בהמשך.</p>
    </div>
  );
}
