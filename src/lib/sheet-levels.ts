import { mergeLabels, type SheetLabels, type SheetLabelKey } from "./sheet";

export const CORE_SUBJECTS = ["kiraat", "ezber", "ilmihal", "siyer"] as const;
export type CoreSubject = (typeof CORE_SUBJECTS)[number];
export const SUBJECT_TITLE_KEYS: Record<CoreSubject, SheetLabelKey> = {
  kiraat: "kiraatTitle", ezber: "ezberTitle", ilmihal: "ilmihalTitle", siyer: "siyerTitle",
};
export interface ExtraSheetSubject {
  id: string;
  name: string;
  description: string;
  question1: string;
  question2: string;
  maximum: string;
}
export interface LevelSheet {
  id: string;
  name: string;
  subjects: CoreSubject[];
  extraSubjects: ExtraSheetSubject[];
  labels: Partial<SheetLabels>;
}
const record = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const text = (v: unknown, fallback = "") => typeof v === "string" ? v : fallback;

export function newExtraSubject(id: string): ExtraSheetSubject {
  return { id, name: "Ek Ders", description: "", question1: "1. SUAL", question2: "2. SUAL", maximum: "100" };
}

export function readLevelSheets(saved: unknown): LevelSheet[] {
  const stored = record(record(saved)["_levels"]);
  return ["1", "2", "3"].map((id) => {
    const level = record(stored[id]);
    const labels: Partial<SheetLabels> = {};
    for (const key of Object.keys(mergeLabels(null)) as SheetLabelKey[]) {
      const value = record(level["labels"])[key];
      if (typeof value === "string") labels[key] = value;
    }
    return {
      id, name: text(level["name"], `${id}. Seviye`), labels,
      subjects: Array.isArray(level["subjects"]) ? CORE_SUBJECTS.filter((key) => (level["subjects"] as unknown[]).includes(key)) : [...CORE_SUBJECTS],
      extraSubjects: Array.isArray(level["extraSubjects"]) ? level["extraSubjects"].map((v, i) => {
        const extra = record(v);
        return { id: text(extra["id"], `extra-${i}`), name: text(extra["name"], "Ek Ders"), description: text(extra["description"]), question1: text(extra["question1"]), question2: text(extra["question2"]), maximum: text(extra["maximum"], "100") };
      }) : id === "2" ? [newExtraSubject("extra-2")] : [],
    };
  });
}

export function writeLevelSheets(saved: unknown, levels: LevelSheet[]) {
  return { ...record(saved), _levels: Object.fromEntries(levels.map((level) => [level.id, { ...level }])) };
}

export function resolveLevelSheet(saved: unknown, groupLevel: string) {
  const levels = readLevelSheets(saved);
  const normalized = groupLevel.trim().toLocaleLowerCase("tr-TR");
  const id = normalized.match(/^(?:seviye\s*)?([123])(?:\s*\.?\s*seviye)?$/)?.[1];
  const level = levels.find((item) => item.id === id || item.name.trim().toLocaleLowerCase("tr-TR") === normalized);
  return {
    level,
    labels: mergeLabels({ ...mergeLabels(saved), ...level?.labels }),
    subjects: level?.subjects ?? [...CORE_SUBJECTS],
    extraSubjects: level?.extraSubjects ?? [],
  };
}