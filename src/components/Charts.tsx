import { t } from "../i18n";
interface RingProps {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  text?: string;
  gradientId?: string;
}

/** טבעת התקדמות – מתמלאת לפי ערך 0–100 */
export function Ring({ value, size = 168, stroke = 14, label, text, gradientId }: RingProps) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * c;
  const strokeColor = gradientId ? `url(#${gradientId})` : "var(--accent)";
  return (
    <svg
      className="ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`${label ?? ""} ${text ?? value}`}
    >
      {gradientId && (
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-2, var(--accent))" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>
      )}
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={strokeColor}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="ring-progress"
      />
      <text x="50%" y="48%" textAnchor="middle" dominantBaseline="middle" className="ring-value">
        {text ?? value}
      </text>
      {label && (
        <text x="50%" y="66%" textAnchor="middle" dominantBaseline="middle" className="ring-label">
          {label}
        </text>
      )}
    </svg>
  );
}

interface BarChartProps {
  data: { label: string; value: number }[];
  unit: string;
  height?: number;
  /** אינדקס העמודה שנבחרה (אם מועבר onSelect, אפשר לבחור עמודה בנגיעה) */
  selected?: number;
  onSelect?: (index: number) => void;
}

/** גרף עמודות של נפח אימון שבועי. ציר הזמן רץ משמאל לימין גם בעברית. */
export function BarChart({ data, unit, height = 150, selected, onSelect }: BarChartProps) {
  const width = 320;
  const pad = { top: 22, bottom: 22, side: 6 };
  const max = Math.max(...data.map((d) => d.value), 0.1) * 1.1;
  const slot = (width - pad.side * 2) / data.length;
  const barW = slot * 0.56;
  const innerH = height - pad.top - pad.bottom;
  return (
    <svg
      className="bar-chart"
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      role="img"
      aria-label={t("נפח אימון שבועי ({unit})", { unit })}
      direction="ltr"
    >
      <line x1={0} x2={width} y1={height - pad.bottom} y2={height - pad.bottom} className="axis" />
      {data.map((d, i) => {
        const h = (d.value / max) * innerH;
        const x = pad.side + i * slot + (slot - barW) / 2;
        const y = height - pad.bottom - h;
        const shown = selected === undefined ? i === data.length - 1 : i === selected;
        return (
          <g key={d.label}>
            <rect x={x} y={y} width={barW} height={h} className={shown ? "bar bar-current" : "bar"} />
            {onSelect && (
              <rect
                x={pad.side + i * slot}
                y={0}
                width={slot}
                height={height}
                className="bar-hit"
                role="button"
                tabIndex={0}
                aria-pressed={shown}
                aria-label={`${d.label}: ${d.value.toFixed(1)} ${unit}`}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(i);
                  }
                }}
              />
            )}
            {shown && (
              <text x={x + barW / 2} y={y - 7} textAnchor="middle" className="bar-value">
                {d.value.toFixed(1)}
              </text>
            )}
            <text x={x + barW / 2} y={height - 6} textAnchor="middle" className="bar-label">
              {d.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** קו מגמה קטן (משקל גוף) */
export function Sparkline({
  values,
  height = 56,
  selected,
  onSelect,
}: {
  values: number[];
  height?: number;
  /** אינדקס הנקודה שנבחרה (עם onSelect אפשר לבחור נקודה בנגיעה) */
  selected?: number;
  onSelect?: (index: number) => void;
}) {
  const width = 300;
  const min = Math.min(...values) - 0.3;
  const max = Math.max(...values) + 0.3;
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => [i * step, height - ((v - min) / (max - min)) * height] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[selected ?? pts.length - 1];
  return (
    <svg className="sparkline" viewBox={`-4 -6 ${width + 8} ${height + 12}`} width="100%" aria-hidden direction="ltr">
      <path d={d} className="spark-line" />
      <circle cx={lx} cy={ly} r={4.5} className="spark-dot" />
      {onSelect &&
        pts.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={14}
            className="spark-hit"
            role="button"
            tabIndex={0}
            aria-label={`${values[i]}`}
            onClick={() => onSelect(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(i);
              }
            }}
          />
        ))}
    </svg>
  );
}
