import { useState, type CSSProperties } from "react";
import LanguageSwitch from "../components/LanguageSwitch";
import { ThemeDots } from "../components/ThemePicker";
import Runner from "../components/Runner";
import { setWelcomed } from "../store";
import { signInWithEmail, signInWithGoogle, syncEnabled } from "../sync";
import { t } from "../i18n";

const points = [
  "תוכנית אימונים אישית לפי השרירים, הציוד והזמן שלך", // i18n-key
  "אחרי כל אימון התוכנית מתעדכנת, עם הסבר קצר לכל שינוי", // i18n-key
  "כל ההתקדמות שלך במקום אחד, גם בין מכשירים", // i18n-key
];

function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.5l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-2.9-.8-4.7s.3-3.3.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export default function Welcome() {
  const [msg, setMsg] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState("");

  return (
    <div className="welcome" role="main">
      <div className="welcome-top">
        <LanguageSwitch />
        <ThemeDots />
        <div className="welcome-hero" aria-hidden>
          <span className="hero-glow" />
          <span className="hero-ring" />
          <span className="hero-ring hero-ring-2" />
          <Runner hero />
        </div>
        <h1 className="welcome-title reveal" style={{ "--i": 1 } as CSSProperties}>
          {t("ברוכים הבאים ל-")}<span className="welcome-brand">E2E</span>
        </h1>
        <p className="muted reveal" style={{ "--i": 2 } as CSSProperties}>
          {t("מאמן הכושר האישי שלך, שמתאים את האימון הבא למה שעשית.")}
        </p>
        <ul className="welcome-points">
          {points.map((p, i) => (
            <li key={p} className="reveal" style={{ "--i": 3 + i } as CSSProperties}>
              {t(p)}
            </li>
          ))}
        </ul>
      </div>

      <div className="welcome-actions">
        {syncEnabled && (
          <>
            <button
              className="btn btn-google btn-block btn-lg"
              onClick={async () => {
                const err = await signInWithGoogle();
                if (err) setMsg(err);
              }}
            >
              <GoogleLogo /> {t("התחברות עם Google")}
            </button>

            {emailOpen ? (
              <form
                className="weight-form"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const err = await signInWithEmail(email.trim());
                  setMsg(err ?? t("שלחנו קישור כניסה למייל. פתחו אותו במכשיר הזה."));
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
                  {t("שליחה")}
                </button>
              </form>
            ) : (
              <button className="btn btn-secondary btn-block" onClick={() => setEmailOpen(true)}>
                {t("התחברות עם אימייל")}
              </button>
            )}
          </>
        )}
        {msg && (
          <p className="small muted" role="status">
            {msg}
          </p>
        )}
        <button className="btn btn-ghost btn-block" onClick={setWelcomed}>
          {syncEnabled ? t("להמשיך בלי חשבון") : t("בואו נתחיל")}
        </button>
        <p className="muted small center">
          {t("האפליקציה אינה מכשיר רפואי. בהתחברות ההתקדמות נשמרת בענן ומסתנכרנת בין מכשירים.")}
        </p>
      </div>
    </div>
  );
}
