import { useState } from "react";
import { BALANCED_MUSCLES, buildProgram, type Limit } from "../data";
import { useG } from "../gender";
import { t } from "../i18n";
import { programName } from "../labels";
import { addBodyWeight, planOptions, setupPlan, useStore, type Profile } from "../store";
import TimeStep from "./TimeStep";
import { BodyStep, EquipmentStep, GoalStep, LevelStep, LimitsStep, levelTexts } from "./WizardSteps";

type Tab = "goal" | "level" | "time" | "limits" | "body";

const parseNum = (v: string): number => parseFloat(v.replace(",", "."));

/**
 * עריכת התוכנית ישירות מהפרופיל, באותם רכיבים אינטראקטיביים של השאלון.
 * השינויים לא נכנסים לתוקף עד "החלת השינויים", ולמעלה רואים מיד איך התוכנית הייתה נראית.
 */
export default function PlanEditor() {
  const store = useStore();
  const g = useG();
  const lastWeight = store.bodyWeights[store.bodyWeights.length - 1]?.kg;
  const baseHeight = store.profile.heightCm ? String(store.profile.heightCm) : "";
  const baseWeight = lastWeight ? String(lastWeight) : "";

  const [tab, setTab] = useState<Tab>("goal");
  const [p, setP] = useState<Profile>({ ...store.profile, goal: store.profile.goal || "muscle" });
  const [days, setDays] = useState(store.days);
  const [heightStr, setHeightStr] = useState(baseHeight);
  const [weightStr, setWeightStr] = useState(baseWeight);
  const [saved, setSaved] = useState(false);

  const limitsKey = (l: Limit[]) => [...l].sort().join(",");
  const dirty =
    p.goal !== (store.profile.goal || "muscle") ||
    p.level !== store.profile.level ||
    p.equipment !== store.profile.equipment ||
    p.minutes !== store.profile.minutes ||
    limitsKey(p.limits) !== limitsKey(store.profile.limits) ||
    days !== store.days ||
    heightStr !== baseHeight ||
    weightStr !== baseWeight;

  const muscles = store.muscles.length ? store.muscles : BALANCED_MUSCLES;
  const preview = buildProgram(muscles, days, {
    ...planOptions(store),
    equipment: p.equipment,
    limits: p.limits,
    minutes: p.minutes,
    goal: p.goal || "muscle",
    level: p.level,
    swaps: {},
  });

  const toggleLimit = (l: Limit) => setP((x) => ({ ...x, limits: x.limits.includes(l) ? x.limits.filter((v) => v !== l) : [...x.limits, l] }));
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    setSaved(false);
    set(v);
  };

  const apply = () => {
    const height = parseNum(heightStr);
    setupPlan({ ...p, heightCm: height >= 100 && height <= 250 ? Math.round(height) : 0 }, muscles, days);
    const weight = parseNum(weightStr);
    if (weight >= 25 && weight <= 300 && weight !== lastWeight) addBodyWeight(+weight.toFixed(1));
    setSaved(true);
  };
  const reset = () => {
    setP({ ...store.profile, goal: store.profile.goal || "muscle" });
    setDays(store.days);
    setHeightStr(baseHeight);
    setWeightStr(baseWeight);
  };

  const levels = levelTexts(g);
  const TABS: { id: Tab; label: string }[] = [
    { id: "goal", label: t("מטרה") },
    { id: "level", label: t("רמה וציוד") },
    { id: "time", label: t("זמן") },
    { id: "limits", label: t("מגבלות") },
    { id: "body", label: t("מדדי גוף") },
  ];

  return (
    <section className="card plan-editor">
      <p className="eyebrow">{t("עריכת התוכנית")}</p>
      <div className="wz-tabs" role="tablist" aria-label={t("עריכת התוכנית")}>
        {TABS.map((x) => (
          <button key={x.id} role="tab" aria-selected={tab === x.id} className={tab === x.id ? "is-on" : ""} onClick={() => setTab(x.id)}>
            {x.label}
          </button>
        ))}
      </div>

      <div key={tab} className="step-in plan-editor-body">
        {tab === "goal" && <GoalStep value={p.goal} onChange={change((goal) => setP({ ...p, goal }))} />}
        {tab === "level" && (
          <>
            <LevelStep value={p.level} onChange={change((level) => setP({ ...p, level }))} titles={levels.titles} subs={levels.subs} />
            <p className="eyebrow">{t("איפה מתאמנים?")}</p>
            <EquipmentStep value={p.equipment} onChange={change((equipment) => setP({ ...p, equipment }))} />
          </>
        )}
        {tab === "time" && <TimeStep minutes={p.minutes} days={days} onMinutes={change((minutes) => setP({ ...p, minutes }))} onDays={change(setDays)} />}
        {tab === "limits" && <LimitsStep value={p.limits} onToggle={change(toggleLimit)} />}
        {tab === "body" && <BodyStep heightStr={heightStr} weightStr={weightStr} onHeight={change(setHeightStr)} onWeight={change(setWeightStr)} />}
      </div>

      <p key={`${preview.workouts.length}-${p.minutes}-${days}-${p.equipment}-${p.limits.length}`} className="wz-preview pop" role="status">
        {preview.workouts.length
          ? t("{name}, כ-{n} דקות לאימון.", { name: programName(preview), n: preview.workouts[0].minutes })
          : t("אין תרגילים מתאימים לציוד ולמגבלות שבחרת.")}
      </p>

      <div className="plan-actions">
        {dirty && (
          <button className="btn btn-ghost" onClick={reset}>
            {t("ביטול השינויים")}
          </button>
        )}
        <button className="btn btn-primary btn-block" disabled={!dirty || preview.workouts.length === 0} onClick={apply}>
          {saved && !dirty ? t("נשמר") : t("החלת השינויים")}
        </button>
      </div>
      {dirty && <p className="small muted">{t("החלפות תרגיל ואימון שלא הסתיים יתאפסו כשמחילים שינויים.")}</p>}
    </section>
  );
}
