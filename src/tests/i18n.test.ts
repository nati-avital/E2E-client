import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { allMuscles, library, muscleCategories } from "../data";
import { en } from "../en";

/**
 * בדיקות שלמות לתרגום לאנגלית: כל טקסט עברי בקוד חייב לעבור דרך t(), ולכל מפתח חייב להיות תרגום.
 * (הטקסט בעברית הוא המפתח. חריגים: שורות עם i18n-key הן מפתחות שמתורגמים בזמן הצגה.)
 */
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HE = /[\u0590-\u05ff]/;

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "tests" ? [] : walk(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}
// data.ts: התוכן שלו הוא מפתחות שמתורגמים בזמן הצגה (נבדק בנפרד). en.ts ו-i18n.ts הם התשתית
const SKIP = new Set(["data.ts", "en.ts", "i18n.ts"]);
const files = walk(SRC).filter((f) => !SKIP.has(path.basename(f)));

function stripComments(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => {
      const i = line.search(/(^|\s)\/\/\s/);
      if (i < 0) return line;
      const before = line.slice(0, i);
      const quotes = (before.match(/["'`]/g) ?? []).length;
      return quotes % 2 === 0 ? before : line;
    })
    .join("\n");
}

/**
 * שורות "מפתח": מערכים של טקסטים עבריים שמתורגמים בזמן הצגה. מסומנים בהערה i18n-key,
 * או בשורה נפרדת מעל המערך (ואז כל המערך, עד הסוגר הסוגר), או בסוף השורה עצמה.
 */
function keyLines(original: string): Set<number> {
  const lines = original.split("\n");
  const out = new Set<number>();
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].includes("i18n-key")) continue;
    if (!/^\s*\/\//.test(lines[i])) {
      out.add(i);
      continue;
    }
    for (let j = i + 1; j < lines.length; j++) {
      out.add(j);
      if (/\]\s*;?\s*$/.test(lines[j].trim()) && (j === i + 1 || lines[j].trim().startsWith("]") || lines[j].trim().endsWith("];"))) break;
    }
  }
  return out;
}

const T_CALL = /\b(?:t|note)\(\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/g;
const unquote = (lit: string): string => {
  const body = lit.slice(1, -1);
  return body.replace(/\\(["'`\\])/g, "$1").replace(/\\n/g, "\n");
};
const G_CALL = /\bg\(\s*("(?:[^"\\]|\\.)*")\s*,\s*("(?:[^"\\]|\\.)*")(?:\s*,\s*("(?:[^"\\]|\\.)*"))?\s*\)/g;
const UNIT_LITERALS = /"(?:ק״ג|גוף|שניות|חזרות)"/g;
const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

describe("תרגום לאנגלית", () => {
  it("אין טקסט עברי בקוד שלא עובר דרך t()", () => {
    const bad: string[] = [];
    for (const f of files) {
      const original = fs.readFileSync(f, "utf8");
      const keys = keyLines(original);
      const lines = stripComments(original).split("\n");
      lines.forEach((raw, i) => {
        if (keys.has(i)) return;
        const line = raw.replace(T_CALL, "t(").replace(G_CALL, "g()").replace(UNIT_LITERALS, '""');
        if (HE.test(line)) bad.push(`${path.relative(SRC, f)}:${i + 1}: ${line.trim().slice(0, 110)}`);
      });
    }
    expect(bad).toEqual([]);
  });

  it("לכל t() ולכל g() יש תרגום, עם אותם משתנים {x}", () => {
    const missing: string[] = [];
    const mismatch: string[] = [];
    const check = (key: string, where: string) => {
      if (!HE.test(key)) return;
      const v = en[key];
      if (v === undefined || v === "") missing.push(`${where}: ${key}`);
      else if (placeholders(v) !== placeholders(key)) mismatch.push(`${where}: ${key} → ${v}`);
    };
    for (const f of files) {
      const rel = path.relative(SRC, f);
      const original = fs.readFileSync(f, "utf8");
      const keys = keyLines(original);
      const code = stripComments(original);
      for (const m of code.matchAll(T_CALL)) check(unquote(m[1]), rel);
      for (const m of code.matchAll(G_CALL)) {
        // באנגלית משתמשים בניסוח הניטרלי (הפרמטר השלישי, ואם אין אז הראשון)
        check(unquote(m[3] ?? m[1]), rel + " (g)");
      }
      code.split("\n").forEach((line, i) => {
        if (!keys.has(i)) return;
        for (const m of line.matchAll(/"((?:[^"\\]|\\.)*)"/g)) check(m[1].replace(/\\"/g, '"'), rel + " (key)");
      });
    }
    expect(missing).toEqual([]);
    expect(mismatch).toEqual([]);
  });

  it("כל שם שריר, קטגוריה, תרגיל וטיפ בספרייה מתורגם", () => {
    const keys = [
      ...muscleCategories.map((c) => c.name),
      ...allMuscles.map((m) => m.name),
      ...library.flatMap((e) => [e.name, e.tip]),
    ];
    expect(keys.filter((k) => !en[k])).toEqual([]);
  });

  it("אין תרגומים ריקים או שמכילים עברית", () => {
    const bad = Object.entries(en).filter(([, v]) => !v.trim() || HE.test(v));
    expect(bad.map(([k]) => k)).toEqual([]);
  });
});
