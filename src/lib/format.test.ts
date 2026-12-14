import { describe, expect, it } from "vitest";
import { formatDateTime, formatMoney } from "./format";

describe("formatMoney", () => {
  it("formats whole pounds without decimals, in Western digits for both locales", () => {
    expect(formatMoney(45000, "en")).toMatch(/450/);
    expect(formatMoney(45000, "en")).not.toMatch(/\.00/);
    expect(formatMoney(45000, "ar")).toMatch(/450/);
    expect(formatMoney(45000, "ar")).not.toMatch(/[٠-٩]/);
  });

  it("shows piastres when there are any", () => {
    expect(formatMoney(12550, "en")).toMatch(/125\.50/);
  });

  it("names the Egyptian pound", () => {
    expect(formatMoney(100, "en")).toMatch(/EGP|E£|ج\.م/);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY])("refuses %s (not whole piastres)", (value) => {
    expect(() => formatMoney(value, "en")).toThrow("whole piastres");
  });
});

describe("formatDateTime", () => {
  it("renders in Cairo time", () => {
    // 22:30 UTC on 1 March 2026 is 00:30 on 2 March in Cairo (UTC+2).
    expect(formatDateTime("2026-03-01T22:30:00Z", "en")).toMatch(/Mar 2, 2026/);
  });
});
