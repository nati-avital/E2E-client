import { useState, type ReactNode } from "react";
import { allMuscles } from "../data";
import { useG } from "../gender";
import { t } from "../i18n";

interface Props {
  selected: string[];
  onToggle: (id: string) => void;
}

const nameOf = (id: string) => t(allMuscles.find((m) => m.id === id)?.name ?? id);

interface RegionProps {
  id: string;
  selected: string[];
  onToggle: (id: string) => void;
  /** מצייר גם את הצד השמאלי (מראה) */
  mirror?: boolean;
  children: ReactNode;
}

function Region({ id, selected, onToggle, mirror = true, children }: RegionProps) {
  const on = selected.includes(id);
  return (
    <g
      className={`body-muscle ${on ? "is-on" : ""}`}
      role="button"
      tabIndex={0}
      aria-pressed={on}
      aria-label={nameOf(id)}
      onClick={() => onToggle(id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onToggle(id);
        }
      }}
    >
      {children}
      {mirror && <g transform="translate(200 0) scale(-1 1)">{children}</g>}
    </g>
  );
}

/** צללית הגוף (צד ימין, מצויר גם במראה) */
function Silhouette() {
  const half = (
    <>
      <path d="M100 62 L124 66 Q144 72 146 92 L142 130 L134 182 L100 186 Z" />
      <path d="M140 76 Q160 78 160 100 L158 140 L164 184 Q164 192 156 192 Q148 192 148 184 L142 148 L138 100 Z" />
      <path d="M102 184 L136 184 L136 260 L130 330 Q130 350 126 358 L110 358 Q106 350 108 330 L106 260 Z" />
    </>
  );
  return (
    <g className="body-base" aria-hidden>
      <circle cx="100" cy="32" r="20" />
      <rect x="92" y="48" width="16" height="18" rx="4" />
      {half}
      <g transform="translate(200 0) scale(-1 1)">{half}</g>
    </g>
  );
}

export default function BodyMap({ selected, onToggle }: Props) {
  const g = useG();
  const [view, setView] = useState<"front" | "back">("front");
  const [focus, setFocus] = useState<string | null>(null);
  const toggle = (id: string) => {
    setFocus(id);
    onToggle(id);
  };
  const r = { selected, onToggle: toggle };

  return (
    <div className="body-map">
      <div className="segmented" role="tablist" aria-label={t("צד הגוף")}>
        <button className={view === "front" ? "is-active" : ""} onClick={() => setView("front")}>
          {t("קדמי")}
        </button>
        <button className={view === "back" ? "is-active" : ""} onClick={() => setView("back")}>
          {t("אחורי")}
        </button>
      </div>

      <svg viewBox="0 0 200 372" className="body-svg" role="group" aria-label={view === "front" ? t("גוף, מבט קדמי") : t("גוף, מבט אחורי")}>
        <Silhouette />

        {view === "front" ? (
          <>
            <Region id="delt_side" {...r}>
              <ellipse className="shape" cx="148" cy="84" rx="9" ry="13" />
            </Region>
            <Region id="delt_front" {...r}>
              <ellipse className="shape" cx="133" cy="82" rx="8" ry="11" />
            </Region>
            <Region id="chest_upper" {...r}>
              <path className="shape" d="M101 76 Q118 72 130 78 L131 91 Q116 89 101 90 Z" />
            </Region>
            <Region id="chest_mid" {...r}>
              <path className="shape" d="M101 92 Q116 91 131 93 Q130 108 118 112 Q105 112 101 106 Z" />
            </Region>
            <Region id="abs" mirror={false} {...r}>
              <rect className="shape" x="88" y="116" width="24" height="60" rx="7" />
            </Region>
            <Region id="obliques" {...r}>
              <path className="shape" d="M114 118 L128 114 Q132 142 124 174 L114 176 Z" />
            </Region>
            <Region id="biceps" {...r}>
              <ellipse className="shape" cx="149" cy="116" rx="7" ry="20" />
            </Region>
            <Region id="forearms" {...r}>
              <ellipse className="shape" cx="152" cy="160" rx="6" ry="21" />
            </Region>
            <Region id="quads" {...r}>
              <path className="shape" d="M104 190 Q120 186 134 194 L131 252 Q118 258 108 252 Z" />
            </Region>
            <Region id="calves" {...r}>
              <ellipse className="shape" cx="118" cy="312" rx="9" ry="30" />
            </Region>
          </>
        ) : (
          <>
            <Region id="delt_rear" {...r}>
              <ellipse className="shape" cx="138" cy="84" rx="11" ry="12" />
            </Region>
            <Region id="lats" {...r}>
              <path className="shape" d="M119 106 Q136 102 134 128 L121 150 L108 126 Z" />
            </Region>
            <Region id="midback" mirror={false} {...r}>
              <path className="shape" d="M100 64 L124 76 L117 104 L100 112 L83 104 L76 76 Z" />
            </Region>
            <Region id="lowback" mirror={false} {...r}>
              <path className="shape" d="M88 142 L112 142 L114 166 L86 166 Z" />
            </Region>
            <Region id="triceps" {...r}>
              <ellipse className="shape" cx="149" cy="116" rx="7" ry="20" />
            </Region>
            <Region id="forearms" {...r}>
              <ellipse className="shape" cx="152" cy="160" rx="6" ry="21" />
            </Region>
            <Region id="glutes" {...r}>
              <path className="shape" d="M101 170 Q120 166 134 176 Q136 198 120 204 Q103 204 101 186 Z" />
            </Region>
            <Region id="hamstrings" {...r}>
              <path className="shape" d="M104 210 Q120 206 134 212 L131 262 Q118 268 108 262 Z" />
            </Region>
            <Region id="calves" {...r}>
              <ellipse className="shape" cx="118" cy="312" rx="9" ry="30" />
            </Region>
          </>
        )}
      </svg>

      <p className="body-hint" aria-live="polite">
        {focus
          ? `${nameOf(focus)} · ${selected.includes(focus) ? t("נבחר") : t("לא נבחר")}`
          : g("לחצי על שריר כדי לבחור אותו", "לחץ על שריר כדי לבחור אותו", "לחצו על שריר כדי לבחור אותו")}
      </p>
    </div>
  );
}
