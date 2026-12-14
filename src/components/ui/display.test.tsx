import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert } from "./Alert";
import { ConditionBadge } from "./ConditionBadge";
import { EmptyState } from "./EmptyState";
import { Money } from "./Money";

describe("ConditionBadge", () => {
  it.each([
    ["new", "ar", "جديد"],
    ["used", "ar", "مستعمل"],
    ["refurbished", "en", "Refurbished"],
  ] as const)("labels %s in %s with words, not colour alone", (condition, locale, text) => {
    render(<ConditionBadge condition={condition} locale={locale} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });
});

describe("Money", () => {
  it("keeps amounts left-to-right inside Arabic text", () => {
    render(<Money piastres={45000} locale="ar" />);
    const amount = screen.getByText(/450/);
    expect(amount.tagName).toBe("BDI");
    expect(amount).toHaveAttribute("dir", "ltr");
  });
});

describe("Alert", () => {
  it("interrupts screen readers only for danger", () => {
    const { rerender } = render(<Alert title="Saved" />);
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    rerender(<Alert tone="danger" title="Failed" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Failed");
  });
});

describe("EmptyState", () => {
  it("shows the title, description and action", () => {
    render(<EmptyState title="No results" description="Try another name" action={<button>Request</button>} />);
    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.getByText("Try another name")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request" })).toBeInTheDocument();
  });
});
