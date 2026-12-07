import { describe, expect, it } from "vitest";
import { readLevelSheets, resolveLevelSheet, writeLevelSheets } from "./sheet-levels";

describe("level sheet configuration", () => {
  it("keeps the existing four subjects for level 1", () => {
    expect(resolveLevelSheet({}, "1. Seviye").subjects).toEqual(["kiraat", "ezber", "ilmihal", "siyer"]);
    expect(resolveLevelSheet({}, "1").extraSubjects).toHaveLength(0);
  });
  it("gives level 2 five subjects", () => {
    const sheet = resolveLevelSheet({}, "Seviye 2");
    expect(sheet.subjects.length + sheet.extraSubjects.length).toBe(5);
  });
  it("includes independently configurable level 3", () => {
    const levels = readLevelSheets({});
    const third = levels.find((level) => level.id === "3");
    if (!third) throw new Error("Missing level 3");
    third.subjects = ["kiraat", "ezber"];
    third.labels = { titleSuffix: "ÜÇÜNCÜ SEVİYE İMTİHANI" };
    const saved = writeLevelSheets({}, levels);
    expect(resolveLevelSheet(saved, "3").subjects).toEqual(["kiraat", "ezber"]);
    expect(resolveLevelSheet(saved, "1").subjects).toHaveLength(4);
    expect(resolveLevelSheet(saved, "3").labels.titleSuffix).toBe("ÜÇÜNCÜ SEVİYE İMTİHANI");
  });
  it("preserves shared texts and extra subject configuration on saving", () => {
    const levels = readLevelSheets({});
    const second = levels.find((level) => level.id === "2");
    const extra = second?.extraSubjects[0];
    if (!extra) throw new Error("Missing fifth subject");
    extra.name = "Hadis";
    extra.question1 = "Birinci hadis";
    const saved = writeLevelSheets({ bolge: "Bölge adı", custom: "retain" }, levels);
    expect(resolveLevelSheet(saved, "2").extraSubjects[0]).toMatchObject({ name: "Hadis", question1: "Birinci hadis" });
    expect(resolveLevelSheet(saved, "2").labels.bolge).toBe("Bölge adı");
    expect(saved).toHaveProperty("custom", "retain");
  });
});