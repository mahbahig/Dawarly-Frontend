import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/errors";
import {
  directionOf,
  localeFromPathname,
  negotiateLocale,
  languageSwitchPath,
  stripLocale,
} from "./config";
import { errorMessage } from "./dictionaries";
import { ar } from "./messages/ar";
import { en } from "./messages/en";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
}

function leafValues(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return Object.values(value as object).flatMap(leafValues);
}

describe("messages", () => {
  it("Arabic and English have exactly the same keys", () => {
    expect(keyPaths(en).sort()).toEqual(keyPaths(ar).sort());
  });

  it.each([
    ["ar", ar],
    ["en", en],
  ])("%s has no empty strings", (_, messages) => {
    expect(leafValues(messages).filter((v) => v.trim() === "")).toEqual([]);
  });

  it("Arabic messages are written in Arabic", () => {
    const arabicLetter = /[؀-ۿ]/;
    // Language names are written in their own language on purpose.
    const exceptions = new Set([ar.language.switchTo, ar.language.switchLabel]);
    expect(leafValues(ar).filter((v) => !exceptions.has(v) && !arabicLetter.test(v))).toEqual([]);
  });

  it("has a message for every API error code the client knows", () => {
    for (const code of [
      "VALIDATION_FAILED",
      "UNAUTHENTICATED",
      "FORBIDDEN",
      "NOT_FOUND",
      "RATE_LIMITED",
      "INTERNAL_ERROR",
      "NETWORK_ERROR",
      "INVALID_RESPONSE",
    ]) {
      expect(ar.errors).toHaveProperty(code);
    }
  });
});

describe("errorMessage", () => {
  it("translates a known API error code", () => {
    expect(errorMessage(en, new ApiError(429, "RATE_LIMITED", "req"))).toBe(en.errors.RATE_LIMITED);
  });

  it("falls back for unknown codes and non-API errors", () => {
    expect(errorMessage(ar, new ApiError(418, "TEAPOT", null))).toBe(ar.errors.unknown);
    expect(errorMessage(ar, new Error("boom"))).toBe(ar.errors.unknown);
  });
});

describe("negotiateLocale", () => {
  it.each([
    [undefined, "ar"],
    ["", "ar"],
    ["en-US,en;q=0.9", "en"],
    ["ar-EG,ar;q=0.9,en;q=0.8", "ar"],
    ["fr-FR,fr;q=0.9,en;q=0.5", "en"],
    ["en;q=0.4,ar;q=0.8", "ar"],
    ["de,fr", "ar"],
    ["en;q=0", "ar"],
    ["*", "ar"],
  ])("%j → %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });
});

describe("pathname helpers", () => {
  it.each([
    ["/ar", "ar"],
    ["/en/parts/oil-filter", "en"],
    ["/fr/parts", null],
    ["/", null],
    ["/english", null],
  ])("localeFromPathname(%j) → %j", (path, expected) => {
    expect(localeFromPathname(path)).toBe(expected);
  });

  it.each([
    ["/", "en", "/en"],
    ["/parts/oil-filter", "en", "/en/parts/oil-filter"],
    ["/en/", "ar", "/ar"],
    ["/ar/search", "en", "/en/search"],
  ] as const)("languageSwitchPath(%j, %s) → %j", (path, target, expected) => {
    expect(languageSwitchPath(path, target)).toBe(expected);
  });

  it.each([
    ["/en/parts", "/parts"],
    ["/en", "/"],
    ["/ar/", "/"],
    ["/parts", "/parts"],
    ["/", "/"],
  ])("stripLocale(%j) → %j", (path, expected) => {
    expect(stripLocale(path)).toBe(expected);
  });

  it("gives the reading direction", () => {
    expect(directionOf("ar")).toBe("rtl");
    expect(directionOf("en")).toBe("ltr");
  });
});
