import { useReady } from "../hooks";
import { t } from "../i18n";

export interface RingSpec {
  /** 0..1 */
  pct: number;
  color: string;
}

/** שלוש טבעות מקבילות (בסגנון טבעות פעילות). הן "נמשכות" בטעינה. */
export default function ActivityRings({ rings, size = 150 }: { rings: RingSpec[]; size?: number }) {
  const ready = useReady();
  const stroke = 11;
  const gap = 4;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={t("טבעות פעילות שבועיות")} className="activity-rings">
      {rings.map((r, i) => {
        const radius = size / 2 - stroke / 2 - i * (stroke + gap);
        const c = 2 * Math.PI * radius;
        const pct = Math.max(0, Math.min(1, r.pct));
        return (
          <g key={i} transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={r.color} strokeOpacity="0.18" strokeWidth={stroke} />
            <circle
              className="ar-progress"
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={r.color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={ready ? c * (1 - pct) : c}
              style={{ filter: `drop-shadow(0 0 6px color-mix(in srgb, ${r.color} 40%, transparent))`, transitionDelay: `${i * 150}ms` }}
            />
          </g>
        );
      })}
    </svg>
  );
}
