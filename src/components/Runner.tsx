import type { CSSProperties } from "react";

/** רץ מונפש (hero: גדול ומרכזי במסך הפתיחה, אחרת רקע קטן למסך הבית): דמות שרצה במקום, וקו קרקע וקווי מהירות שזזים. מושבת בהפחתת תנועה. */
const pivot = (x: number, y: number): CSSProperties => ({ transformOrigin: `${x}px ${y}px`, transformBox: "view-box" });

function Leg({ phase }: { phase: "a" | "b" }) {
  return (
    <g className={`rn-thigh rn-${phase}`} style={pivot(58, 62)}>
      <line x1="58" y1="62" x2="66" y2="84" />
      <g className={`rn-shin rn-${phase}`} style={pivot(66, 84)}>
        <line x1="66" y1="84" x2="58" y2="104" />
        <line x1="58" y1="104" x2="66" y2="105" />
      </g>
    </g>
  );
}

function Arm({ phase }: { phase: "a" | "b" }) {
  return (
    <g className={`rn-arm rn-${phase}`} style={pivot(59, 39)}>
      <line x1="59" y1="39" x2="52" y2="54" />
      <g className={`rn-fore rn-${phase}`} style={pivot(52, 54)}>
        <line x1="52" y1="54" x2="62" y2="58" />
      </g>
    </g>
  );
}

export default function Runner({ hero = false }: { hero?: boolean }) {
  return (
    <div className={`runner-backdrop${hero ? " runner-hero" : ""}`} aria-hidden>
      <svg viewBox="0 0 160 120" width="100%" height="100%">
        <g className="rn-streaks">
          <line x1="130" y1="36" x2="158" y2="36" />
          <line x1="118" y1="58" x2="150" y2="58" />
          <line x1="132" y1="80" x2="156" y2="80" />
        </g>
        <line className="rn-ground" x1="0" y1="110" x2="160" y2="110" />
        <g className="rn-figure" style={{ transform: "translateX(24px)" }}>
          <g className="rn-body">
            <Leg phase="b" />
            <Arm phase="b" />
            <line x1="59" y1="32" x2="57" y2="62" className="rn-torso" />
            <circle cx="61" cy="22" r="8" className="rn-head" />
            <Leg phase="a" />
            <Arm phase="a" />
          </g>
        </g>
      </svg>
    </div>
  );
}
