import { useEffect, useState } from "react";
import { designs, getDesign } from "./themes";
import FitnessApp from "./components/FitnessApp";
import { GridIcon, PhoneIcon } from "./components/Icons";

type View = "single" | "all";

function readUrl(): { design: string; view: View } {
  const params = new URLSearchParams(window.location.search);
  return {
    design: getDesign(params.get("design")).id,
    view: params.get("view") === "all" ? "all" : "single",
  };
}

export default function App() {
  const initial = readUrl();
  const [designId, setDesignId] = useState(initial.design);
  const [view, setView] = useState<View>(initial.view);
  const design = getDesign(designId);

  useEffect(() => {
    const params = new URLSearchParams();
    if (view === "all") params.set("view", "all");
    else params.set("design", designId);
    window.history.replaceState(null, "", `?${params.toString()}`);
  }, [designId, view]);

  return (
    <div className={`shell shell-${view}`}>
      <header className="shell-header">
        <div className="brand">
          <svg width="30" height="30" viewBox="0 0 64 64" aria-hidden>
            <rect width="64" height="64" rx="16" fill="currentColor" />
            <path
              d="M8 34h12l5-12 8 24 6-16 4 4h13"
              fill="none"
              stroke="var(--shell-bg)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div>
            <strong>דופק</strong>
            <span>דמו אפליקציית כושר · 5 כיווני עיצוב</span>
          </div>
        </div>

        <div className="view-toggle" role="tablist" aria-label="תצוגה">
          <button className={view === "single" ? "is-active" : ""} onClick={() => setView("single")}>
            <PhoneIcon size={16} /> עיצוב אחד
          </button>
          <button className={view === "all" ? "is-active" : ""} onClick={() => setView("all")}>
            <GridIcon size={16} /> כל העיצובים
          </button>
        </div>
      </header>

      {view === "single" && (
        <div className="single">
          <aside className="design-picker" aria-label="בחירת עיצוב">
            {designs.map((d, i) => (
              <button
                key={d.id}
                className={`design-option ${d.id === designId ? "is-active" : ""}`}
                onClick={() => setDesignId(d.id)}
              >
                <span className="design-num">{i + 1}</span>
                <span className="design-swatch" aria-hidden>
                  {d.swatch.map((c) => (
                    <i key={c} style={{ background: c }} />
                  ))}
                </span>
                <span className="design-text">
                  <strong>{d.name}</strong>
                  <span>{d.tagline}</span>
                </span>
              </button>
            ))}
          </aside>

          <div className="stage">
            <div className="phone">
              <FitnessApp key={design.id} design={design} />
            </div>
          </div>

          <section className="design-notes">
            <p className="notes-eyebrow">עיצוב {designs.indexOf(design) + 1} מתוך 5</p>
            <h2>{design.name}</h2>
            <p>{design.description}</p>
            <ul>
              <li>לחצו על „התחל אימון” כדי לעבור על נגן האימון, טיימר המנוחה ודירוג המאמץ.</li>
              <li>בלשונית „מאמן” אפשר לשאול את מאמן ה-AI שאלות מוכנות.</li>
              <li>בפרופיל: חיבור שעונים, הגדרות פרטיות והדגמת תהליך ההצטרפות.</li>
            </ul>
          </section>
        </div>
      )}

      {view === "all" && (
        <div className="gallery">
          {designs.map((d, i) => (
            <figure key={d.id} className="gallery-item">
              <div className="phone phone-sm">
                <FitnessApp design={d} />
              </div>
              <figcaption>
                <span className="design-num">{i + 1}</span>
                <span>
                  <strong>{d.name}</strong>
                  <span>{d.tagline}</span>
                </span>
                <button
                  className="open-btn"
                  onClick={() => {
                    setDesignId(d.id);
                    setView("single");
                  }}
                >
                  פתיחה בגדול
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  );
}
