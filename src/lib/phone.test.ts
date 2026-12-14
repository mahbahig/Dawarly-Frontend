import { describe, expect, it } from "vitest";
import { normalizeEgyptianMobile } from "./phone";

describe("normalizeEgyptianMobile (same table as the API)", () => {
  it.each([
    ["01012345678", "+201012345678"],
    ["+201512345678", "+201512345678"],
    ["00201112345678", "+201112345678"],
    ["010 1234 5678", "+201012345678"],
    ["٠١٢١٢٣٤٥٦٧٨", "+201212345678"],
  ])("%j → %s", (input, expected) => {
    expect(normalizeEgyptianMobile(input)).toBe(expected);
  });

  it.each(["", "0101234567", "01312345678", "0212345678", "+966501234567", "phone"])("rejects %j", (input) => {
    expect(normalizeEgyptianMobile(input)).toBeNull();
  });
});
