import { muscleCategories, type Program } from "./data";
import { getLang, t } from "./i18n";

/** שם התוכנית: "5 שרירים · 3 אימונים בשבוע" (בעברית או באנגלית, עם ריבוי נכון) */
export function programName(p: Pick<Program, "muscleCount" | "weeklyGoal">): string {
  if (!p.weeklyGoal || !p.muscleCount) return "";
  const muscles = p.muscleCount === 1 ? t("שריר אחד") : t("{n} שרירים", { n: p.muscleCount });
  const days = p.weeklyGoal === 1 ? t("אימון אחד") : t("{n} אימונים", { n: p.weeklyGoal });
  return t("{muscles} · {days} בשבוע", { muscles, days });
}

/**
 * שם האימון נגזר מקטגוריות השרירים ונשמר בעברית (גם בהיסטוריה). כאן מתרגמים אותו להצגה:
 * "חזה וגב" ← "Chest & Back", "חזה, גב ועוד" ← "Chest, Back & more".
 */
export function workoutTitle(title: string): string {
  if (getLang() === "he") return title;
  const found = muscleCategories
    .map((c) => ({ name: c.name, at: title.indexOf(c.name) }))
    .filter((c) => c.at >= 0)
    .sort((a, b) => a.at - b.at)
    .map((c) => t(c.name));
  if (found.length === 0) return t(title);
  if (title.includes("ועוד" /* i18n-key */)) return `${found.slice(0, 2).join(", ")} & more`;
  return found.join(" & ");
}

/** "אימון A · חזה וגב" */
export const workoutHeading = (letter: string, title: string): string =>
  `${t("אימון {letter}", { letter })} · ${workoutTitle(title)}`;

export const equipmentLabel = (equipment: string): string => t(equipment);

export const locale = (): string => (getLang() === "en" ? "en-US" : "he-IL");
