import { describe, expect, it } from "vitest";
import { safeNextPath, signInPath } from "./next-path";

describe("safeNextPath", () => {
  it.each(["/ar/account", "/ar/shop?tab=orders", "/ar"])("keeps %s", (path) => {
    expect(safeNextPath(path, "ar")).toBe(path);
  });

  it.each([
    null,
    "",
    "https://evil.example/ar/account",
    "//evil.example/ar",
    "/ar//evil.example",
    "/\\evil.example",
    "/ar/\\evil.example",
    "javascript:alert(1)",
    "/en/account",
    "/ar/sign-in?next=/ar/account",
    "/ar/account\n",
    `/ar/${"a".repeat(600)}`,
  ])("replaces %j with the account page", (path) => {
    expect(safeNextPath(path, "ar")).toBe("/ar/account");
  });

  it("builds an encoded sign-in link", () => {
    expect(signInPath("en", "/en/shop?x=1&y=2")).toBe("/en/sign-in?next=%2Fen%2Fshop%3Fx%3D1%26y%3D2");
  });
});
