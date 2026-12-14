import { bodyWeight, records, weeklyVolume } from "../data";
import { BarChart, Sparkline } from "../components/Charts";
import { TrophyIcon } from "../components/Icons";

export default function Progress() {
  const first = weeklyVolume[0].value;
  const last = weeklyVolume[weeklyVolume.length - 1].value;
  const growth = Math.round(((last - first) / first) * 100);
  const wDelta = (bodyWeight[bodyWeight.length - 1] - bodyWeight[0]).toFixed(1);

  return (
    <div className="screen-inner">
      <header className="screen-header">
        <h1 className="screen-title">התקדמות</h1>
        <div className="segmented" role="tablist" aria-label="טווח זמן">
          <button className="is-active">8 שבועות</button>
          <button>שנה</button>
        </div>
      </header>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">נפח אימון שבועי</p>
            <p className="big-number">
              {last.toFixed(1)} <span className="unit">טון</span>
            </p>
          </div>
          <span className="delta up">
            <bdi dir="ltr">+{growth}%</bdi> מתחילת התוכנית
          </span>
        </div>
        <BarChart data={weeklyVolume} unit="טון" />
        <p className="muted small">שבוע 4 היה שבוע הורדת עומס מתוכנן.</p>
      </section>

      <section className="card">
        <div className="card-head">
          <div>
            <p className="eyebrow">משקל גוף</p>
            <p className="big-number">
              {bodyWeight[bodyWeight.length - 1]} <span className="unit">ק״ג</span>
            </p>
          </div>
          <span className="delta">
            <bdi dir="ltr">{wDelta}</bdi> ק״ג ב-8 שבועות
          </span>
        </div>
        <Sparkline values={bodyWeight} />
      </section>

      <section className="card">
        <p className="eyebrow">שיאים אישיים</p>
        <ul className="records">
          {records.map((r) => (
            <li key={r.name}>
              <span className="record-icon">
                <TrophyIcon size={18} />
              </span>
              <span className="record-main">
                <strong>{r.name}</strong>
                <span className="muted small">{r.date}</span>
              </span>
              <span className="record-value">
                {r.value}
                {r.isNew && <span className="badge">חדש</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
