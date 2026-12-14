import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "./LanguageSwitch";

const reload = vi.fn();

afterEach(() => {
  document.cookie = "dawarly_locale=; path=/; max-age=0";
  reload.mockReset();
  vi.unstubAllGlobals();
});

describe("LanguageSwitch", () => {
  it("saves the other language in the cookie and reloads the same URL", async () => {
    vi.stubGlobal("location", { ...window.location, protocol: "http:", reload });
    render(<LanguageSwitch locale="ar" label="English" switchLabel="Switch to English" />);
    const button = screen.getByRole("button", { name: "Switch to English" });
    expect(button).toHaveAttribute("lang", "en");
    expect(button).toHaveTextContent("English");
    expect(button).not.toHaveAttribute("href");
    await userEvent.click(button);
    expect(document.cookie).toContain("dawarly_locale=en");
    expect(reload).toHaveBeenCalledOnce();
  });

  it("switches English back to Arabic", async () => {
    vi.stubGlobal("location", { ...window.location, protocol: "http:", reload });
    render(<LanguageSwitch locale="en" label="العربية" switchLabel="التبديل إلى العربية" />);
    await userEvent.click(screen.getByRole("button", { name: "التبديل إلى العربية" }));
    expect(document.cookie).toContain("dawarly_locale=ar");
  });
});
