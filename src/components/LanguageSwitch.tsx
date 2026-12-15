import { setLang, t, useLang, type Lang } from "../i18n";

// שמות השפות תמיד בשפה של עצמן (לכן "עברית" כתובה בקידוד, ולא עוברת תרגום)
const OPTIONS: { id: Lang; label: string }[] = [
  { id: "he", label: "\u05e2\u05d1\u05e8\u05d9\u05ea" },
  { id: "en", label: "English" },
];

export default function LanguageSwitch() {
  const lang = useLang();
  return (
    <div className="segmented lang-switch" role="radiogroup" aria-label={t("שפה")} dir="ltr">
      {OPTIONS.map((o) => (
        <button
          key={o.id}
          className={lang === o.id ? "is-active" : ""}
          role="radio"
          aria-checked={lang === o.id}
          lang={o.id}
          onClick={() => setLang(o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
