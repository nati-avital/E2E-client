import { t } from "./i18n";

/** תזכורות אימון דרך היומן של הטלפון: קובץ שחוזר כל שבוע בימי האימון, עם התראה לפני. אין צורך בשרת */

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const pad = (n: number) => String(n).padStart(2, "0");

/** מחזיר את התאריך הקרוב (כולל היום) שיום בשבוע שלו הוא weekday (0 = ראשון) */
function nextOnOrAfter(from: Date, weekday: number): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  d.setDate(d.getDate() + ((weekday - d.getDay() + 7) % 7));
  return d;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** time בפורמט HH:MM. השעה צפה (שעון מקומי של המכשיר), כך שההתראה תמיד בשעה שביקשת */
export function buildIcs(weekdays: number[], time: string, now = new Date(), minutes = 45): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m || weekdays.length === 0) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//E2E//Workout reminders//HE", "CALSCALE:GREGORIAN"];
  for (const wd of [...new Set(weekdays)].filter((d) => d >= 0 && d <= 6)) {
    const start = nextOnOrAfter(now, wd);
    const end = new Date(start.getFullYear(), start.getMonth(), start.getDate(), h, min + minutes);
    const fmt = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:e2e-workout-${BYDAY[wd]}@e2e-fitness.vercel.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${fmt(new Date(start.getFullYear(), start.getMonth(), start.getDate(), h, min))}`,
      `DTEND:${fmt(end)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[wd]}`,
      `SUMMARY:${esc(t("אימון E2E"))}`,
      `DESCRIPTION:${esc(t("הגיע הזמן להתאמן. פותחים את E2E ומתחילים את אימון היום."))}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${esc(t("אימון E2E בעוד 15 דקות"))}`,
      "TRIGGER:-PT15M",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
