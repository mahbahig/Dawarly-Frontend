import { describe, expect, it } from "vitest";
import { filterByName, foldForSearch, yearsOf } from "./names";

const makes = [
  { nameEn: "Toyota", nameAr: "تويوتا" },
  { nameEn: "Hyundai", nameAr: "هيونداي" },
  { nameEn: "Skoda", nameAr: "سكودا" },
  { nameEn: "Elantra", nameAr: "إلنترا" },
];

describe("vehicle search", () => {
  it("folds case, diacritics, alef/teh marbuta/yeh forms and Arabic digits", () => {
    expect(foldForSearch("  إلنتْرا ")).toBe("النترا");
    expect(foldForSearch("TOYOTA")).toBe("toyota");
    expect(foldForSearch("بيجو ٣٠١")).toBe("بيجو 301");
    expect(foldForSearch("سيارة")).toBe(foldForSearch("سياره"));
  });

  it("matches either language, ignoring spelling variants", () => {
    expect(filterByName(makes, "toy").map((m) => m.nameEn)).toEqual(["Toyota"]);
    expect(filterByName(makes, "هيون").map((m) => m.nameEn)).toEqual(["Hyundai"]);
    expect(filterByName(makes, "النترا").map((m) => m.nameEn)).toEqual(["Elantra"]);
    expect(filterByName(makes, "  ")).toHaveLength(4);
    expect(filterByName(makes, "bmw")).toEqual([]);
  });

  it("lists a generation's years newest first; a current one runs to next year", () => {
    expect(yearsOf({ yearFrom: 2014, yearTo: 2016 }, 2026)).toEqual([2016, 2015, 2014]);
    expect(yearsOf({ yearFrom: 2025, yearTo: null }, 2026)).toEqual([2027, 2026, 2025]);
  });
});
