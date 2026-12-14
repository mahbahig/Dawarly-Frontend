import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "./LanguageSwitch";

const pathname = vi.hoisted(() => ({ value: "/ar/parts/oil-filter" }));

vi.mock("next/navigation", () => ({
  usePathname: () => pathname.value,
}));

describe("LanguageSwitch", () => {
  it("links to the same page in the other language", () => {
    render(<LanguageSwitch locale="ar" label="English" switchLabel="Switch to English" />);
    const link = screen.getByRole("link", { name: "Switch to English" });
    expect(link).toHaveAttribute("href", "/en/parts/oil-filter");
    expect(link).toHaveAttribute("hreflang", "en");
    expect(link).toHaveAttribute("lang", "en");
    expect(link).toHaveTextContent("English");
  });

  it("switches English back to Arabic", () => {
    pathname.value = "/en";
    render(<LanguageSwitch locale="en" label="العربية" switchLabel="التبديل إلى العربية" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/ar");
  });
});
