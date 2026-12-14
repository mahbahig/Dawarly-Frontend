import { describe, expect, it } from "vitest";
import { safeNextPath, signInPath } from "./next-path";

describe("safeNextPath", () => {
  it.each(["/account", "/shop?tab=orders", "/", "/search?q=x"])("keeps %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each([
    null,
    "",
    "account",
    "https://evil.example/account",
    "//evil.example/ar",
    "/account//evil.example",
    "/\\evil.example",
    "/shop/\\evil.example",
    "javascript:alert(1)",
    "/sign-in",
    "/sign-in?next=/account",
    "/account\n",
    `/${"a".repeat(600)}`,
  ])("replaces %j with the account page", (path) => {
    expect(safeNextPath(path)).toBe("/account");
  });

  it("builds an encoded sign-in link", () => {
    expect(signInPath("/shop?x=1&y=2")).toBe("/sign-in?next=%2Fshop%3Fx%3D1%26y%3D2");
  });
});
