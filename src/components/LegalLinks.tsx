import { t } from "../i18n";

/** קישורים לדפי המידע (נגישות, פרטיות, תנאים, מחיקת חשבון). נפתחים בלשונית נפרדת כדי לא לצאת מהאפליקציה. */
export default function LegalLinks() {
  const links: [string, string][] = [
    ["/accessibility.html", t("הצהרת נגישות")],
    ["/privacy.html", t("מדיניות פרטיות")],
    ["/terms.html", t("תנאי שימוש")],
    ["/delete-account.html", t("מחיקת חשבון")],
  ];
  return (
    <nav className="legal-links" aria-label={t("מידע משפטי")}>
      {links.map(([href, label]) => (
        <a key={href} href={href} target="_blank" rel="noopener">
          {label}
        </a>
      ))}
    </nav>
  );
}
